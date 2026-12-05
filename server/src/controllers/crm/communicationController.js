const { Communication } = require('../../models/crm/Communication');
const { LeadCustomer } = require('../../models/crm/LeadCustomer');
const { FollowUp } = require('../../models/crm/FollowUp');
const CustomerHistory = require('../../models/crm/CustomerHistory');

/**
 * Helper to test if a string is a 24-character hexadecimal MongoDB ObjectId
 */
const isMongoId = (val) => typeof val === 'string' && /^[0-9a-fA-F]{24}$/.test(val.trim());

/**
 * @desc    Get all communication records with filters, search, and metrics
 * @route   GET /api/crm/communications or /api/communications
 * @access  Private
 */
const getCommunications = async (req, res, next) => {
  try {
    const {
      channel,
      direction,
      status,
      lead_id,
      company,
      search,
      timeframe,
      startDate,
      endDate,
      page = 1,
      limit = 50,
    } = req.query;

    const query = { is_active: { $ne: false } };

    // Filter by channel
    if (channel && channel !== 'All') {
      if (channel === 'Meeting') {
        query.channel = { $in: ['Meeting', 'Video Call'] };
      } else {
        query.channel = channel;
      }
    }

    // Filter by direction
    if (direction && direction !== 'All') {
      query.direction = direction;
    }

    // Filter by status
    if (status && status !== 'All') {
      query.status = status;
    }

    // Filter by lead / customer
    if (lead_id) {
      if (isMongoId(lead_id)) {
        query.$or = [{ lead_id: lead_id }, { leadId: lead_id }];
      } else {
        query.leadId = lead_id;
      }
    }

    // Filter by company name (exact or regex)
    if (company) {
      query.company = { $regex: company, $options: 'i' };
    }

    // Date range / timeframe filtering
    if (timeframe) {
      const now = new Date();
      if (timeframe === 'today') {
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        query.timestamp = { $gte: startOfDay };
      } else if (timeframe === 'week') {
        const sevenDaysAgo = new Date(Date.now() - 7 * 86400000);
        query.timestamp = { $gte: sevenDaysAgo };
      } else if (timeframe === 'month') {
        const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000);
        query.timestamp = { $gte: thirtyDaysAgo };
      }
    } else if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    // Free text search across company, subject, content, contact person
    if (search && search.trim()) {
      const s = search.trim();
      query.$or = [
        { company: { $regex: s, $options: 'i' } },
        { subject: { $regex: s, $options: 'i' } },
        { content: { $regex: s, $options: 'i' } },
        { contact_person: { $regex: s, $options: 'i' } },
        { phone: { $regex: s, $options: 'i' } },
        { logged_by_name: { $regex: s, $options: 'i' } },
      ];
    }

    const skip = (Math.max(1, Number(page)) - 1) * Math.max(1, Number(limit));
    const pageSize = Math.min(100, Math.max(1, Number(limit)));

    const [items, totalCount] = await Promise.all([
      Communication.find(query)
        .populate('logged_by', 'name email role')
        .populate('lead_id', 'companyName customerId stage contactPerson1 phone')
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(pageSize)
        .lean(),
      Communication.countDocuments(query),
    ]);

    // Format items for unified client representation
    const formattedData = items.map((item) => ({
      id: item._id.toString(),
      _id: item._id,
      leadId: item.leadId || item.lead_id?._id?.toString() || item.lead_id?.customerId || null,
      company: item.company || item.lead_id?.companyName || 'Customer Account',
      contactPerson: item.contact_person || item.lead_id?.contactPerson1 || '',
      phone: item.phone || item.lead_id?.phone || '',
      email: item.email || item.lead_id?.email || '',
      channel: item.channel,
      direction: item.direction || 'Outbound',
      status: item.status || 'Connected',
      subject: item.subject,
      content: item.content,
      loggedBy: item.logged_by_name || item.logged_by?.name || 'Sales Operations',
      loggedById: item.logged_by?._id || item.logged_by,
      timestamp: item.timestamp ? new Date(item.timestamp).toISOString().replace('T', ' ').slice(0, 16) : '',
      nextFollowupScheduled: Boolean(item.next_followup_scheduled),
      nextFollowupDate: item.next_followup_date ? new Date(item.next_followup_date).toISOString().split('T')[0] : null,
      nextFollowupNote: item.next_followup_note || '',
      attachments: item.attachments || [],
      createdAt: item.createdAt,
    }));

    // Aggregate overall channel metrics for rapid display
    const [callsCount, whatsappsCount, emailsCount, meetingsCount, allCount] = await Promise.all([
      Communication.countDocuments({ is_active: { $ne: false }, channel: 'Call' }),
      Communication.countDocuments({ is_active: { $ne: false }, channel: 'WhatsApp' }),
      Communication.countDocuments({ is_active: { $ne: false }, channel: 'Email' }),
      Communication.countDocuments({ is_active: { $ne: false }, channel: { $in: ['Meeting', 'Video Call'] } }),
      Communication.countDocuments({ is_active: { $ne: false } }),
    ]);

    return res.status(200).json({
      success: true,
      count: formattedData.length,
      total: totalCount,
      page: Number(page),
      totalPages: Math.ceil(totalCount / pageSize),
      metrics: {
        total: allCount,
        calls: callsCount,
        whatsapps: whatsappsCount,
        emails: emailsCount,
        meetings: meetingsCount,
      },
      data: formattedData,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get summary metrics for communications
 * @route   GET /api/crm/communications/metrics
 * @access  Private
 */
const getCommunicationMetrics = async (req, res, next) => {
  try {
    const [total, calls, whatsapps, emails, meetings] = await Promise.all([
      Communication.countDocuments({ is_active: { $ne: false } }),
      Communication.countDocuments({ is_active: { $ne: false }, channel: 'Call' }),
      Communication.countDocuments({ is_active: { $ne: false }, channel: 'WhatsApp' }),
      Communication.countDocuments({ is_active: { $ne: false }, channel: 'Email' }),
      Communication.countDocuments({ is_active: { $ne: false }, channel: { $in: ['Meeting', 'Video Call'] } }),
    ]);

    return res.status(200).json({
      success: true,
      metrics: {
        total,
        calls,
        whatsapps,
        emails,
        meetings,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single communication log by ID
 * @route   GET /api/crm/communications/:id
 * @access  Private
 */
const getCommunicationById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const comm = await Communication.findById(id)
      .populate('logged_by', 'name email role')
      .populate('lead_id', 'companyName customerId stage contactPerson1 phone');

    if (!comm) {
      return res.status(404).json({
        success: false,
        message: 'Communication log not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: comm,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Log a new communication record
 * @route   POST /api/crm/communications
 * @access  Private
 */
const createCommunication = async (req, res, next) => {
  try {
    const {
      lead_id,
      leadId,
      company,
      contactPerson,
      contact_person,
      phone,
      email,
      channel = 'Call',
      direction = 'Outbound',
      status = 'Connected',
      subject,
      content,
      timestamp,
      nextFollowupScheduled,
      next_followup_scheduled,
      nextFollowupDate,
      next_followup_date,
      nextFollowupNote,
      next_followup_note,
      attachments = [],
    } = req.body;

    if (!company || !company.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Company name is required',
      });
    }

    if (!subject || !subject.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Subject / Title is required',
      });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Discussion notes / content is required',
      });
    }

    // Resolve Lead / Customer Mongo ObjectId if provided
    let resolvedLeadId = null;
    let customerDoc = null;
    const candidateLeadId = lead_id || leadId;

    if (candidateLeadId && isMongoId(candidateLeadId)) {
      resolvedLeadId = candidateLeadId;
      customerDoc = await LeadCustomer.findById(candidateLeadId);
    } else if (candidateLeadId) {
      customerDoc = await LeadCustomer.findOne({
        $or: [{ customerId: candidateLeadId }, { companyName: company.trim() }],
      });
      if (customerDoc) {
        resolvedLeadId = customerDoc._id;
      }
    } else {
      customerDoc = await LeadCustomer.findOne({
        companyName: { $regex: `^${company.trim()}$`, $options: 'i' },
      });
      if (customerDoc) {
        resolvedLeadId = customerDoc._id;
      }
    }

    const userId = req.user?._id;
    const userName = req.user?.name || req.user?.username || 'Sales Desk';

    const willScheduleFollowup = Boolean(nextFollowupScheduled || next_followup_scheduled);
    const followupTargetDate = nextFollowupDate || next_followup_date || null;
    const followupAgenda = nextFollowupNote || next_followup_note || '';

    // Create the Communication document in DB
    const newComm = await Communication.create({
      lead_id: resolvedLeadId,
      leadId: candidateLeadId || (customerDoc ? customerDoc.customerId : null),
      company: company.trim(),
      contact_person: (contactPerson || contact_person || '').trim(),
      phone: (phone || '').trim(),
      email: (email || '').trim(),
      channel,
      direction,
      status,
      subject: subject.trim(),
      content: content.trim(),
      timestamp: timestamp ? new Date(timestamp) : new Date(),
      logged_by: userId,
      logged_by_name: userName,
      next_followup_scheduled: willScheduleFollowup,
      next_followup_date: followupTargetDate ? new Date(followupTargetDate) : null,
      next_followup_note: followupAgenda.trim(),
      attachments,
      is_active: true,
    });

    // 1. Log to CustomerHistory if customer document is linked
    try {
      if (customerDoc) {
        await CustomerHistory.create({
          customer_id: customerDoc._id,
          customerId: customerDoc.customerId,
          action_type: `Communication: ${channel} (${direction})`,
          title: subject.trim(),
          description: content.trim(),
          entity_type: 'Other',
          entity_id: newComm._id,
          performed_by: userId,
          performed_by_name: userName,
          timestamp: newComm.timestamp,
        });
      }
    } catch (hErr) {
      console.warn('[createCommunication] CustomerHistory note:', hErr.message);
    }

    // 2. Automatically create FollowUp in DB if requested
    try {
      if (willScheduleFollowup && followupTargetDate && customerDoc) {
        await FollowUp.create({
          customer_id: customerDoc._id,
          stage_at_followup: customerDoc.stage || 'lead_inquiry',
          follow_up_type: channel === 'Meeting' ? 'Personal Meeting' : channel === 'Video Call' ? 'Online Meeting' : channel,
          remarks: followupAgenda.trim() || `Follow-up following communication: ${subject.trim()}`,
          outcome: 'Scheduled from Communication Log',
          next_follow_up_date: new Date(followupTargetDate),
          latitude: 0,
          longitude: 0,
          created_by: userId,
        });
      }
    } catch (fErr) {
      console.warn('[createCommunication] Auto FollowUp note:', fErr.message);
    }

    const populatedComm = await Communication.findById(newComm._id)
      .populate('logged_by', 'name email role')
      .populate('lead_id', 'companyName customerId stage contactPerson1 phone')
      .lean();

    const formattedResponse = {
      id: populatedComm._id.toString(),
      _id: populatedComm._id,
      leadId: populatedComm.leadId || populatedComm.lead_id?._id?.toString() || null,
      company: populatedComm.company,
      contactPerson: populatedComm.contact_person,
      phone: populatedComm.phone,
      email: populatedComm.email,
      channel: populatedComm.channel,
      direction: populatedComm.direction,
      status: populatedComm.status,
      subject: populatedComm.subject,
      content: populatedComm.content,
      loggedBy: populatedComm.logged_by_name || populatedComm.logged_by?.name || userName,
      loggedById: populatedComm.logged_by?._id || userId,
      timestamp: new Date(populatedComm.timestamp).toISOString().replace('T', ' ').slice(0, 16),
      nextFollowupScheduled: Boolean(populatedComm.next_followup_scheduled),
      nextFollowupDate: populatedComm.next_followup_date ? new Date(populatedComm.next_followup_date).toISOString().split('T')[0] : null,
      nextFollowupNote: populatedComm.next_followup_note || '',
      attachments: populatedComm.attachments || [],
      createdAt: populatedComm.createdAt,
    };

    return res.status(201).json({
      success: true,
      message: 'Communication log created successfully',
      data: formattedResponse,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an existing communication log
 * @route   PUT /api/crm/communications/:id
 * @access  Private
 */
const updateCommunication = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      company,
      contactPerson,
      phone,
      email,
      channel,
      direction,
      status,
      subject,
      content,
      timestamp,
      nextFollowupScheduled,
      nextFollowupDate,
      nextFollowupNote,
    } = req.body;

    const comm = await Communication.findById(id);
    if (!comm) {
      return res.status(404).json({
        success: false,
        message: 'Communication log not found',
      });
    }

    if (company) comm.company = company.trim();
    if (contactPerson !== undefined) comm.contact_person = contactPerson.trim();
    if (phone !== undefined) comm.phone = phone.trim();
    if (email !== undefined) comm.email = email.trim();
    if (channel) comm.channel = channel;
    if (direction) comm.direction = direction;
    if (status) comm.status = status;
    if (subject) comm.subject = subject.trim();
    if (content) comm.content = content.trim();
    if (timestamp) comm.timestamp = new Date(timestamp);
    if (nextFollowupScheduled !== undefined) comm.next_followup_scheduled = Boolean(nextFollowupScheduled);
    if (nextFollowupDate !== undefined) comm.next_followup_date = nextFollowupDate ? new Date(nextFollowupDate) : null;
    if (nextFollowupNote !== undefined) comm.next_followup_note = nextFollowupNote.trim();

    await comm.save();

    return res.status(200).json({
      success: true,
      message: 'Communication log updated successfully',
      data: comm,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a communication log
 * @route   DELETE /api/crm/communications/:id
 * @access  Private
 */
const deleteCommunication = async (req, res, next) => {
  try {
    const { id } = req.params;
    const comm = await Communication.findById(id);

    if (!comm) {
      return res.status(404).json({
        success: false,
        message: 'Communication log not found',
      });
    }

    await Communication.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'Communication log deleted successfully',
      deletedId: id,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCommunications,
  getCommunicationMetrics,
  getCommunicationById,
  createCommunication,
  updateCommunication,
  deleteCommunication,
};
