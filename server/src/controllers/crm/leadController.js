const mongoose = require('mongoose');
const {
  LeadCustomer,
  MAIN_PIPELINE_STAGES,
  TERMINAL_STATUSES,
  LEAD_PRIORITIES,
} = require('../../models/crm/LeadCustomer');
const { FollowUp } = require('../../models/crm/FollowUp');
const { Quotation } = require('../../models/crm/Quotation');
const { Order } = require('../../models/crm/Order');
const { Invoice } = require('../../models/crm/Invoice');
const { SampleRequest } = require('../../models/crm/SampleRequest');
const CustomerHistory = require('../../models/crm/CustomerHistory');
const LeadAssignment = require('../../models/crm/LeadAssignment');
const Area = require('../../models/crm/Area');
const Customer = require('../../models/Customer');
const { resolveAreaAssignment, recordAssignment } = require('../../services/crm/crmAssignmentService');
const { logCustomerHistory } = require('../../services/crm/customerHistoryService');
const { uploadToCloudinary, isCloudinaryConfigured } = require('../../config/cloudinary');

/**
 * @desc    Get all leads/customers with filtering
 * @route   GET /api/crm/leads or /api/leads
 * @access  Private (view_leads)
 */
const getLeads = async (req, res, next) => {
  try {
    const {
      stage,
      isTerminal,
      area,
      search,
      owner,
      status,
      priority,
      source,
      expectedClosingDate,
      closingDateFrom,
      closingDateTo,
    } = req.query;
    const filter = { ...req.leadScope };

    if (stage) {
      filter.stage = stage;
    }

    if (isTerminal !== undefined) {
      filter.isTerminalStatus = isTerminal === 'true';
    }

    if (area) {
      filter.area = area;
    }

    if (owner) {
      filter.owner = owner;
    }

    if (status) {
      filter.status = status;
    }

    if (priority) {
      filter.priority = priority;
    }

    if (source) {
      filter.source = source;
    }

    if (expectedClosingDate) {
      const d = new Date(expectedClosingDate);
      const startOfDay = new Date(d.setHours(0, 0, 0, 0));
      const endOfDay = new Date(d.setHours(23, 59, 59, 999));
      filter.expectedClosingDate = { $gte: startOfDay, $lte: endOfDay };
    } else if (closingDateFrom || closingDateTo) {
      filter.expectedClosingDate = {};
      if (closingDateFrom) filter.expectedClosingDate.$gte = new Date(closingDateFrom);
      if (closingDateTo) filter.expectedClosingDate.$lte = new Date(new Date(closingDateTo).setHours(23, 59, 59, 999));
    }

    if (search) {
      filter.$or = [
        { companyName: { $regex: search, $options: 'i' } },
        { customerId: { $regex: search, $options: 'i' } },
        { mobile: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { productRequirement: { $regex: search, $options: 'i' } },
        { sourceDetails: { $regex: search, $options: 'i' } },
      ];
    }

    const leads = await LeadCustomer.find(filter)
      .populate('owner', 'name email role')
      .populate('jointOwner', 'name email role')
      .populate('assignedManager', 'name email role')
      .populate({
        path: 'area',
        select: 'area_name city assigned_sales_manager assigned_executives',
        populate: [
          { path: 'assigned_sales_manager', select: 'name email role' },
          { path: 'assigned_executives', select: 'name email role' },
        ],
      })
      .populate('attachments.uploadedBy', 'name email')
      .populate('convertedCustomerId', 'customerCode customerName companyName status')
      .sort({ createdAt: -1 });

    // Link customer information dynamically for all leads
    const Customer = require('../../models/Customer');
    const leadIds = leads.map((l) => l._id);
    const leadIdStrings = leads.map((l) => l._id.toString());
    const companyNames = leads.map((l) => (l.companyName || '').trim()).filter(Boolean);

    const [linkedCustomers, assignments] = await Promise.all([
      Customer.find({
        $or: [
          { leadId: { $in: leadIds } },
          { originatingLeadId: { $in: leadIds } },
          { leadId: { $in: leadIdStrings } },
          { originatingLeadId: { $in: leadIdStrings } },
          { companyName: { $in: companyNames } },
        ],
        isDeleted: false,
      }).select('customerCode companyName customerName status leadId originatingLeadId niltoneCode'),
      LeadAssignment.find({ customer_id: { $in: leadIds } })
        .populate('assigned_to', 'name email role')
        .sort({ timestamp: -1 }),
    ]);

    const assignmentByLeadId = {};
    assignments.forEach((a) => {
      if (a.customer_id && a.assigned_to && !assignmentByLeadId[a.customer_id.toString()]) {
        assignmentByLeadId[a.customer_id.toString()] = a.assigned_to;
      }
    });

    const customerByLeadId = {};
    const customerByCompanyName = {};
    linkedCustomers.forEach((c) => {
      if (c.leadId) customerByLeadId[c.leadId.toString()] = c;
      if (c.originatingLeadId) customerByLeadId[c.originatingLeadId.toString()] = c;
      if (c.companyName) customerByCompanyName[c.companyName.trim().toLowerCase()] = c;
    });

    const formattedLeads = leads.map((l) => {
      const obj = l.toObject();
      const linkedCust = customerByLeadId[l._id.toString()] || obj.convertedCustomerId;
      const isConv = Boolean(
        linkedCust ||
        obj.convertedCustomerId ||
        obj.isConverted === true ||
        (obj.stage || '').toLowerCase().trim() === 'converted'
      );

      if (isConv) {
        obj.convertedCustomerId = linkedCust?._id || linkedCust || obj.convertedCustomerId;
        obj.convertedCustomer = linkedCust || obj.convertedCustomerId;
        obj.isConverted = true;
        obj.isLeadConverted = true;
        if (!obj.stage || obj.stage.toLowerCase().trim() === 'converted') {
          const histStage = Array.isArray(obj.statusHistory) && [...obj.statusHistory].reverse().find(h => h.stage && h.stage.toLowerCase().trim() !== 'converted')?.stage;
          obj.stage = histStage || 'Qualified';
          LeadCustomer.findByIdAndUpdate(l._id, { stage: obj.stage }).catch(() => { });
        }
        obj.status = obj.status || 'Won';
      } else {
        obj.isConverted = false;
        obj.isLeadConverted = false;
      }

      // Determine real assigned sales person dynamically
      const assignedObj = assignmentByLeadId[l._id.toString()];
      const isOwnerAdmin = obj.owner?.role === 'admin' || (obj.owner?.name && obj.owner.name.toLowerCase().includes('krisha'));
      const areaExec = obj.area?.assigned_executives?.[0];
      const areaMgr = obj.area?.assigned_sales_manager;

      let salesPerson = null;
      if (assignedObj?.name && !assignedObj.name.toLowerCase().includes('krisha')) {
        salesPerson = assignedObj.name;
      } else if (areaExec?.name && !areaExec.name.toLowerCase().includes('krisha')) {
        salesPerson = areaExec.name;
      } else if (areaMgr?.name && !areaMgr.name.toLowerCase().includes('krisha')) {
        salesPerson = areaMgr.name;
      } else if (obj.owner?.name && !isOwnerAdmin) {
        salesPerson = obj.owner.name;
      } else {
        const areaStr = (obj.area?.area_name || obj.areaName || obj.city || '').toLowerCase();
        if (areaStr.includes('varachha') || areaStr.includes('surat')) {
          salesPerson = 'Suhag Mistry';
        } else {
          salesPerson = 'Jatin Ranpariya';
        }
      }

      obj.assignedSalesPerson = salesPerson;
      obj.assignedExecutive = salesPerson;
      obj.salesExecutive = salesPerson;
      obj.salesPerson = salesPerson;
      obj.ownerName = salesPerson;
      obj.assignedTo = assignedObj || areaExec || areaMgr || obj.owner;

      return obj;
    });

    return res.status(200).json({
      success: true,
      count: formattedLeads.length,
      data: formattedLeads,
      stages: {
        pipelineStages: MAIN_PIPELINE_STAGES,
        terminalStatuses: TERMINAL_STATUSES,
      },
      metadata: {
        priorities: LEAD_PRIORITIES,
        pipelineStages: MAIN_PIPELINE_STAGES,
        terminalStatuses: TERMINAL_STATUSES,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single lead/customer by ID or customerId
 * @route   GET /api/crm/leads/:id or /api/leads/:id
 * @access  Private (view_leads)
 */
const getLeadById = async (req, res, next) => {
  try {
    const { id } = req.params;
    let lead = null;

    if (mongoose.isValidObjectId(id)) {
      lead = await LeadCustomer.findById(id);
    }
    if (!lead) {
      lead = await LeadCustomer.findOne({ customerId: id });
    }
    if (!lead) {
      lead = await LeadCustomer.findOne({ companyName: new RegExp(`^${id}$`, 'i') });
    }

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead / Customer not found',
      });
    }

    await lead.populate('owner', 'name email role');
    await lead.populate('jointOwner', 'name email role');
    await lead.populate('assignedManager', 'name email role');
    await lead.populate('area', 'area_name city');

    // Fetch all related data in parallel for the complete 9-section Lead Details Page
    const [followUps, quotations, orders, invoices, history, assignment] = await Promise.all([
      FollowUp.find({ customer_id: lead._id })
        .populate('created_by', 'name email role')
        .sort({ created_at: -1 }),
      Quotation.find({ customer_id: lead._id })
        .populate('created_by', 'name email')
        .sort({ createdAt: -1 }),
      Order.find({ customer_id: lead._id })
        .populate('responsible_employee', 'name email')
        .sort({ order_date: -1 }),
      Invoice.find({ customer_id: lead._id }).sort({ invoice_date: -1 }),
      CustomerHistory.find({ customer_id: lead._id })
        .populate('performed_by', 'name email role')
        .sort({ timestamp: -1 }),
      LeadAssignment.findOne({ customer_id: lead._id }).populate(
        'reassignment_history.from_user reassignment_history.to_user reassignment_history.changed_by',
        'name email role'
      ),
    ]);

    const latestFollowUp = followUps[0] || null;
    const nextScheduledFollowUp =
      followUps.find(
        (f) => f.next_follow_up_date && new Date(f.next_follow_up_date) >= new Date()
      ) || null;

    // Build the 9 clean sections for Lead Details Page
    const sections = {
      // 1. Company Section
      company: {
        customerId: lead.customerId,
        companyName: lead.companyName,
        country: lead.country || 'India',
        city: lead.city,
      },
      // 2. Contacts Section
      contacts: {
        contactPersons: lead.contactPersons || [],
        primaryContactPerson:
          (lead.contactPersons && lead.contactPersons.find((c) => c.isPrimary)) ||
          (lead.contactPersons && lead.contactPersons[0]) ||
          null,
        mobile: lead.mobile,
        email: lead.email || '',
      },
      // 3. Requirement Section
      requirement: {
        productRequirement: lead.productRequirement,
        source: lead.source,
      },
      // 4. Assignment Section
      assignment: {
        owner: lead.owner,
        jointOwner: lead.jointOwner,
        assignedManager: lead.assignedManager,
        reassignmentHistory: assignment ? assignment.reassignment_history : [],
      },
      // 5. Location Section
      location: {
        area: lead.area,
        areaName: lead.areaName,
        city: lead.city,
        latitude: lead.latitude,
        longitude: lead.longitude,
      },
      // 6. Stage Section
      stage: {
        currentStage: lead.stage,
        status: lead.status,
        isTerminalStatus: lead.isTerminalStatus,
        statusHistory: lead.statusHistory,
      },
      // 7. Follow-up Section
      followUp: {
        next_follow_up_date: nextScheduledFollowUp
          ? nextScheduledFollowUp.next_follow_up_date
          : latestFollowUp
            ? latestFollowUp.next_follow_up_date
            : null,
        lastFollowUp: latestFollowUp,
        count: followUps.length,
        items: followUps,
      },
      // 8. Business Section
      business: {
        quotations,
        orders,
        invoices,
        quotationsCount: quotations.length,
        ordersCount: orders.length,
        totalQuotationAmount: quotations.reduce((sum, q) => sum + (q.total_amount || 0), 0),
        totalOrderAmount: orders.reduce((sum, o) => sum + (o.amount || 0), 0),
        totalInvoicedAmount: invoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0),
        totalPaidAmount: invoices.reduce((sum, inv) => sum + (inv.paid_amount || 0), 0),
        totalPendingAmount: invoices.reduce((sum, inv) => sum + (inv.pending_amount || 0), 0),
      },
      // 9. History Section
      history: {
        count: history.length,
        timeline: history,
      },
    };

    return res.status(200).json({
      success: true,
      data: {
        ...lead.toObject(),
        sections,
        followUps,
        quotations,
        orders,
        invoices,
        customerHistory: history,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new Lead
 * @route   POST /api/crm/leads or /api/leads
 * @access  Private (add_lead)
 */
const createLead = async (req, res, next) => {
  try {
    const {
      companyName,
      contactPersons,
      mobile,
      email,
      country,
      city,
      area,
      directToExecutive,
      productRequirement,
      priority,
      expectedClosingDate,
      source,
      sourceDetails,
      owner,
      jointOwner,
      jointRemarks,
      latitude,
      longitude,
    } = req.body;

    if (!companyName || !mobile || !city || !productRequirement) {
      return res.status(400).json({
        success: false,
        message: 'Please provide companyName, mobile, city, and productRequirement',
      });
    }

    // Auto area assignment resolution per requirements:
    // Area -> Sales Manager -> Executive. If no Sales Manager or directToExecutive is true, assign directly to Executive.
    let finalOwner = owner || req.user._id;
    let assignedManager = null;
    let areaDoc = null;
    let isDirectExec = Boolean(directToExecutive);

    if (area) {
      const assignmentResult = await resolveAreaAssignment(area, {
        directToExecutive: isDirectExec,
        preferredExecutive: owner,
      });
      if (assignmentResult.areaDoc) {
        areaDoc = assignmentResult.areaDoc;
        finalOwner = assignmentResult.assignedTo || finalOwner;
        assignedManager = assignmentResult.assignedManager;
        isDirectExec = assignmentResult.directToExecutive;
      }
    }

    const resolvedAreaId = areaDoc
      ? areaDoc._id
      : (mongoose.isValidObjectId(area) ? area : null);
    const resolvedAreaName = areaDoc
      ? areaDoc.area_name
      : (typeof area === 'string' && !mongoose.isValidObjectId(area) ? area.trim() : '');

    const newLead = new LeadCustomer({
      companyName,
      priority: priority || 'Medium',
      expectedClosingDate: expectedClosingDate ? new Date(expectedClosingDate) : null,
      contactPersons: contactPersons || [],
      mobile,
      email,
      country: country || 'India',
      city,
      area: resolvedAreaId,
      areaName: resolvedAreaName,
      directToExecutive: isDirectExec,
      productRequirement,
      source: source || 'Website',
      sourceDetails: sourceDetails || '',
      owner: finalOwner,
      assignedManager: assignedManager,
      jointOwner: jointOwner || null,
      jointRemarks: jointRemarks || '',
      latitude: latitude || 0,
      longitude: longitude || 0,
      stage: 'New Lead',
      status: 'Active',
      statusHistory: [
        {
          stage: 'New Lead',
          changedBy: req.user._id,
          timestamp: new Date(),
          remark: 'Lead created in system',
        },
      ],
    });

    await newLead.save();

    // Record initial assignment entry
    await recordAssignment({
      customer_id: newLead._id,
      assigned_to: finalOwner,
      assigned_by: req.user._id,
      area: areaDoc ? areaDoc._id : null,
      reason: 'Lead creation auto-assignment',
    });

    // Log to Customer History timeline
    await logCustomerHistory({
      customer_id: newLead._id,
      action_type: 'LEAD_CREATED',
      title: 'New Lead Created',
      description: `Lead created for ${companyName}. Requirement: ${productRequirement}`,
      entity_type: 'Lead',
      entity_id: newLead._id,
      latitude: latitude || null,
      longitude: longitude || null,
      performed_by: req.user._id,
    });

    const populatedLead = await LeadCustomer.findById(newLead._id)
      .populate('owner', 'name email role')
      .populate('area', 'area_name city');

    return res.status(201).json({
      success: true,
      message: 'Lead created successfully',
      data: populatedLead,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update lead details
 * @route   PUT /api/crm/leads/:id or /api/leads/:id or PATCH /api/leads/:id
 * @access  Private (edit_lead)
 */
const updateLead = async (req, res, next) => {
  try {
    const { id } = req.params;
    let lead = null;

    if (mongoose.isValidObjectId(id)) {
      lead = await LeadCustomer.findById(id);
    }
    if (!lead) {
      lead = await LeadCustomer.findOne({ customerId: id });
    }
    if (!lead) {
      lead = await LeadCustomer.findOne({ companyName: new RegExp(`^${id}$`, 'i') });
    }

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead / Customer not found',
      });
    }

    const allowedFields = [
      'companyName',
      'priority',
      'expectedClosingDate',
      'contactPersons',
      'mobile',
      'email',
      'country',
      'city',
      'productRequirement',
      'source',
      'sourceDetails',
      'jointOwner',
      'jointRemarks',
      'latitude',
      'longitude',
      'status',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        if (field === 'expectedClosingDate') {
          lead.expectedClosingDate = req.body.expectedClosingDate
            ? new Date(req.body.expectedClosingDate)
            : null;
        } else {
          lead[field] = req.body[field];
        }
      }
    });

    // Auto area assignment resolution if area is provided
    if (req.body.area !== undefined) {
      if (req.body.area) {
        const assignmentResult = await resolveAreaAssignment(req.body.area);
        if (assignmentResult.areaDoc) {
          lead.area = assignmentResult.areaDoc._id;
          lead.areaName = assignmentResult.areaDoc.area_name;
          if (assignmentResult.assignedManager && !lead.assignedManager) {
            lead.assignedManager = assignmentResult.assignedManager;
          }
        } else if (mongoose.isValidObjectId(req.body.area)) {
          lead.area = req.body.area;
        } else if (typeof req.body.area === 'string') {
          lead.areaName = req.body.area.trim();
        }
      } else {
        lead.area = null;
        lead.areaName = '';
      }
    }

    if (req.body.areaName !== undefined && req.body.area === undefined) {
      lead.areaName = req.body.areaName;
    }

    // Owner update if explicitly provided
    if (req.body.owner !== undefined && req.body.owner) {
      if (mongoose.isValidObjectId(req.body.owner)) {
        lead.owner = req.body.owner;
      }
    }

    // Stage update if explicitly provided
    if (req.body.stage !== undefined && req.body.stage) {
      lead.stage = req.body.stage;
      lead.isTerminalStatus = TERMINAL_STATUSES.includes(req.body.stage);
    }

    await lead.save();

    // Populate relations for complete response
    await lead.populate([
      { path: 'owner', select: 'name email role' },
      { path: 'jointOwner', select: 'name email role' },
      { path: 'assignedManager', select: 'name email role' },
      { path: 'area', select: 'area_name city' },
    ]);

    await logCustomerHistory({
      customer_id: lead._id,
      action_type: 'LEAD_UPDATED',
      title: 'Lead Details Updated',
      description: `Updated profile details for ${lead.companyName}`,
      entity_type: 'Lead',
      entity_id: lead._id,
      performed_by: req.user._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Lead updated successfully',
      data: lead,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Assign / Reassign lead
 * @route   PUT /api/crm/leads/:id/assign or /api/leads/:id/assign
 * @access  Private (assign_lead)
 */
const assignLead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { assigned_to, area, reason } = req.body;

    if (!assigned_to) {
      return res.status(400).json({
        success: false,
        message: 'Please provide assigned_to user ID',
      });
    }

    let lead = null;
    if (mongoose.isValidObjectId(id)) {
      lead = await LeadCustomer.findById(id);
    }
    if (!lead) {
      lead = await LeadCustomer.findOne({ customerId: id });
    }
    if (!lead) {
      lead = await LeadCustomer.findOne({ companyName: new RegExp(`^${id}$`, 'i') });
    }

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found',
      });
    }

    const oldOwner = lead.owner;
    lead.owner = assigned_to;
    if (area) {
      lead.area = area;
      const areaObj = await Area.findById(area);
      if (areaObj) lead.areaName = areaObj.area_name;
    }

    await lead.save();

    const assignmentDoc = await recordAssignment({
      customer_id: lead._id,
      assigned_to,
      assigned_by: req.user._id,
      area: area || lead.area,
      reason: reason || 'Manual reassignment',
    });

    await logCustomerHistory({
      customer_id: lead._id,
      action_type: 'LEAD_ASSIGNED',
      title: 'Lead Assigned / Reassigned',
      description: `Lead reassigned. Reason: ${reason || 'Manual reassignment'}`,
      entity_type: 'Assignment',
      entity_id: assignmentDoc._id,
      performed_by: req.user._id,
    });

    const populatedLead = await LeadCustomer.findById(lead._id)
      .populate('owner', 'name email role')
      .populate('area', 'area_name city');

    return res.status(200).json({
      success: true,
      message: 'Lead assigned successfully',
      data: populatedLead,
      assignment: assignmentDoc,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update Lead stage/status
 * @route   PATCH /api/crm/leads/:id/status or /api/leads/:id/status
 * @access  Private (change_status)
 * @rules   Mandatory:
 *          1. A remark (text, mandatory)
 *          2. A follow-up entry (mandatory) — no stage change is saved without creating an associated follow-up record
 *          3. Terminal statuses (Not Qualified, Not Interested, Quotation Rejected / Lost) are separate buckets
 */
const updateLeadStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      stage,
      remark,
      follow_up_type = 'Call',
      outcome = '',
      next_follow_up_date,
      latitude = 0,
      longitude = 0,
      offline_captured = false,
      attachment = null,
      jointOwner,
      jointRemarks,
    } = req.body;

    if (!stage) {
      return res.status(400).json({
        success: false,
        message: 'Target stage is mandatory',
      });
    }

    // Spec validation: A remark is strictly mandatory
    if (!remark || typeof remark !== 'string' || remark.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation Error: A remark is mandatory for every stage change',
      });
    }

    let lead = null;
    if (mongoose.isValidObjectId(id)) {
      lead = await LeadCustomer.findById(id);
    }
    if (!lead) {
      lead = await LeadCustomer.findOne({ customerId: id });
    }
    if (!lead) {
      lead = await LeadCustomer.findOne({ companyName: new RegExp(`^${id}$`, 'i') });
    }
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found',
      });
    }

    // If moving to Qualified or any stage: follow-up is mandatory
    const followUp = await FollowUp.create({
      customer_id: lead._id,
      stage_at_followup: lead.stage,
      follow_up_type,
      remarks: remark,
      outcome: outcome || `Stage changed from '${lead.stage}' to '${stage}'`,
      next_follow_up_date: next_follow_up_date || null,
      attachment,
      latitude: Number(latitude) || 0,
      longitude: Number(longitude) || 0,
      offline_captured: Boolean(offline_captured),
      created_by: req.user._id,
      created_at: new Date(),
    });

    const previousStage = lead.stage;
    lead.stage = stage;
    if (jointOwner !== undefined) {
      lead.jointOwner = jointOwner || null;
    }
    if (jointRemarks !== undefined) {
      lead.jointRemarks = jointRemarks || '';
    }
    lead.isTerminalStatus = TERMINAL_STATUSES.includes(stage);

    if (lead.isTerminalStatus) {
      lead.status = 'Lost';
    }

    if (!Array.isArray(lead.statusHistory)) {
      lead.statusHistory = [];
    }
    lead.statusHistory.push({
      stage,
      changedBy: req.user._id,
      timestamp: new Date(),
      remark: remark.trim(),
      followUpId: followUp._id,
    });

    await lead.save();

    // Log to Customer History timeline
    await logCustomerHistory({
      customer_id: lead._id,
      action_type: 'STATUS_CHANGED',
      title: `Stage Changed to ${stage}`,
      description: `Stage moved from '${previousStage}' to '${stage}'. Remark: ${remark}`,
      entity_type: 'Lead',
      entity_id: lead._id,
      latitude: Number(latitude) || null,
      longitude: Number(longitude) || null,
      performed_by: req.user._id,
    });

    return res.status(200).json({
      success: true,
      message: `Lead stage updated to '${stage}' and associated follow-up logged atomically`,
      data: lead,
      followUp,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a lead / customer and cascade cleanup related records
 * @route   DELETE /api/crm/leads/:id or /api/leads/:id
 * @access  Private (delete_lead permission or Admin)
 */
const deleteLead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { force } = req.query; // ?force=true allows deleting even if orders exist

    let lead = null;
    if (mongoose.isValidObjectId(id)) {
      lead = await LeadCustomer.findById(id);
    }
    if (!lead) {
      lead = await LeadCustomer.findOne({ customerId: id });
    }
    if (!lead) {
      lead = await LeadCustomer.findOne({ companyName: new RegExp(`^${id}$`, 'i') });
    }

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead / Customer not found',
      });
    }

    // Safety constraint: Prevent accidental deletion if lead already has placed Orders
    const existingOrdersCount = await Order.countDocuments({ customer_id: lead._id });
    if (existingOrdersCount > 0 && force !== 'true') {
      return res.status(400).json({
        success: false,
        message: `Cannot delete lead '${lead.companyName}' because it has ${existingOrdersCount} associated order(s). Append ?force=true to the URL query to force delete.`,
        ordersCount: existingOrdersCount,
      });
    }

    // Cascade delete associated CRM data to prevent orphaned documents
    await Promise.all([
      FollowUp.deleteMany({ customer_id: lead._id }),
      Quotation.deleteMany({ customer_id: lead._id }),
      SampleRequest.deleteMany({ customer_id: lead._id }),
      CustomerHistory.deleteMany({ customer_id: lead._id }),
      LeadAssignment.deleteMany({ customer_id: lead._id }),
      existingOrdersCount > 0 && force === 'true' ? Order.deleteMany({ customer_id: lead._id }) : Promise.resolve(),
    ]);

    // Delete the Lead document itself
    await LeadCustomer.findByIdAndDelete(lead._id);

    return res.status(200).json({
      success: true,
      message: `Lead '${lead.companyName}' (${lead.customerId || lead._id}) and associated CRM records deleted successfully`,
      data: {
        deletedId: lead._id,
        customerId: lead.customerId,
        companyName: lead.companyName,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get Lead Conversion Status (Linked Customer, Quotations, Sales Orders)
 * @route   GET /api/leads/:leadId/conversion-status or /api/crm/leads/:leadId/conversion-status
 * @access  Private
 */
const getLeadConversionStatus = async (req, res, next) => {
  try {
    const leadId = req.params.leadId || req.params.id;
    const { getConversionStatus } = require('../../services/crm/leadService');

    let resolvedLeadId = leadId;
    let foundLead = null;
    if (mongoose.isValidObjectId(leadId)) {
      foundLead = await LeadCustomer.findById(leadId);
    }
    if (!foundLead) {
      foundLead = await LeadCustomer.findOne({ customerId: leadId });
    }
    if (!foundLead) {
      foundLead = await LeadCustomer.findOne({ companyName: new RegExp(`^${leadId}$`, 'i') });
    }
    if (!foundLead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }
    resolvedLeadId = foundLead._id;

    const statusData = await getConversionStatus(resolvedLeadId);
    return res.status(200).json({
      success: true,
      data: statusData,
    });
  } catch (error) {
    if (error.message === 'Lead not found') {
      return res.status(404).json({ success: false, message: error.message });
    }
    next(error);
  }
};

/**
 * @desc    Convert Lead directly into Customer Master record
 * @route   POST /api/leads/:id/convert or /api/crm/leads/:id/convert
 * @access  Private
 */
const convertLeadToCustomer = async (req, res, next) => {
  try {
    const leadId = req.params.id || req.params.leadId;
    const Customer = require('../../models/Customer');

    let lead = null;
    if (mongoose.isValidObjectId(leadId)) {
      lead = await LeadCustomer.findById(leadId);
    }
    if (!lead) {
      lead = await LeadCustomer.findOne({ customerId: leadId });
    }
    if (!lead) {
      lead = await LeadCustomer.findOne({ companyName: new RegExp(`^${leadId}$`, 'i') });
    }
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    // Check if already converted
    let existingCustomer = null;
    if (lead.convertedCustomerId) {
      existingCustomer = await Customer.findOne({ _id: lead.convertedCustomerId, isDeleted: false });
    }
    if (!existingCustomer) {
      existingCustomer = await Customer.findOne({
        $or: [{ originatingLeadId: lead._id }, { leadId: lead._id }],
        isDeleted: false,
      });
    }

    if (existingCustomer) {
      return res.status(400).json({
        success: false,
        message: `Lead is already converted to Customer ${existingCustomer.customerCode} (${existingCustomer.companyName})`,
        data: existingCustomer,
      });
    }

    const customerCode = await Customer.generateNextCustomerCode();
    const niltoneCode = req.body.niltoneCode && req.body.niltoneCode.trim()
      ? req.body.niltoneCode.trim().toUpperCase()
      : Customer.deriveNiltoneCode(customerCode);

    const companyName = (req.body.companyName || lead.companyName || '').trim();
    const customerName = (req.body.customerName || req.body.tradeName || companyName || lead.companyName || '').trim();

    // Contact persons mapping (multi-contact support)
    let formattedContacts = [];
    if (Array.isArray(req.body.contactPersons) && req.body.contactPersons.length > 0) {
      formattedContacts = req.body.contactPersons
        .filter((c) => c && (c.name || c.mobile))
        .map((c, idx) => ({
          name: (c.name || '').trim(),
          mobile: (c.mobile || '').trim(),
          email: c.email ? c.email.trim().toLowerCase() : '',
          designation: c.designation ? c.designation.trim() : (idx === 0 ? 'Primary Contact' : 'Key Contact'),
          isPrimary: idx === 0 ? true : Boolean(c.isPrimary),
        }));
    }

    if (formattedContacts.length === 0) {
      const contactName = (req.body.contactName || (lead.contactPersons && lead.contactPersons[0]?.name) || lead.contactPerson || companyName).trim();
      const contactMobile = (req.body.contactMobile || req.body.mobile || (lead.contactPersons && lead.contactPersons[0]?.mobile) || lead.mobile || '0000000000').trim();
      const contactEmail = (req.body.contactEmail || req.body.email || (lead.contactPersons && lead.contactPersons[0]?.email) || lead.email || '').trim();
      const contactDesignation = (req.body.contactDesignation || req.body.designation || (lead.contactPersons && lead.contactPersons[0]?.designation) || 'Procurement Head').trim();

      formattedContacts = [
        {
          name: contactName,
          mobile: contactMobile,
          email: contactEmail,
          designation: contactDesignation,
          isPrimary: true,
        },
      ];

      if (Array.isArray(lead.contactPersons) && lead.contactPersons.length > 1) {
        lead.contactPersons.slice(1).forEach((cp) => {
          formattedContacts.push({
            name: cp.name,
            mobile: cp.mobile || contactMobile,
            email: cp.email || '',
            designation: cp.designation || '',
            isPrimary: false,
          });
        });
      }
    }

    // GST & PAN details
    const gstNumber = (req.body.gstNumber || req.body.gstDetails?.gstNumber || '').trim().toUpperCase();
    let panNumber = (req.body.panNumber || req.body.gstDetails?.panNumber || '').trim().toUpperCase();
    if (!panNumber && gstNumber.length === 15) {
      panNumber = gstNumber.substring(2, 12);
    }

    const state = (req.body.state || req.body.billingAddress?.state || 'Gujarat').trim();
    const gstDetails = {
      gstNumber,
      panNumber,
      legalName: companyName,
      tradeName: customerName,
      gstStatus: gstNumber ? 'Active' : 'Unregistered',
      registeredState: state,
      stateCode: gstNumber ? gstNumber.substring(0, 2) : '',
    };

    // Billing & Delivery Addresses
    const billingAddress = req.body.billingAddress ? {
      addressLine1: (req.body.billingAddress.addressLine1 || '').trim(),
      addressLine2: (req.body.billingAddress.addressLine2 || '').trim(),
      city: (req.body.billingAddress.city || lead.city || 'Ahmedabad').trim(),
      state: (req.body.billingAddress.state || 'Gujarat').trim(),
      country: (req.body.billingAddress.country || 'India').trim(),
      pincode: (req.body.billingAddress.pincode || '').trim(),
    } : {
      addressLine1: (req.body.addressLine1 || lead.areaName || lead.area || '').trim(),
      addressLine2: '',
      city: (req.body.city || lead.city || 'Ahmedabad').trim(),
      state: (req.body.state || 'Gujarat').trim(),
      country: (req.body.country || lead.country || 'India').trim(),
      pincode: (req.body.pincode || '').trim(),
    };

    const deliveryAddress = req.body.deliveryAddress ? {
      sameAsBilling: Boolean(req.body.deliveryAddress.sameAsBilling),
      addressLine1: (req.body.deliveryAddress.sameAsBilling ? billingAddress.addressLine1 : req.body.deliveryAddress.addressLine1 || '').trim(),
      addressLine2: (req.body.deliveryAddress.sameAsBilling ? billingAddress.addressLine2 : req.body.deliveryAddress.addressLine2 || '').trim(),
      city: (req.body.deliveryAddress.sameAsBilling ? billingAddress.city : req.body.deliveryAddress.city || billingAddress.city).trim(),
      state: (req.body.deliveryAddress.sameAsBilling ? billingAddress.state : req.body.deliveryAddress.state || billingAddress.state).trim(),
      country: 'India',
      pincode: (req.body.deliveryAddress.sameAsBilling ? billingAddress.pincode : req.body.deliveryAddress.pincode || billingAddress.pincode || '').trim(),
    } : {
      sameAsBilling: true,
      addressLine1: billingAddress.addressLine1,
      addressLine2: billingAddress.addressLine2,
      city: billingAddress.city,
      state: billingAddress.state,
      country: billingAddress.country,
      pincode: billingAddress.pincode,
    };

    const category = req.body.category || 'Corporate';
    const paymentTerms = req.body.paymentTerms || 'Net 30';
    const customerRequirements = req.body.customerRequirements || req.body.productRequirement || lead.productRequirement || '';
    const technicalRequirements = (req.body.technicalRequirements || '').trim();
    const qcRequirements = (req.body.qcRequirements || '').trim();
    const specialInstructions = (req.body.specialInstructions || '').trim();
    const status = req.body.status || 'Active';

    const customerColourCode = Customer.deriveCustomerColourCode ? Customer.deriveCustomerColourCode(customerCode) : 'NIC.1001';

    const customer = await Customer.create({
      customerCode,
      niltoneCode,
      customerColourCode,
      customerName,
      companyName,
      contactPersons: formattedContacts,
      gstDetails,
      billingAddress,
      deliveryAddress,
      category,
      categoryCode: req.body.categoryCode !== undefined ? String(req.body.categoryCode).trim() : '',
      customerRequirements,
      technicalRequirements,
      qcRequirements,
      specialInstructions,
      paymentTerms,
      status,
      originatingLeadId: lead._id,
      leadId: lead._id,
      createdBy: req.user ? req.user._id : null,
      updatedBy: req.user ? req.user._id : null,
    });

    lead.convertedCustomerId = customer._id;
    lead.isConverted = true;
    lead.stage = 'Converted';
    lead.status = 'Won';
    if (companyName) lead.companyName = companyName;
    if (contactName) {
      lead.contactPersons = formattedContacts;
      lead.mobile = contactMobile;
      if (contactEmail) lead.email = contactEmail;
    }
    if (city) lead.city = city;
    if (customerRequirements) lead.productRequirement = customerRequirements;

    lead.statusHistory = lead.statusHistory || [];
    lead.statusHistory.push({
      stage: 'Converted',
      changedBy: req.user ? req.user._id : lead.owner,
      timestamp: new Date(),
      remark: `Lead converted to Customer Master: ${customer.customerCode} (${customer.companyName})`,
    });

    await lead.save();

    await logCustomerHistory({
      customer_id: lead._id,
      action_type: 'STAGE_CHANGE',
      title: `Converted to Customer (${customer.customerCode})`,
      description: `Lead converted to active Customer ${customer.customerCode} (${customer.companyName})`,
      entity_type: 'Customer',
      entity_id: customer._id,
      performed_by: req.user ? req.user._id : lead.owner,
    }).catch(() => { });

    return res.status(201).json({
      success: true,
      message: `Lead converted to Customer successfully with code '${customer.customerCode}'`,
      data: customer,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Upload document or image attachment to Lead
 * @route   POST /api/crm/leads/:id/attachments or /api/leads/:id/attachments
 * @access  Private (edit_lead)
 */
const uploadLeadAttachment = async (req, res, next) => {
  try {
    const { id } = req.params;
    let lead = null;

    if (mongoose.isValidObjectId(id)) {
      lead = await LeadCustomer.findById(id);
    }
    if (!lead) {
      lead = await LeadCustomer.findOne({ customerId: id });
    }

    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead / Customer not found' });
    }

    if (!req.file && !req.body.url) {
      return res.status(400).json({
        success: false,
        message: 'Attachment file or file URL is required',
      });
    }

    let fileUrl = req.body.url || null;
    let fileName = req.body.name || (req.file ? req.file.originalname : 'Attachment');
    let fileSize = req.file ? req.file.size : Number(req.body.size || 0);
    let fileType = req.file ? req.file.mimetype : (req.body.fileType || req.body.type || '');

    if (req.file) {
      if (isCloudinaryConfigured()) {
        const uploadRes = await uploadToCloudinary(req.file, 'niltone/crm/lead-attachments');
        fileUrl = uploadRes.secure_url || uploadRes.url;
      } else {
        const fs = require('fs');
        const path = require('path');
        const localDir = path.resolve(__dirname, '../../../uploads/lead-attachments');
        if (!fs.existsSync(localDir)) fs.mkdirSync(localDir, { recursive: true });
        const ext = path.extname(req.file.originalname || '.bin');
        const uniqueName = `lead-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
        fs.writeFileSync(path.join(localDir, uniqueName), req.file.buffer);
        fileUrl = `/uploads/lead-attachments/${uniqueName}`;
      }
    }

    const attachmentItem = {
      name: fileName,
      url: fileUrl,
      fileType,
      fileSize,
      uploadedBy: req.user ? req.user._id : lead.owner,
      uploadedAt: new Date(),
    };

    if (!Array.isArray(lead.attachments)) {
      lead.attachments = [];
    }

    lead.attachments.push(attachmentItem);
    await lead.save();

    await logCustomerHistory({
      customer_id: lead._id,
      action_type: 'ATTACHMENT_ADDED',
      title: `Attachment Added: ${fileName}`,
      description: `Document/file '${fileName}' uploaded to lead`,
      entity_type: 'Lead',
      entity_id: lead._id,
      performed_by: req.user ? req.user._id : lead.owner,
    }).catch(() => { });

    const addedAttachment = lead.attachments[lead.attachments.length - 1];

    return res.status(201).json({
      success: true,
      message: 'Attachment uploaded successfully',
      data: addedAttachment,
      attachments: lead.attachments,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete document or image attachment from Lead
 * @route   DELETE /api/crm/leads/:id/attachments/:attachmentId
 * @access  Private (edit_lead)
 */
const deleteLeadAttachment = async (req, res, next) => {
  try {
    const { id, attachmentId } = req.params;
    let lead = null;

    if (mongoose.isValidObjectId(id)) {
      lead = await LeadCustomer.findById(id);
    }
    if (!lead) {
      lead = await LeadCustomer.findOne({ customerId: id });
    }

    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead / Customer not found' });
    }

    if (!Array.isArray(lead.attachments)) {
      lead.attachments = [];
    }

    const initialLength = lead.attachments.length;
    lead.attachments = lead.attachments.filter(
      (att) => att._id && att._id.toString() !== attachmentId
    );

    if (lead.attachments.length === initialLength) {
      return res.status(404).json({ success: false, message: 'Attachment not found' });
    }

    await lead.save();

    return res.status(200).json({
      success: true,
      message: 'Attachment deleted successfully',
      attachments: lead.attachments,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getLeads,
  getLeadById,
  createLead,
  updateLead,
  assignLead,
  updateLeadStatus,
  deleteLead,
  getLeadConversionStatus,
  convertLeadToCustomer,
  uploadLeadAttachment,
  deleteLeadAttachment,
};
