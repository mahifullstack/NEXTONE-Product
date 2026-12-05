const mongoose = require('mongoose');
const { Order, ORDER_STATUSES, PRODUCTION_STATUSES } = require('../../models/crm/Order');
const { Quotation } = require('../../models/crm/Quotation');
const { LeadCustomer } = require('../../models/crm/LeadCustomer');
const Customer = require('../../models/Customer');
const { logCustomerHistory } = require('../../services/crm/customerHistoryService');
const { pushOrderToErp } = require('../../services/crm/erpIntegrationService');

/**
 * Smart query resolver for CRM Order:
 * Matches by MongoDB _id, order_id (e.g. ORD-123456-7890), or orderNumber
 */
const getOrderQuery = (identifier) => {
  if (!identifier) return null;
  const str = identifier.toString().trim();
  const escaped = str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (mongoose.Types.ObjectId.isValid(str)) {
    return {
      $or: [
        { _id: new mongoose.Types.ObjectId(str) },
        { order_id: str },
        { orderNumber: str }
      ],
    };
  }
  return {
    $or: [
      { order_id: new RegExp('^' + escaped + '$', 'i') },
      { orderNumber: new RegExp('^' + escaped + '$', 'i') }
    ],
  };
};

/**
 * @desc    Create a new Order (from Approved Quotation or direct repeat order)
 * @route   POST /api/crm/orders or /api/orders
 * @access  Private
 */
const createOrder = async (req, res, next) => {
  try {
    const {
      customer_id,
      lead_id,
      converted_from_quotation_id,
      quotation_id,
      products,
      amount,
      responsible_employee,
      order_date,
      expected_delivery_date,
      payment_terms,
      notes,
    } = req.body;

    const targetCustomerId = customer_id || lead_id;
    const targetQuotationId = converted_from_quotation_id || quotation_id;

    let customerDoc;
    let quoteDoc = null;
    let orderProducts = products;
    let orderAmount = amount;

    if (!orderProducts || !Array.isArray(orderProducts) || orderProducts.length === 0) {
      orderProducts = req.body.items || req.body.orderProducts || [];
    }

    if (targetQuotationId) {
      let quote = null;
      if (mongoose.Types.ObjectId.isValid(targetQuotationId)) {
        quote = await Quotation.findById(targetQuotationId);
      }
      if (!quote) {
        quote = (await Quotation.findOne({ quotation_no: targetQuotationId })) ||
          (await Quotation.findOne({ quotationNumber: targetQuotationId })) ||
          (await Quotation.findOne({ quotationNo: targetQuotationId }));
      }
      if (!quote) {
        return res.status(404).json({
          success: false,
          message: 'Referenced Quotation not found',
        });
      }
      quoteDoc = quote;

      // Spec rule: Order can only be created after Quotation is Approved or Accepted
      if (!['Approved', 'APPROVED', 'Accepted', 'ACCEPTED'].includes(quote.status)) {
        return res.status(400).json({
          success: false,
          message: `Quotation must be 'Approved' or 'Accepted' before converting to Order. Current status: '${quote.status}'`,
        });
      }

      const rawCustId = quote.customerId || quote.customer_id || targetCustomerId;
      if (rawCustId && mongoose.Types.ObjectId.isValid(rawCustId)) {
        customerDoc = (await LeadCustomer.findById(rawCustId)) || (await Customer.findById(rawCustId));
      }
      if (!customerDoc && targetCustomerId && mongoose.Types.ObjectId.isValid(targetCustomerId)) {
        customerDoc = (await LeadCustomer.findById(targetCustomerId)) || (await Customer.findById(targetCustomerId));
      }
      if (!customerDoc) {
        const targetName = quote.customerName || quote.companyName || req.body.customer_name || req.body.customer || req.body.company;
        if (targetName) {
          customerDoc = (await LeadCustomer.findOne({ companyName: new RegExp('^' + targetName.trim() + '$', 'i') })) ||
            (await Customer.findOne({ customerName: new RegExp('^' + targetName.trim() + '$', 'i') }));
        }
      }
      if (!customerDoc) {
        const compName = quote.customerName || quote.companyName || req.body.customer_name || req.body.customer || 'Customer Account';
        const contactMob = (quote.contactPerson && quote.contactPerson.mobile) || '9876543210';
        customerDoc = await LeadCustomer.create({
          companyName: compName,
          customerId: 'CUST-' + Math.floor(100000 + Math.random() * 900000),
          contactPersons: [{
            name: (quote.contactPerson && quote.contactPerson.name) || 'Primary Contact',
            mobile: contactMob,
            email: (quote.contactPerson && quote.contactPerson.email) || '',
            isPrimary: true,
          }],
          mobile: contactMob,
          city: 'Ahmedabad',
          productRequirement: 'General Order Requirement',
          stage: 'Order',
          priority: 'Medium',
          owner: req.user._id,
          createdBy: req.user._id,
        });
      }

      if (!orderProducts || !Array.isArray(orderProducts) || orderProducts.length === 0) {
        orderProducts = (quote.products && quote.products.length > 0 ? quote.products : quote.items) || [];
      }
      if (!orderAmount) {
        orderAmount = quote.totalAmount || quote.amount || quote.subTotal || quote.grandTotal || 0;
      }
    } else {
      if (targetCustomerId && mongoose.Types.ObjectId.isValid(targetCustomerId)) {
        customerDoc = (await LeadCustomer.findById(targetCustomerId)) || (await Customer.findById(targetCustomerId));
      }
      if (!customerDoc) {
        const targetName = req.body.customer_name || req.body.customer || req.body.company || req.body.companyName || req.body.customerName;
        if (targetName) {
          customerDoc = (await LeadCustomer.findOne({ companyName: new RegExp('^' + targetName.trim() + '$', 'i') })) ||
            (await Customer.findOne({ customerName: new RegExp('^' + targetName.trim() + '$', 'i') })) ||
            (await Customer.findOne({ companyName: new RegExp('^' + targetName.trim() + '$', 'i') }));
        }
      }
      if (!customerDoc) {
        const compName = req.body.customer_name || req.body.customer || req.body.company || req.body.companyName || req.body.customerName || 'Customer Account';
        const contactMob = req.body.customerContactMobile || '9876543210';
        customerDoc = await LeadCustomer.create({
          companyName: compName,
          customerId: 'CUST-' + Math.floor(100000 + Math.random() * 900000),
          contactPersons: [{
            name: compName,
            mobile: contactMob,
            email: '',
            isPrimary: true,
          }],
          mobile: contactMob,
          city: req.body.customerCity || 'Ahmedabad',
          productRequirement: 'General Order Requirement',
          stage: 'Order',
          priority: 'Medium',
          owner: req.user ? req.user._id : undefined,
          createdBy: req.user ? req.user._id : undefined,
        });
      }
    }
    if (!expected_delivery_date) {
      return res.status(400).json({
        success: false,
        message: 'Expected delivery date is mandatory on Order',
      });
    }

    // Spec rule: Payment Terms must be set/selected at Order stage
    if (!payment_terms || payment_terms.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Payment terms are mandatory on Order',
      });
    }

    if (!orderProducts || !Array.isArray(orderProducts) || orderProducts.length === 0) {
      orderProducts = [{ product: 'Powder Coating', quantity: 1, rate: Number(orderAmount) || 0, amount: Number(orderAmount) || 0 }];
    }

    const quoteItems = (quoteDoc && ((quoteDoc.products && quoteDoc.products.length > 0 ? quoteDoc.products : quoteDoc.items) || [])) || [];

    const normalizedProducts = orderProducts.map((it, idx) => {
      const productName = (
        it.product ||
        it.productOrService ||
        it.product_name ||
        it.productName ||
        it.name ||
        it.item ||
        it.item_name ||
        it.title ||
        it.description ||
        'Powder Coating'
      ).toString().trim();

      const matchingQuoteItem = quoteItems[idx] || quoteItems.find(q => (q.product || q.productOrService || q.name) === productName);

      const custColor = (it.customerColourCode || (matchingQuoteItem && matchingQuoteItem.customerColourCode) || '').toString().trim();
      const nilColor = (it.niltoneColourCode || it.colourCode || (matchingQuoteItem && (matchingQuoteItem.colourCode || matchingQuoteItem.niltoneColourCode)) || '').toString().trim();

      const qty = Number(it.quantity || it.qty || 1) || 1;
      const rate = Number(it.rate || it.unitPrice || it.price || 0) || 0;
      const amt = it.amount !== undefined && it.amount !== null && !isNaN(it.amount)
        ? Number(it.amount)
        : qty * rate;

      return {
        product: productName || 'Powder Coating',
        productOrService: productName || 'Powder Coating',
        quantity: qty,
        rate: rate,
        amount: amt,
        uom: it.uom || it.unit || 'PCS',
        unit: it.unit || it.uom || 'PCS',
        description: it.description || '',
        customerColourCode: custColor,
        niltoneColourCode: nilColor,
        colourCode: nilColor,
      };
    });

    const total_quantity = normalizedProducts.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
    const calculatedAmount = orderAmount !== undefined && orderAmount !== null && !isNaN(orderAmount)
      ? Number(orderAmount)
      : normalizedProducts.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const assignedEmployee = (responsible_employee && mongoose.Types.ObjectId.isValid(responsible_employee))
      ? responsible_employee
      : ((customerDoc.owner && mongoose.Types.ObjectId.isValid(customerDoc.owner))
        ? customerDoc.owner
        : req.user._id);

    const resolvedCompName = customerDoc.companyName || customerDoc.company || customerDoc.displayName || customerDoc.name || req.body.companyName || req.body.customerName || req.body.customer || '';

    const order = new Order({
      customer_id: customerDoc._id,
      customer_name: resolvedCompName,
      company_name: resolvedCompName,
      companyName: resolvedCompName,
      customerName: resolvedCompName,
      company: resolvedCompName,
      customer: resolvedCompName,
      converted_from_quotation_id: targetQuotationId || null,
      products: normalizedProducts,
      total_quantity,
      amount: calculatedAmount,
      responsible_employee: assignedEmployee,
      order_date: order_date || new Date(),
      expected_delivery_date: new Date(expected_delivery_date),
      payment_terms: payment_terms.trim(),
      status: 'Draft',
      production_status: 'Pending',
      notes: notes || '',
      created_by: req.user._id,
    });

    await order.save();

    // Increment orders count on Customer (supporting repeat orders)
    if (customerDoc) {
      try {
        customerDoc.ordersCount = (Number(customerDoc.ordersCount) || 0) + 1;
        customerDoc.totalOrderAmount = (Number(customerDoc.totalOrderAmount) || 0) + (Number(order.amount) || 0);
        customerDoc.stage = 'Order';
        if (!Array.isArray(customerDoc.statusHistory)) {
          customerDoc.statusHistory = [];
        }
        customerDoc.statusHistory.push({
          stage: 'Order',
          changedBy: req.user?._id || req.user?.id,
          timestamp: new Date(),
          remark: `Order ${order.order_id} created`,
        });
        await customerDoc.save();
      } catch (custErr) {
        console.warn('[createOrder] Safe customerDoc update notice:', custErr?.message);
      }
    }

    try {
      await logCustomerHistory({
        customer_id: customerDoc?._id || customerDoc?.id,
        order_id: order._id,
        action_type: 'ORDER_CREATED',
        title: `Order Created (${order.order_id})`,
        description: `Order created for ₹${order.amount}. Expected delivery: ${new Date(expected_delivery_date).toLocaleDateString()}. Payment Terms: ${payment_terms}`,
        entity_type: 'Order',
        entity_id: order._id,
        performed_by: req.user?._id || req.user?.id,
      });
    } catch (histErr) {
      console.warn('[createOrder] Safe logCustomerHistory notice:', histErr?.message);
    }

    return res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Confirm order and trigger ERP integration webhook
 * @route   POST /api/crm/orders/:id/confirm or /api/orders/:id/confirm
 * @access  Private
 */
const confirmOrder = async (req, res, next) => {
  try {
    const rawId = req.params.id;
    const query = getOrderQuery(rawId);
    let order = query ? await Order.findOne(query) : await Order.findById(rawId);

    if (!order) {
      // Fallback: Check if it exists in SalesOrder collection!
      const SalesOrder = mongoose.models.SalesOrder || require('../../models/crm/SalesOrder');
      const soQuery = mongoose.Types.ObjectId.isValid(rawId)
        ? { $or: [{ _id: rawId }, { 'items._id': rawId }] }
        : { orderNumber: new RegExp('^' + rawId.toString().trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i') };

      const salesOrder = await SalesOrder.findOne(soQuery);
      if (salesOrder) {
        const now = new Date();
        const erpJobId = salesOrder.erpJobId || `JOB-${Date.now().toString().slice(-6)}`;
        const remark = req.body?.remark || 'Order confirmed and handed over to ERP Production';

        await SalesOrder.updateOne(
          { _id: salesOrder._id },
          {
            $set: {
              status: 'CONFIRMED',
              productionStatus: 'IN_PRODUCTION',
              productionStage: 'IN_PRODUCTION',
              approvedBy: req.user?._id || salesOrder.createdBy || null,
              confirmedAt: now,
              erpJobId,
              erpQueueStatus: 'QUEUED',
              erpHandoverAt: now,
              ...(req.body.materialCategory ? { materialCategory: req.body.materialCategory } : {}),
              ...(req.body.priority ? { priority: req.body.priority.toUpperCase() } : {}),
              ...(req.body.expectedDeliveryDate ? { expectedDeliveryDate: new Date(req.body.expectedDeliveryDate) } : {}),
              ...(req.body.customerPoNumber ? { customerPoNumber: req.body.customerPoNumber } : {}),
              ...(req.body.customerPoDate ? { customerPoDate: new Date(req.body.customerPoDate) } : {}),
              ...(req.body.specialInstructions ? { specialInstructions: req.body.specialInstructions } : {}),
              ...(req.body.customerRequirements ? { customerRequirements: req.body.customerRequirements } : {}),
            },
            $push: {
              statusHistory: {
                status: 'CONFIRMED',
                changedBy: req.user?._id || null,
                remark,
                changedAt: now,
              },
            },
          },
          { runValidators: false }
        );

        // Also notify lead if any
        try {
          const { notifyOrderConfirmed } = require('../../services/crm/leadService');
          await notifyOrderConfirmed(salesOrder, req.user);
        } catch (e) {
          // non-blocking
        }

        return res.status(200).json({
          success: true,
          message: `Sales Order #${salesOrder.orderNumber} confirmed and handed over to ERP Production!`,
          data: {
            ...salesOrder.toObject(),
            status: 'CONFIRMED',
            production_status: 'In Production',
            productionStatus: 'IN_PRODUCTION',
            erpJobId,
          },
        });
      }

      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    order.status = 'Confirmed';
    order.confirmed_at = new Date();
    order.production_status = 'In Production';

    // Auto update customer stage to 'Order Confirmed'
    const customer = await LeadCustomer.findById(order.customer_id);
    if (customer) {
      try {
        customer.stage = 'Order Confirmed';
        if (!Array.isArray(customer.statusHistory)) {
          customer.statusHistory = [];
        }
        customer.statusHistory.push({
          stage: 'Order Confirmed',
          changedBy: req.user?._id || req.user?.id,
          timestamp: new Date(),
          remark: `Order ${order.order_id} confirmed by customer`,
        });
        await customer.save();
      } catch (custErr) {
        console.warn('[confirmOrder] Safe customer statusHistory notice:', custErr?.message);
      }
    }

    // Trigger ERP Production Push via pluggable service
    const erpResult = await pushOrderToErp({
      order_id: order.order_id,
      customer_id: customer ? customer.customerId : order.customer_id,
      customer_name: customer ? customer.companyName : '',
      products: order.products,
      total_quantity: order.total_quantity,
      amount: order.amount,
      payment_terms: order.payment_terms,
      expected_delivery_date: order.expected_delivery_date,
      confirmed_at: order.confirmed_at,
    });

    order.erp_synced = true;
    order.erp_sync_timestamp = new Date();
    order.erp_reference_id = erpResult.erpReferenceId;
    await order.save();

    // Handover to ERP: Create or Update SalesOrder as CONFIRMED for ERP Sales Orders & Material Receiving
    try {
      const SalesOrder = mongoose.models.SalesOrder || require('../../models/crm/SalesOrder');
      const soNumber = order.order_id.startsWith('SO-') ? order.order_id : `SO-${order.order_id}`;
      const firstItem = (order.products && order.products[0]) || {};

      const salesOrderPayload = {
        orderNumber: soNumber,
        crmOrderId: order._id,
        crmOrderNumber: order.order_id,
        orderDate: order.order_date || new Date(),
        customer: order.customer_id,
        customerName: customer ? customer.companyName : '',
        companyName: customer ? customer.companyName : '',
        customerCode: customer ? customer.customerId : '',
        quotation: order.converted_from_quotation_id || undefined,
        leadId: order.customer_id,
        item: firstItem.product || 'Powder Coating Service',
        qty: order.total_quantity || 1,
        rate: firstItem.rate || 0,
        totalOrderValue: order.amount,
        grandTotal: order.amount,
        items: (order.products || []).map(p => ({
          product: p.product,
          productOrService: p.product,
          quantity: p.quantity,
          rate: p.rate,
          amount: p.amount,
          uom: p.uom || 'PCS',
          customerColourCode: p.customerColourCode || '',
          niltoneColourCode: p.niltoneColourCode || p.colourCode || '',
          colourCode: p.colourCode || p.niltoneColourCode || '',
        })),
        paymentTerms: req.body.paymentTerms || order.payment_terms,
        expectedDeliveryDate: req.body.expectedDeliveryDate ? new Date(req.body.expectedDeliveryDate) : order.expected_delivery_date,
        priority: req.body.priority ? req.body.priority.toUpperCase() : (order.priority || 'NORMAL'),
        materialCategory: req.body.materialCategory || order.material_category || 'WITH_PRETREATMENT',
        customerPoNumber: req.body.customerPoNumber || order.customer_po_number || '',
        customerPoDate: req.body.customerPoDate ? new Date(req.body.customerPoDate) : (order.customer_po_date || null),
        specialInstructions: req.body.specialInstructions || order.notes || '',
        customerRequirements: req.body.customerRequirements || order.notes || '',
        technicalParams: {},
        qcParams: {},
        status: 'CONFIRMED',
        productionStatus: 'IN_PRODUCTION',
        productionStage: 'IN_PRODUCTION',
        approvedBy: req.user?._id || null,
        confirmedAt: order.confirmed_at || new Date(),
        erpJobId: order.erp_reference_id || `JOB-${Date.now().toString().slice(-6)}`,
        erpQueueStatus: 'QUEUED',
        erpHandoverAt: new Date(),
        createdBy: req.user?._id || order.created_by || null,
      };

      const salesOrderDoc = await SalesOrder.findOneAndUpdate(
        { $or: [{ crmOrderId: order._id }, { crmOrderNumber: order.order_id }, { orderNumber: soNumber }, { orderNumber: order.order_id }] },
        {
          $set: salesOrderPayload,
          $push: {
            statusHistory: {
              status: 'CONFIRMED',
              changedBy: req.user?._id || null,
              remark: 'Customer Order confirmed in CRM and handed over to ERP Production',
              changedAt: new Date(),
            },
          },
        },
        { upsert: true, new: true, runValidators: false }
      );

      if (salesOrderDoc && salesOrderDoc._id) {
        order.salesOrderId = salesOrderDoc._id;
        order.salesOrderNumber = salesOrderDoc.orderNumber;
        await order.save();
      }
    } catch (soSyncErr) {
      console.warn('[OrderController] SalesOrder confirm handover warning:', soSyncErr.message);
    }

    await logCustomerHistory({
      customer_id: order.customer_id,
      order_id: order._id,
      action_type: 'ORDER_CONFIRMED',
      title: `Order Confirmed & Pushed to ERP (${order.order_id})`,
      description: `Order confirmed. ERP Ref: ${erpResult.erpReferenceId}. Production started.`,
      entity_type: 'Order',
      entity_id: order._id,
      performed_by: req.user._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Order confirmed and successfully dispatched to ERP Production',
      data: order,
      erp: erpResult,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all orders with sales visibility scoping
 * @route   GET /api/crm/orders or /api/orders
 * @access  Private (scoped)
 */
const getOrders = async (req, res, next) => {
  try {
    const { customer_id, status, production_status } = req.query;
    const filter = { ...req.orderScope };

    if (customer_id) filter.customer_id = customer_id;
    if (status) filter.status = status;
    if (production_status) filter.production_status = production_status;

    const orders = await Order.find(filter)
      .populate('customer_id', 'companyName mobile customerId city')
      .populate('responsible_employee', 'name email role')
      .populate('converted_from_quotation_id', 'quotation_no version items products customer_id company_name')
      .sort({ createdAt: -1 });

    // Collect all unpopulated customer_ids (e.g. if customer_id references Customer rather than LeadCustomer)
    const missingCustomerIds = [];
    orders.forEach(o => {
      const c = o.customer_id;
      if (!c || typeof c !== 'object' || (!c.companyName && !c.name)) {
        const rawId = o.get ? o.get('customer_id') : (o.customer_id?._id || o.customer_id);
        if (rawId && mongoose.Types.ObjectId.isValid(rawId)) {
          missingCustomerIds.push(rawId);
        }
      }
    });

    const custMap = {};
    if (missingCustomerIds.length > 0) {
      try {
        const Customer = mongoose.models.Customer || require('../../models/Customer');
        const foundCustomers = await Customer.find({ _id: { $in: missingCustomerIds } }).lean();
        foundCustomers.forEach(c => {
          custMap[String(c._id)] = c;
        });
      } catch (err) {}

      try {
        const { LeadCustomer } = require('../../models/crm/LeadCustomer');
        const remaining = missingCustomerIds.filter(id => !custMap[String(id)]);
        if (remaining.length > 0) {
          const foundLeads = await LeadCustomer.find({ _id: { $in: remaining } }).lean();
          foundLeads.forEach(l => {
            custMap[String(l._id)] = l;
          });
        }
      } catch (err) {}
    }

    const enrichedOrders = orders.map((order) => {
      const ordObj = order.toObject ? order.toObject() : { ...order };
      const rawCustId = ordObj.customer_id?._id || ordObj.customer_id || order.get?.('customer_id');
      const fallbackCust = custMap[String(rawCustId)] || null;

      const populatedCust = (ordObj.customer_id && typeof ordObj.customer_id === 'object' && (ordObj.customer_id.companyName || ordObj.customer_id.name))
        ? ordObj.customer_id
        : fallbackCust;

      const compName =
        ordObj.companyName ||
        ordObj.customerName ||
        ordObj.company_name ||
        ordObj.customer_name ||
        ordObj.company ||
        (populatedCust ? (populatedCust.companyName || populatedCust.displayName || populatedCust.company || populatedCust.name || populatedCust.customerName) : '') ||
        '';

      if (!ordObj.customer_id || typeof ordObj.customer_id !== 'object') {
        ordObj.customer_id = {
          _id: populatedCust?._id || rawCustId || null,
          companyName: compName || 'Customer Account',
          company: compName || 'Customer Account',
          customerName: compName || 'Customer Account',
          name: compName || 'Customer Account',
          mobile: populatedCust?.mobile || populatedCust?.phone || '',
          customerId: populatedCust?.customerId || populatedCust?.customerCode || '',
          city: populatedCust?.city || '',
        };
      }

      ordObj.companyName = compName || 'Customer Account';
      ordObj.customerName = compName || 'Customer Account';
      ordObj.company_name = compName || 'Customer Account';
      ordObj.customer_name = compName || 'Customer Account';
      ordObj.company = compName || 'Customer Account';
      ordObj.customer = compName || 'Customer Account';

      if (ordObj.converted_from_quotation_id && Array.isArray(ordObj.products)) {
        const qItems = (ordObj.converted_from_quotation_id.items && ordObj.converted_from_quotation_id.items.length > 0)
          ? ordObj.converted_from_quotation_id.items
          : (ordObj.converted_from_quotation_id.products || []);

        ordObj.products = ordObj.products.map((p, idx) => {
          const matchQ = qItems[idx] || qItems.find(q => (q.product || q.productOrService || q.name) === (p.product || p.name));
          const custCode = p.customerColourCode || matchQ?.customerColourCode || '';
          const niltoneCode = p.niltoneColourCode || p.colourCode || matchQ?.colourCode || matchQ?.niltoneColourCode || '';
          return {
            ...p,
            customerColourCode: custCode,
            niltoneColourCode: niltoneCode,
            colourCode: niltoneCode || p.colourCode || '',
          };
        });
      }
      return ordObj;
    });

    return res.status(200).json({
      success: true,
      count: enrichedOrders.length,
      data: enrichedOrders,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single order by ID
 * @route   GET /api/crm/orders/:id or /api/orders/:id
 */
const getOrderById = async (req, res, next) => {
  try {
    const query = getOrderQuery(req.params.id);
    if (!query) {
      return res.status(400).json({ success: false, message: 'Invalid Order ID or Order Number' });
    }

    const order = await Order.findOne(query)
      .populate('customer_id')
      .populate('responsible_employee', 'name email role')
      .populate('converted_from_quotation_id');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    const ordObj = order.toObject ? order.toObject() : { ...order };

    let populatedCust = ordObj.customer_id;
    if (!populatedCust || typeof populatedCust !== 'object' || (!populatedCust.companyName && !populatedCust.name)) {
      const rawCustId = ordObj.customer_id?._id || ordObj.customer_id || order.get?.('customer_id');
      if (rawCustId && mongoose.Types.ObjectId.isValid(rawCustId)) {
        try {
          const Customer = mongoose.models.Customer || require('../../models/Customer');
          const found = await Customer.findById(rawCustId).lean();
          if (found) populatedCust = found;
        } catch {}
        if (!populatedCust) {
          try {
            const { LeadCustomer } = require('../../models/crm/LeadCustomer');
            const foundLead = await LeadCustomer.findById(rawCustId).lean();
            if (foundLead) populatedCust = foundLead;
          } catch {}
        }
      }
    }

    const compName =
      ordObj.companyName ||
      ordObj.customerName ||
      ordObj.company_name ||
      ordObj.customer_name ||
      ordObj.company ||
      (populatedCust ? (populatedCust.companyName || populatedCust.displayName || populatedCust.company || populatedCust.name || populatedCust.customerName) : '') ||
      '';

    if (populatedCust) {
      ordObj.customer_id = populatedCust;
    }
    ordObj.companyName = compName || 'Customer Account';
    ordObj.customerName = compName || 'Customer Account';
    ordObj.company_name = compName || 'Customer Account';
    ordObj.customer_name = compName || 'Customer Account';
    ordObj.company = compName || 'Customer Account';
    ordObj.customer = compName || 'Customer Account';

    if (ordObj.converted_from_quotation_id && Array.isArray(ordObj.products)) {
      const qItems = (ordObj.converted_from_quotation_id.items && ordObj.converted_from_quotation_id.items.length > 0)
        ? ordObj.converted_from_quotation_id.items
        : (ordObj.converted_from_quotation_id.products || []);

      ordObj.products = ordObj.products.map((p, idx) => {
        const matchQ = qItems[idx] || qItems.find(q => (q.product || q.productOrService || q.name) === (p.product || p.name));
        const custCode = p.customerColourCode || matchQ?.customerColourCode || '';
        const niltoneCode = p.niltoneColourCode || p.colourCode || matchQ?.colourCode || matchQ?.niltoneColourCode || '';
        return {
          ...p,
          customerColourCode: custCode,
          niltoneColourCode: niltoneCode,
          colourCode: niltoneCode || p.colourCode || '',
        };
      });
    }

    return res.status(200).json({
      success: true,
      data: ordObj,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update order production progress
 * @route   PATCH /api/crm/orders/:id/progress or /api/orders/:id/progress
 */
const updateOrderProgress = async (req, res, next) => {
  try {
    const { production_status, notes } = req.body;
    const rawId = req.params.id;
    const query = getOrderQuery(rawId);
    let order = query ? await Order.findOne(query) : await Order.findById(rawId);

    if (!order) {
      // Check SalesOrder collection
      const SalesOrder = mongoose.models.SalesOrder || require('../../models/crm/SalesOrder');
      const soQuery = mongoose.Types.ObjectId.isValid(rawId)
        ? { $or: [{ _id: rawId }, { 'items._id': rawId }] }
        : { orderNumber: new RegExp('^' + rawId.toString().trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i') };

      const salesOrder = await SalesOrder.findOne(soQuery);
      if (salesOrder) {
        const updateFields = {
          production_status,
          productionStatus: production_status === 'In Production' ? 'IN_PRODUCTION' : (production_status === 'Completed' || production_status === 'Dispatched' ? 'COMPLETED' : 'PLANNED'),
          productionStage: production_status,
        };
        if (production_status === 'Dispatched') {
          updateFields.status = 'DISPATCHED';
          updateFields.actualDeliveryDate = new Date();
        }
        await SalesOrder.updateOne({ _id: salesOrder._id }, { $set: updateFields }, { runValidators: false });
        return res.status(200).json({
          success: true,
          message: `Sales Order production status updated to ${production_status}`,
          data: { ...salesOrder.toObject(), ...updateFields },
        });
      }

      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    if (production_status && !PRODUCTION_STATUSES.includes(production_status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid production status: ${PRODUCTION_STATUSES.join(', ')}`,
      });
    }

    order.production_status = production_status;
    if (notes) order.notes = notes;

    if (production_status === 'Dispatched') {
      order.status = 'Dispatched';
      order.dispatch_date = new Date();
    }

    await order.save();

    await logCustomerHistory({
      customer_id: order.customer_id,
      order_id: order._id,
      action_type: 'ORDER_PROGRESS_UPDATED',
      title: `Production Status Updated (${order.order_id} -> ${production_status})`,
      description: `Production updated to ${production_status}. Notes: ${notes || 'None'}`,
      entity_type: 'Order',
      entity_id: order._id,
      performed_by: req.user?._id,
    });

    return res.status(200).json({
      success: true,
      message: `Order production status updated to ${production_status}`,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark Material Dispatched (Unlocks Invoice creation)
 * @route   PATCH /api/crm/orders/:id/dispatch or /api/orders/:id/dispatch
 */
const dispatchOrder = async (req, res, next) => {
  try {
    const rawId = req.params.id;
    const query = getOrderQuery(rawId);
    let order = query ? await Order.findOne(query) : await Order.findById(rawId);

    if (!order) {
      // Check SalesOrder collection
      const SalesOrder = mongoose.models.SalesOrder || require('../../models/crm/SalesOrder');
      const soQuery = mongoose.Types.ObjectId.isValid(rawId)
        ? { $or: [{ _id: rawId }, { 'items._id': rawId }] }
        : { orderNumber: new RegExp('^' + rawId.toString().trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i') };

      const salesOrder = await SalesOrder.findOne(soQuery);
      if (salesOrder) {
        const now = new Date();
        await SalesOrder.updateOne(
          { _id: salesOrder._id },
          {
            $set: {
              status: 'DISPATCHED',
              productionStatus: 'COMPLETED',
              productionStage: 'DISPATCHED',
              actualDeliveryDate: now,
            },
            $push: {
              statusHistory: {
                status: 'DISPATCHED',
                changedBy: req.user?._id || null,
                remark: req.body?.remarks || 'Dispatched to customer',
                changedAt: now,
              },
            },
          },
          { runValidators: false }
        );
        return res.status(200).json({
          success: true,
          message: `Sales Order #${salesOrder.orderNumber} marked as Dispatched`,
          data: { ...salesOrder.toObject(), status: 'DISPATCHED' },
        });
      }

      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    order.status = 'Dispatched';
    order.production_status = 'Dispatched';
    order.dispatch_date = new Date();
    await order.save();

    // Advance customer stage to Production/Dispatch
    const customer = await LeadCustomer.findById(order.customer_id);
    if (customer) {
      try {
        customer.stage = 'Production/Dispatch';
        if (!Array.isArray(customer.statusHistory)) {
          customer.statusHistory = [];
        }
        customer.statusHistory.push({
          stage: 'Production/Dispatch',
          changedBy: req.user?._id || req.user?.id,
          timestamp: new Date(),
          remark: `Material dispatched for order ${order.order_id}`,
        });
        await customer.save();
      } catch (custErr) {
        console.warn('[dispatchOrder] Safe customer statusHistory notice:', custErr?.message);
      }
    }

    await logCustomerHistory({
      customer_id: order.customer_id,
      order_id: order._id,
      action_type: 'MATERIAL_DISPATCHED',
      title: `Material Dispatched (${order.order_id})`,
      description: `Order dispatched. Ready for Quality Call & Invoice generation.`,
      entity_type: 'Order',
      entity_id: order._id,
      performed_by: req.user._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Order dispatched successfully. Invoice generation is now unlocked.',
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Convert approved quotation directly to Order
 * @route   POST /api/crm/quotations/:id/convert-to-order or /api/quotations/:id/convert-to-order
 */
const convertQuotationToOrder = async (req, res, next) => {
  req.body.converted_from_quotation_id = req.params.id;
  // If expected_delivery_date not provided in request, default to 14 days from now
  if (!req.body.expected_delivery_date) {
    req.body.expected_delivery_date = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  }
  // If payment_terms not provided, default to standard terms
  if (!req.body.payment_terms) {
    req.body.payment_terms = '50% Advance, 50% on Dispatch';
  }
  return createOrder(req, res, next);
};

/**
 * @desc    Update Order
 * @route   PUT /api/crm/orders/:id or PATCH /api/crm/orders/:id
 * @access  Private
 */
/**
 * @desc    Update Order
 * @route   PUT /api/crm/orders/:id or PATCH /api/crm/orders/:id
 * @access  Private
 */
const updateOrder = async (req, res, next) => {
  try {
    const query = getOrderQuery(req.params.id);
    if (!query) {
      return res.status(400).json({ success: false, message: 'Invalid Order ID or Order Number' });
    }

    const order = await Order.findOne(query);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    // Role check if sales_executive: can only update own order
    if (req.user && req.user.role === 'sales_executive' && order.created_by && order.created_by.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You can only edit your own orders',
      });
    }

    if (['Cancelled', 'Dispatched', 'Delivered'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot edit order in '${order.status}' status`,
      });
    }

    const {
      products,
      amount,
      expected_delivery_date,
      expectedDeliveryDate,
      payment_terms,
      paymentTerms,
      responsible_employee,
      notes,
      status,
      production_status,
      productionStatus,
      isSpecsConfirmed,
      technicalParams,
      qcParams,
      customerPoNumber,
      customerPoDate,
      customerRequirements,
      specialInstructions,
      priority,
      materialCategory,
      advanceRequired,
      advancePercentage,
      advancePercent,
      advancePaid,
    } = req.body;

    const incomingProducts = products || req.body.items || req.body.orderProducts;
    if (incomingProducts && Array.isArray(incomingProducts) && incomingProducts.length > 0) {
      order.products = incomingProducts.map((it) => {
        const prodName = (
          it.product ||
          it.productOrService ||
          it.product_name ||
          it.productName ||
          it.name ||
          it.item ||
          it.item_name ||
          it.title ||
          it.description ||
          'Powder Coating'
        ).toString().trim();
        const qty = Number(it.quantity || it.qty || 1) || 1;
        const rt = Number(it.rate || it.unitPrice || it.price || 0) || 0;
        const amt = it.amount !== undefined && it.amount !== null && !isNaN(it.amount)
          ? Number(it.amount)
          : qty * rt;
        return {
          product: prodName || 'Powder Coating',
          productOrService: prodName || 'Powder Coating',
          quantity: qty,
          rate: rt,
          amount: amt,
          uom: it.uom || it.unit || 'PCS',
          unit: it.unit || it.uom || 'PCS',
          description: it.description || '',
          customerColourCode: it.customerColourCode || '',
          niltoneColourCode: it.niltoneColourCode || it.colourCode || '',
          colourCode: it.colourCode || it.niltoneColourCode || '',
        };
      });
      order.total_quantity = order.products.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
      if (amount === undefined) {
        order.amount = order.products.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
      }
    }

    if (amount !== undefined) order.amount = Number(amount);
    const targetDate = expected_delivery_date || expectedDeliveryDate;
    if (targetDate) order.expected_delivery_date = new Date(targetDate);
    const targetPaymentTerms = payment_terms || paymentTerms;
    if (targetPaymentTerms) order.payment_terms = targetPaymentTerms.trim();
    if (responsible_employee && mongoose.Types.ObjectId.isValid(responsible_employee)) {
      order.responsible_employee = responsible_employee;
    }
    if (notes !== undefined) order.notes = notes;
    if (customerPoNumber !== undefined) order.customerPoNumber = customerPoNumber.trim();
    if (customerPoDate !== undefined) order.customerPoDate = customerPoDate ? new Date(customerPoDate) : null;
    if (customerRequirements !== undefined) order.customerRequirements = customerRequirements.trim();
    if (specialInstructions !== undefined) order.specialInstructions = specialInstructions.trim();
    if (priority !== undefined) order.priority = priority;
    if (materialCategory !== undefined) order.materialCategory = materialCategory;
    if (advanceRequired !== undefined) order.advanceRequired = Boolean(advanceRequired);
    if (advancePercentage !== undefined || advancePercent !== undefined) {
      order.advancePercentage = Number(advancePercentage ?? advancePercent ?? 0);
    }
    if (advancePaid !== undefined) order.advancePaid = Number(advancePaid);

    if (isSpecsConfirmed !== undefined) {
      order.isSpecsConfirmed = Boolean(isSpecsConfirmed);
      if (order.isSpecsConfirmed) {
        order.status = 'Confirmed';
        order.confirmed_at = new Date();
      }
    }

    if (status) {
      const s = String(status).toLowerCase();
      if (s.includes('confirm')) {
        order.status = 'Confirmed';
        order.confirmed_at = new Date();
      } else if (s.includes('draft')) {
        order.status = 'Draft';
      } else if (ORDER_STATUSES.includes(status)) {
        order.status = status;
      }
    }

    const targetProdStatus = production_status || productionStatus;
    if (targetProdStatus && PRODUCTION_STATUSES.includes(targetProdStatus)) {
      order.production_status = targetProdStatus;
    }

    await order.save();

    await logCustomerHistory({
      customer_id: order.customer_id,
      order_id: order._id,
      action_type: 'ORDER_UPDATED',
      title: `Order Updated (${order.order_id})`,
      description: 'Order details updated by user',
      entity_type: 'Order',
      entity_id: order._id,
      performed_by: req.user._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Order updated successfully',
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete Order
 * @route   DELETE /api/crm/orders/:id
 * @access  Private
 */
const deleteOrder = async (req, res, next) => {
  try {
    const query = getOrderQuery(req.params.id);
    if (!query) {
      return res.status(400).json({ success: false, message: 'Invalid Order ID or Order Number' });
    }

    let order = await Order.findOne(query);
    if (!order) {
      // Check if it exists in SalesOrder collection as fallback
      const SalesOrder = mongoose.models.SalesOrder || require('../../models/crm/SalesOrder');
      const soQuery = mongoose.Types.ObjectId.isValid(req.params.id)
        ? { $or: [{ _id: req.params.id }, { 'items._id': req.params.id }] }
        : { orderNumber: new RegExp('^' + req.params.id.toString().trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i') };

      const salesOrder = await SalesOrder.findOne(soQuery);
      if (salesOrder) {
        // Block deletion only if already delivered or final billed
        const blockedStatuses = [
          'DELIVERED',
          'BILLED',
        ];
        if (blockedStatuses.includes(salesOrder.status)) {
          return res.status(400).json({
            success: false,
            message: `Cannot delete Sales Order #${salesOrder.orderNumber}: Order is already ${salesOrder.status.toLowerCase()}.`,
          });
        }

        const now = new Date();
        const reason = req.body?.reason || 'Order deleted by user';
        await SalesOrder.updateOne(
          { _id: salesOrder._id },
          {
            $set: {
              isDeleted: true,
              deletedAt: now,
              deletedBy: req.user ? req.user._id : null,
              status: 'CANCELLED',
              cancellationReason: reason,
            },
            $push: {
              statusHistory: {
                status: 'CANCELLED',
                changedBy: req.user ? req.user._id : null,
                remark: `Customer Order deleted: ${reason}`,
                changedAt: now,
              },
            },
          },
          { runValidators: false }
        );

        // Also clean up any matching Order in crm Order collection
        await Order.deleteOne({
          $or: [
            { order_id: salesOrder.orderNumber },
            { _id: salesOrder._id }
          ]
        }).catch(() => null);

        return res.status(200).json({
          success: true,
          message: `Customer Order #${salesOrder.orderNumber} deleted successfully.`,
          data: {
            _id: salesOrder._id,
            orderNumber: salesOrder.orderNumber,
            isDeleted: true,
          },
        });
      }

      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    // Role check if sales_executive: can only delete own order
    if (req.user && req.user.role === 'sales_executive' && order.created_by && order.created_by.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You can only delete your own orders',
      });
    }

    // Only block if already dispatched or delivered
    if (['Dispatched', 'Delivered'].includes(order.status) && order.production_status === 'Completed') {
      return res.status(400).json({
        success: false,
        message: `Cannot delete order in '${order.status}' stage`,
      });
    }

    // Decrement customer stats if needed
    const customer = await LeadCustomer.findById(order.customer_id);
    if (customer) {
      customer.ordersCount = Math.max(0, (customer.ordersCount || 1) - 1);
      customer.totalOrderAmount = Math.max(0, (customer.totalOrderAmount || order.amount) - order.amount);
      await customer.save();
    }

    await Order.findByIdAndDelete(order._id);

    // Also remove / cancel any linked SalesOrder in ERP
    try {
      const SalesOrder = mongoose.models.SalesOrder || require('../../models/crm/SalesOrder');
      await SalesOrder.updateMany(
        {
          $or: [
            { _id: order._id },
            { orderNumber: order.order_id },
            { quotationId: order.converted_from_quotation_id },
            { 'metadata.crmOrderId': order._id.toString() },
          ],
        },
        {
          $set: {
            isDeleted: true,
            deletedAt: new Date(),
            status: 'CANCELLED',
            cancellationReason: 'Deleted from Customer Orders',
          },
        },
        { runValidators: false }
      );
    } catch (soErr) {
      console.warn('Failed to cleanup linked SalesOrder:', soErr.message);
    }

    await logCustomerHistory({
      customer_id: order.customer_id,
      order_id: order._id,
      action_type: 'ORDER_DELETED',
      title: `Order Deleted (${order.order_id})`,
      description: 'Order deleted by user',
      entity_type: 'Order',
      entity_id: order._id,
      performed_by: req.user?._id,
    });

    return res.status(200).json({
      success: true,
      message: `Order ${order.order_id} deleted successfully`,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  confirmOrder,
  getOrders,
  getOrderById,
  updateOrder,
  deleteOrder,
  updateOrderProgress,
  dispatchOrder,
  convertQuotationToOrder,
};
