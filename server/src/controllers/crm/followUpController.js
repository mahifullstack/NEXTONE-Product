const mongoose = require('mongoose');
const { FollowUp, FOLLOW_UP_TYPES } = require('../../models/crm/FollowUp');
const { LeadCustomer, MAIN_PIPELINE_STAGES, TERMINAL_STATUSES } = require('../../models/crm/LeadCustomer');
const { logCustomerHistory } = require('../../services/crm/customerHistoryService');
const {
  uploadToCloudinary,
  uploadBase64ToCloudinary,
  deleteFromCloudinary,
  isCloudinaryConfigured,
} = require('../../config/cloudinary');
const { processDueFollowUpReminders } = require('../../services/crm/followUpReminderService');

/**
 * Helper to upload any attachment (Multer file, base64 data string, or preserve URL)
 * directly into Cloudinary folder 'niltone/crm/followups'.
 */
const saveAttachmentToCloudinary = async ({ file, files, attachmentPayload }) => {
  const targetFile = file || (Array.isArray(files) && files.length > 0 ? files[0] : null);

  // 1. Direct file upload via Multer buffer or disk path
  if (targetFile) {
    const uploadRes = await uploadToCloudinary(targetFile, 'niltone/crm/followups');
    return {
      url: uploadRes.secure_url || uploadRes.url,
      publicId: uploadRes.public_id,
      bytes: uploadRes.bytes,
      format: uploadRes.format,
      resource_type: uploadRes.resource_type,
    };
  }

  // 2. Base64 payload (Data URI or raw base64)
  if (
    typeof attachmentPayload === 'string' &&
    (attachmentPayload.startsWith('data:') || attachmentPayload.length > 500)
  ) {
    const uploadRes = await uploadBase64ToCloudinary(
      attachmentPayload,
      'niltone/crm/followups',
      'followup_attachment'
    );
    return {
      url: uploadRes.secure_url || uploadRes.url,
      publicId: uploadRes.public_id,
      bytes: uploadRes.bytes,
      format: uploadRes.format,
      resource_type: uploadRes.resource_type,
    };
  }

  // 3. Existing valid HTTP/HTTPS URL
  if (
    typeof attachmentPayload === 'string' &&
    (attachmentPayload.startsWith('http://') || attachmentPayload.startsWith('https://'))
  ) {
    return {
      url: attachmentPayload,
      publicId: null,
    };
  }

  return null;
};

/**
 * @desc    Create a follow-up
 * @route   POST /api/crm/followups or /api/followups
 * @access  Private
 */
const createFollowUp = async (req, res, next) => {
  try {
    const {
      customer_id,
      lead_id,
      follow_up_type,
      remarks,
      outcome,
      status,
      completion_notes,
      next_follow_up_date,
      attachment,
      latitude,
      longitude,
      offline_captured,
      stage_change,
    } = req.body;

    const targetCustomerId = customer_id || lead_id;

    if (!targetCustomerId) {
      return res.status(400).json({
        success: false,
        message: 'Customer / Lead ID is required',
      });
    }

    if (!follow_up_type || !FOLLOW_UP_TYPES.includes(follow_up_type)) {
      return res.status(400).json({
        success: false,
        message: `Valid follow_up_type is required: ${FOLLOW_UP_TYPES.join(', ')}`,
      });
    }

    // Spec rule: 'Other' requires mandatory remarks
    if (follow_up_type === 'Other' && (!remarks || remarks.trim().length === 0)) {
      return res.status(400).json({
        success: false,
        message: "Remarks are mandatory when follow_up_type is 'Other'",
      });
    }

    // Spec rule: Every follow-up must capture latitude & longitude
    if (latitude === undefined || longitude === undefined || latitude === null || longitude === null) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and Longitude are mandatory for all follow-up logging',
      });
    }

    const customer = await LeadCustomer.findById(targetCustomerId);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer / Lead not found',
      });
    }

    // Spec rule: Follow-ups cannot be taken or scheduled for closed/terminal leads (Not Qualified, Not Interested, Lost)
    const CLOSED_STAGES = ['not qualified', 'unqualified', 'not interested', 'lost', 'lead lost', 'closed lost'];
    if (customer.stage && CLOSED_STAGES.includes(String(customer.stage).toLowerCase().trim())) {
      return res.status(400).json({
        success: false,
        message: `Follow-ups cannot be scheduled or taken for leads in '${customer.stage}' stage.`,
      });
    }

    // Spec rule: When follow-up leads to a stage change, remark + next follow-up date become mandatory
    if (stage_change && stage_change !== customer.stage) {
      if (!remarks || remarks.trim().length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Remarks are mandatory when changing stage via follow-up',
        });
      }
      if (!next_follow_up_date) {
        return res.status(400).json({
          success: false,
          message: 'Next follow-up date is mandatory when changing stage via follow-up',
        });
      }
    }

    // Process file upload or Base64 payload directly to Cloudinary
    let finalAttachment = null;
    const attachmentUpload = await saveAttachmentToCloudinary({
      file: req.file,
      files: req.files,
      attachmentPayload: attachment,
    });
    if (attachmentUpload) {
      finalAttachment = attachmentUpload.url;
    }

    const targetStatus = status === 'Completed' ? 'Completed' : 'Scheduled';

    const followUp = new FollowUp({
      customer_id: customer._id,
      stage_at_followup: customer.stage,
      follow_up_type,
      remarks: remarks || '',
      outcome: outcome || '',
      status: targetStatus,
      completed_at: targetStatus === 'Completed' ? new Date() : null,
      completion_notes: completion_notes || '',
      next_follow_up_date: next_follow_up_date || null,
      attachment: finalAttachment, // Optional voice / call recording or document URL
      latitude: Number(latitude),
      longitude: Number(longitude),
      offline_captured: Boolean(offline_captured),
      offline_synced_at: offline_captured ? new Date() : null,
      created_by: req.user._id,
      created_at: new Date(),
    });

    await followUp.save();

    // If a stage change is requested, update customer stage
    if (stage_change && stage_change !== customer.stage) {
      const oldStage = customer.stage;
      customer.stage = stage_change;
      customer.isTerminalStatus = TERMINAL_STATUSES.includes(stage_change);
      if (customer.isTerminalStatus) customer.status = 'Lost';

      if (!Array.isArray(customer.statusHistory)) {
        customer.statusHistory = [];
      }
      customer.statusHistory.push({
        stage: stage_change,
        changedBy: req.user._id,
        timestamp: new Date(),
        remark: remarks,
        followUpId: followUp._id,
      });
      await customer.save().catch(e => console.warn('followup customer statusHistory warning:', e?.message));

      await logCustomerHistory({
        customer_id: customer._id,
        action_type: 'STATUS_CHANGED',
        title: `Stage Changed to ${stage_change} via Follow-up`,
        description: `Transitioned from '${oldStage}' to '${stage_change}'. Remark: ${remarks}`,
        entity_type: 'Lead',
        entity_id: customer._id,
        latitude: Number(latitude),
        longitude: Number(longitude),
        performed_by: req.user._id,
      });
    }

    // Log follow-up entry to Customer History
    await logCustomerHistory({
      customer_id: customer._id,
      action_type: 'FOLLOW_UP_LOGGED',
      title: `Follow-up Logged (${follow_up_type})`,
      description: `Follow-up in stage '${customer.stage}'. ${remarks ? `Remarks: ${remarks}` : ''} ${outcome ? `Outcome: ${outcome}` : ''}`,
      entity_type: 'FollowUp',
      entity_id: followUp._id,
      latitude: Number(latitude),
      longitude: Number(longitude),
      performed_by: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: 'Follow-up created successfully',
      data: followUp,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get follow-ups list (supports ?view=date or ?view=stage or customer filter)
 * @route   GET /api/crm/followups or /api/followups
 * @access  Private
 */
const getFollowUps = async (req, res, next) => {
  try {
    const {
      view,
      customer_id,
      lead_id,
      type,
      follow_up_type,
      stage,
      created_by,
      user,
    } = req.query;

    if (view === 'date') {
      return getDateWiseFollowUps(req, res, next);
    }
    if (view === 'stage') {
      return getStageWiseFollowUps(req, res, next);
    }

    const filter = {};
    const targetId = customer_id || lead_id;
    if (targetId) filter.customer_id = targetId;

    const fuType = follow_up_type || type;
    if (fuType) filter.follow_up_type = fuType;

    if (stage) filter.stage_at_followup = stage;

    const userId = created_by || user;
    if (userId) filter.created_by = userId;

    const followUps = await FollowUp.find(filter)
      .populate('customer_id', 'company companyName mobile customerId stage priority expectedClosingDate')
      .populate('created_by', 'name email role')
      .sort({ created_at: -1 });

    return res.status(200).json({
      success: true,
      count: followUps.length,
      data: followUps,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Helper to build Date-wise follow-ups (Today, Upcoming, Overdue, or grouped by Date)
 */
const getDateWiseFollowUps = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    const [today, upcoming, overdue] = await Promise.all([
      FollowUp.find({
        next_follow_up_date: { $gte: startOfToday, $lte: endOfToday },
      })
        .populate('customer_id', 'companyName mobile customerId stage')
        .populate('created_by', 'name')
        .sort({ next_follow_up_date: 1 }),

      FollowUp.find({
        next_follow_up_date: { $gt: endOfToday },
      })
        .populate('customer_id', 'companyName mobile customerId stage')
        .populate('created_by', 'name')
        .sort({ next_follow_up_date: 1 }),

      FollowUp.find({
        next_follow_up_date: { $lt: startOfToday },
      })
        .populate('customer_id', 'companyName mobile customerId stage')
        .populate('created_by', 'name')
        .sort({ next_follow_up_date: 1 }),
    ]);

    // Grouping all followups date-wise
    const allWithDates = await FollowUp.find({ next_follow_up_date: { $ne: null } })
      .populate('customer_id', 'companyName mobile customerId stage')
      .populate('created_by', 'name')
      .sort({ next_follow_up_date: -1 });

    const groupedByDate = {};
    allWithDates.forEach((item) => {
      const dateKey = item.next_follow_up_date.toISOString().split('T')[0];
      if (!groupedByDate[dateKey]) groupedByDate[dateKey] = [];
      groupedByDate[dateKey].push(item);
    });

    const dateWiseArray = Object.keys(groupedByDate).map((date) => ({
      date,
      count: groupedByDate[date].length,
      followups: groupedByDate[date],
    }));

    return res.status(200).json({
      success: true,
      view: 'date',
      summary: {
        todayCount: today.length,
        upcomingCount: upcoming.length,
        overdueCount: overdue.length,
      },
      today,
      upcoming,
      overdue,
      dateWise: dateWiseArray,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Helper to build Stage-wise follow-ups (nested date-wise inside each stage)
 */
const getStageWiseFollowUps = async (req, res, next) => {
  try {
    const allFollowUps = await FollowUp.find({})
      .populate('customer_id', 'companyName mobile customerId stage')
      .populate('created_by', 'name')
      .sort({ created_at: -1 });

    const stagesMap = {};
    MAIN_PIPELINE_STAGES.concat(TERMINAL_STATUSES).forEach((stg) => {
      stagesMap[stg] = {};
    });

    allFollowUps.forEach((fu) => {
      const stage = fu.stage_at_followup || 'New Lead';
      if (!stagesMap[stage]) stagesMap[stage] = {};

      const dateKey = fu.next_follow_up_date
        ? fu.next_follow_up_date.toISOString().split('T')[0]
        : fu.created_at.toISOString().split('T')[0];

      if (!stagesMap[stage][dateKey]) stagesMap[stage][dateKey] = [];
      stagesMap[stage][dateKey].push(fu);
    });

    const result = Object.keys(stagesMap).map((stageName) => {
      const datesObj = stagesMap[stageName];
      const nestedDates = Object.keys(datesObj).map((d) => ({
        date: d,
        count: datesObj[d].length,
        followups: datesObj[d],
      }));
      const totalCount = nestedDates.reduce((sum, item) => sum + item.count, 0);

      return {
        stage: stageName,
        totalFollowUps: totalCount,
        dateWiseFollowups: nestedDates,
      };
    });

    return res.status(200).json({
      success: true,
      view: 'stage',
      stages: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single follow-up by ID
 * @route   GET /api/crm/followups/:id or /api/followups/:id
 */
const getFollowUpById = async (req, res, next) => {
  try {
    const followUp = await FollowUp.findById(req.params.id)
      .populate('customer_id', 'companyName mobile customerId stage')
      .populate('created_by', 'name email role');

    if (!followUp) {
      return res.status(404).json({
        success: false,
        message: 'Follow-up not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: followUp,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update follow-up outcome or remarks
 * @route   PUT /api/crm/followups/:id or /api/followups/:id
 */
const updateFollowUp = async (req, res, next) => {
  try {
    // Guard: locally-generated IDs (e.g. FLP-xxxx) are not valid MongoDB ObjectIds
    const mongoose = require('mongoose');
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid follow-up ID format. This record has not been synced to the server yet.',
        error: 'InvalidObjectId'
      });
    }
    const { outcome, remarks, next_follow_up_date, scheduledDate, scheduled_date, follow_up_type, attachment, status, completion_notes, completed_at } = req.body;
    const followUp = await FollowUp.findById(req.params.id);

    if (!followUp) {
      return res.status(404).json({
        success: false,
        message: 'Follow-up not found',
      });
    }

    if (outcome !== undefined) followUp.outcome = outcome;
    if (remarks !== undefined) followUp.remarks = remarks;
    const targetDate = next_follow_up_date || scheduledDate || scheduled_date;
    if (targetDate !== undefined) followUp.next_follow_up_date = targetDate;
    if (follow_up_type !== undefined) followUp.follow_up_type = follow_up_type;
    if (attachment !== undefined) followUp.attachment = attachment;
    if (completion_notes !== undefined) followUp.completion_notes = completion_notes;

    if (status !== undefined) {
      followUp.status = status;
      if (status === 'Completed' && !followUp.completed_at) {
        followUp.completed_at = completed_at ? new Date(completed_at) : new Date();
      } else if (status === 'Scheduled') {
        followUp.completed_at = null;
      }
    }

    // Handle new file upload if provided
    if (req.file) {
      if (isCloudinaryConfigured()) {
        const uploadRes = await uploadToCloudinary(req.file, 'niltone/crm/call-recordings');
        followUp.attachment = uploadRes.secure_url || uploadRes.url;
      } else {
        const fs = require('fs');
        const path = require('path');
        const localDir = path.resolve(__dirname, '../../../uploads/call-recordings');
        if (!fs.existsSync(localDir)) fs.mkdirSync(localDir, { recursive: true });
        const ext = path.extname(req.file.originalname || '.mp3');
        const uniqueName = `call-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
        fs.writeFileSync(path.join(localDir, uniqueName), req.file.buffer);
        followUp.attachment = `/uploads/call-recordings/${uniqueName}`;
      }
    }

    await followUp.save();

    return res.status(200).json({
      success: true,
      message: 'Follow-up updated successfully',
      data: followUp,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Upload & attach voice / call recording directly to an existing follow-up
 * @route   POST /api/crm/followups/:id/attachment or /api/followups/:id/attachment
 * @access  Private
 */
const uploadFollowUpAttachment = async (req, res, next) => {
  try {
    const followUp = await FollowUp.findById(req.params.id);
    if (!followUp) {
      return res.status(404).json({
        success: false,
        message: 'Follow-up not found',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please attach a voice recording or audio file (MP3, WAV, M4A, etc.)',
      });
    }

    let attachmentUrl = null;
    if (isCloudinaryConfigured()) {
      const uploadRes = await uploadToCloudinary(req.file, 'niltone/crm/call-recordings');
      attachmentUrl = uploadRes.secure_url || uploadRes.url;
    } else {
      const fs = require('fs');
      const path = require('path');
      const localDir = path.resolve(__dirname, '../../../uploads/call-recordings');
      if (!fs.existsSync(localDir)) fs.mkdirSync(localDir, { recursive: true });
      const ext = path.extname(req.file.originalname || '.mp3');
      const uniqueName = `call-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
      fs.writeFileSync(path.join(localDir, uniqueName), req.file.buffer);
      attachmentUrl = `/uploads/call-recordings/${uniqueName}`;
    }

    followUp.attachment = attachmentUrl;
    await followUp.save();

    return res.status(200).json({
      success: true,
      message: 'Call recording / voice attachment uploaded and attached to follow-up successfully',
      data: {
        _id: followUp._id,
        attachment: followUp.attachment,
        follow_up_type: followUp.follow_up_type,
        remarks: followUp.remarks,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Standalone upload of voice / call recording to get live Cloudinary URL
 * @route   POST /api/crm/followups/upload or /api/followups/upload
 * @access  Private
 */
const uploadCallRecordingFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No voice recording or audio file provided. Please attach a file.',
      });
    }

    let url = null;
    let publicId = null;

    if (isCloudinaryConfigured()) {
      const uploadRes = await uploadToCloudinary(req.file, 'niltone/crm/call-recordings');
      url = uploadRes.secure_url || uploadRes.url;
      publicId = uploadRes.public_id;
    } else {
      const fs = require('fs');
      const path = require('path');
      const localDir = path.resolve(__dirname, '../../../uploads/call-recordings');
      if (!fs.existsSync(localDir)) fs.mkdirSync(localDir, { recursive: true });
      const ext = path.extname(req.file.originalname || '.mp3');
      const uniqueName = `call-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
      fs.writeFileSync(path.join(localDir, uniqueName), req.file.buffer);
      url = `/uploads/call-recordings/${uniqueName}`;
    }

    return res.status(200).json({
      success: true,
      message: 'Call recording uploaded successfully',
      data: {
        url,
        fileName: req.file.originalname,
        size: req.file.size,
        mimeType: req.file.mimetype,
        publicId,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Trigger automated scan for follow-ups due today and dispatch reminders
 * @route   POST /api/crm/followups/trigger-reminders
 * @access  Private
 */
const triggerFollowUpReminders = async (req, res, next) => {
  try {
    const result = await processDueFollowUpReminders();
    return res.status(200).json({
      success: true,
      message: 'Follow-up reminders processed successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a follow-up by ID
 * @route   DELETE /api/crm/followups/:id or /api/followups/:id
 * @access  Private
 */
const deleteFollowUp = async (req, res, next) => {
  try {
    const id = req.params.id || req.params.followUpId;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid follow-up ID',
      });
    }

    const followUp = await FollowUp.findById(id);

    if (!followUp) {
      return res.status(404).json({
        success: false,
        message: 'Follow-up not found',
      });
    }

    // Log deletion to Customer History before removing
    await logCustomerHistory({
      customer_id: followUp.customer_id,
      action_type: 'FOLLOW_UP_DELETED',
      title: `Follow-up Deleted (${followUp.follow_up_type})`,
      description: `Follow-up recorded in stage '${followUp.stage_at_followup}' was deleted. ${followUp.remarks ? `Remarks: ${followUp.remarks}` : ''}`,
      entity_type: 'FollowUp',
      entity_id: followUp._id,
      latitude: followUp.latitude,
      longitude: followUp.longitude,
      performed_by: req.user?._id || followUp.created_by,
    });

    await FollowUp.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'Follow-up deleted successfully',
      data: { _id: id, id },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createFollowUp,
  getFollowUps,
  getDateWiseFollowUps,
  getStageWiseFollowUps,
  getFollowUpById,
  updateFollowUp,
  deleteFollowUp,
  uploadFollowUpAttachment,
  uploadCallRecordingFile,
  triggerFollowUpReminders,
};
