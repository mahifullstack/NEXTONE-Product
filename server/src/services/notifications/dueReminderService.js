const mongoose = require('mongoose');
const Notification = require('../../models/Notification');
const User = require('../../models/User');

/**
 * Service to scan all modules for Expected Completion Date and Expected Delivery Date.
 * Dispatches a reminder notification 1 day prior (due tomorrow or within 24-36h window).
 * Uses unique dedupe keys to ensure exact 1 notification per entity per date.
 */

const dispatchReminder = async ({
  entityType,
  entityId,
  dateStr,
  title,
  message,
  sourceModule,
  sourceRefId,
  users,
}) => {
  for (const u of users) {
    const dedupeKey = `DUE_REMINDER_${entityType}_${entityId}_${dateStr}_${u._id}`;
    try {
      const existing = await Notification.findOne({ dedupeKey });
      if (!existing) {
        await Notification.create({
          recipient: u._id,
          type: 'DATE_DUE_REMINDER',
          typeKey: 'DATE_DUE_REMINDER',
          title,
          message,
          renderedMessage: message,
          channel: 'IN_APP',
          status: 'SENT',
          sourceModule,
          sourceRefId,
          dedupeKey,
          meta: {
            entityType,
            entityId,
            expectedDate: dateStr,
            reminderType: '1_DAY_PRIOR',
          },
        });
      }
    } catch (e) {
      // Continue next user
    }
  }
};

const processDueReminders = async () => {
  try {
    const now = new Date();
    // 1-day prior window: end of tomorrow
    const endOfTomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2, 23, 59, 59, 999);

    const activeUsers = await User.find({ isActive: true });
    if (!activeUsers || activeUsers.length === 0) return 0;

    let totalDispatched = 0;

    // 1. Production Plans
    try {
      const ProductionPlan = require('../../models/production/ProductionPlan');
      const plans = await ProductionPlan.find({
        expectedCompletionDate: { $gte: now, $lte: endOfTomorrow },
        isDeleted: false,
      }).lean();

      for (const p of plans) {
        if (!p.expectedCompletionDate) continue;
        const dateStr = new Date(p.expectedCompletionDate).toISOString().slice(0, 10);
        const displayDate = new Date(p.expectedCompletionDate).toLocaleDateString('en-IN');
        await dispatchReminder({
          entityType: 'PRODUCTION_PLAN',
          entityId: p._id.toString(),
          dateStr,
          title: `Reminder: Production Plan Due Tomorrow (${p.targetColour || 'Plan'})`,
          message: `Production Plan for shade "${p.targetColour || 'General'}" has expected completion date tomorrow (${displayDate}).`,
          sourceModule: 'PRODUCTION_PLANNING',
          sourceRefId: p._id.toString(),
          users: activeUsers,
        });
        totalDispatched++;
      }
    } catch (err) {
      console.warn('[DueReminder] Error scanning ProductionPlans:', err.message);
    }

    // 2. Production Plan Rows
    try {
      const ProductionPlanRow = require('../../models/production/ProductionPlanRow');
      const rows = await ProductionPlanRow.find({
        $or: [
          { expectedCompletionDate: { $gte: now, $lte: endOfTomorrow } },
          { expectedDeliveryDate: { $gte: now, $lte: endOfTomorrow } },
        ],
        approvalStatus: { $ne: 'REJECTED' },
        routeStatus: { $ne: 'COMPLETED' },
      }).lean();

      for (const r of rows) {
        const targetDate = r.expectedCompletionDate || r.expectedDeliveryDate;
        if (!targetDate) continue;
        const dateStr = new Date(targetDate).toISOString().slice(0, 10);
        const displayDate = new Date(targetDate).toLocaleDateString('en-IN');
        await dispatchReminder({
          entityType: 'PLAN_ROW',
          entityId: r._id.toString(),
          dateStr,
          title: `Reminder: Item Due Tomorrow (${r.itemName || r.challanNo || 'Item'})`,
          message: `Item "${r.itemName || 'Item'}" (${r.plannedQty} ${r.uom || 'PCS'}) has expected completion/delivery tomorrow (${displayDate}).`,
          sourceModule: 'PRODUCTION_PLANNING',
          sourceRefId: r._id.toString(),
          users: activeUsers,
        });
        totalDispatched++;
      }
    } catch (err) {
      console.warn('[DueReminder] Error scanning ProductionPlanRows:', err.message);
    }

    // 3. Lots
    try {
      const Lot = require('../../models/production/Lot');
      const lots = await Lot.find({
        expectedCompletionDate: { $gte: now, $lte: endOfTomorrow },
        status: { $nin: ['COMPLETED', 'DISPATCHED', 'CANCELLED'] },
      }).lean();

      for (const l of lots) {
        if (!l.expectedCompletionDate) continue;
        const dateStr = new Date(l.expectedCompletionDate).toISOString().slice(0, 10);
        const displayDate = new Date(l.expectedCompletionDate).toLocaleDateString('en-IN');
        await dispatchReminder({
          entityType: 'LOT',
          entityId: l._id.toString(),
          dateStr,
          title: `Reminder: Production Lot Due Tomorrow (${l.lotNumber})`,
          message: `Lot ${l.lotNumber} (${l.targetColour || 'Shade'}) is scheduled for completion tomorrow (${displayDate}).`,
          sourceModule: 'LOT_MANAGEMENT',
          sourceRefId: l._id.toString(),
          users: activeUsers,
        });
        totalDispatched++;
      }
    } catch (err) {
      console.warn('[DueReminder] Error scanning Lots:', err.message);
    }

    // 4. Inward Challans
    try {
      const Challan = require('../../models/operations/Challan');
      const challans = await Challan.find({
        $or: [
          { expectedCompletionDate: { $gte: now, $lte: endOfTomorrow } },
          { expectedDeliveryDate: { $gte: now, $lte: endOfTomorrow } },
        ],
        status: { $nin: ['DELIVERED', 'CANCELLED', 'RETURNED'] },
      }).lean();

      for (const ch of challans) {
        const targetDate = ch.expectedCompletionDate || ch.expectedDeliveryDate;
        if (!targetDate) continue;
        const dateStr = new Date(targetDate).toISOString().slice(0, 10);
        const displayDate = new Date(targetDate).toLocaleDateString('en-IN');
        await dispatchReminder({
          entityType: 'CHALLAN',
          entityId: ch._id.toString(),
          dateStr,
          title: `Reminder: Challan Due Tomorrow (${ch.challanNo})`,
          message: `Challan ${ch.challanNo} (${ch.customerName || 'Customer'}) has expected delivery/completion tomorrow (${displayDate}).`,
          sourceModule: 'CHALLAN_OPERATIONS',
          sourceRefId: ch._id.toString(),
          users: activeUsers,
        });
        totalDispatched++;
      }
    } catch (err) {
      console.warn('[DueReminder] Error scanning Challans:', err.message);
    }

    // 5. Sales Orders
    try {
      const { SalesOrder } = require('../../models/crm/SalesOrder');
      if (SalesOrder && typeof SalesOrder.find === 'function') {
        const orders = await SalesOrder.find({
          expectedDeliveryDate: { $gte: now, $lte: endOfTomorrow },
          status: { $nin: ['DELIVERED', 'COMPLETED', 'CANCELLED'] },
        }).lean();

        for (const so of orders) {
          if (!so.expectedDeliveryDate) continue;
          const dateStr = new Date(so.expectedDeliveryDate).toISOString().slice(0, 10);
          const displayDate = new Date(so.expectedDeliveryDate).toLocaleDateString('en-IN');
          await dispatchReminder({
            entityType: 'SALES_ORDER',
            entityId: so._id.toString(),
            dateStr,
            title: `Reminder: Order Delivery Due Tomorrow (${so.orderNumber})`,
            message: `Sales Order ${so.orderNumber} for "${so.customerName || 'Customer'}" is scheduled for delivery tomorrow (${displayDate}).`,
            sourceModule: 'CRM_SALES',
            sourceRefId: so._id.toString(),
            users: activeUsers,
          });
          totalDispatched++;
        }
      }
    } catch (err) {
      console.warn('[DueReminder] Error scanning SalesOrders:', err.message);
    }

  return totalDispatched;
  } catch (error) {
    console.error('[DueReminder] Error processing due reminders:', error.message);
    return 0;
  }
};

module.exports = {
  processDueReminders,
  dispatchReminder,
};
