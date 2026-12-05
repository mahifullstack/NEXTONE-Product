const { FollowUp } = require('../../models/crm/FollowUp');
const { LeadCustomer, TERMINAL_STATUSES } = require('../../models/crm/LeadCustomer');
const Notification = require('../../models/Notification');

/**
 * @desc    Process due and overdue follow-up reminders for active leads
 * @returns {Promise<{ scanned: number, dispatched: number, skipped: number }>}
 */
const processDueFollowUpReminders = async () => {
  const today = new Date();
  const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0, 0);
  const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999);
  const dateStr = today.toISOString().split('T')[0];

  // Look for follow-ups where next_follow_up_date is on or before today
  // Limited to past 7 days to avoid spamming old abandoned reminders
  const sevenDaysAgo = new Date(startOfDay.getTime() - 7 * 24 * 60 * 60 * 1000);

  const dueFollowUps = await FollowUp.find({
    next_follow_up_date: { $gte: sevenDaysAgo, $lte: endOfDay },
  })
    .populate('customer_id')
    .populate('created_by', 'name email')
    .sort({ next_follow_up_date: 1 });

  let scanned = dueFollowUps.length;
  let dispatched = 0;
  let skipped = 0;

  for (const fu of dueFollowUps) {
    const lead = fu.customer_id;
    if (!lead || TERMINAL_STATUSES.includes(lead.stage) || lead.status === 'Lost') {
      skipped++;
      continue;
    }

    // Determine recipient: Lead owner first, or creator of follow-up
    const recipientId = lead.owner || fu.created_by?._id;
    if (!recipientId) {
      skipped++;
      continue;
    }

    const dedupeKey = `CRM_FU_REMINDER_${fu._id}_${dateStr}`;
    const existing = await Notification.findOne({ dedupeKey });
    if (existing) {
      skipped++;
      continue;
    }

    const isOverdue = fu.next_follow_up_date < startOfDay;
    const prefix = isOverdue ? '⚠️ Overdue Follow-up' : '🔔 Follow-up Due Today';
    const title = `${prefix}: ${lead.companyName}`;
    const message = `Lead "${lead.companyName}" (${lead.stage}). Next action scheduled for ${new Date(fu.next_follow_up_date).toLocaleDateString()}.`;

    await Notification.create({
      recipient: recipientId,
      title,
      message,
      type: 'CRM_FOLLOW_UP_REMINDER',
      typeKey: 'CRM_FOLLOW_UP_REMINDER',
      channel: 'IN_APP',
      sourceModule: 'CRM',
      sourceRefId: String(fu._id),
      dynamicData: {
        followUpId: fu._id,
        leadId: lead._id,
        companyName: lead.companyName,
        stage: lead.stage,
        dueDate: fu.next_follow_up_date,
        isOverdue,
      },
      renderedMessage: message,
      dedupeKey,
      status: 'SENT',
    });

    dispatched++;
  }

  return { scanned, dispatched, skipped };
};

module.exports = {
  processDueFollowUpReminders,
};
