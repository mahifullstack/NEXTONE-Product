const { LeadCustomer } = require('../../models/crm/LeadCustomer');
const { FollowUp } = require('../../models/crm/FollowUp');
const { Quotation } = require('../../models/crm/Quotation');
const { SalesOrder } = require('../../models/crm/SalesOrder');
const { Order } = require('../../models/crm/Order');
const { Invoice } = require('../../models/crm/Invoice');
const { Complaint } = require('../../models/crm/Complaint');
const { Ticket } = require('../../models/crm/Ticket');
const QualityCall = require('../../models/crm/QualityCall');

/**
 * Helper to build date range filter
 */
const buildDateFilter = (startDate, endDate, field = 'createdAt') => {
  const filter = {};
  if (startDate || endDate) {
    filter[field] = {};
    if (startDate) filter[field].$gte = new Date(startDate);
    if (endDate) filter[field].$lte = new Date(new Date(endDate).setHours(23, 59, 59, 999));
  }
  return filter;
};

/**
 * @desc    Leads Report
 * @route   GET /api/crm-reports/leads or /api/crm/reports/leads
 */
const getLeadsReport = async (req, res, next) => {
  try {
    const { startDate, endDate, area, owner, status } = req.query;
    const filter = buildDateFilter(startDate, endDate, 'createdAt');

    if (area) filter.area = area;
    if (owner) filter.owner = owner;
    if (status) filter.status = status;

    const leads = await LeadCustomer.find(filter);

    const totalLeads = leads.length;
    const stageBreakdown = {};
    const sourceBreakdown = {};
    let terminalCount = 0;
    let wonCount = 0;

    leads.forEach((l) => {
      stageBreakdown[l.stage] = (stageBreakdown[l.stage] || 0) + 1;
      sourceBreakdown[l.source] = (sourceBreakdown[l.source] || 0) + 1;
      if (l.isTerminalStatus) terminalCount += 1;
      if (l.status === 'Won' || l.ordersCount > 0) wonCount += 1;
    });

    const conversionRate = totalLeads > 0 ? Number(((wonCount / totalLeads) * 100).toFixed(2)) : 0;

    return res.status(200).json({
      success: true,
      report: 'Leads Report',
      metrics: {
        totalLeads,
        wonCount,
        terminalCount,
        activeCount: totalLeads - terminalCount,
        conversionRate: `${conversionRate}%`,
        conversionRateValue: conversionRate,
      },
      stageBreakdown,
      sourceBreakdown,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Sales Report
 * @route   GET /api/crm-reports/sales or /api/crm/reports/sales
 */
const getSalesReport = async (req, res, next) => {
  try {
    const { startDate, endDate, user, owner } = req.query;
    const filter = buildDateFilter(startDate, endDate, 'order_date');

    const employeeId = user || owner;
    if (employeeId) filter.responsible_employee = employeeId;

    const orders = await Order.find(filter);
    const confirmedOrders = orders.filter((o) => o.status !== 'Draft' && o.status !== 'Cancelled');

    const totalSalesAmount = confirmedOrders.reduce((sum, o) => sum + (o.amount || 0), 0);
    const totalOrdersCount = orders.length;
    const confirmedCount = confirmedOrders.length;
    const averageOrderValue = confirmedCount > 0 ? Number((totalSalesAmount / confirmedCount).toFixed(2)) : 0;

    const conversionRate = totalOrdersCount > 0 ? Number(((confirmedCount / totalOrdersCount) * 100).toFixed(2)) : 0;

    return res.status(200).json({
      success: true,
      report: 'Sales Report',
      metrics: {
        totalSalesAmount,
        totalOrdersCount,
        confirmedOrdersCount: confirmedCount,
        averageOrderValue,
        conversionRate: `${conversionRate}%`,
        conversionRateValue: conversionRate,
      },
      orders: confirmedOrders.slice(0, 20),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Quotations Report
 * @route   GET /api/crm-reports/quotations or /api/crm/reports/quotations
 */
const getQuotationsReport = async (req, res, next) => {
  try {
    const { startDate, endDate, user } = req.query;
    const filter = buildDateFilter(startDate, endDate, 'createdAt');
    if (user) filter.created_by = user;

    const quotations = await Quotation.find(filter);
    const totalQuotations = quotations.length;

    let totalQuotedValue = 0;
    let approvedValue = 0;
    const statusBreakdown = {};

    quotations.forEach((q) => {
      totalQuotedValue += q.total_amount || 0;
      statusBreakdown[q.status] = (statusBreakdown[q.status] || 0) + 1;
      if (q.status === 'Approved') {
        approvedValue += q.total_amount || 0;
      }
    });

    const approvedCount = statusBreakdown['Approved'] || 0;
    const approvalRate = totalQuotations > 0 ? Number(((approvedCount / totalQuotations) * 100).toFixed(2)) : 0;

    return res.status(200).json({
      success: true,
      report: 'Quotations Report',
      metrics: {
        totalQuotations,
        totalQuotedValue,
        approvedValue,
        approvedCount,
        approvalRate: `${approvalRate}%`,
      },
      statusBreakdown,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Orders Report
 * @route   GET /api/crm-reports/orders or /api/crm/reports/orders
 */
const getOrdersReport = async (req, res, next) => {
  try {
    const { startDate, endDate, status, production_status } = req.query;
    const filter = buildDateFilter(startDate, endDate, 'order_date');
    if (status) filter.status = status;
    if (production_status) filter.production_status = production_status;

    const orders = await Order.find(filter);

    const statusBreakdown = {};
    const productionBreakdown = {};
    let totalQuantity = 0;
    let totalAmount = 0;

    orders.forEach((o) => {
      statusBreakdown[o.status] = (statusBreakdown[o.status] || 0) + 1;
      productionBreakdown[o.production_status] = (productionBreakdown[o.production_status] || 0) + 1;
      totalQuantity += o.total_quantity || 0;
      totalAmount += o.amount || 0;
    });

    return res.status(200).json({
      success: true,
      report: 'Orders Report',
      metrics: {
        totalOrders: orders.length,
        totalQuantity,
        totalAmount,
      },
      statusBreakdown,
      productionBreakdown,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Payments Report
 * @route   GET /api/crm-reports/payments or /api/crm/reports/payments
 */
const getPaymentsReport = async (req, res, next) => {
  try {
    const { startDate, endDate, status } = req.query;
    const filter = buildDateFilter(startDate, endDate, 'invoice_date');
    if (status) filter.status = status;

    const invoices = await Invoice.find(filter);

    let totalInvoiced = 0;
    let totalCollected = 0;
    let totalPending = 0;
    let overdueCount = 0;

    invoices.forEach((inv) => {
      totalInvoiced += inv.total_amount || 0;
      totalCollected += inv.paid_amount || 0;
      totalPending += inv.pending_amount || 0;
      if (inv.status === 'Overdue') overdueCount += 1;
    });

    const collectionEfficiency = totalInvoiced > 0 ? Number(((totalCollected / totalInvoiced) * 100).toFixed(2)) : 0;

    return res.status(200).json({
      success: true,
      report: 'Payments Report',
      metrics: {
        totalInvoices: invoices.length,
        totalInvoiced,
        totalCollected,
        totalPending,
        overdueCount,
        collectionEfficiency: `${collectionEfficiency}%`,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Customer Service Report
 * @route   GET /api/crm-reports/service or /api/crm/reports/service
 */
const getCustomerServiceReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const dateFilter = buildDateFilter(startDate, endDate, 'createdAt');

    const [complaints, tickets, qualityCalls] = await Promise.all([
      Complaint.find(dateFilter),
      Ticket.find(dateFilter),
      QualityCall.find(dateFilter),
    ]);

    const happyCalls = qualityCalls.filter((c) => c.result === 'Happy Call').length;
    const rejectedCalls = qualityCalls.filter((c) => c.result === 'Rejected').length;

    const resolvedComplaints = complaints.filter((c) => c.status === 'Resolved' || c.status === 'Closed').length;
    const satisfiedTickets = tickets.filter((t) => t.customer_satisfied === true).length;

    const satisfactionRate = qualityCalls.length > 0 ? Number(((happyCalls / qualityCalls.length) * 100).toFixed(2)) : 0;

    return res.status(200).json({
      success: true,
      report: 'Customer Service Report',
      metrics: {
        totalComplaints: complaints.length,
        resolvedComplaints,
        openComplaints: complaints.length - resolvedComplaints,
        totalTickets: tickets.length,
        satisfiedTickets,
        qualityCallsCount: qualityCalls.length,
        happyCalls,
        rejectedCalls,
        satisfactionRate: `${satisfactionRate}%`,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Daily Activity Report (DSR)
 * @route   GET /api/crm-reports/daily-activity or /api/crm/reports/daily-activity
 */
const getDailyActivityReport = async (req, res, next) => {
  try {
    const { date, user, company } = req.query;
    const targetDate = date ? new Date(date) : new Date();
    const startOfDay = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 0, 0, 0, 0);
    const endOfDay = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 23, 59, 59, 999);

    // 1. Follow-ups logged on this day
    const followUpFilter = {
      created_at: { $gte: startOfDay, $lte: endOfDay },
    };
    if (user) followUpFilter.created_by = user;

    const followUps = await FollowUp.find(followUpFilter)
      .populate('customer_id', 'companyName company customerId stage mobile')
      .populate('created_by', 'name email role')
      .sort({ created_at: -1 });

    // Filter by company if requested
    const filteredFollowUps = company && company !== 'All'
      ? followUps.filter((f) => f.customer_id && f.customer_id.company === company)
      : followUps;

    // Follow-up type metrics
    const activityCounts = {
      calls: 0,
      personalMeetings: 0,
      onlineMeetings: 0,
      whatsApp: 0,
      emails: 0,
      other: 0,
      totalFollowUps: filteredFollowUps.length,
    };

    filteredFollowUps.forEach((fu) => {
      if (fu.follow_up_type === 'Call') activityCounts.calls++;
      else if (fu.follow_up_type === 'Personal Meeting') activityCounts.personalMeetings++;
      else if (fu.follow_up_type === 'Online Meeting') activityCounts.onlineMeetings++;
      else if (fu.follow_up_type === 'WhatsApp') activityCounts.whatsApp++;
      else if (fu.follow_up_type === 'Email') activityCounts.emails++;
      else activityCounts.other++;
    });

    // 2. New Leads created on this day
    const leadFilter = {
      createdAt: { $gte: startOfDay, $lte: endOfDay },
    };
    if (user) leadFilter.owner = user;
    if (company && company !== 'All') leadFilter.company = company;

    const newLeads = await LeadCustomer.find(leadFilter)
      .populate('owner', 'name email role')
      .select('companyName company customerId stage priority source productRequirement mobile createdAt')
      .sort({ createdAt: -1 });

    // 3. Quotations created on this day
    const quoteFilter = {
      createdAt: { $gte: startOfDay, $lte: endOfDay },
      isDeleted: false,
    };
    if (user) quoteFilter.$or = [{ submittedBy: user }, { createdBy: user }];

    const quotations = await Quotation.find(quoteFilter)
      .populate('submittedBy', 'name email')
      .select('quotationNo grandTotal total_amount status submittedBy createdAt')
      .sort({ createdAt: -1 });

    const totalQuotedValue = quotations.reduce(
      (sum, q) => sum + (q.grandTotal || q.total_amount || 0),
      0
    );

    // 4. Orders placed/confirmed on this day
    const [salesOrders, legacyOrders] = await Promise.all([
      SalesOrder.find({
        createdAt: { $gte: startOfDay, $lte: endOfDay },
        status: { $nin: ['CANCELLED', 'DRAFT'] },
        ...(user ? { $or: [{ created_by: user }, { salesRepresentative: user }] } : {}),
      }).select('orderNumber finalPayable totalOrderValue status'),
      Order.find({
        order_date: { $gte: startOfDay, $lte: endOfDay },
        status: { $nin: ['Draft', 'Cancelled'] },
        ...(user ? { responsible_employee: user } : {}),
      }).select('order_id amount status'),
    ]);

    const totalOrdersClosed = salesOrders.length + legacyOrders.length;
    let totalOrderRevenue = 0;
    salesOrders.forEach((so) => {
      totalOrderRevenue += so.finalPayable || so.totalOrderValue || 0;
    });
    legacyOrders.forEach((lo) => {
      totalOrderRevenue += lo.amount || 0;
    });

    // 5. Scheduled Follow-ups for this day
    const scheduledFilter = {
      next_follow_up_date: { $gte: startOfDay, $lte: endOfDay },
    };
    if (user) scheduledFilter.created_by = user;
    const scheduledFollowUpsCount = await FollowUp.countDocuments(scheduledFilter);

    // 6. User summary aggregation
    const userSummaryMap = {};
    filteredFollowUps.forEach((fu) => {
      const uId = fu.created_by?._id?.toString() || 'unknown';
      if (!userSummaryMap[uId]) {
        userSummaryMap[uId] = {
          user: fu.created_by ? { _id: fu.created_by._id, name: fu.created_by.name, email: fu.created_by.email } : null,
          calls: 0,
          meetings: 0,
          whatsApp: 0,
          emails: 0,
          newLeads: 0,
          quotations: 0,
          orders: 0,
          orderRevenue: 0,
        };
      }
      if (fu.follow_up_type === 'Call') userSummaryMap[uId].calls++;
      else if (fu.follow_up_type === 'Personal Meeting' || fu.follow_up_type === 'Online Meeting') userSummaryMap[uId].meetings++;
      else if (fu.follow_up_type === 'WhatsApp') userSummaryMap[uId].whatsApp++;
      else if (fu.follow_up_type === 'Email') userSummaryMap[uId].emails++;
    });

    newLeads.forEach((l) => {
      const uId = l.owner?._id?.toString() || 'unknown';
      if (!userSummaryMap[uId]) {
        userSummaryMap[uId] = {
          user: l.owner ? { _id: l.owner._id, name: l.owner.name, email: l.owner.email } : null,
          calls: 0,
          meetings: 0,
          whatsApp: 0,
          emails: 0,
          newLeads: 0,
          quotations: 0,
          orders: 0,
          orderRevenue: 0,
        };
      }
      userSummaryMap[uId].newLeads++;
    });

    return res.status(200).json({
      success: true,
      report: 'Daily Activity Report (DSR)',
      date: startOfDay.toISOString().split('T')[0],
      summary: {
        totalFollowUps: filteredFollowUps.length,
        calls: activityCounts.calls,
        personalMeetings: activityCounts.personalMeetings,
        onlineMeetings: activityCounts.onlineMeetings,
        whatsApp: activityCounts.whatsApp,
        emails: activityCounts.emails,
        newLeadsCount: newLeads.length,
        quotationsCount: quotations.length,
        totalQuotedValue,
        ordersClosedCount: totalOrdersClosed,
        totalOrderRevenue,
        scheduledFollowUpsCount,
      },
      userPerformanceSummary: Object.values(userSummaryMap),
      details: {
        followUps: filteredFollowUps.slice(0, 50),
        newLeads: newLeads.slice(0, 50),
        quotations: quotations.slice(0, 50),
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getLeadsReport,
  getSalesReport,
  getQuotationsReport,
  getOrdersReport,
  getPaymentsReport,
  getCustomerServiceReport,
  getDailyActivityReport,
};
