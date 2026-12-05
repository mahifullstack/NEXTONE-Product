const CustomerHistory = require('../../models/crm/CustomerHistory');
const { LeadCustomer } = require('../../models/crm/LeadCustomer');
const User = require('../../models/User');

/**
 * @desc    Get customer timeline journey by Customer ID
 * @route   GET /api/crm/customers/:id/history or /api/customers/:id/history or /api/leads/:id/history
 * @access  Private
 */
const getCustomerHistory = async (req, res, next) => {
  try {
    const { id } = req.params;
    let customer;

    if (id.startsWith('CUST-')) {
      customer = await LeadCustomer.findOne({ customerId: id });
    } else {
      customer = await LeadCustomer.findById(id);
    }

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer / Lead not found',
      });
    }

    // Role-based visibility filtering per requirement:
    // Sales team sees only Sales history
    // Production Manager sees only Production history
    // Admin sees all history
    const userRole = (req.user?.role || '').toLowerCase();
    const queryScope = req.query.scope?.toLowerCase();

    const historyFilter = { customer_id: customer._id };

    const isProductionRole = userRole.includes('production');
    const isSalesRole = userRole.includes('sales') || userRole.includes('executive');
    const isAdminRole = userRole.includes('admin') || userRole.includes('management') || userRole.includes('director') || !userRole;

    if (queryScope === 'production' || (!isAdminRole && isProductionRole)) {
      historyFilter.$or = [
        { entity_type: { $in: ['Order', 'SalesOrder', 'MaterialReject', 'QualityCall', 'Complaint', 'Ticket'] } },
        { action_type: { $regex: /PRODUCTION|DISPATCH|REJECT|QUALITY|ORDER_CONFIRMED|DELIVERED/i } }
      ];
    } else if (queryScope === 'sales' || (!isAdminRole && isSalesRole)) {
      historyFilter.$or = [
        { entity_type: { $in: ['Lead', 'Customer', 'Assignment', 'FollowUp', 'Quotation', 'Sample', 'Order', 'SalesOrder', 'Invoice', 'Payment'] } },
        { action_type: { $regex: /LEAD|FOLLOWUP|QUOTATION|SAMPLE|ORDER|PAYMENT|INVOICE|ASSIGN/i } }
      ];
    }

    const history = await CustomerHistory.find(historyFilter)
      .populate('performed_by', 'name email role')
      .populate('order_id', 'order_id amount')
      .sort({ timestamp: 1 }); // Chronological order (earliest to latest)

    return res.status(200).json({
      success: true,
      roleVisibility: isAdminRole ? 'All (Admin Full View)' : isProductionRole ? 'Production Only' : 'Sales Only',
      customer: {
        _id: customer._id,
        customerId: customer.customerId,
        companyName: customer.companyName,
        currentStage: customer.stage,
        status: customer.status,
      },
      count: history.length,
      data: history,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all activities logged by a specific user across customers
 * @route   GET /api/crm/users/:id/history or /api/users/:id/history
 * @access  Private
 */
const getUserActivityHistory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select('name email role');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const activities = await CustomerHistory.find({ performed_by: user._id })
      .populate('customer_id', 'companyName customerId stage')
      .populate('order_id', 'order_id')
      .sort({ timestamp: -1 });

    return res.status(200).json({
      success: true,
      user,
      count: activities.length,
      data: activities,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCustomerHistory,
  getUserActivityHistory,
};
