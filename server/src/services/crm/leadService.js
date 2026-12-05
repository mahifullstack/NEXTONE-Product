const mongoose = require('mongoose');
const { LeadCustomer } = require('../../models/crm/LeadCustomer');
const Customer = require('../../models/Customer');
const { Quotation } = require('../../models/crm/Quotation');
const { SalesOrder } = require('../../models/crm/SalesOrder');
const { logCustomerHistory } = require('./customerHistoryService');

/**
 * Hook triggered when a Quotation is created for a Lead
 * @param {string|ObjectId} leadId
 * @param {Object} quotation
 * @param {Object} user
 */
const notifyQuotationCreated = async (leadId, quotation, user) => {
  if (!leadId || !mongoose.Types.ObjectId.isValid(leadId)) return null;

  try {
    const lead = await LeadCustomer.findById(leadId);
    if (!lead) return null;

    // Add quotation ID if not already present
    if (!Array.isArray(lead.convertedQuotationIds)) {
      lead.convertedQuotationIds = [];
    }

    const quotationIdStr = quotation._id ? quotation._id.toString() : quotation.toString();
    const alreadyExists = lead.convertedQuotationIds.some(
      (id) => id && id.toString() === quotationIdStr
    );

    if (!alreadyExists && quotation._id) {
      lead.convertedQuotationIds.push(quotation._id);
    }

    // Advance stage if lead is still in early stage
    const earlyStages = ['New Lead', 'Qualified', 'Interested', 'Need Sample', 'Need Quotation'];
    if (earlyStages.includes(lead.stage)) {
      lead.stage = 'Quotation';
      lead.statusHistory.push({
        stage: 'Quotation',
        changedBy: user?._id || user?.id || lead.owner,
        timestamp: new Date(),
        remark: `Quotation #${quotation.quotationNo || quotationIdStr} created for ₹${quotation.grandTotal || 0}`,
      });
    }

    await lead.save();

    await logCustomerHistory({
      customer_id: lead._id,
      quotation_id: quotation._id,
      action_type: 'QUOTATION_CREATED',
      title: `Quotation Generated (${quotation.quotationNo || quotationIdStr})`,
      description: `Quotation created with total value of ₹${quotation.grandTotal || 0}`,
      entity_type: 'Quotation',
      entity_id: quotation._id,
      performed_by: user?._id || user?.id || lead.owner,
    }).catch((err) => console.warn('[leadService] Non-blocking history log warning:', err.message));

    return lead;
  } catch (error) {
    console.error('[leadService] notifyQuotationCreated error:', error.message);
    return null;
  }
};

/**
 * Hook triggered when a Sales Order is CONFIRMED
 * @param {Object} salesOrder
 * @param {Object} user
 */
const notifyOrderConfirmed = async (salesOrder, user) => {
  if (!salesOrder) return null;

  try {
    let targetLeadId = salesOrder.leadId;

    // If salesOrder does not have leadId, resolve it from Customer
    if (!targetLeadId && salesOrder.customer) {
      const custId = salesOrder.customer._id || salesOrder.customer;
      const customerDoc = await Customer.findById(custId).select('originatingLeadId leadId');
      if (customerDoc) {
        targetLeadId = customerDoc.originatingLeadId || customerDoc.leadId;
      }
    }

    if (!targetLeadId || !mongoose.Types.ObjectId.isValid(targetLeadId)) {
      return null;
    }

    const lead = await LeadCustomer.findById(targetLeadId);
    if (!lead) return null;

    // Append to convertedSalesOrderIds if not already tracked
    if (!Array.isArray(lead.convertedSalesOrderIds)) {
      lead.convertedSalesOrderIds = [];
    }

    const orderIdStr = salesOrder._id ? salesOrder._id.toString() : salesOrder.toString();
    const alreadyExists = lead.convertedSalesOrderIds.some(
      (id) => id && id.toString() === orderIdStr
    );

    if (!alreadyExists && salesOrder._id) {
      lead.convertedSalesOrderIds.push(salesOrder._id);
    }

    const orderNo = salesOrder.orderNumber || orderIdStr;
    const orderAmount = Number(salesOrder.totalOrderValue || salesOrder.grandTotal || salesOrder.amount || 0);

    // Update stage to 'Order Confirmed'
    lead.stage = 'Order Confirmed';
    lead.status = 'Won';
    lead.ordersCount = (lead.ordersCount || 0) + 1;
    lead.totalOrderAmount = (lead.totalOrderAmount || 0) + orderAmount;

    lead.statusHistory.push({
      stage: 'Order Confirmed',
      changedBy: user?._id || user?.id || lead.owner,
      timestamp: new Date(),
      remark: `Sales Order #${orderNo} confirmed by sales manager. Value: ₹${orderAmount}`,
    });

    await lead.save();

    await logCustomerHistory({
      customer_id: lead._id,
      order_id: salesOrder._id,
      action_type: 'ORDER_CONFIRMED',
      title: `Sales Order Confirmed (${orderNo})`,
      description: `Sales Order #${orderNo} confirmed. Total value: ₹${orderAmount}. Status moved to 'Order Confirmed'.`,
      entity_type: 'SalesOrder',
      entity_id: salesOrder._id,
      performed_by: user?._id || user?.id || lead.owner,
    }).catch((err) => console.warn('[leadService] Non-blocking history log warning:', err.message));

    return lead;
  } catch (error) {
    console.error('[leadService] notifyOrderConfirmed error:', error.message);
    return null;
  }
};

/**
 * Get conversion status details for a given Lead
 * @param {string|ObjectId} leadId
 * @returns {Promise<Object>}
 */
const getConversionStatus = async (leadId) => {
  if (!leadId || !mongoose.Types.ObjectId.isValid(leadId)) {
    throw new Error('Valid Lead ID is required');
  }

  const lead = await LeadCustomer.findById(leadId)
    .populate('owner', 'name email role')
    .populate('assignedManager', 'name email role')
    .lean();

  if (!lead) {
    throw new Error('Lead not found');
  }

  // 1. Resolve Customer Master
  let customer = null;
  if (lead.convertedCustomerId) {
    customer = await Customer.findOne({ _id: lead.convertedCustomerId, isDeleted: false })
      .select('customerCode customerName companyName status gstDetails niltoneCode')
      .lean();
  }
  if (!customer) {
    customer = await Customer.findOne({
      $or: [{ originatingLeadId: lead._id }, { leadId: lead._id }],
      isDeleted: false,
    })
      .select('customerCode customerName companyName status gstDetails niltoneCode')
      .lean();
  }

  // 2. Resolve Quotations
  const quotationFilter = {
    isDeleted: false,
    $or: [{ leadId: lead._id }],
  };
  if (customer) {
    quotationFilter.$or.push({ customerId: customer._id });
  }
  if (Array.isArray(lead.convertedQuotationIds) && lead.convertedQuotationIds.length > 0) {
    quotationFilter.$or.push({ _id: { $in: lead.convertedQuotationIds } });
  }

  const quotations = await Quotation.find(quotationFilter)
    .select('quotationNo quotationDate validUntil grandTotal status revisionNumber createdAt')
    .sort({ createdAt: -1 })
    .lean();

  // 3. Resolve Sales Orders
  const orderFilter = {
    isDeleted: false,
    $or: [{ leadId: lead._id }],
  };
  if (customer) {
    orderFilter.$or.push({ customer: customer._id });
  }
  if (Array.isArray(lead.convertedSalesOrderIds) && lead.convertedSalesOrderIds.length > 0) {
    orderFilter.$or.push({ _id: { $in: lead.convertedSalesOrderIds } });
  }

  const salesOrders = await SalesOrder.find(orderFilter)
    .select('orderNumber orderDate totalOrderValue status erpJobId erpQueueStatus confirmedAt createdAt')
    .sort({ createdAt: -1 })
    .lean();

  const isConverted = Boolean(customer);

  return {
    leadId: lead._id,
    leadCustomerId: lead.customerId,
    companyName: lead.companyName,
    currentStage: lead.stage,
    leadStatus: lead.status,
    isConverted,
    customer: customer || null,
    quotationCount: quotations.length,
    quotations,
    salesOrderCount: salesOrders.length,
    salesOrders,
  };
};

module.exports = {
  notifyQuotationCreated,
  notifyOrderConfirmed,
  getConversionStatus,
};
