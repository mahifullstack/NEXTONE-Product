const mongoose = require('mongoose');
const { SampleRequest, SAMPLE_STATUSES } = require('../../models/crm/SampleRequest');
const { LeadCustomer } = require('../../models/crm/LeadCustomer');
const { logCustomerHistory } = require('../../services/crm/customerHistoryService');

/**
 * @desc    Create a new Sample Request
 * @route   POST /api/crm/samples or /api/samples
 * @access  Private
 */
const createSample = async (req, res, next) => {
  try {
    const {
      customer_id,
      lead_id,
      customerId,
      customerName,
      customer,
      companyName,
      contactPerson,
      mobile,
      items,
      linked_quotation_id,
      dispatch_details,
      notes,
    } = req.body;

    const targetCustomerId = customer_id || lead_id || customerId;

    if (!targetCustomerId) {
      return res.status(400).json({
        success: false,
        message: 'Customer / Lead ID is required',
      });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one sample item is required',
      });
    }

    let resolvedCustomer = null;
    let resolvedCompanyName = companyName || customerName || (typeof customer === 'string' ? customer : '') || '';
    let resolvedMobile = mobile || '';
    let resolvedContactPerson = contactPerson || '';

    if (mongoose.Types.ObjectId.isValid(targetCustomerId)) {
      resolvedCustomer = await LeadCustomer.findById(targetCustomerId);
    }
    if (!resolvedCustomer) {
      resolvedCustomer = await LeadCustomer.findOne({
        $or: [
          { customerId: targetCustomerId },
          { companyName: targetCustomerId },
          ...(resolvedCompanyName ? [{ companyName: resolvedCompanyName }] : [])
        ]
      });
    }

    if (resolvedCustomer) {
      resolvedCompanyName = resolvedCustomer.companyName || resolvedCompanyName;
      resolvedMobile = resolvedCustomer.mobile || resolvedMobile;
      if (Array.isArray(resolvedCustomer.contactPersons) && resolvedCustomer.contactPersons.length > 0) {
        const primary = resolvedCustomer.contactPersons.find(c => c.isPrimary) || resolvedCustomer.contactPersons[0];
        resolvedContactPerson = primary?.name || resolvedContactPerson;
      }
    } else if (mongoose.Types.ObjectId.isValid(targetCustomerId)) {
      try {
        const Customer = mongoose.models.Customer || require('../../models/Customer');
        const c = await Customer.findById(targetCustomerId);
        if (c) {
          resolvedCompanyName = c.companyName || c.displayName || resolvedCompanyName;
          resolvedMobile = c.phone || c.mobile || resolvedMobile;
          resolvedContactPerson = c.contactPerson || resolvedContactPerson;
        }
      } catch { }
    }

    const sample = new SampleRequest({
      customer_id: resolvedCustomer?._id || (mongoose.Types.ObjectId.isValid(targetCustomerId) ? targetCustomerId : new mongoose.Types.ObjectId()),
      customer_name: resolvedCompanyName,
      company_name: resolvedCompanyName,
      contact_person: resolvedContactPerson,
      mobile: resolvedMobile,
      items,
      linked_quotation_id: linked_quotation_id || null, // Nullable per spec: sample & quotation in either order
      dispatch_details: dispatch_details || {},
      notes: notes || '',
      created_by: req.user ? req.user._id : '6a9e5d7af8bc3b84f42b05b0',
    });

    try {
      await sample.save();
    } catch (saveErr) {
      if (saveErr.code === 11000 || (saveErr.message && saveErr.message.includes('duplicate'))) {
        const timestamp = Date.now().toString().slice(-6);
        const random = Math.floor(1000 + Math.random() * 9000);
        sample.sample_no = `SMP-${timestamp}-${random}`;
        await sample.save();
      } else {
        throw saveErr;
      }
    }

    // If customer is in New Lead or Qualified, advance stage to Sample
    if (resolvedCustomer && (resolvedCustomer.stage === 'New Lead' || resolvedCustomer.stage === 'Qualified')) {
      try {
        resolvedCustomer.stage = 'Sample';
        if (!Array.isArray(resolvedCustomer.statusHistory)) {
          resolvedCustomer.statusHistory = [];
        }
        resolvedCustomer.statusHistory.push({
          stage: 'Sample',
          changedBy: req.user ? req.user._id : '6a9e5d7af8bc3b84f42b05b0',
          timestamp: new Date(),
          remark: `Sample request ${sample.sample_no} created`,
        });
        await resolvedCustomer.save();
      } catch (custErr) {
        console.warn('sample customer statusHistory warning:', custErr?.message);
      }
    }

    try {
      await logCustomerHistory({
        customer_id: sample.customer_id,
        action_type: 'SAMPLE_REQUESTED',
        title: `Sample Request Created (${sample.sample_no})`,
        description: `Sample requested for ${items.length} products. Status: Requested. Customer: ${resolvedCompanyName}`,
        entity_type: 'Sample',
        entity_id: sample._id,
        performed_by: req.user ? req.user._id : null,
      });
    } catch (histErr) {
      console.warn('Could not log sample request history:', histErr);
    }

    return res.status(201).json({
      success: true,
      message: 'Sample request created successfully',
      data: {
        ...sample.toObject(),
        id: sample._id,
        customer: resolvedCompanyName,
        customerName: resolvedCompanyName,
        companyName: resolvedCompanyName,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all samples
 * @route   GET /api/crm/samples or /api/samples
 */
const getSamples = async (req, res, next) => {
  try {
    const { customer_id, lead_id, status } = req.query;
    const filter = {};

    const targetId = customer_id || lead_id;
    if (targetId) filter.customer_id = targetId;
    if (status) filter.status = status;

    const samples = await SampleRequest.find(filter)
      .populate('customer_id', 'companyName company name mobile customerId stage contactPersons')
      .populate('linked_quotation_id', 'quotation_no version total_amount status')
      .populate('created_by', 'name email role')
      .sort({ createdAt: -1 })
      .lean();

    const formattedSamples = samples.map(sample => {
      const populatedCust = sample.customer_id;
      const compName =
        sample.company_name ||
        sample.customer_name ||
        (populatedCust && typeof populatedCust === 'object'
          ? (populatedCust.companyName || populatedCust.company || populatedCust.name)
          : '') ||
        '';

      const contactName =
        sample.contact_person ||
        (populatedCust && Array.isArray(populatedCust.contactPersons) && populatedCust.contactPersons.length > 0
          ? (populatedCust.contactPersons.find(c => c.isPrimary)?.name || populatedCust.contactPersons[0]?.name)
          : '') ||
        '';

      const mob = sample.mobile || (populatedCust && typeof populatedCust === 'object' ? populatedCust.mobile : '') || '';

      return {
        ...sample,
        id: sample._id,
        customer: compName || 'Customer Account',
        customerName: compName || 'Customer Account',
        companyName: compName || 'Customer Account',
        company: compName || 'Customer Account',
        customerId: populatedCust?._id || sample.customer_id,
        contactPerson: contactName,
        mobile: mob,
      };
    });

    return res.status(200).json({
      success: true,
      count: formattedSamples.length,
      data: formattedSamples,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single sample by ID
 * @route   GET /api/crm/samples/:id or /api/samples/:id
 */
const getSampleById = async (req, res, next) => {
  try {
    const id = req.params.id;
    let sample = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      sample = await SampleRequest.findById(id)
        .populate('customer_id', 'companyName company name mobile customerId stage contactPersons')
        .populate('linked_quotation_id', 'quotation_no version total_amount status')
        .populate('created_by', 'name email role')
        .lean();
    }
    if (!sample) {
      sample = await SampleRequest.findOne({ sample_no: id })
        .populate('customer_id', 'companyName company name mobile customerId stage contactPersons')
        .populate('linked_quotation_id', 'quotation_no version total_amount status')
        .populate('created_by', 'name email role')
        .lean();
    }

    if (!sample) {
      return res.status(404).json({
        success: false,
        message: 'Sample not found',
      });
    }

    const populatedCust = sample.customer_id;
    const compName =
      sample.company_name ||
      sample.customer_name ||
      (populatedCust && typeof populatedCust === 'object'
        ? (populatedCust.companyName || populatedCust.company || populatedCust.name)
        : '') ||
      '';

    const formatted = {
      ...sample,
      id: sample._id,
      customer: compName || 'Customer Account',
      customerName: compName || 'Customer Account',
      companyName: compName || 'Customer Account',
      company: compName || 'Customer Account',
    };

    return res.status(200).json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update sample status (Requested -> Dispatched -> Delivered -> Done / Rejected)
 * @route   PATCH or PUT /api/crm/samples/:id/status or /api/samples/:id
 * @access  Private
 */
const updateSampleStatus = async (req, res, next) => {
  try {
    const { status, dispatch_details, feedback, remarks, notes } = req.body;
    const id = req.params.id;

    let sample = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      sample = await SampleRequest.findById(id);
    }
    if (!sample) {
      sample = await SampleRequest.findOne({ sample_no: id });
    }

    if (!sample) {
      return res.status(404).json({
        success: false,
        message: 'Sample not found',
      });
    }

    let targetStatus = status;
    if (typeof status === 'string') {
      const lower = status.toLowerCase().trim();
      if (lower === 'done') targetStatus = 'Done';
      else if (lower === 'approved') targetStatus = 'Done';
      else if (lower === 'dispatched' || lower === 'shipped') targetStatus = 'Dispatched';
      else if (lower === 'requested' || lower === 'pending') targetStatus = 'Requested';
      else if (lower === 'delivered' || lower === 'received') targetStatus = 'Delivered';
      else if (lower === 'rejected' || lower === 'fail' || lower === 'failed') targetStatus = 'Rejected';
    }

    if (targetStatus && !SAMPLE_STATUSES.includes(targetStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${SAMPLE_STATUSES.join(', ')}`,
      });
    }

    if (targetStatus) sample.status = targetStatus;
    if (dispatch_details) {
      sample.dispatch_details = {
        ...sample.dispatch_details,
        ...dispatch_details,
        dispatched_at: dispatch_details.dispatched_at || new Date()
      };
    }
    if (req.body.courier_name || req.body.tracking_no) {
      sample.dispatch_details = {
        ...sample.dispatch_details,
        courier_name: req.body.courier_name || sample.dispatch_details?.courier_name,
        tracking_no: req.body.tracking_no || sample.dispatch_details?.tracking_no,
        dispatched_at: req.body.dispatched_at || new Date()
      };
    }
    const effectiveFeedback = feedback !== undefined ? feedback : (remarks !== undefined ? remarks : notes);
    if (effectiveFeedback !== undefined) sample.feedback = effectiveFeedback;

    if (targetStatus === 'Done' || targetStatus === 'Approved') {
      sample.completed_at = new Date();
    }

    await sample.save();

    await logCustomerHistory({
      customer_id: sample.customer_id,
      action_type: 'SAMPLE_STATUS_UPDATED',
      title: `Sample Status Updated (${sample.sample_no} -> ${targetStatus})`,
      description: `Sample status updated to ${targetStatus}. ${effectiveFeedback ? `Feedback: ${effectiveFeedback}` : ''}`,
      entity_type: 'Sample',
      entity_id: sample._id,
      performed_by: req.user ? req.user._id : null,
    });

    return res.status(200).json({
      success: true,
      message: `Sample status updated to ${sample.status}`,
      data: sample,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Direct update sample request details (items, notes, linked quotation, dispatch details)
 * @route   PUT /api/crm/samples/:id or /api/samples/:id
 * @access  Private
 */
const updateSample = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      items,
      notes,
      linked_quotation_id,
      dispatch_details,
      feedback,
      status,
      customer,
      customerName,
      companyName,
      customerId,
      customer_id,
    } = req.body;

    let sample = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      sample = await SampleRequest.findById(id);
    }
    if (!sample) {
      sample = await SampleRequest.findOne({ sample_no: id });
    }
    if (!sample) {
      sample = await SampleRequest.findOne({ _id: id });
    }

    if (!sample) {
      return res.status(404).json({
        success: false,
        message: 'Sample request not found',
      });
    }

    if (items && Array.isArray(items) && items.length > 0) {
      sample.items = items;
    }
    if (notes !== undefined) sample.notes = notes;
    if (linked_quotation_id !== undefined) sample.linked_quotation_id = linked_quotation_id || null;
    if (dispatch_details) sample.dispatch_details = { ...sample.dispatch_details, ...dispatch_details };
    if (feedback !== undefined) sample.feedback = feedback;

    const newCustName = companyName || customerName || (typeof customer === 'string' ? customer : '');
    if (newCustName) {
      sample.customer_name = newCustName;
      sample.company_name = newCustName;
    }

    const newCustId = customer_id || customerId;
    if (newCustId && mongoose.Types.ObjectId.isValid(newCustId)) {
      sample.customer_id = newCustId;
    }

    if (status) {
      let targetStatus = status;
      if (typeof status === 'string') {
        const lower = status.toLowerCase().trim();
        if (lower === 'done' || lower === 'approved') targetStatus = 'Done';
        else if (lower === 'dispatched' || lower === 'shipped') targetStatus = 'Dispatched';
        else if (lower === 'requested' || lower === 'pending') targetStatus = 'Requested';
        else if (lower === 'delivered' || lower === 'received') targetStatus = 'Delivered';
        else if (lower === 'rejected' || lower === 'fail' || lower === 'failed') targetStatus = 'Rejected';
      }

      if (!SAMPLE_STATUSES.includes(targetStatus)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status. Must be one of: ${SAMPLE_STATUSES.join(', ')}`,
        });
      }
      sample.status = targetStatus;
      if (targetStatus === 'Done' || targetStatus === 'Approved') {
        sample.completed_at = new Date();
      }
    }

    await sample.save();

    try {
      if (sample.customer_id) {
        await logCustomerHistory({
          customer_id: sample.customer_id,
          action_type: 'SAMPLE_UPDATED',
          title: `Sample Updated (${sample.sample_no})`,
          description: `Sample request details updated. Items: ${sample.items.length}, Status: ${sample.status}`,
          entity_type: 'Sample',
          entity_id: sample._id,
          performed_by: req.user ? req.user._id : null,
        });
      }
    } catch (histErr) {
      console.warn('Could not log sample update history:', histErr);
    }

    return res.status(200).json({
      success: true,
      message: `Sample '${sample.sample_no}' updated successfully`,
      data: sample,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a sample request
 * @route   DELETE /api/crm/samples/:id or /api/samples/:id
 * @access  Private
 */
const deleteSample = async (req, res, next) => {
  try {
    const { id } = req.params;

    let sample = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      sample = await SampleRequest.findById(id);
    }
    if (!sample) {
      sample = await SampleRequest.findOne({ sample_no: id });
    }
    if (!sample) {
      sample = await SampleRequest.findOne({ _id: id });
    }

    if (!sample) {
      return res.status(404).json({
        success: false,
        message: 'Sample request not found',
      });
    }

    await SampleRequest.findByIdAndDelete(sample._id);

    try {
      if (sample.customer_id) {
        await logCustomerHistory({
          customer_id: sample.customer_id,
          action_type: 'SAMPLE_DELETED',
          title: `Sample Deleted (${sample.sample_no})`,
          description: `Sample request ${sample.sample_no} was deleted.`,
          entity_type: 'Sample',
          entity_id: sample._id,
          performed_by: req.user ? req.user._id : null,
        });
      }
    } catch (histErr) {
      console.warn('Could not log sample delete history:', histErr);
    }

    return res.status(200).json({
      success: true,
      message: `Sample request '${sample.sample_no}' deleted successfully`,
      data: {
        deletedId: sample._id,
        sample_no: sample.sample_no,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createSample,
  getSamples,
  getSampleById,
  updateSample,
  updateSampleStatus,
  deleteSample,
};
