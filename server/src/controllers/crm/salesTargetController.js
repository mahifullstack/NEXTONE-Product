const mongoose = require('mongoose');
const SalesTarget = require('../../models/crm/SalesTarget');
const { LeadCustomer } = require('../../models/crm/LeadCustomer');
const { Quotation } = require('../../models/crm/Quotation');
const { SalesOrder } = require('../../models/crm/SalesOrder');
const { Order } = require('../../models/crm/Order');
const User = require('../../models/User');

/**
 * @desc    Create or update a sales target (Upsert by user + period + company)
 * @route   POST /api/crm/targets
 * @access  Private
 */
const createOrUpdateTarget = async (req, res, next) => {
  try {
    const {
      user,
      company = 'Niltone',
      periodType = 'Monthly',
      period,
      startDate,
      endDate,
      targetRevenue = 0,
      targetLeads = 0,
      targetOrders = 0,
      targetQuotations = 0,
      notes = '',
      status = 'Active',
    } = req.body;

    const targetUserId = user || req.user._id;

    if (!period || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'period, startDate, and endDate are required',
      });
    }

    const filter = {
      user: targetUserId,
      period: period.trim(),
      company,
    };

    const updateDoc = {
      user: targetUserId,
      company,
      periodType,
      period: period.trim(),
      startDate: new Date(startDate),
      endDate: new Date(new Date(endDate).setHours(23, 59, 59, 999)),
      targetRevenue: Number(targetRevenue),
      targetLeads: Number(targetLeads),
      targetOrders: Number(targetOrders),
      targetQuotations: Number(targetQuotations),
      notes: notes || '',
      status,
      createdBy: req.user._id,
    };

    const target = await SalesTarget.findOneAndUpdate(filter, updateDoc, {
      new: true,
      upsert: true,
      runValidators: true,
    }).populate('user', 'name email role');

    return res.status(200).json({
      success: true,
      message: 'Sales target saved successfully',
      data: target,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get sales targets list with filters
 * @route   GET /api/crm/targets
 * @access  Private
 */
const getTargets = async (req, res, next) => {
  try {
    const { user, company, period, status, periodType } = req.query;
    const filter = {};

    if (user) filter.user = user;
    if (company && company !== 'All') filter.company = company;
    if (period) filter.period = period;
    if (status) filter.status = status;
    if (periodType) filter.periodType = periodType;

    const targets = await SalesTarget.find(filter)
      .populate('user', 'name email role')
      .populate('createdBy', 'name email')
      .sort({ startDate: -1 });

    return res.status(200).json({
      success: true,
      count: targets.length,
      data: targets,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single sales target by ID
 * @route   GET /api/crm/targets/:id
 * @access  Private
 */
const getTargetById = async (req, res, next) => {
  try {
    const target = await SalesTarget.findById(req.params.id)
      .populate('user', 'name email role')
      .populate('createdBy', 'name email');

    if (!target) {
      return res.status(404).json({ success: false, message: 'Sales target not found' });
    }

    return res.status(200).json({ success: true, data: target });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a sales target
 * @route   PUT /api/crm/targets/:id
 * @access  Private
 */
const updateTarget = async (req, res, next) => {
  try {
    const target = await SalesTarget.findById(req.params.id);
    if (!target) {
      return res.status(404).json({ success: false, message: 'Sales target not found' });
    }

    const fields = [
      'targetRevenue',
      'targetLeads',
      'targetOrders',
      'targetQuotations',
      'notes',
      'status',
      'startDate',
      'endDate',
      'company',
    ];

    fields.forEach((f) => {
      if (req.body[f] !== undefined) {
        if (f === 'startDate' || f === 'endDate') {
          target[f] = new Date(req.body[f]);
        } else {
          target[f] = req.body[f];
        }
      }
    });

    await target.save();

    return res.status(200).json({
      success: true,
      message: 'Sales target updated successfully',
      data: target,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a sales target
 * @route   DELETE /api/crm/targets/:id
 * @access  Private
 */
const deleteTarget = async (req, res, next) => {
  try {
    const target = await SalesTarget.findByIdAndDelete(req.params.id);
    if (!target) {
      return res.status(404).json({ success: false, message: 'Sales target not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Sales target deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Calculate live sales performance (Target vs Actual achievement)
 * @route   GET /api/crm/targets/performance
 * @access  Private
 */
const getTargetPerformance = async (req, res, next) => {
  try {
    const { user, company, period, startDate, endDate } = req.query;

    const targetFilter = { status: 'Active' };
    if (user) targetFilter.user = user;
    if (company && company !== 'All') targetFilter.company = company;
    if (period) targetFilter.period = period;

    const targets = await SalesTarget.find(targetFilter).populate('user', 'name email role');

    const performanceData = await Promise.all(
      targets.map(async (t) => {
        const periodStart = startDate ? new Date(startDate) : t.startDate;
        const periodEnd = endDate
          ? new Date(new Date(endDate).setHours(23, 59, 59, 999))
          : t.endDate;

        // 1. Actual Leads created
        const leadFilter = {
          owner: t.user._id,
          createdAt: { $gte: periodStart, $lte: periodEnd },
        };
        const actualLeads = await LeadCustomer.countDocuments(leadFilter);

        // 2. Actual Quotations created
        const quoteFilter = {
          $or: [{ submittedBy: t.user._id }, { createdBy: t.user._id }, { created_by: t.user._id }],
          createdAt: { $gte: periodStart, $lte: periodEnd },
        };
        const actualQuotations = await Quotation.countDocuments(quoteFilter);

        // 3. Actual Orders & Revenue from SalesOrder & Order
        const salesOrderFilter = {
          $or: [{ created_by: t.user._id }, { salesRepresentative: t.user._id }],
          createdAt: { $gte: periodStart, $lte: periodEnd },
          status: { $nin: ['CANCELLED', 'DRAFT'] },
        };
        const salesOrders = await SalesOrder.find(salesOrderFilter).select('totalOrderValue finalPayable status');

        const legacyOrderFilter = {
          responsible_employee: t.user._id,
          order_date: { $gte: periodStart, $lte: periodEnd },
          status: { $nin: ['Draft', 'Cancelled'] },
        };
        const legacyOrders = await Order.find(legacyOrderFilter).select('amount status');

        let actualOrders = salesOrders.length + legacyOrders.length;
        let actualRevenue = 0;

        salesOrders.forEach((so) => {
          actualRevenue += so.finalPayable || so.totalOrderValue || 0;
        });
        legacyOrders.forEach((lo) => {
          actualRevenue += lo.amount || 0;
        });

        // 4. Achievement percentages
        const revenueAchPct =
          t.targetRevenue > 0
            ? Number(((actualRevenue / t.targetRevenue) * 100).toFixed(2))
            : actualRevenue > 0
            ? 100
            : 0;

        const leadsAchPct =
          t.targetLeads > 0
            ? Number(((actualLeads / t.targetLeads) * 100).toFixed(2))
            : actualLeads > 0
            ? 100
            : 0;

        const ordersAchPct =
          t.targetOrders > 0
            ? Number(((actualOrders / t.targetOrders) * 100).toFixed(2))
            : actualOrders > 0
            ? 100
            : 0;

        const quotesAchPct =
          t.targetQuotations > 0
            ? Number(((actualQuotations / t.targetQuotations) * 100).toFixed(2))
            : actualQuotations > 0
            ? 100
            : 0;

        return {
          targetId: t._id,
          user: t.user,
          company: t.company,
          period: t.period,
          periodType: t.periodType,
          startDate: t.startDate,
          endDate: t.endDate,
          targets: {
            revenue: t.targetRevenue,
            leads: t.targetLeads,
            orders: t.targetOrders,
            quotations: t.targetQuotations,
          },
          achieved: {
            revenue: actualRevenue,
            leads: actualLeads,
            orders: actualOrders,
            quotations: actualQuotations,
          },
          achievementPercentages: {
            revenue: revenueAchPct,
            leads: leadsAchPct,
            orders: ordersAchPct,
            quotations: quotesAchPct,
          },
        };
      })
    );

    return res.status(200).json({
      success: true,
      count: performanceData.length,
      data: performanceData,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrUpdateTarget,
  getTargets,
  getTargetById,
  updateTarget,
  deleteTarget,
  getTargetPerformance,
};
