const MaterialRejectLog = require('../../models/crm/MaterialRejectLog');
const { Order } = require('../../models/crm/Order');
const { logCustomerHistory } = require('../../services/crm/customerHistoryService');

const mongoose = require('mongoose');

/**
 * @desc    Log Material Rejection at any stage
 * @route   POST /api/crm/material-rejections or /api/material-rejections
 * @access  Private
 */
const logMaterialRejection = async (req, res, next) => {
  try {
    const {
      order_id,
      orderId,
      stage,
      rejection_stage,
      rejected_by_type = 'Customer',
      rejected_by_name,
      reason,
      rejection_reason,
    } = req.body;

    const targetOrderId = order_id || orderId;
    const finalStage = stage || rejection_stage || 'Post-Dispatch Customer Site Rejection';
    const finalReason = reason || rejection_reason;

    if (!targetOrderId || !finalReason) {
      return res.status(400).json({
        success: false,
        message: 'Order ID and reason are required',
      });
    }

    const validTypes = ['Customer', 'Sales Manager', 'Production Manager'];
    const finalRejectedByType = validTypes.includes(rejected_by_type) ? rejected_by_type : 'Customer';

    let order = null;
    if (mongoose.Types.ObjectId.isValid(targetOrderId)) {
      order = await Order.findById(targetOrderId);
    }
    if (!order) {
      order = await Order.findOne({
        $or: [{ order_number: targetOrderId }, { order_id: targetOrderId }],
      });
    }

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const rejectLog = new MaterialRejectLog({
      order_id: order._id,
      customer_id: order.customer_id,
      stage: finalStage,
      rejected_by_type: finalRejectedByType,
      rejected_by_user: req.user._id,
      rejected_by_name: rejected_by_name || req.user.name,
      reason: finalReason,
      approval_status: 'Pending',
    });

    await rejectLog.save();

    await logCustomerHistory({
      customer_id: order.customer_id,
      order_id: order._id,
      action_type: 'MATERIAL_REJECTED',
      title: `Material Rejected at Stage '${finalStage}'`,
      description: `Rejected by ${finalRejectedByType} (${rejected_by_name || req.user.name}). Reason: ${finalReason}`,
      entity_type: 'MaterialReject',
      entity_id: rejectLog._id,
      performed_by: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: 'Material rejection logged successfully. Pending approval.',
      data: rejectLog,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Approve / Reject Material Rejection
 * @route   PATCH /api/crm/material-rejections/:id/approve or /api/material-rejections/:id/approve
 * @access  Private (approve_material_rejection or Customer)
 */
const approveMaterialRejection = async (req, res, next) => {
  try {
    const { approval_status, approval_remarks } = req.body;
    const rejectLog = await MaterialRejectLog.findById(req.params.id);

    if (!rejectLog) {
      return res.status(404).json({ success: false, message: 'Material reject record not found' });
    }

    if (!['Approved', 'Rejected'].includes(approval_status)) {
      return res.status(400).json({
        success: false,
        message: "approval_status must be 'Approved' or 'Rejected'",
      });
    }

    rejectLog.approval_status = approval_status;
    rejectLog.approved_by = req.user._id;
    rejectLog.approved_by_role = req.user.role;
    rejectLog.approved_at = new Date();
    rejectLog.approval_remarks = approval_remarks || '';
    await rejectLog.save();

    await logCustomerHistory({
      customer_id: rejectLog.customer_id,
      order_id: rejectLog.order_id,
      action_type: `MATERIAL_REJECT_${approval_status.toUpperCase()}`,
      title: `Material Rejection ${approval_status}`,
      description: `Rejection request ${approval_status} by ${req.user.name} (${req.user.role}). Remarks: ${approval_remarks || 'None'}`,
      entity_type: 'MaterialReject',
      entity_id: rejectLog._id,
      performed_by: req.user._id,
    });

    return res.status(200).json({
      success: true,
      message: `Material rejection ${approval_status} successfully`,
      data: rejectLog,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all material reject logs
 * @route   GET /api/crm/material-rejections or /api/material-rejections
 */
const getMaterialRejections = async (req, res, next) => {
  try {
    const { order_id, customer_id, approval_status } = req.query;
    const filter = {};
    if (order_id) filter.order_id = order_id;
    if (customer_id) filter.customer_id = customer_id;
    if (approval_status) filter.approval_status = approval_status;

    const logs = await MaterialRejectLog.find(filter)
      .populate('order_id', 'order_id amount')
      .populate('customer_id', 'companyName mobile customerId')
      .populate('approved_by', 'name email role')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: logs.length,
      data: logs,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  logMaterialRejection,
  approveMaterialRejection,
  getMaterialRejections,
};
