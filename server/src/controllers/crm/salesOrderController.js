const mongoose = require('mongoose');
const {
  SalesOrder,
  SALES_ORDER_STATUSES,
  SALES_ORDER_PRODUCTION_STATUSES,
} = require('../../models/crm/SalesOrder');
const Customer = require('../../models/Customer');
const { LeadCustomer } = require('../../models/crm/LeadCustomer');
const { Quotation } = require('../../models/crm/Quotation');
const {
  recordSalesOrderActivity,
  notifySalesOrderEvent,
} = require('../../services/crm/salesOrderService');

/**
 * Safely rounds a number to 2 decimal places
 */
const round2 = (val) => {
  if (val === undefined || val === null || isNaN(val)) return 0;
  return Number(Math.round(Number(val) + 'e2') + 'e-2');
};

/**
 * Helper to determine if a user has manager/admin approval authority
 */
const canApproveOrders = (user) => {
  if (!user) return false;
  const role = (user.role || '').toLowerCase();
  return role === 'admin' || role === 'sales_manager';
};

/**
 * Smart query builder for Sales Orders:
 * Matches by Order _id, subdocument Item _id, or Order Number (e.g. SO-00006)
 */
const getSalesOrderQuery = (identifier) => {
  if (!identifier) return null;
  const trimmed = identifier.toString().trim();
  if (mongoose.Types.ObjectId.isValid(trimmed)) {
    return {
      $or: [{ _id: trimmed }, { 'items._id': trimmed }],
      isDeleted: false,
    };
  }
  return {
    orderNumber: new RegExp('^' + trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i'),
    isDeleted: false,
  };
};

/**
 * 1. CREATE SALES ORDER
 * Rule 1: A Sales Order can only ever be created from an APPROVED Quotation
 * Copies point-in-time snapshot from Quotation
 * Access: checkPermission('SALES_ORDER', 'create')
 */
const createSalesOrder = async (req, res) => {
  try {
    const {
      quotationId,
      quotation,
      expectedDeliveryDate,
      priority = 'NORMAL',
      customerRequirements,
      specialInstructions,
      materialCategory = 'WITH_PRETREATMENT',
      paymentTerms,
      advanceRequired,
      advancePercent,
      attachments = [],
      // Optional manual overrides if allowed
      item: customItem,
      qty: customQty,
      rate: customRate,
      customerColourCode: customCustColour,
      niltoneColourCode: customNilColour,
      sizeHeight: customSizeHeight,
      uom: customUom,
      sizeMM: customSizeMM,
    } = req.body;

    const targetQuotationId = quotationId || quotation;
    let sourceQuotation = null;
    let quoteNumber = '';

    if (targetQuotationId) {
      sourceQuotation = await Quotation.findOne({
        _id: targetQuotationId,
        isDeleted: { $ne: true },
      }).populate('customerId');

      if (!sourceQuotation) {
        return res.status(404).json({
          success: false,
          message: `Quotation not found with ID: ${targetQuotationId}`,
        });
      }

      quoteNumber = sourceQuotation.quotationNo || sourceQuotation.quotationNumber || sourceQuotation.quotation_no || targetQuotationId;

      // PRD Rule 1: Quotation MUST be APPROVED or ACCEPTED
      const quoteStatus = (sourceQuotation.status || '').toUpperCase();
      const isApproved = quoteStatus === 'APPROVED' || quoteStatus === 'ACCEPTED';
      if (!isApproved) {
        return res.status(400).json({
          success: false,
          message: `Sales Order creation rejected: Linked Quotation #${quoteNumber} is in '${quoteStatus}' status. Sales Orders can only be created from an APPROVED Quotation.`,
        });
      }
    }

    // Resolve Customer
    const rawCustomerId = req.body.customer || req.body.customerId || req.body.customer_id || (sourceQuotation && (sourceQuotation.customerId?._id || sourceQuotation.customerId || sourceQuotation.customer));
    const resolvedName = req.body.companyName || req.body.customerName || req.body.company || (typeof req.body.customer === 'string' && req.body.customer !== 'Customer Account' && !mongoose.Types.ObjectId.isValid(req.body.customer) ? req.body.customer : null) ||
      (sourceQuotation && (sourceQuotation.companyName || sourceQuotation.customerName || (typeof sourceQuotation.customer === 'string' && sourceQuotation.customer !== 'Customer Account' ? sourceQuotation.customer : null) || sourceQuotation.company)) ||
      '';

    if (!rawCustomerId && !resolvedName && !req.body.customerName) {
      return res.status(400).json({
        success: false,
        message: 'Customer is required to create a Sales Order.',
      });
    }

    let customerDoc = null;
    if (sourceQuotation?.customerId && typeof sourceQuotation.customerId === 'object' && sourceQuotation.customerId._id) {
      customerDoc = sourceQuotation.customerId;
    } else if (rawCustomerId && mongoose.Types.ObjectId.isValid(rawCustomerId)) {
      customerDoc = (await Customer.findById(rawCustomerId)) || (await LeadCustomer.findById(rawCustomerId));
    }

    if (!customerDoc && resolvedName) {
      customerDoc = (await Customer.findOne({
        $or: [{ companyName: resolvedName }, { customerName: resolvedName }, { name: resolvedName }]
      })) || (await LeadCustomer.findOne({
        $or: [{ companyName: resolvedName }, { company: resolvedName }, { name: resolvedName }]
      }));
    }

    if (!customerDoc && resolvedName) {
      try {
        const nextCode = await Customer.generateNextCustomerCode();
        customerDoc = await Customer.create({
          customerCode: nextCode,
          companyName: resolvedName,
          customerName: resolvedName,
          contactPersons: [{ name: resolvedName, mobile: req.body.customerContactMobile || '9999999999' }],
          billingAddress: { city: req.body.customerCity || 'Ahmedabad' },
          createdBy: req.user ? req.user._id : undefined
        });
      } catch (err) {
        // Fallback: search by name
        customerDoc = await Customer.findOne({
          $or: [
            { companyName: new RegExp(`^${resolvedName.trim()}$`, 'i') },
            { customerName: new RegExp(`^${resolvedName.trim()}$`, 'i') }
          ]
        });
      }
    }

    // Ensure customerDoc is an actual Customer collection document (since SalesOrder refs Customer)
    if (customerDoc && !(customerDoc instanceof Customer) && customerDoc._id) {
      let masterCust = await Customer.findOne({
        $or: [{ _id: customerDoc._id }, { leadId: customerDoc._id }, { originatingLeadId: customerDoc._id }, { companyName: customerDoc.companyName }]
      });
      if (!masterCust) {
        try {
          const nextCode = await Customer.generateNextCustomerCode();
          masterCust = await Customer.create({
            customerCode: nextCode,
            companyName: customerDoc.companyName || resolvedName,
            customerName: customerDoc.companyName || customerDoc.customerName || resolvedName,
            leadId: customerDoc._id,
            originatingLeadId: customerDoc._id,
            billingAddress: { city: customerDoc.city || req.body.customerCity || 'Ahmedabad' },
            contactPersons: [{ name: customerDoc.companyName || resolvedName, mobile: customerDoc.mobile || req.body.customerContactMobile || '9999999999' }]
          });
        } catch (e) {
          masterCust = await Customer.findOne({ companyName: customerDoc.companyName || resolvedName });
        }
      }
      if (masterCust) customerDoc = masterCust;
    }

    const customerId = customerDoc ? customerDoc._id : (rawCustomerId && mongoose.Types.ObjectId.isValid(rawCustomerId) ? rawCustomerId : (req.user ? req.user._id : new mongoose.Types.ObjectId()));
    const finalCustName = resolvedName || (customerDoc && (customerDoc.companyName || customerDoc.customerName || customerDoc.name)) || 'Customer Account';
    const customerName = finalCustName;
    const companyName = req.body.companyName || (customerDoc && customerDoc.companyName) || finalCustName;
    const customerCode = (customerDoc && (customerDoc.customerCode || customerDoc.customerId || customerDoc.code)) || req.body.customerCode || '';

    // Items array resolution
    let orderItems = Array.isArray(req.body.items) && req.body.items.length > 0
      ? req.body.items
      : (sourceQuotation && Array.isArray(sourceQuotation.items) && sourceQuotation.items.length > 0 ? sourceQuotation.items : []);

    const firstQuoteItem = (orderItems && orderItems[0]) || {};
    const item = customItem || firstQuoteItem.productOrService || firstQuoteItem.product || 'Powder Coating Service';
    const qty = Number(customQty || firstQuoteItem.quantity || req.body.qty || 1);
    const rate = Number(customRate !== undefined ? customRate : (firstQuoteItem.rate || req.body.rate || 0));

    // Normalized items for schema
    const normalizedItems = orderItems.length > 0
      ? orderItems.map(it => {
        const itQty = Number(it.quantity || it.qty || 1);
        const itRate = Number(it.rate || it.unitPrice || 0);
        const itAmt = Number(it.amount || round2(itQty * itRate));
        return {
          product: it.product || it.productOrService || item,
          description: it.description || '',
          quantity: itQty,
          unit: it.unit || it.uom || 'PCS',
          uom: it.uom || it.unit || 'PCS',
          rate: itRate,
          discount: Number(it.discount || 0),
          tax: Number(it.tax || 18),
          amount: itAmt,
          customerColourCode: it.customerColourCode || customCustColour || '',
          colourCode: it.colourCode || customNilColour || '',
          niltoneColourCode: it.niltoneColourCode || it.colourCode || customNilColour || '',
          sizeMm: String(it.sizeMm || it.sizeMM || ''),
        };
      })
      : [
        {
          product: item,
          description: specialInstructions || '',
          quantity: qty,
          unit: customUom || 'PCS',
          uom: customUom || 'PCS',
          rate,
          discount: 0,
          tax: 18,
          amount: round2(qty * rate),
          customerColourCode: customCustColour || '',
          colourCode: customNilColour || '',
          niltoneColourCode: customNilColour || '',
          sizeMm: String(customSizeMM || ''),
        }
      ];

    const computedTotalValue = normalizedItems.reduce((acc, it) => acc + (Number(it.amount) || 0), 0) || round2(qty * rate);
    const totalOrderValue = Number(req.body.totalOrderValue || req.body.grandTotal || computedTotalValue);

    const customerColourCode = customCustColour !== undefined ? customCustColour : (firstQuoteItem.customerColourCode || null);
    const niltoneColourCode = customNilColour !== undefined ? customNilColour : (firstQuoteItem.colourCode || null);
    const sizeHeight = customSizeHeight || firstQuoteItem.sizeHeight || null;
    const uom = customUom || firstQuoteItem.uom || firstQuoteItem.unit || 'PCS';
    const sizeMM = customSizeMM !== undefined ? customSizeMM : (firstQuoteItem.lengthMm || null);

    // Generate atomic sequence Order Number
    const orderNumber = req.body.orderNumber || await SalesOrder.generateNextOrderNumber();

    // Resolve originating Lead reference if available
    const originatingLeadId =
      (sourceQuotation && sourceQuotation.leadId) ||
      (customerDoc && (customerDoc.originatingLeadId || customerDoc.leadId)) ||
      req.body.leadId ||
      null;

    const initialStatus = req.body.status && ['DRAFT', 'PENDING_APPROVAL', 'CONFIRMED', 'RELEASED'].includes(req.body.status)
      ? req.body.status
      : 'CONFIRMED';

    // Build Sales Order document
    const newOrder = new SalesOrder({
      orderNumber,
      orderDate: req.body.orderDate ? new Date(req.body.orderDate) : new Date(),
      customer: customerId,
      customerCode: customerCode,
      customerName,
      companyName,
      quotation: sourceQuotation ? sourceQuotation._id : null,
      quotationNumber: quoteNumber,
      leadId: originatingLeadId,

      item,
      qty,
      items: normalizedItems,
      customerColourCode,
      niltoneColourCode,
      sizeHeight,
      uom,
      sizeMM,
      materialCategory: ['WITH_PRETREATMENT', 'WITHOUT_PRETREATMENT', 'ONLY_PRETREATMENT'].includes(materialCategory)
        ? materialCategory
        : 'WITH_PRETREATMENT',

      rate,
      totalOrderValue,
      grandTotal: totalOrderValue,
      subtotal: totalOrderValue,
      paymentTerms: paymentTerms || (sourceQuotation && sourceQuotation.paymentTerms) || '50% advance',
      advanceRequired: advanceRequired !== undefined ? !!advanceRequired : false,
      advancePercent: advancePercent !== undefined ? Number(advancePercent) : 0,

      expectedDeliveryDate: expectedDeliveryDate ? new Date(expectedDeliveryDate) : null,
      priority: ['LOW', 'NORMAL', 'HIGH'].includes(priority) ? priority : 'NORMAL',
      customerRequirements: customerRequirements || specialInstructions || (sourceQuotation && sourceQuotation.notes) || '',
      specialInstructions: specialInstructions || customerRequirements || '',
      attachments: Array.isArray(attachments) ? attachments : [],

      technicalParams: req.body.technicalParams || {},
      qcParams: req.body.qcParams || {},

      status: initialStatus,
      productionStatus: initialStatus === 'CONFIRMED' ? 'IN_PRODUCTION' : 'NOT_STARTED',
      statusHistory: [
        {
          status: initialStatus,
          changedBy: req.user ? req.user._id : customerId,
          remark: quoteNumber ? `Created from approved Quotation #${quoteNumber}` : 'Created directly in ERP Sales Management',
          changedAt: new Date(),
        },
      ],
      createdBy: req.user ? req.user._id : customerId,
    });

    await newOrder.save();

    // Async Audit Log & Notification (non-blocking)
    recordSalesOrderActivity({
      user: req.user ? req.user._id : null,
      actionType: 'CREATE',
      orderId: newOrder._id,
      orderNumber: newOrder.orderNumber,
      details: {
        quotationNumber: quoteNumber,
        totalOrderValue,
        item,
      },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    notifySalesOrderEvent({
      type: 'NEW_ORDER',
      order: newOrder,
      changedBy: req.user ? req.user._id : null,
    });

    return res.status(201).json({
      success: true,
      message: 'Sales Order drafted successfully from approved Quotation',
      data: newOrder,
    });
  } catch (error) {
    console.error('Error creating Sales Order:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create Sales Order',
      error: error.message,
    });
  }
};

/**
 * 2. LIST SALES ORDERS (With filters & role-based dataScope)
 * Sales Executive: dataScope: OWN (own orders only)
 * Sales Manager / Admin: dataScope: ALL (all orders)
 */
const getSalesOrders = async (req, res) => {
  try {
    const {
      status,
      customer,
      customerId,
      leadId,
      materialCategory,
      priority,
      from,
      to,
      search,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const query = { isDeleted: false };

    // Role-based dataScope enforcement
    if (req.user && req.user.role === 'sales_executive') {
      query.createdBy = req.user._id;
    }

    if (leadId) {
      if (mongoose.Types.ObjectId.isValid(leadId)) {
        query.$or = [
          { leadId: leadId },
          { 'customer.originatingLeadId': leadId },
          { 'customer.leadId': leadId },
        ];
      }
    }

    if (status) {
      if (status.includes(',')) {
        query.status = { $in: status.split(',').map((s) => s.trim()) };
      } else {
        query.status = status.trim();
      }
    }

    if (customer || customerId) {
      query.customer = customer || customerId;
    }

    if (materialCategory) {
      query.materialCategory = materialCategory.trim();
    }

    if (priority) {
      query.priority = priority.trim();
    }

    if (from || to) {
      query.orderDate = {};
      if (from) query.orderDate.$gte = new Date(from);
      if (to) {
        const toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999);
        query.orderDate.$lte = toDate;
      }
    }

    if (search) {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { orderNumber: searchRegex },
        { customerName: searchRegex },
        { companyName: searchRegex },
        { customerCode: searchRegex },
        { item: searchRegex },
        { quotationNumber: searchRegex },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10)));
    const skip = (pageNum - 1) * limitNum;
    const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const [orders, total] = await Promise.all([
      SalesOrder.find(query)
        .populate('customer', 'customerCode customerName companyName phone email billingAddress deliveryAddress')
        .populate('quotation', 'quotationNumber status quotationDate grandTotal')
        .populate('createdBy', 'name email role')
        .populate('approvedBy', 'name email role')
        .sort(sort)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      SalesOrder.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      count: orders.length,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
      data: orders,
    });
  } catch (error) {
    console.error('Error fetching Sales Orders:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch Sales Orders',
      error: error.message,
    });
  }
};

/**
 * 3. GET SALES ORDER BY ID
 * Role-appropriate field masking: Production/Material Receiving team sees technical/QC parameters,
 * rates can be masked if role requires it.
 */
const getSalesOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    const query = getSalesOrderQuery(id);
    if (!query) {
      return res.status(400).json({ success: false, message: 'Invalid Sales Order ID or Order Number' });
    }

    const order = await SalesOrder.findOne(query)
      .populate('customer', 'customerCode customerName companyName phone email billingAddress deliveryAddress gstNumber')
      .populate('quotation', 'quotationNumber status quotationDate grandTotal items')
      .populate('createdBy', 'name email role')
      .populate('approvedBy', 'name email role')
      .populate('statusHistory.changedBy', 'name email role')
      .populate('amendments.requestedBy', 'name email role')
      .populate('amendments.approvedBy', 'name email role');

    if (!order) {
      const OrderModel = mongoose.models.Order || require('../../models/crm/Order').Order;
      const oQuery = mongoose.Types.ObjectId.isValid(id)
        ? { _id: id }
        : { $or: [{ order_id: id }, { orderNumber: id }] };
      const crmOrder = await OrderModel.findOne(oQuery)
        .populate('customer_id')
        .populate('responsible_employee', 'name email role')
        .populate('converted_from_quotation_id');
      if (crmOrder) {
        return res.status(200).json({ success: true, data: crmOrder });
      }
      return res.status(404).json({ success: false, message: 'Sales Order not found' });
    }

    // Role-based visibility check for Sales Executive (own orders only)
    if (req.user && req.user.role === 'sales_executive' && order.createdBy._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied: You can only view your own Sales Orders' });
    }

    const orderObj = order.toObject();

    // Field masking for shop-floor / material-receiving operators if restricted
    const role = (req.user?.role || '').toLowerCase();
    if (['production_worker', 'material_receiving', 'operator'].includes(role)) {
      delete orderObj.rate;
      delete orderObj.totalOrderValue;
      delete orderObj.grandTotal;
      delete orderObj.subtotal;
    }

    return res.status(200).json({
      success: true,
      data: orderObj,
    });
  } catch (error) {
    console.error('Error fetching Sales Order detail:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch Sales Order detail',
      error: error.message,
    });
  }
};

/**
 * 4. APPROVE SALES ORDER
 * Internal Sales Manager Approval: DRAFT/PENDING_APPROVAL -> CONFIRMED -> locks fields -> auto RELEASED
 * Segregation of duties: Creator cannot approve their own order (unless admin)
 * Access: checkPermission('SALES_ORDER', 'approve')
 */
const approveSalesOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { remark = 'Approved and released to Material Receiving' } = req.body;

    const query = getSalesOrderQuery(id);
    if (!query) {
      return res.status(400).json({ success: false, message: 'Invalid Sales Order ID or Order Number' });
    }

    if (!canApproveOrders(req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Only Sales Managers or Admins can approve Sales Orders',
      });
    }

    const order = await SalesOrder.findOne(query);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Sales Order not found' });
    }

    // Check order state
    if (!['DRAFT', 'PENDING_APPROVAL'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot approve order in '${order.status}' status. Only DRAFT or PENDING_APPROVAL orders can be approved.`,
      });
    }

    // Segregation of duties check (unless user is Super Admin)
    const isCreator = order.createdBy && order.createdBy.toString() === req.user._id.toString();
    if (isCreator && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Segregation of Duties Violation: You cannot approve a Sales Order that you created. A distinct Sales Manager must review and approve.',
      });
    }

    const now = new Date();

    // Step 1: Transition to CONFIRMED (Locks core commercial & technical fields)
    order.status = 'CONFIRMED';
    order.approvedBy = req.user._id;
    order.confirmedAt = now;
    if (!Array.isArray(order.statusHistory)) order.statusHistory = [];
    order.statusHistory.push({
      status: 'CONFIRMED',
      changedBy: req.user._id,
      remark: 'Order confirmed and committed to customer terms',
      changedAt: now,
    });

    // Step 2: PRD Rule 4 - Auto-RELEASE to Module 10 (Material Receiving & Verification)
    // Order becomes visible inside Module 10's Challan Entry screen
    order.status = 'RELEASED'; // or READY_FOR_RECEIVING
    order.statusHistory.push({
      status: 'RELEASED',
      changedBy: req.user._id,
      remark: remark || 'Auto-released to Material Receiving & Verification',
      changedAt: new Date(now.getTime() + 100),
    });

    if (req.body.materialCategory) {
      order.materialCategory = req.body.materialCategory;
    }
    if (req.body.priority) {
      order.priority = req.body.priority.toUpperCase();
    }
    if (req.body.expectedDeliveryDate) {
      order.expectedDeliveryDate = new Date(req.body.expectedDeliveryDate);
    }
    if (req.body.specialInstructions) {
      order.specialInstructions = req.body.specialInstructions;
    }
    if (req.body.customerRequirements) {
      order.customerRequirements = req.body.customerRequirements;
    }

    // Automatic ERP Handover
    if (!order.erpJobId) {
      order.erpJobId = `JOB-${Date.now().toString().slice(-6)}`;
      order.erpQueueStatus = 'QUEUED';
      order.erpHandoverAt = now;
    }

    await order.save();

    // Trigger originating Lead sync to 'Order Confirmed' (CRM ↔ ERP Connection Layer)
    try {
      const { notifyOrderConfirmed } = require('../../services/crm/leadService');
      await notifyOrderConfirmed(order, req.user);
    } catch (leadSyncErr) {
      console.warn('[SalesOrder] Lead order confirmed notification warning:', leadSyncErr.message);
    }

    // Non-blocking Audit Log & Notification
    recordSalesOrderActivity({
      user: req.user._id,
      actionType: 'APPROVE',
      orderId: order._id,
      orderNumber: order.orderNumber,
      details: { remark, releasedTo: 'Material Receiving' },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    notifySalesOrderEvent({
      type: 'ORDER_CONFIRMED',
      order,
      changedBy: req.user._id,
      note: remark,
    });

    return res.status(200).json({
      success: true,
      message: `Sales Order #${order.orderNumber} successfully confirmed and released for Material Receiving.`,
      erpJobId: order.erpJobId,
      erpQueueStatus: order.erpQueueStatus,
      data: order,
    });
  } catch (error) {
    console.error('Error approving Sales Order:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to approve Sales Order',
      error: error.message,
    });
  }
};

/**
 * 5. AMEND SALES ORDER
 * PRD Rule 2: Once Confirmed, committed fields are LOCKED.
 * Modifications must go through /amend with reason and produce a new amendment entry.
 * Re-opens for approval if commercial or technical/QC fields changed.
 * Access: checkPermission('SALES_ORDER', 'edit')
 */
const amendSalesOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { changedFields = {}, reason, attachments = [] } = req.body;

    const query = getSalesOrderQuery(id);
    if (!query) {
      return res.status(400).json({ success: false, message: 'Invalid Sales Order ID or Order Number' });
    }

    if (!reason || !reason.trim()) {
      return res.status(400).json({
        success: false,
        message: 'An amendment reason is required when submitting a change request.',
      });
    }

    const order = await SalesOrder.findOne(query);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Sales Order not found' });
    }

    // Cancelled / closed orders cannot be amended
    if (['CANCELLED', 'CLOSED', 'BILLED'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot amend order in '${order.status}' status.`,
      });
    }

    const commercialTechnicalKeys = [
      'item',
      'qty',
      'rate',
      'totalOrderValue',
      'customerColourCode',
      'niltoneColourCode',
      'sizeMM',
      'sizeHeight',
      'materialCategory',
    ];

    let requiresReApproval = false;
    const sanitizedChanges = {};

    // Apply allowed modifications
    for (const [key, value] of Object.entries(changedFields)) {
      if (commercialTechnicalKeys.includes(key)) {
        requiresReApproval = true;
      }
      if (key in order) {
        order[key] = value;
        sanitizedChanges[key] = value;
      }
    }

    // If rate or qty changed, recalculate totalOrderValue
    if (sanitizedChanges.qty || sanitizedChanges.rate) {
      order.totalOrderValue = round2((order.qty || 1) * (order.rate || 0));
      sanitizedChanges.totalOrderValue = order.totalOrderValue;
    }

    // Record Amendment Entry
    if (!Array.isArray(order.amendments)) order.amendments = [];
    order.amendments.push({
      changedFields: sanitizedChanges,
      reason: reason.trim(),
      requestedBy: req.user ? req.user._id : null,
      attachments: Array.isArray(attachments) ? attachments : [],
      createdAt: new Date(),
    });

    // Re-open for approval if commercial or technical/QC baseline changed
    if (requiresReApproval) {
      order.status = 'PENDING_APPROVAL';
      order.statusHistory.push({
        status: 'PENDING_APPROVAL',
        changedBy: req.user ? req.user._id : order.createdBy,
        remark: `Amendment requested: ${reason.trim()}. Re-opened for Manager approval.`,
        changedAt: new Date(),
      });
    } else {
      order.statusHistory.push({
        status: order.status,
        changedBy: req.user ? req.user._id : order.createdBy,
        remark: `Minor amendment applied: ${reason.trim()}`,
        changedAt: new Date(),
      });
    }

    order.updatedBy = req.user ? req.user._id : null;
    await order.save();

    // Async Audit & Notification
    recordSalesOrderActivity({
      user: req.user ? req.user._id : null,
      actionType: 'AMEND',
      orderId: order._id,
      orderNumber: order.orderNumber,
      details: { reason, changedFields: sanitizedChanges, requiresReApproval },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    if (requiresReApproval) {
      notifySalesOrderEvent({
        type: 'AMENDMENT_REQUESTED',
        order,
        changedBy: req.user ? req.user._id : null,
        note: reason,
      });
    }

    return res.status(200).json({
      success: true,
      message: requiresReApproval
        ? 'Amendment submitted. Core technical/commercial fields changed; order is now PENDING_APPROVAL.'
        : 'Amendment recorded successfully.',
      data: order,
    });
  } catch (error) {
    console.error('Error amending Sales Order:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to amend Sales Order',
      error: error.message,
    });
  }
};

/**
 * 6. REJECT / CANCEL SALES ORDER
 * PRD Rule 3: Rejection/Cancellation allowed ONLY before Material Receiving challan is logged against the order
 * Blocked once MATERIAL_RECEIVED
 * Access: checkPermission('SALES_ORDER', 'delete')
 */
const rejectSalesOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason = 'Cancelled by customer / sales team' } = req.body;

    const query = getSalesOrderQuery(id);
    if (!query) {
      return res.status(400).json({ success: false, message: 'Invalid Sales Order ID or Order Number' });
    }

    const order = await SalesOrder.findOne(query);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Sales Order not found' });
    }

    // PRD Rule 3: Block if already received or beyond
    const postReceivingStatuses = [
      'MATERIAL_RECEIVED',
      'IN_PRODUCTION',
      'DISPATCHED',
      'BILLED',
      'CLOSED',
    ];

    if (postReceivingStatuses.includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `Cancellation rejected: Order #${order.orderNumber} is already in '${order.status}' stage. Once material has been received at the plant, cancellations must be processed as a Material Rejection / Return flow.`,
      });
    }

    order.status = 'CANCELLED';
    order.cancelledAt = new Date();
    order.cancelledBy = req.user ? req.user._id : null;
    order.cancellationReason = reason.trim();

    if (!Array.isArray(order.statusHistory)) order.statusHistory = [];
    order.statusHistory.push({
      status: 'CANCELLED',
      changedBy: req.user ? req.user._id : order.createdBy,
      remark: reason.trim(),
      changedAt: new Date(),
    });

    await order.save();

    // Async Audit Log
    recordSalesOrderActivity({
      user: req.user ? req.user._id : null,
      actionType: 'CANCEL',
      orderId: order._id,
      orderNumber: order.orderNumber,
      details: { reason: reason.trim() },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    return res.status(200).json({
      success: true,
      message: `Sales Order #${order.orderNumber} has been cancelled successfully.`,
      data: order,
    });
  } catch (error) {
    console.error('Error cancelling Sales Order:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to cancel Sales Order',
      error: error.message,
    });
  }
};

/**
 * 7. GET FULL ORDER HISTORY (statusHistory + amendments)
 */
const getSalesOrderHistory = async (req, res) => {
  try {
    const { id } = req.params;
    const query = getSalesOrderQuery(id);
    if (!query) {
      return res.status(400).json({ success: false, message: 'Invalid Sales Order ID or Order Number' });
    }

    const order = await SalesOrder.findOne(query)
      .populate('statusHistory.changedBy', 'name email role')
      .populate('amendments.requestedBy', 'name email role')
      .populate('amendments.approvedBy', 'name email role')
      .select('orderNumber status statusHistory amendments createdAt updatedAt');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Sales Order not found' });
    }

    // Build unified chronological event list
    const timeline = [];

    (order.statusHistory || []).forEach((sh) => {
      timeline.push({
        type: 'STATUS_CHANGE',
        status: sh.status,
        changedBy: sh.changedBy,
        remark: sh.remark,
        timestamp: sh.changedAt,
      });
    });

    (order.amendments || []).forEach((am) => {
      timeline.push({
        type: 'AMENDMENT',
        reason: am.reason,
        changedFields: am.changedFields,
        requestedBy: am.requestedBy,
        approvedBy: am.approvedBy,
        attachments: am.attachments,
        timestamp: am.createdAt,
      });
    });

    timeline.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    return res.status(200).json({
      success: true,
      orderNumber: order.orderNumber,
      currentStatus: order.status,
      timeline,
      statusHistory: order.statusHistory,
      amendments: order.amendments,
    });
  } catch (error) {
    console.error('Error fetching Sales Order history:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch Sales Order history',
      error: error.message,
    });
  }
};

/**
 * 8. GET PENDING FOR RECEIVING ORDERS (Module 10 feed)
 * Lists orders in RELEASED / READY_FOR_RECEIVING status waiting for security/gate challan intake
 */
const getPendingForReceiving = async (req, res) => {
  try {
    const { search, customer, materialCategory } = req.query;

    const query = {
      isDeleted: false,
      status: { $in: ['CONFIRMED', 'Confirmed', 'RELEASED', 'READY_FOR_RECEIVING'] },
    };

    if (customer) {
      query.customer = customer;
    }

    if (materialCategory) {
      query.materialCategory = materialCategory;
    }

    if (search) {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { orderNumber: searchRegex },
        { customerName: searchRegex },
        { customerCode: searchRegex },
        { item: searchRegex },
      ];
    }

    const pendingOrders = await SalesOrder.find(query)
      .populate('customer', 'customerCode customerName companyName billingAddress deliveryAddress')
      .populate('quotation', 'quotationNumber')
      .sort({ expectedDeliveryDate: 1, createdAt: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: pendingOrders.length,
      data: pendingOrders,
    });
  } catch (error) {
    console.error('Error fetching pending for receiving orders:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch pending receiving orders',
      error: error.message,
    });
  }
};

/**
 * 9. GET SALES SUMMARY & METRICS
 * Target vs Achieved, Pending count, Status breakdown, Conversion Rate
 */
const getSalesOrderSummary = async (req, res) => {
  try {
    const { from, to } = req.query;
    const dateQuery = { isDeleted: false };

    if (from || to) {
      dateQuery.orderDate = {};
      if (from) dateQuery.orderDate.$gte = new Date(from);
      if (to) {
        const toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999);
        dateQuery.orderDate.$lte = toDate;
      }
    }

    // Role restriction
    if (req.user && req.user.role === 'sales_executive') {
      dateQuery.createdBy = req.user._id;
    }

    const [allOrders, approvedQuotesCount] = await Promise.all([
      SalesOrder.find(dateQuery, 'status totalOrderValue grandTotal expectedDeliveryDate createdAt').lean(),
      Quotation.countDocuments({ status: { $in: ['APPROVED', 'ACCEPTED'] }, isDeleted: false }),
    ]);

    const summary = {
      totalOrders: allOrders.length,
      totalOrderValue: 0,
      confirmedOrdersCount: 0,
      confirmedOrderValue: 0,
      pendingApprovalCount: 0,
      readyForReceivingCount: 0,
      inProductionCount: 0,
      dispatchedCount: 0,
      billedCount: 0,
      cancelledCount: 0,
      statusCounts: {},
      conversionRate: 0,
    };

    allOrders.forEach((o) => {
      const val = Number(o.totalOrderValue || o.grandTotal || 0);
      summary.totalOrderValue = round2(summary.totalOrderValue + val);

      summary.statusCounts[o.status] = (summary.statusCounts[o.status] || 0) + 1;

      if (['CONFIRMED', 'RELEASED', 'READY_FOR_RECEIVING', 'MATERIAL_RECEIVED', 'IN_PRODUCTION', 'DISPATCHED', 'BILLED', 'CLOSED'].includes(o.status)) {
        summary.confirmedOrdersCount += 1;
        summary.confirmedOrderValue = round2(summary.confirmedOrderValue + val);
      }

      if (o.status === 'PENDING_APPROVAL') summary.pendingApprovalCount += 1;
      if (o.status === 'RELEASED' || o.status === 'READY_FOR_RECEIVING') summary.readyForReceivingCount += 1;
      if (o.status === 'IN_PRODUCTION') summary.inProductionCount += 1;
      if (o.status === 'DISPATCHED') summary.dispatchedCount += 1;
      if (o.status === 'BILLED') summary.billedCount += 1;
      if (o.status === 'CANCELLED') summary.cancelledCount += 1;
    });

    if (approvedQuotesCount > 0) {
      summary.conversionRate = round2((summary.totalOrders / approvedQuotesCount) * 100);
    }

    return res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    console.error('Error generating Sales Order summary:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate Sales Order summary',
      error: error.message,
    });
  }
};

/**
 * 10. EXPORT SALES ORDERS (CSV Format)
 */
const exportSalesOrders = async (req, res) => {
  try {
    const { status, from, to, customer } = req.query;
    const query = { isDeleted: false };

    if (status) query.status = status;
    if (customer) query.customer = customer;
    if (from || to) {
      query.orderDate = {};
      if (from) query.orderDate.$gte = new Date(from);
      if (to) {
        const toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999);
        query.orderDate.$lte = toDate;
      }
    }

    const orders = await SalesOrder.find(query)
      .populate('customer', 'customerCode customerName companyName')
      .populate('quotation', 'quotationNumber')
      .sort({ orderDate: -1 })
      .lean();

    const headers = [
      'Order Number',
      'Order Date',
      'Quotation Number',
      'Customer Code',
      'Customer Name',
      'Item Description',
      'Quantity',
      'UOM',
      'Size (MM)',
      'Material Category',
      'Customer Colour',
      'Niltone Colour',
      'Rate (INR)',
      'Total Value (INR)',
      'Status',
      'Priority',
      'Expected Delivery Date',
    ];

    const rows = orders.map((o) => [
      `"${o.orderNumber || ''}"`,
      `"${o.orderDate ? new Date(o.orderDate).toISOString().split('T')[0] : ''}"`,
      `"${o.quotationNumber || (o.quotation && o.quotation.quotationNumber) || ''}"`,
      `"${o.customerCode || (o.customer && o.customer.customerCode) || ''}"`,
      `"${(o.customerName || (o.customer && o.customer.customerName) || '').replace(/"/g, '""')}"`,
      `"${(o.item || '').replace(/"/g, '""')}"`,
      o.qty || 0,
      `"${o.uom || 'PCS'}"`,
      o.sizeMM || '',
      `"${o.materialCategory || ''}"`,
      `"${o.customerColourCode || ''}"`,
      `"${o.niltoneColourCode || ''}"`,
      o.rate || 0,
      o.totalOrderValue || 0,
      `"${o.status || ''}"`,
      `"${o.priority || 'NORMAL'}"`,
      `"${o.expectedDeliveryDate ? new Date(o.expectedDeliveryDate).toISOString().split('T')[0] : ''}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="Sales_Orders_${Date.now()}.csv"`);
    return res.status(200).send(csvContent);
  } catch (error) {
    console.error('Error exporting Sales Orders:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to export Sales Orders',
      error: error.message,
    });
  }
};

/**
 * 11. CHECK ADVANCE PAYMENT STATUS (GET /:id/payment-status)
 */
const getSalesOrderPaymentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const query = getSalesOrderQuery(id);
    if (!query) {
      return res.status(400).json({ success: false, message: 'Invalid Sales Order ID or Order Number' });
    }

    const order = await SalesOrder.findOne(query)
      .select('orderNumber totalOrderValue paymentTerms advanceRequired advancePercent status');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Sales Order not found' });
    }

    // Check if Payment records exist for this order
    const Payment = mongoose.models.Payment || mongoose.models.InvoicePayment;
    let totalReceived = 0;
    if (Payment) {
      const payments = await Payment.find({
        $or: [{ salesOrder: order._id }, { orderId: order._id }],
        status: { $in: ['PAID', 'SUCCESS', 'COMPLETED'] },
      }).lean();

      totalReceived = payments.reduce((acc, p) => acc + (p.amount || 0), 0);
    }

    const requiredAdvanceAmount = order.advanceRequired
      ? round2((order.totalOrderValue * (order.advancePercent || 0)) / 100)
      : 0;

    const isAdvanceCleared = !order.advanceRequired || totalReceived >= requiredAdvanceAmount;

    return res.status(200).json({
      success: true,
      orderNumber: order.orderNumber,
      totalOrderValue: order.totalOrderValue,
      paymentTerms: order.paymentTerms,
      advanceRequired: order.advanceRequired,
      advancePercent: order.advancePercent,
      requiredAdvanceAmount,
      totalReceived,
      isAdvanceCleared,
    });
  } catch (error) {
    console.error('Error fetching payment status:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to check payment status',
      error: error.message,
    });
  }
};

/**
 * 12. UPDATE SALES ORDER
 * Route: PUT /api/crm/sales-orders/:id or PATCH /api/crm/sales-orders/:id
 * Direct edit for DRAFT / PENDING_APPROVAL orders.
 * If CONFIRMED/RELEASED, automatically creates an amendment record and manages re-approval.
 */
const updateSalesOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const query = getSalesOrderQuery(id);
    if (!query) {
      return res.status(400).json({ success: false, message: 'Invalid Sales Order ID or Order Number' });
    }

    const order = await SalesOrder.findOne(query);
    if (!order) {
      const OrderModel = mongoose.models.Order || require('../../models/crm/Order').Order;
      const oQuery = mongoose.Types.ObjectId.isValid(id)
        ? { _id: id }
        : { $or: [{ order_id: id }, { orderNumber: id }] };
      const crmOrder = await OrderModel.findOne(oQuery);
      if (crmOrder) {
        const updateData = req.body.changedFields ? { ...req.body.changedFields, ...req.body } : { ...req.body };

        if (updateData.isSpecsConfirmed !== undefined) {
          crmOrder.isSpecsConfirmed = Boolean(updateData.isSpecsConfirmed);
          if (crmOrder.isSpecsConfirmed) {
            crmOrder.status = 'Confirmed';
            crmOrder.confirmed_at = new Date();
          }
        }
        if (updateData.status) {
          const s = String(updateData.status).toLowerCase();
          if (s.includes('confirm')) {
            crmOrder.status = 'Confirmed';
            crmOrder.confirmed_at = new Date();
          } else if (s.includes('draft')) {
            crmOrder.status = 'Draft';
          }
        }
        if (updateData.customerPoNumber !== undefined) crmOrder.customerPoNumber = String(updateData.customerPoNumber).trim();
        if (updateData.customerPoDate !== undefined) crmOrder.customerPoDate = updateData.customerPoDate ? new Date(updateData.customerPoDate) : null;
        if (updateData.customerRequirements !== undefined) crmOrder.customerRequirements = String(updateData.customerRequirements).trim();
        if (updateData.specialInstructions !== undefined) crmOrder.specialInstructions = String(updateData.specialInstructions).trim();
        if (updateData.notes !== undefined) crmOrder.notes = String(updateData.notes).trim();
        if (updateData.priority !== undefined) crmOrder.priority = updateData.priority;
        if (updateData.materialCategory !== undefined) crmOrder.materialCategory = updateData.materialCategory;
        if (updateData.paymentTerms || updateData.payment_terms) crmOrder.payment_terms = (updateData.paymentTerms || updateData.payment_terms).trim();
        if (updateData.advanceRequired !== undefined) crmOrder.advanceRequired = Boolean(updateData.advanceRequired);
        if (updateData.advancePercentage !== undefined || updateData.advancePercent !== undefined) {
          crmOrder.advancePercentage = Number(updateData.advancePercentage ?? updateData.advancePercent ?? 0);
        }
        if (updateData.advancePaid !== undefined) crmOrder.advancePaid = Number(updateData.advancePaid);
        if (updateData.expectedDeliveryDate || updateData.expected_delivery_date) {
          crmOrder.expected_delivery_date = new Date(updateData.expectedDeliveryDate || updateData.expected_delivery_date);
        }

        const incomingProds = updateData.products || updateData.items;
        if (incomingProds && Array.isArray(incomingProds) && incomingProds.length > 0) {
          crmOrder.products = incomingProds.map(p => ({
            product: (p.product || p.productOrService || p.name || 'Powder Coating Service').toString().trim(),
            description: p.description || '',
            quantity: Math.max(0.0001, Number(p.quantity || p.qty || 1)),
            rate: Math.max(0, Number(p.rate || p.unitPrice || 0)),
            amount: Number(p.amount) || ((Number(p.quantity || 1)) * (Number(p.rate || 0))),
            uom: p.uom || p.unit || 'PCS',
            unit: p.unit || p.uom || 'PCS',
            customerColourCode: p.customerColourCode || '',
            niltoneColourCode: p.niltoneColourCode || p.colourCode || '',
            colourCode: p.colourCode || p.niltoneColourCode || ''
          }));
          crmOrder.total_quantity = crmOrder.products.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
          crmOrder.amount = crmOrder.products.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
        }

        await crmOrder.save();

        return res.status(200).json({
          success: true,
          message: `Order #${crmOrder.order_id || crmOrder.orderNumber} updated & confirmed successfully`,
          data: crmOrder,
        });
      }
      return res.status(404).json({ success: false, message: 'Sales Order not found' });
    }

    // Role-based authorization for sales_executive (can only edit own orders)
    if (req.user && req.user.role === 'sales_executive' && order.createdBy && order.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You can only edit your own Sales Orders',
      });
    }

    // Check if order can be edited
    const terminalStatuses = ['CANCELLED', 'CLOSED', 'BILLED'];
    if (terminalStatuses.includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot update Sales Order in '${order.status}' status.`,
      });
    }

    // Support flat body or body.changedFields
    const updateData = req.body.changedFields ? { ...req.body.changedFields, ...req.body } : { ...req.body };
    delete updateData.changedFields;
    delete updateData._id;
    delete updateData.orderNumber; // Order number is immutable
    delete updateData.quotation; // Quotation reference is immutable
    delete updateData.isDeleted;

    // Updatable scalar fields
    const editableScalarFields = [
      'item',
      'qty',
      'rate',
      'customerColourCode',
      'niltoneColourCode',
      'sizeHeight',
      'uom',
      'sizeMM',
      'materialCategory',
      'expectedDeliveryDate',
      'priority',
      'paymentTerms',
      'advanceRequired',
      'advancePercent',
      'advancePercentage',
      'advanceAmount',
      'advancePaid',
      'customerRequirements',
      'specialInstructions',
      'customerPoNumber',
      'customerPoDate',
      'productionStatus',
      'productionStage',
      'notes',
      'isSpecsConfirmed',
    ];

    let coreFieldsChanged = false;
    const changedFieldsLog = {};

    editableScalarFields.forEach((field) => {
      if (updateData[field] !== undefined) {
        if (field === 'expectedDeliveryDate' || field === 'customerPoDate') {
          order[field] = updateData[field] ? new Date(updateData[field]) : null;
        } else if (field === 'qty' || field === 'rate' || field === 'sizeMM' || field === 'advancePercent' || field === 'advancePercentage' || field === 'advanceAmount' || field === 'advancePaid') {
          order[field] = Number(updateData[field]);
        } else if (field === 'advanceRequired' || field === 'isSpecsConfirmed') {
          order[field] = Boolean(updateData[field]);
        } else {
          order[field] = updateData[field];
        }
        changedFieldsLog[field] = order[field];
        if (['item', 'qty', 'rate', 'materialCategory', 'customerColourCode', 'niltoneColourCode'].includes(field)) {
          coreFieldsChanged = true;
        }
      }
    });

    if (updateData.notes !== undefined) {
      order.productionNotes = updateData.notes;
    }

    // Line Items update (if provided)
    const rawItems = updateData.items || updateData.products;
    if (Array.isArray(rawItems) && rawItems.length > 0) {
      order.items = rawItems.map(it => {
        const qty = Math.max(0.0001, Number(it.quantity || it.qty || 1));
        const rate = Math.max(0, Number(it.rate || it.unitPrice || 0));
        const amt = Number(it.amount || round2(qty * rate));
        return {
          product: it.product || it.productOrService || 'Powder Coating Service',
          description: it.description || '',
          quantity: qty,
          unit: it.unit || it.uom || 'PCS',
          uom: it.uom || it.unit || 'PCS',
          rate: rate,
          discount: Number(it.discount || 0),
          tax: Number(it.tax || 18),
          amount: amt,
          customerColourCode: it.customerColourCode || '',
          colourCode: it.colourCode || it.customerColourCode || '',
          niltoneColourCode: it.niltoneColourCode || it.colourCode || '',
          sizeMm: String(it.sizeMm || it.sizeMM || ''),
        };
      });

      const totalAmt = order.items.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);
      order.totalOrderValue = totalAmt;
      order.grandTotal = totalAmt;
      order.qty = order.items.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);
      changedFieldsLog.items = order.items;
      changedFieldsLog.totalOrderValue = totalAmt;
      coreFieldsChanged = true;
    } else if (updateData.qty !== undefined || updateData.rate !== undefined) {
      order.totalOrderValue = round2((order.qty || 1) * (order.rate || 0));
      changedFieldsLog.totalOrderValue = order.totalOrderValue;
    }

    // Attachments update (if provided)
    if (Array.isArray(updateData.attachments)) {
      order.attachments = updateData.attachments;
      changedFieldsLog.attachments = updateData.attachments;
    }

    if (updateData.status && updateData.status !== order.status) {
      order.status = updateData.status;
      if (!Array.isArray(order.statusHistory)) order.statusHistory = [];
      order.statusHistory.push({
        status: updateData.status,
        changedBy: req.user ? req.user._id : null,
        remark: updateData.remark || `Status changed to ${updateData.status}`,
        changedAt: new Date(),
      });
    }

    if (order.isSpecsConfirmed) {
      order.status = 'CONFIRMED';
      order.confirmedAt = new Date();
    }

    if (updateData.productionStatus) {
      order.productionStatus = updateData.productionStatus;
      order.productionStage = updateData.productionStatus;
    }

    // If order is already CONFIRMED or RELEASED and core commercial/technical specs changed by sales executive without status override:
    const isAlreadyApproved = ['CONFIRMED', 'RELEASED'].includes(order.status);
    if (isAlreadyApproved && coreFieldsChanged && req.user && req.user.role === 'sales_executive' && !updateData.status) {
      const reason = updateData.reason || updateData.remark || 'Order specifications updated';
      if (!Array.isArray(order.amendments)) order.amendments = [];
      order.amendments.push({
        changedFields: changedFieldsLog,
        reason: reason.trim(),
        requestedBy: req.user ? req.user._id : null,
        attachments: Array.isArray(updateData.attachments) ? updateData.attachments : [],
        createdAt: new Date(),
      });

      // Require re-approval from manager
      order.status = 'PENDING_APPROVAL';
      if (!Array.isArray(order.statusHistory)) order.statusHistory = [];
      order.statusHistory.push({
        status: 'PENDING_APPROVAL',
        changedBy: req.user ? req.user._id : null,
        remark: `Order updated with core changes: ${reason.trim()}. Re-opened for Manager approval.`,
        changedAt: new Date(),
      });
    } else {
      if (!Array.isArray(order.statusHistory)) order.statusHistory = [];
      order.statusHistory.push({
        status: order.status,
        changedBy: req.user ? req.user._id : null,
        remark: updateData.remark || updateData.reason || 'Sales Order updated successfully',
        changedAt: new Date(),
      });
    }

    order.updatedBy = req.user ? req.user._id : null;
    await order.save();

    // Async Activity Log
    recordSalesOrderActivity({
      user: req.user ? req.user._id : null,
      actionType: 'UPDATE',
      orderId: order._id,
      orderNumber: order.orderNumber,
      details: { changedFields: changedFieldsLog },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    return res.status(200).json({
      success: true,
      message: (isAlreadyApproved && coreFieldsChanged)
        ? `Sales Order #${order.orderNumber} updated. Core fields changed; status is now PENDING_APPROVAL.`
        : `Sales Order #${order.orderNumber} updated successfully.`,
      data: order,
    });
  } catch (error) {
    console.error('Error updating Sales Order:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update Sales Order',
      error: error.message,
    });
  }
};

/**
 * 13. DELETE SALES ORDER
 * Route: DELETE /api/crm/sales-orders/:id
 * Soft deletes the sales order if material has not yet arrived.
 */
const deleteSalesOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason = 'Order deleted by user' } = req.body || {};

    const query = getSalesOrderQuery(id);
    if (!query) {
      return res.status(400).json({ success: false, message: 'Invalid Sales Order ID or Order Number' });
    }

    let order = await SalesOrder.findOne(query);
    if (!order) {
      // Check Order collection as fallback
      const Order = mongoose.models.Order || require('../../models/crm/Order');
      const oQuery = mongoose.Types.ObjectId.isValid(id)
        ? { _id: id }
        : { $or: [{ order_id: id }, { orderNumber: id }] };
      const crmOrder = await Order.findOne(oQuery);
      if (crmOrder) {
        await Order.findByIdAndDelete(crmOrder._id);
        return res.status(200).json({
          success: true,
          message: `Order ${crmOrder.order_id || crmOrder.orderNumber} deleted successfully`,
          data: { _id: crmOrder._id, isDeleted: true },
        });
      }
      return res.status(404).json({ success: false, message: 'Sales Order not found' });
    }

    // Role-based authorization for sales_executive (can only delete own orders)
    if (req.user && req.user.role === 'sales_executive' && order.createdBy && order.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You can only delete your own Sales Orders',
      });
    }

    // Block deletion if material is already received or order is in production/delivered/billed
    const blockedStatuses = [
      'MATERIAL_RECEIVED',
      'IN_PRODUCTION',
      'PARTIALLY_DELIVERED',
      'DELIVERED',
      'BILLED',
    ];
    if (blockedStatuses.includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete Sales Order #${order.orderNumber}: Order is in '${order.status}' stage. Material has already entered the plant or production cycle. Please use the Material Return/Rejection process.`,
      });
    }

    const now = new Date();
    await SalesOrder.updateOne(
      { _id: order._id },
      {
        $set: {
          isDeleted: true,
          deletedAt: now,
          deletedBy: req.user ? req.user._id : null,
          status: 'CANCELLED',
          cancellationReason: reason.trim(),
        },
        $push: {
          statusHistory: {
            status: 'CANCELLED',
            changedBy: req.user ? req.user._id : null,
            remark: `Sales Order deleted: ${reason.trim()}`,
            changedAt: now,
          },
        },
      },
      { runValidators: false }
    );

    // Also deactivate/delete associated customer if no other active sales orders exist or if explicitly requested
    let customerDeleted = false;
    const shouldDeleteCustomer = req.body?.deleteCustomer === true ||
      req.query?.deleteCustomer === 'true' ||
      req.query?.deleteCustomer === '1';

    if (order.customer) {
      const custId = order.customer._id || order.customer;
      const otherOrdersCount = await SalesOrder.countDocuments({
        customer: custId,
        _id: { $ne: order._id },
        isDeleted: false,
      });

      if (shouldDeleteCustomer || otherOrdersCount === 0) {
        await Customer.findByIdAndUpdate(custId, {
          $set: {
            isDeleted: true,
            status: 'Inactive',
            isActive: false,
            updatedBy: req.user ? req.user._id : null,
          },
        });
        customerDeleted = true;
      }
    }

    // Async Audit Log
    recordSalesOrderActivity({
      user: req.user ? req.user._id : null,
      actionType: 'DELETE',
      orderId: order._id,
      orderNumber: order.orderNumber,
      details: { reason: reason.trim(), customerDeleted },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    return res.status(200).json({
      success: true,
      message: `Sales Order #${order.orderNumber} deleted successfully.${customerDeleted ? ' Associated customer record was also removed.' : ''}`,
      data: {
        _id: order._id,
        orderNumber: order.orderNumber,
        isDeleted: true,
        customerDeleted,
      },
    });
  } catch (error) {
    console.error('Error deleting Sales Order:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete Sales Order',
      error: error.message,
    });
  }
};

// Backward compatibility alias methods
const confirmSalesOrder = approveSalesOrder;
const createSalesOrderFromQuotation = async (req, res) => {
  req.body.quotationId = req.params.quotationId || req.body.quotationId;
  return createSalesOrder(req, res);
};
const updateSalesOrderStatus = async (req, res) => {
  const { status, remark } = req.body;
  if (status === 'CONFIRMED') return approveSalesOrder(req, res);
  if (status === 'CANCELLED') {
    req.body.reason = remark || 'Cancelled via status update';
    return rejectSalesOrder(req, res);
  }
  req.body.changedFields = { status };
  req.body.reason = remark || `Status changed to ${status}`;
  return amendSalesOrder(req, res);
};

module.exports = {
  createSalesOrder,
  getSalesOrders,
  getSalesOrderById,
  approveSalesOrder,
  amendSalesOrder,
  rejectSalesOrder,
  getSalesOrderHistory,
  getPendingForReceiving,
  getSalesOrderSummary,
  exportSalesOrders,
  getSalesOrderPaymentStatus,

  // Compatibility aliases
  confirmSalesOrder,
  deleteSalesOrder,
  createSalesOrderFromQuotation,
  updateSalesOrder,
  updateSalesOrderStatus,
};
