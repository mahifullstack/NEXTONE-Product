const mongoose = require('mongoose');
const QualityCall = require('../../models/crm/QualityCall');
const { Complaint, COMPLAINT_STATUSES } = require('../../models/crm/Complaint');
const { Ticket, TICKET_STATUSES } = require('../../models/crm/Ticket');
const { Order } = require('../../models/crm/Order');
const { LeadCustomer } = require('../../models/crm/LeadCustomer');
const { logCustomerHistory } = require('../../services/crm/customerHistoryService');

/**
 * @desc    Record Post-Dispatch Quality & Quantity Confirmation Call
 * @route   POST /api/crm/quality-calls or /api/quality-calls
 * @access  Private
 */
const recordQualityCall = async (req, res, next) => {
  try {
    const {
      order_id,
      orderId,
      quality_ok,
      qualityOk,
      quantity_ok,
      quantityOk,
      feedback_remarks,
      feedback,
      issueTitle,
      issueDescription,
      customerName,
      customer,
    } = req.body;

    const rawOrderId = order_id || orderId;
    const finalQualityOk = quality_ok !== undefined ? quality_ok : (qualityOk !== undefined ? qualityOk : true);
    const finalQuantityOk = quantity_ok !== undefined ? quantity_ok : (quantityOk !== undefined ? quantityOk : true);
    const remarks = feedback_remarks || feedback || '';

    let order = null;
    if (rawOrderId) {
      if (mongoose.isValidObjectId(rawOrderId)) {
        order = await Order.findById(rawOrderId);
      }
      if (!order) {
        order = await Order.findOne({
          $or: [{ order_id: rawOrderId }, { orderNumber: rawOrderId }]
        });
      }
    }

    // Lookup customer
    let customerDoc = null;
    if (order?.customer_id) {
      customerDoc = await LeadCustomer.findById(order.customer_id);
    } else if (customer || customerName) {
      customerDoc = await LeadCustomer.findOne({
        $or: [
          { companyName: new RegExp(`^${(customer || customerName).trim()}$`, 'i') },
          { customerId: customer || customerName }
        ]
      });
    }

    const isHappyCall = Boolean(finalQualityOk) && Boolean(finalQuantityOk);
    const result = isHappyCall ? 'Happy Call' : 'Rejected';

    let complaintDoc = null;
    let ticketDoc = null;

    if (!isHappyCall) {
      // Issue reported -> Auto-create Complaint -> Raise Ticket per Section 8
      complaintDoc = new Complaint({
        order_id: order ? order._id : null,
        customer_id: customerDoc ? customerDoc._id : (order?.customer_id || null),
        issue: issueTitle || `Post-Dispatch Quality/Quantity Issue: ${remarks || 'Material check failed'}`,
        description: issueDescription || `Quality OK: ${finalQualityOk}, Quantity OK: ${finalQuantityOk}. Feedback: ${remarks || 'None'}`,
        priority: 'High',
        assigned_to: order?.responsible_employee || req.user?._id,
        raised_date: new Date(),
        status: 'Open',
        resolution_type: 'Ticket-Raised',
        created_by: req.user?._id,
      });
      await complaintDoc.save();

      ticketDoc = new Ticket({
        complaint_id: complaintDoc._id,
        order_id: order ? order._id : null,
        customer_id: customerDoc ? customerDoc._id : (order?.customer_id || null),
        title: complaintDoc.issue,
        description: complaintDoc.description,
        priority: 'High',
        assigned_to: order?.responsible_employee || req.user?._id,
        raised_on: new Date(),
        status: 'Open',
        closure_type: 'Pending',
        multiple_log_entries: [
          {
            user: req.user?._id,
            user_name: req.user?.name || 'Staff',
            note: `Ticket auto-raised from Post-Dispatch Quality Check rejection. Issue: ${complaintDoc.issue}`,
            timestamp: new Date(),
          },
        ],
        sub_tasks: [],
        created_by: req.user?._id,
      });
      await ticketDoc.save();

      // Advance customer stage to Customer Service
      if (customerDoc) {
        customerDoc.stage = 'Customer Service';
        if (customerDoc.statusHistory) {
          customerDoc.statusHistory.push({
            stage: 'Customer Service',
            changedBy: req.user?._id,
            timestamp: new Date(),
            remark: `Complaint ${complaintDoc.complaint_id} & Ticket ${ticketDoc.ticket_id} raised post-dispatch`,
          });
        }
        await customerDoc.save().catch(() => {});
      }
    }

    if (isHappyCall && customerDoc) {
      customerDoc.stage = 'Converted';
      customerDoc.status = 'Won';
      customerDoc.isConverted = true;
      if (customerDoc.statusHistory) {
        customerDoc.statusHistory.push({
          stage: 'Converted',
          changedBy: req.user?._id,
          timestamp: new Date(),
          remark: `Deal closed won via Post-Dispatch Happy Call confirmation. ${remarks ? 'Customer Feedback: ' + remarks : 'Customer confirmed quality & quantity.'}`,
        });
      }
      await customerDoc.save().catch(() => {});
    }

    const qualityCall = new QualityCall({
      order_id: order ? order._id : (mongoose.isValidObjectId(rawOrderId) ? rawOrderId : undefined),
      customer_id: customerDoc ? customerDoc._id : (order?.customer_id || undefined),
      call_date: new Date(),
      quality_ok: Boolean(finalQualityOk),
      quantity_ok: Boolean(finalQuantityOk),
      feedback_remarks: remarks,
      result,
      linked_complaint_id: complaintDoc ? complaintDoc._id : null,
      logged_by: req.user?._id,
    });
    await qualityCall.save();

    if (customerDoc || order?.customer_id) {
      await logCustomerHistory({
        customer_id: customerDoc?._id || order?.customer_id,
        order_id: order?._id,
        action_type: isHappyCall ? 'DEAL_CLOSED_WON' : 'QUALITY_CALL_LOGGED',
        title: isHappyCall ? `Deal Closed Won - Happy Call Verified` : `Post-Dispatch Quality Call (${result})`,
        description: `Quality: ${finalQualityOk ? 'OK' : 'Issue'}, Quantity: ${finalQuantityOk ? 'OK' : 'Issue'}. Remarks: ${remarks || 'None'}`,
        entity_type: 'QualityCall',
        entity_id: qualityCall._id,
        performed_by: req.user?._id,
      }).catch(() => {});
    }

    return res.status(201).json({
      success: true,
      message: `Quality call recorded successfully. Outcome: ${result}`,
      data: qualityCall,
      complaint: complaintDoc,
      ticket: ticketDoc,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a Complaint / Service Request directly
 * @route   POST /api/crm/complaints or /api/complaints or /api/service
 * @access  Private
 */
const createComplaint = async (req, res, next) => {
  try {
    const {
      order_id,
      customer_id,
      issue,
      description,
      priority = 'Medium',
      assigned_to,
      expected_resolution_date,
    } = req.body;

    if (!order_id || !issue || !description) {
      return res.status(400).json({
        success: false,
        message: 'Order ID, issue title, and description are required',
      });
    }

    const order = await Order.findById(order_id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const complaint = new Complaint({
      order_id: order._id,
      customer_id: customer_id || order.customer_id,
      issue,
      description,
      priority,
      assigned_to: assigned_to || order.responsible_employee || req.user._id,
      raised_date: new Date(),
      expected_resolution_date: expected_resolution_date || null,
      status: 'Open',
      resolution_type: 'Ticket-Raised',
      created_by: req.user._id,
    });

    await complaint.save();

    // Auto-create linked ticket
    const ticket = new Ticket({
      complaint_id: complaint._id,
      order_id: order._id,
      customer_id: complaint.customer_id,
      raised_on: new Date(),
      status: 'Open',
      closure_type: 'Pending',
      multiple_log_entries: [
        {
          user: req.user._id,
          user_name: req.user.name || 'Staff',
          note: `Ticket created for complaint: ${issue}`,
          timestamp: new Date(),
        },
      ],
      sub_tasks: [],
      created_by: req.user._id,
    });
    await ticket.save();

    await logCustomerHistory({
      customer_id: complaint.customer_id,
      order_id: order._id,
      action_type: 'COMPLAINT_RAISED',
      title: `Complaint Raised (${complaint.complaint_id})`,
      description: `Issue: ${issue}. Priority: ${priority}. Ticket ${ticket.ticket_id} opened.`,
      entity_type: 'Complaint',
      entity_id: complaint._id,
      performed_by: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: 'Complaint created and ticket raised successfully',
      data: complaint,
      ticket,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all complaints
 * @route   GET /api/crm/complaints or /api/complaints or /api/service
 */
const getComplaints = async (req, res, next) => {
  try {
    const { customer_id, order_id, status } = req.query;
    const filter = {};
    if (customer_id) filter.customer_id = customer_id;
    if (order_id) filter.order_id = order_id;
    if (status) filter.status = status;

    const complaints = await Complaint.find(filter)
      .populate('customer_id', 'companyName mobile customerId')
      .populate('order_id', 'order_id amount')
      .populate('assigned_to', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: complaints.length,
      data: complaints,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get complaint by ID
 * @route   GET /api/crm/complaints/:id or /api/complaints/:id
 */
const getComplaintById = async (req, res, next) => {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate('customer_id')
      .populate('order_id')
      .populate('assigned_to', 'name email');

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    const ticket = await Ticket.findOne({ complaint_id: complaint._id });

    return res.status(200).json({
      success: true,
      data: complaint,
      ticket,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Close or update complaint status
 * @route   PATCH /api/crm/complaints/:id/close or /api/complaints/:id/status or /api/service/:id/status
 */
const closeComplaint = async (req, res, next) => {
  try {
    const { resolution_type = 'Feedback-Satisfied', resolution_notes = '', status = 'Resolved' } = req.body;
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    complaint.status = status;
    complaint.resolution_type = resolution_type;
    complaint.resolution_notes = resolution_notes;
    complaint.resolved_date = new Date();
    await complaint.save();

    await logCustomerHistory({
      customer_id: complaint.customer_id,
      order_id: complaint.order_id,
      action_type: 'COMPLAINT_RESOLVED',
      title: `Complaint ${complaint.complaint_id} ${status}`,
      description: `Resolution: ${resolution_type}. Notes: ${resolution_notes}`,
      entity_type: 'Complaint',
      entity_id: complaint._id,
      performed_by: req.user._id,
    });

    return res.status(200).json({
      success: true,
      message: `Complaint marked as ${status}`,
      data: complaint,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all tickets
 * @route   GET /api/crm/tickets or /api/tickets
 */
const getTickets = async (req, res, next) => {
  try {
    const { customer_id, status, search } = req.query;
    const filter = {};
    if (customer_id) filter.customer_id = customer_id;
    if (status && status !== 'All') filter.status = status;

    if (search && search.trim()) {
      const q = search.trim();
      const rgx = new RegExp(q, 'i');
      filter.$or = [
        { ticket_id: rgx },
        { title: rgx },
        { description: rgx },
        { resolution_notes: rgx },
      ];
    }

    const tickets = await Ticket.find(filter)
      .populate('customer_id', 'companyName mobile contactPerson customerId')
      .populate('complaint_id', 'issue description priority status')
      .populate('order_id', 'order_id orderNumber amount totalAmount')
      .populate('assigned_to', 'name email role')
      .populate('assigned_users', 'name email role')
      .populate('created_by', 'name email')
      .populate('sub_tasks.assigned_to', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: tickets.length,
      data: tickets,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get ticket by ID
 * @route   GET /api/crm/tickets/:id or /api/tickets/:id
 */
const getTicketById = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate('customer_id')
      .populate('complaint_id')
      .populate('order_id')
      .populate('assigned_to', 'name email role')
      .populate('assigned_users', 'name email role')
      .populate('sub_tasks.assigned_to', 'name email');

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    return res.status(200).json({
      success: true,
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add Log Entry to Ticket
 * @route   POST /api/crm/tickets/:id/log or /api/tickets/:id/log
 * @access  Private
 */
const addTicketLog = async (req, res, next) => {
  try {
    const { note } = req.body;
    if (!note || note.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Note is required' });
    }

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    ticket.multiple_log_entries.push({
      user: req.user._id,
      user_name: req.user.name || 'Staff',
      note: note.trim(),
      timestamp: new Date(),
    });

    await ticket.save();

    await logCustomerHistory({
      customer_id: ticket.customer_id,
      order_id: ticket.order_id,
      action_type: 'TICKET_LOG_ADDED',
      title: `Log Added to Ticket (${ticket.ticket_id})`,
      description: note,
      entity_type: 'Ticket',
      entity_id: ticket._id,
      performed_by: req.user._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Log entry added successfully',
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add Subtask under Ticket (Purely internal CRM subtask per Section 2 & 8)
 * @route   POST /api/crm/tickets/:id/subtasks or /api/tickets/:id/subtasks
 * @access  Private
 */
const addTicketSubtask = async (req, res, next) => {
  try {
    const { title, assigned_to } = req.body;
    if (!title) {
      return res.status(400).json({ success: false, message: 'Subtask title is required' });
    }

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    const sub_task_id = `SUB-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    ticket.sub_tasks.push({
      sub_task_id,
      title: title.trim(),
      assigned_to: assigned_to || req.user._id,
      status: 'Pending',
      created_at: new Date(),
    });

    await ticket.save();

    return res.status(201).json({
      success: true,
      message: 'Subtask added to ticket successfully',
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Close Ticket based on customer satisfaction feedback
 * @route   PATCH /api/crm/tickets/:id/close or /api/tickets/:id/close
 * @access  Private
 */
const closeTicket = async (req, res, next) => {
  try {
    const { customer_satisfied, feedback_remarks, feedback, closure_type, resolution_notes } = req.body;
    const ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    const remarks = (feedback_remarks || feedback || '').trim();
    if (!remarks) {
      return res.status(400).json({
        success: false,
        message: 'Customer feedback remarks are mandatory to close or resolve a ticket.',
      });
    }

    const isSatisfied = customer_satisfied !== undefined ? Boolean(customer_satisfied) : true;
    ticket.customer_satisfied = isSatisfied;
    ticket.feedback_remarks = remarks;
    if (resolution_notes) ticket.resolution_notes = resolution_notes;

    ticket.status = 'Closed';
    ticket.closure_type = isSatisfied ? 'Feedback-based: Satisfied' : (closure_type || 'Resolved with Feedback');
    ticket.closed_at = new Date();

    if (ticket.complaint_id) {
      await Complaint.findByIdAndUpdate(ticket.complaint_id, {
        status: 'Closed',
        resolution_type: isSatisfied ? 'Feedback-Satisfied' : 'Feedback-Resolved',
        resolution_notes: ticket.resolution_notes || remarks,
        resolved_date: new Date(),
      }).catch(() => {});
    }

    await ticket.save();

    await logCustomerHistory({
      customer_id: ticket.customer_id,
      order_id: ticket.order_id,
      action_type: 'TICKET_CLOSED',
      title: `Ticket Closed (${ticket.ticket_id})`,
      description: `Customer satisfied: ${isSatisfied ? 'Yes' : 'No'}. Customer Feedback: ${remarks}`,
      entity_type: 'Ticket',
      entity_id: ticket._id,
      performed_by: req.user?._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Ticket closed successfully with verified customer feedback',
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a Service Ticket directly (supports single and multiple assigned users)
 * @route   POST /api/crm/tickets or /api/tickets
 * @access  Private
 */
const createTicket = async (req, res, next) => {
  try {
    const {
      title,
      issue,
      description,
      customer_id,
      customerId,
      customer,
      company,
      order_id,
      orderId,
      priority = 'Medium',
      assigned_to,
      assigned_users,
      assignedUsers,
      expected_resolution_date,
    } = req.body;

    const ticketTitle = title || issue || 'Service Grievance Request';
    const ticketDesc = description || issue || 'Customer service request initiated';

    // Parse multi-users
    let finalAssignedUsers = [];
    if (Array.isArray(assigned_users) && assigned_users.length > 0) {
      finalAssignedUsers = assigned_users;
    } else if (Array.isArray(assignedUsers) && assignedUsers.length > 0) {
      finalAssignedUsers = assignedUsers;
    } else if (assigned_to) {
      finalAssignedUsers = [assigned_to];
    } else {
      finalAssignedUsers = [req.user?._id];
    }

    const primaryAssignee = finalAssignedUsers[0] || assigned_to || req.user?._id;

    // Lookup customer if ID or company name passed
    let finalCustomerId = customer_id || customerId || null;
    if (!finalCustomerId && (customer || company)) {
      const foundCust = await LeadCustomer.findOne({
        $or: [
          { companyName: new RegExp(`^${(customer || company).trim()}$`, 'i') },
          { customerId: customer || company }
        ]
      });
      if (foundCust) finalCustomerId = foundCust._id;
    }

    // Lookup order if string passed
    let finalOrderId = null;
    const rawOrder = order_id || orderId;
    if (rawOrder) {
      if (mongoose.isValidObjectId(rawOrder)) {
        finalOrderId = rawOrder;
      } else {
        const foundOrder = await Order.findOne({
          $or: [{ order_id: rawOrder }, { orderNumber: rawOrder }]
        });
        if (foundOrder) {
          finalOrderId = foundOrder._id;
          if (!finalCustomerId) finalCustomerId = foundOrder.customer_id;
        }
      }
    }

    // Create linked complaint
    const complaint = new Complaint({
      order_id: finalOrderId,
      customer_id: finalCustomerId,
      issue: ticketTitle,
      description: ticketDesc,
      priority,
      assigned_to: primaryAssignee,
      raised_date: new Date(),
      expected_resolution_date: expected_resolution_date || null,
      status: 'Open',
      resolution_type: 'Ticket-Raised',
      created_by: req.user?._id,
    });
    await complaint.save();

    // Create ticket with multi-users support
    const ticket = new Ticket({
      title: ticketTitle,
      description: ticketDesc,
      priority,
      complaint_id: complaint._id,
      order_id: finalOrderId,
      customer_id: finalCustomerId,
      assigned_to: primaryAssignee,
      assigned_users: finalAssignedUsers,
      raised_on: new Date(),
      expected_resolution_date: expected_resolution_date || null,
      status: 'Open',
      closure_type: 'Pending',
      multiple_log_entries: [
        {
          user: req.user?._id,
          user_name: req.user?.name || 'Staff',
          note: `Ticket created: ${ticketTitle}`,
          timestamp: new Date(),
        }
      ],
      sub_tasks: [],
      created_by: req.user?._id,
    });
    await ticket.save();

    if (finalCustomerId) {
      await logCustomerHistory({
        customer_id: finalCustomerId,
        order_id: finalOrderId,
        action_type: 'TICKET_CREATED',
        title: `Ticket Created (${ticket.ticket_id})`,
        description: `${ticketTitle} - Priority: ${priority}`,
        entity_type: 'Ticket',
        entity_id: ticket._id,
        performed_by: req.user?._id,
      }).catch(() => {});
    }

    return res.status(201).json({
      success: true,
      message: 'Customer service ticket created successfully',
      data: ticket,
      complaint,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update Ticket Status and/or resolution notes
 * @route   PATCH /api/crm/tickets/:id/status or /api/tickets/:id/status
 * @access  Private
 */
const updateTicketStatus = async (req, res, next) => {
  try {
    const { status, resolution_notes, resolutionNotes, customer_satisfied, feedback_remarks } = req.body;
    const ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    if (status) ticket.status = status;
    if (resolution_notes || resolutionNotes) ticket.resolution_notes = resolution_notes || resolutionNotes;
    if (feedback_remarks) ticket.feedback_remarks = feedback_remarks;
    if (customer_satisfied !== undefined) ticket.customer_satisfied = Boolean(customer_satisfied);

    if (['Closed', 'Resolved'].includes(status)) {
      if (!ticket.feedback_remarks && !feedback_remarks) {
        return res.status(400).json({
          success: false,
          message: 'Customer feedback remarks are mandatory to close or resolve a ticket.',
        });
      }
      ticket.closed_at = new Date();
      ticket.closure_type = customer_satisfied ? 'Feedback-based: Satisfied' : 'Resolved';
      if (ticket.complaint_id) {
        await Complaint.findByIdAndUpdate(ticket.complaint_id, {
          status: 'Closed',
          resolution_notes: ticket.resolution_notes || ticket.feedback_remarks,
          resolved_date: new Date(),
        }).catch(() => {});
      }
    }

    await ticket.save();

    if (ticket.customer_id) {
      await logCustomerHistory({
        customer_id: ticket.customer_id,
        order_id: ticket.order_id,
        action_type: 'TICKET_STATUS_UPDATED',
        title: `Ticket ${ticket.ticket_id} status updated to ${status || ticket.status}`,
        description: ticket.resolution_notes || `Status changed to ${status || ticket.status}`,
        entity_type: 'Ticket',
        entity_id: ticket._id,
        performed_by: req.user?._id,
      }).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      message: `Ticket updated to ${ticket.status}`,
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete ticket
 * @route   DELETE /api/crm/tickets/:id or /api/tickets/:id
 */
const deleteTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }
    if (ticket.complaint_id) {
      await Complaint.findByIdAndDelete(ticket.complaint_id).catch(() => {});
    }
    await Ticket.findByIdAndDelete(req.params.id);
    return res.status(200).json({ success: true, message: 'Ticket deleted successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get summary metrics for customer service
 * @route   GET /api/crm/service/metrics or /api/service/metrics
 */
const getServiceMetrics = async (req, res, next) => {
  try {
    const [totalTickets, openTickets, inProgressTickets, resolvedTickets, totalQualityCalls, happyCalls] = await Promise.all([
      Ticket.countDocuments(),
      Ticket.countDocuments({ status: { $in: ['Open', 'Follow-up'] } }),
      Ticket.countDocuments({ status: { $in: ['In Progress', 'Resolution in Progress', 'Escalated'] } }),
      Ticket.countDocuments({ status: { $in: ['Resolved', 'Closed'] } }),
      QualityCall.countDocuments(),
      QualityCall.countDocuments({ result: 'Happy Call' }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        totalTickets,
        openTickets,
        inProgressTickets,
        resolvedTickets,
        totalQualityCalls,
        happyCalls,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all Post-Dispatch Quality Calls
 * @route   GET /api/crm/quality-calls or /api/quality-calls
 * @access  Private
 */
const getQualityCalls = async (req, res, next) => {
  try {
    const calls = await QualityCall.find()
      .populate('order_id', 'order_id orderNumber amount company_name customer_name')
      .populate('customer_id', 'companyName customerName name company mobile')
      .populate('logged_by', 'name email role')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: calls.length,
      data: calls,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Record Material Rejection Audit Log
 * @route   POST /api/crm/material-rejections or /api/material-rejections
 * @access  Private
 */
const recordMaterialRejection = async (req, res, next) => {
  try {
    const { orderId, order_id, stage, rejectedByType, customer, reason, actionRequired } = req.body;
    const rawOrderId = orderId || order_id;

    let order = null;
    if (rawOrderId) {
      if (mongoose.isValidObjectId(rawOrderId)) {
        order = await Order.findById(rawOrderId);
      }
      if (!order) {
        order = await Order.findOne({
          $or: [{ order_id: rawOrderId }, { orderNumber: rawOrderId }]
        });
      }
    }

    let customerDoc = null;
    if (order?.customer_id) {
      customerDoc = await LeadCustomer.findById(order.customer_id);
    } else if (customer) {
      customerDoc = await LeadCustomer.findOne({
        $or: [
          { companyName: new RegExp(`^${customer.trim()}$`, 'i') },
          { customerId: customer }
        ]
      });
    }

    const complaint = new Complaint({
      order_id: order ? order._id : null,
      customer_id: customerDoc ? customerDoc._id : (order?.customer_id || null),
      issue: `Material Rejection at ${stage || 'Inspection'}: ${reason || 'Defects found'}`,
      description: `Stage: ${stage || 'N/A'}. Action Required: ${actionRequired || 'Rework'}. Reason: ${reason || ''}`,
      priority: 'High',
      assigned_to: order?.responsible_employee || req.user?._id,
      raised_date: new Date(),
      status: 'Open',
      resolution_type: 'Material-Rejection',
      created_by: req.user?._id,
    });
    await complaint.save();

    const ticket = new Ticket({
      complaint_id: complaint._id,
      order_id: order ? order._id : null,
      customer_id: customerDoc ? customerDoc._id : (order?.customer_id || null),
      title: complaint.issue,
      description: complaint.description,
      priority: 'High',
      assigned_to: order?.responsible_employee || req.user?._id,
      raised_on: new Date(),
      status: 'Open',
      closure_type: 'Pending',
      multiple_log_entries: [
        {
          user: req.user?._id,
          user_name: req.user?.name || 'Staff',
          note: `Material Rejection audit logged. Stage: ${stage}. Action: ${actionRequired}`,
          timestamp: new Date(),
        },
      ],
      sub_tasks: [],
      created_by: req.user?._id,
    });
    await ticket.save();

    await logCustomerHistory({
      customer_id: customerDoc?._id || order?.customer_id,
      order_id: order?._id,
      action_type: 'MATERIAL_REJECTED',
      title: `Material Rejection Logged (${complaint.complaint_id})`,
      description: `Order ${rawOrderId || ''} rejected at "${stage}". Reason: ${reason}. Action: ${actionRequired}`,
      entity_type: 'Complaint',
      entity_id: complaint._id,
      performed_by: req.user?._id,
    }).catch(() => {});

    return res.status(201).json({
      success: true,
      message: 'Material rejection recorded successfully',
      data: complaint,
      ticket,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all Material Rejections Log
 * @route   GET /api/crm/material-rejections or /api/material-rejections
 * @access  Private
 */
const getMaterialRejections = async (req, res, next) => {
  try {
    const rejections = await Complaint.find({
      $or: [
        { resolution_type: 'Material-Rejection' },
        { issue: { $regex: /rejection/i } },
        { description: { $regex: /rejected/i } }
      ]
    })
      .populate('order_id', 'order_id orderNumber amount company_name customer_name')
      .populate('customer_id', 'companyName customerName name company mobile')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: rejections.length,
      data: rejections,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  recordQualityCall,
  getQualityCalls,
  recordMaterialRejection,
  getMaterialRejections,
  createComplaint,
  getComplaints,
  getComplaintById,
  closeComplaint,
  getTickets,
  getTicketById,
  createTicket,
  updateTicketStatus,
  deleteTicket,
  addTicketLog,
  addTicketSubtask,
  closeTicket,
  getServiceMetrics,
};
