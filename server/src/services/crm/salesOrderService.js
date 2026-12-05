const mongoose = require('mongoose');
const { SalesOrder } = require('../../models/crm/SalesOrder');

/**
 * Safe Activity Logger Helper for Sales Order actions
 * Follows non-blocking execution rule
 */
const recordSalesOrderActivity = async ({
  user,
  actionType,
  orderId,
  orderNumber,
  details = {},
  ipAddress = '',
  userAgent = '',
}) => {
  try {
    // Check if ActivityLog or AuditLog collection exists
    const ActivityLog = mongoose.models.ActivityLog || mongoose.models.AuditLog;
    if (ActivityLog) {
      await ActivityLog.create({
        user: user || null,
        moduleKey: 'SALES_ORDER',
        actionType,
        entityType: 'SalesOrder',
        entityId: orderId,
        entityLabel: `Sales Order #${orderNumber || orderId}`,
        details,
        ipAddress,
        userAgent,
        timestamp: new Date(),
      });
    }
  } catch (err) {
    // Non-blocking: Logging failure should never fail the business operation
    console.error(`[ActivityLog] Error recording SalesOrder ${actionType}:`, err.message);
  }
};

/**
 * Dispatch Notifications for Sales Order lifecycle events
 */
const notifySalesOrderEvent = async ({ type, order, changedBy, note = '' }) => {
  try {
    const Notification = mongoose.models.Notification;
    if (!Notification) return;

    let title = '';
    let message = '';
    let recipientRoles = ['admin', 'sales_manager'];

    switch (type) {
      case 'NEW_ORDER':
        title = `New Sales Order Created: #${order.orderNumber}`;
        message = `Sales Order #${order.orderNumber} for ${order.customerName || 'Customer'} has been drafted.`;
        recipientRoles = ['admin', 'sales_manager'];
        break;
      case 'APPROVAL_PENDING':
        title = `Approval Pending: Sales Order #${order.orderNumber}`;
        message = `Sales Order #${order.orderNumber} is awaiting manager approval.`;
        recipientRoles = ['sales_manager', 'admin'];
        break;
      case 'ORDER_CONFIRMED':
        title = `Sales Order Confirmed: #${order.orderNumber}`;
        message = `Sales Order #${order.orderNumber} has been confirmed and released for Material Receiving.`;
        recipientRoles = ['admin', 'sales_manager', 'production_manager'];
        break;
      case 'AMENDMENT_REQUESTED':
        title = `Amendment Requested: Sales Order #${order.orderNumber}`;
        message = `Change request submitted for Sales Order #${order.orderNumber}. Note: ${note}`;
        recipientRoles = ['sales_manager', 'admin'];
        break;
      case 'STATUS_SYNC':
        title = `Status Updated: Sales Order #${order.orderNumber}`;
        message = `Sales Order #${order.orderNumber} status changed to ${order.status}.`;
        recipientRoles = ['admin', 'sales_manager'];
        break;
      default:
        title = `Sales Order Update: #${order.orderNumber}`;
        message = `Update on order #${order.orderNumber}`;
    }

    await Notification.create({
      title,
      message,
      type: 'SALES_ORDER',
      entityId: order._id,
      entityType: 'SalesOrder',
      targetRoles: recipientRoles,
      createdAt: new Date(),
    });
  } catch (err) {
    console.error('[Notification] Error triggering notification:', err.message);
  }
};

/**
 * INTERNAL SERVICE (Consumed by Module 10 Material Receiving and Module 6 Production Planning)
 * Read-only fetch of a confirmed / released order
 */
const getConfirmedOrder = async (orderId) => {
  if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
    throw new Error('Valid orderId is required');
  }

  const order = await SalesOrder.findOne({
    _id: orderId,
    isDeleted: false,
    status: {
      $in: [
        'CONFIRMED',
        'RELEASED',
        'READY_FOR_RECEIVING',
        'MATERIAL_RECEIVED',
        'IN_PRODUCTION',
        'DISPATCHED',
        'BILLED',
        'CLOSED',
      ],
    },
  })
    .populate('customer', 'customerCode customerName companyName billingAddress deliveryAddress gstNumber')
    .populate('quotation', 'quotationNumber status quotationDate grandTotal')
    .lean();

  if (!order) {
    throw new Error(`Confirmed Sales Order not found for ID: ${orderId}`);
  }

  return order;
};

/**
 * INTERNAL SERVICE (Consumed by Module 10, 6, 25, 28 for downstream status synchronization)
 */
const updateStatus = async (orderId, newStatus, source = 'SYSTEM', remark = '', userId = null) => {
  if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
    throw new Error('Valid orderId is required');
  }

  const validStatuses = [
    'MATERIAL_RECEIVED',
    'IN_PRODUCTION',
    'DISPATCHED',
    'BILLED',
    'CLOSED',
    'CANCELLED',
  ];

  if (!validStatuses.includes(newStatus)) {
    throw new Error(`Invalid downstream status transition: ${newStatus}`);
  }

  const order = await SalesOrder.findOne({ _id: orderId, isDeleted: false });
  if (!order) {
    throw new Error(`Sales Order not found for ID: ${orderId}`);
  }

  const oldStatus = order.status;
  order.status = newStatus;

  if (!Array.isArray(order.statusHistory)) {
    order.statusHistory = [];
  }
  order.statusHistory.push({
    status: newStatus,
    changedBy: userId || order.createdBy,
    remark: remark || `Status auto-synced from ${source}`,
    changedAt: new Date(),
  });

  await order.save();

  // Async non-blocking audit & notification
  recordSalesOrderActivity({
    user: userId || order.createdBy,
    actionType: 'STATUS_SYNC',
    orderId: order._id,
    orderNumber: order.orderNumber,
    details: { oldStatus, newStatus, source, remark },
  });

  notifySalesOrderEvent({
    type: 'STATUS_SYNC',
    order,
    changedBy: userId,
    note: remark,
  });

  return order;
};

module.exports = {
  getConfirmedOrder,
  updateStatus,
  recordSalesOrderActivity,
  notifySalesOrderEvent,
};
