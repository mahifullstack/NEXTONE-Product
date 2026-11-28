const cron = require('node-cron');
const Task = require('../models/Task');
const Notification = require('../models/Notification');
const { generateRecurringTasks } = require('../utils/frequencyGenerator');
const {
  notifyTaskOverdue,
  notifyTaskDueSoon,
  notifyRecurringTaskGenerated,
} = require('../utils/notificationService');
const {
  sendTask24hReminderEmail,
  sendTaskOverdueEmail,
} = require('../utils/taskEmailService');
const { sendTaskReminderEmail, sendSubscriptionReminderEmail, sendGroupedTaskDigestEmail, sendCombinedUserDigestEmail } = require('../services/emailService');
const Company = require('../models/Company');

/**
 * Marks overdue tasks as Delayed and triggers notifications
 * Logic: If dueDate < now and status is 'pending' or 'in_progress' -> set status to 'delayed'
 */
const markOverdueTasksDelayed = async (sendEmailAlerts = true) => {
  try {
    const now = new Date();
    const overdueTasks = await Task.find({
      dueDate: { $lt: now },
      status: { $in: ['pending', 'in_progress'] },
    })
      .populate('assignedTo', 'name email')
      .populate('assignedBy', 'name email');

    if (overdueTasks.length > 0) {
      const groupedOverdue = new Map();

      for (const task of overdueTasks) {
        task.status = 'delayed';
        if (!task.isDelayAlertSent) {
          if (sendEmailAlerts && task.assignedTo && task.assignedTo.email) {
            const uid = task.assignedTo._id.toString();
            if (!groupedOverdue.has(uid)) {
              groupedOverdue.set(uid, { user: task.assignedTo, tasks: [] });
            }
            groupedOverdue.get(uid).tasks.push(task);
            notifyTaskOverdue(task).catch(() => {});
            task.isDelayAlertSent = true;
          }
        }
        await task.save();
      }

      if (sendEmailAlerts && groupedOverdue.size > 0) {
        await Promise.allSettled(
          Array.from(groupedOverdue.values()).map(({ user, tasks: userTasks }) =>
            sendGroupedTaskDigestEmail({ user, tasks: userTasks, mode: 'overdue' }).catch((err) => {
              console.error(`[Cron:OverdueCheck] Grouped email failed for ${user.email}:`, err.message);
            })
          )
        );
      }

      console.log(`[Cron:OverdueCheck] Automatically marked ${overdueTasks.length} task(s) as delayed (Grouped Emails: ${groupedOverdue.size})`);
    }
    return overdueTasks.length;
  } catch (error) {
    console.error('[Cron:OverdueCheck] Error updating overdue tasks:', error.message);
    return 0;
  }
};

/**
 * Checks for pending tasks approaching due date and sends real email reminders
 * Example: Due Date 30-10-2026, 1 day before -> reminder sent on 29-10-2026
 * Enforces company data isolation, prevents duplicate reminders, and tracks history in MongoDB.
 */
const checkDueSoonTasks = async (sendEmailAlerts = true) => {
  try {
    const now = new Date();
    // Default 24h window (1 day prior)
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    // Find pending/in_progress tasks due in the next 24 hours where reminder hasn't been sent yet
    const dueSoonTasks = await Task.find({
      dueDate: { $gt: now, $lte: in24Hours },
      status: { $in: ['pending', 'in_progress'] },
      $or: [
        { is24hReminderSent: { $ne: true } },
        { 'reminderConfig.isSent': { $ne: true } },
      ],
    })
      .populate('assignedTo', 'name email company')
      .populate('assignedBy', 'name email company');

    if (dueSoonTasks.length > 0) {
      console.log(`[Cron:TaskReminder] Found ${dueSoonTasks.length} task(s) due within reminder window.`);

      const groupedDueSoon = new Map();

      for (const task of dueSoonTasks) {
        try {
          // Company Isolation Check: Task and assigned user must belong to the same company
          if (task.company && task.assignedTo?.company) {
            const taskCompId = task.company._id || task.company;
            const userCompId = task.assignedTo.company._id || task.assignedTo.company;
            if (taskCompId.toString() !== userCompId.toString()) {
              console.warn(`[Cron:TaskReminder] Cross-company reminder blocked for Task ${task._id}`);
              continue;
            }
          }

          if (sendEmailAlerts && task.assignedTo && task.assignedTo.email) {
            const uid = task.assignedTo._id.toString();
            if (!groupedDueSoon.has(uid)) {
              groupedDueSoon.set(uid, { user: task.assignedTo, tasks: [] });
            }
            groupedDueSoon.get(uid).tasks.push(task);

            // In-app bell notification
            notifyTaskDueSoon(task).catch(() => {});
          } else {
            task.is24hReminderSent = true;
            if (!task.reminderConfig) task.reminderConfig = { enabled: true, daysBefore: 1 };
            task.reminderConfig.isSent = true;
            task.reminderConfig.sentAt = new Date();
            if (!Array.isArray(task.reminderHistory)) task.reminderHistory = [];
            task.reminderHistory.push({
              sentAt: new Date(),
              recipientEmail: null,
              recipientName: task.assignedTo?.name || 'Assigned User',
              reminderType: 'due_date_reminder',
              status: 'skipped_no_email',
              messageId: null,
            });
            await task.save();
          }
        } catch (taskErr) {
          console.error(`[Cron:TaskReminder] Error grouping reminder for task ${task._id}:`, taskErr.message);
        }
      }

      // Send 1 grouped digest email per user for all their due-soon tasks
      for (const { user, tasks: userTasks } of groupedDueSoon.values()) {
        let reminderMessageId = null;
        try {
          const emailRes = await sendGroupedTaskDigestEmail({
            user,
            tasks: userTasks,
            mode: 'due_soon',
          });
          reminderMessageId = emailRes?.messageId || null;
        } catch (mailErr) {
          console.error(`[Cron:TaskReminder] Failed to send grouped reminder email to ${user.email}:`, mailErr.message);
        }

        for (const task of userTasks) {
          try {
            task.is24hReminderSent = true;
            if (!task.reminderConfig) {
              task.reminderConfig = { enabled: true, daysBefore: 1 };
            }
            task.reminderConfig.isSent = true;
            task.reminderConfig.sentAt = new Date();
            if (!Array.isArray(task.reminderHistory)) {
              task.reminderHistory = [];
            }
            task.reminderHistory.push({
              sentAt: new Date(),
              recipientEmail: user.email,
              recipientName: user.name || 'Assigned User',
              reminderType: 'due_date_reminder_grouped',
              status: 'sent',
              messageId: reminderMessageId,
            });
            await task.save();
          } catch (saveErr) {
            console.error(`[Cron:TaskReminder] Error saving reminder status for task ${task._id}:`, saveErr.message);
          }
        }
      }

      console.log(`[Cron:TaskReminder] Processed ${dueSoonTasks.length} task reminder(s) via ${groupedDueSoon.size} grouped email(s)`);
    }

    return dueSoonTasks.length;
  } catch (error) {
    console.error('[Cron:TaskReminder] Error checking due soon tasks:', error.message);
    return 0;
  }
};


/**
 * Automatically marks expired quotations as EXPIRED
 * Rule: status is 'SENT', validUntil < now
 * Does NOT expire ACCEPTED or DRAFT quotations
 */
const expireOverdueQuotations = async () => {
  try {
    const { Quotation } = require('../models/crm/Quotation');
    const now = new Date();
    const result = await Quotation.updateMany(
      {
        status: 'SENT',
        validUntil: { $lt: now },
        isDeleted: false,
      },
      {
        $set: { status: 'EXPIRED' },
      }
    );
    if (result.modifiedCount > 0) {
      console.log(`[Cron:QuotationExpiry] Automatically marked ${result.modifiedCount} quotation(s) as EXPIRED`);
    }
    return result.modifiedCount;
  } catch (error) {
    console.error('[Cron:QuotationExpiry] Error expiring overdue quotations:', error.message);
    return 0;
  }
};

/**
 * Initializes all cron jobs
 */
const initCronJobs = () => {
  console.log('[Cron] Initializing scheduled background jobs...');

  // 1. Recurring task generation job - runs daily at 00:05 (midnight)
  cron.schedule('5 0 * * *', async () => {
    console.log('[Cron:RecurringTasks] Running daily recurring tasks generator...');
    try {
      const summary = await generateRecurringTasks();
      console.log(`[Cron:RecurringTasks] Successfully generated ${summary.generatedCount} tasks`);

      // Notify users for generated tasks
      if (summary.tasks && summary.tasks.length > 0) {
        for (const t of summary.tasks) {
          notifyRecurringTaskGenerated(t).catch(() => {});
        }
      }
    } catch (error) {
      console.error('[Cron:RecurringTasks] Error generating recurring tasks:', error.message);
    }
  });

  // 2. Hourly status maintenance (mark overdue tasks as delayed in DB) & combined digest for any newly due/delayed tasks
  cron.schedule('0 * * * *', async () => {
    console.log('[Cron:HourlyCheck] Running hourly check for due/delayed tasks & subscription reminders...');
    await sendCombinedUserDigests(true);
    await expireOverdueQuotations();
    await checkSubscriptionReminders();
  });

  // Run initial scan only after MongoDB connection is ready
  const runStartupChecks = async () => {
    try {
      // Do not flood emails on server startup/restart; only update DB states
      await markOverdueTasksDelayed(false);
      await checkDueSoonTasks(false);
      await expireOverdueQuotations();
      await checkSubscriptionReminders(false);
      const recSummary = await generateRecurringTasks();
      if (recSummary?.generatedCount > 0) {
        console.log(`[Cron:Startup] Successfully caught up and generated ${recSummary.generatedCount} recurring task(s)`);
      }
      const { syncAllTenantTasksToMasterDb } = require('../config/tenantManager');
      await syncAllTenantTasksToMasterDb().catch(() => {});
    } catch (err) {
      console.warn('[Cron] Startup check notice:', err.message);
    }
  };

  const mongoose = require('mongoose');
  if (mongoose.connection.readyState === 1) {
    runStartupChecks();
  } else {
    mongoose.connection.once('connected', runStartupChecks);
  }
};

/**
 * Checks all active company subscriptions and sends automated warning emails at:
 * - 30 days before expiration
 * - 15 days before expiration
 * - 7 days before expiration
 * - 1 day before expiration
 * Automatically marks company status as 'expired' when endDate has passed.
 */
const checkSubscriptionReminders = async (sendEmailAlerts = true) => {
  try {
    const now = new Date();
    const companies = await Company.find({
      isDeleted: { $ne: true },
      isActive: true,
      status: { $ne: 'expired' },
    }).populate('adminUser', 'name email');

    if (!companies || companies.length === 0) return 0;

    let reminderCount = 0;
    for (const comp of companies) {
      if (!comp.endDate) continue;

      const endDate = new Date(comp.endDate);
      const diffMs = endDate.getTime() - now.getTime();
      const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

      // If already past expiry date, update status to expired
      if (daysRemaining <= 0) {
        comp.status = 'expired';
        await comp.save();
        console.log(`[Cron:Subscription] Company "${comp.name}" subscription expired. Status set to expired.`);
        continue;
      }

      if (!comp.subscriptionRemindersSent) {
        comp.subscriptionRemindersSent = { d30: false, d15: false, d7: false, d1: false };
      }

      let triggerReminder = false;
      let milestoneKey = null;

      if (daysRemaining <= 1 && !comp.subscriptionRemindersSent.d1) {
        triggerReminder = true;
        milestoneKey = 'd1';
      } else if (daysRemaining <= 7 && daysRemaining > 1 && !comp.subscriptionRemindersSent.d7) {
        triggerReminder = true;
        milestoneKey = 'd7';
      } else if (daysRemaining <= 15 && daysRemaining > 7 && !comp.subscriptionRemindersSent.d15) {
        triggerReminder = true;
        milestoneKey = 'd15';
      } else if (daysRemaining <= 30 && daysRemaining > 15 && !comp.subscriptionRemindersSent.d30) {
        triggerReminder = true;
        milestoneKey = 'd30';
      }

      if (triggerReminder && milestoneKey) {
        const recipientEmail = comp.email || comp.adminUser?.email;
        if (recipientEmail && sendEmailAlerts) {
          try {
            await sendSubscriptionReminderEmail({
              to: recipientEmail,
              companyName: comp.name,
              endDate: comp.endDate,
              daysRemaining,
            });
            comp.subscriptionRemindersSent[milestoneKey] = true;
            await comp.save();
            reminderCount++;
            console.log(`[Cron:Subscription] Sent ${daysRemaining}-day expiration reminder to ${recipientEmail} for company "${comp.name}"`);
          } catch (mailErr) {
            console.error(`[Cron:Subscription] Failed sending reminder to ${recipientEmail}:`, mailErr.message);
          }
        }
      }
    }
    return reminderCount;
  } catch (err) {
    console.error('[Cron:Subscription] Error checking company subscriptions:', err.message);
    return 0;
  }
};

/**
 * Sends 1 combined email per user containing:
 *  1) Newly / advance assigned tasks (isAssignmentEmailSent !== true)
 *  2) Due soon tasks within 24h (is24hReminderSent !== true)
 *  3) Delayed / overdue tasks (isDelayAlertSent !== true)
 */
const sendCombinedUserDigests = async (sendEmailAlerts = true, targetUserId = null) => {
  try {
    // First ensure any past-due tasks are marked as 'delayed' in DB
    await markOverdueTasksDelayed(false);

    const now = new Date();
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const userFilter = targetUserId ? { assignedTo: targetUserId } : {};

    const [newAssigned, dueSoon, overdue] = await Promise.all([
      Task.find({
        ...userFilter,
        status: { $in: ['pending', 'in_progress'] },
        isAssignmentEmailSent: { $ne: true },
      })
        .populate('assignedTo', 'name email company')
        .populate('assignedBy', 'name email'),
      Task.find({
        ...userFilter,
        dueDate: { $gt: now, $lte: in24Hours },
        status: { $in: ['pending', 'in_progress'] },
        is24hReminderSent: { $ne: true },
      })
        .populate('assignedTo', 'name email company')
        .populate('assignedBy', 'name email'),
      Task.find({
        ...userFilter,
        status: 'delayed',
        isDelayAlertSent: { $ne: true },
      })
        .populate('assignedTo', 'name email company')
        .populate('assignedBy', 'name email'),
    ]);

    const userMap = new Map();
    const addToBucket = (task, bucketKey) => {
      if (!task?.assignedTo?.email) return;
      if (task.company && task.assignedTo?.company) {
        const tComp = (task.company._id || task.company).toString();
        const uComp = (task.assignedTo.company._id || task.assignedTo.company).toString();
        if (tComp !== uComp) return;
      }
      const uid = task.assignedTo._id.toString();
      if (!userMap.has(uid)) {
        userMap.set(uid, {
          user: task.assignedTo,
          assignedTasks: [],
          dueSoonTasks: [],
          overdueTasks: [],
        });
      }
      userMap.get(uid)[bucketKey].push(task);
    };

    newAssigned.forEach((t) => addToBucket(t, 'assignedTasks'));
    dueSoon.forEach((t) => addToBucket(t, 'dueSoonTasks'));
    overdue.forEach((t) => addToBucket(t, 'overdueTasks'));

    let emailsSent = 0;
    for (const entry of userMap.values()) {
      const { user, assignedTasks, dueSoonTasks, overdueTasks } = entry;
      let messageId = null;

      if (sendEmailAlerts) {
        try {
          const mailRes = await sendCombinedUserDigestEmail({
            user,
            assignedTasks,
            dueSoonTasks,
            overdueTasks,
          });
          if (mailRes?.success) {
            emailsSent++;
            messageId = mailRes.messageId || null;
          }
        } catch (err) {
          console.error(`[Cron:CombinedDigest] Failed for ${user.email}:`, err.message);
          continue;
        }
      }

      // Mark flags on processed tasks so they are not re-sent
      const touched = new Map();
      assignedTasks.forEach((t) => {
        t.isAssignmentEmailSent = true;
        touched.set(t._id.toString(), t);
      });
      dueSoonTasks.forEach((t) => {
        t.is24hReminderSent = true;
        if (!t.reminderConfig) t.reminderConfig = { enabled: true, daysBefore: 1 };
        t.reminderConfig.isSent = true;
        t.reminderConfig.sentAt = new Date();
        if (!Array.isArray(t.reminderHistory)) t.reminderHistory = [];
        t.reminderHistory.push({
          sentAt: new Date(),
          recipientEmail: user.email,
          recipientName: user.name || 'Assigned User',
          reminderType: 'combined_digest',
          status: 'sent',
          messageId,
        });
        notifyTaskDueSoon(t).catch(() => {});
        touched.set(t._id.toString(), t);
      });
      overdueTasks.forEach((t) => {
        t.isDelayAlertSent = true;
        notifyTaskOverdue(t).catch(() => {});
        touched.set(t._id.toString(), t);
      });

      await Promise.allSettled(Array.from(touched.values()).map((t) => t.save()));
    }

    console.log(`[Cron:CombinedDigest] Sent ${emailsSent} combined summary email(s) covering ${newAssigned.length} assigned, ${dueSoon.length} due soon, ${overdue.length} delayed.`);
    return emailsSent;
  } catch (err) {
    console.error('[Cron:CombinedDigest] Error:', err.message);
    return 0;
  }
};

const pendingUserDigestTimers = new Map();

/**
 * Triggers a combined email (Assigned + Due Soon + Delayed) for a specific user
 * after a short 10s debounce so rapid back-to-back task creations combine into 1 email.
 */
const scheduleCombinedDigestForUser = (userId, delayMs = 10000) => {
  if (!userId) return;
  const uid = userId.toString();
  if (pendingUserDigestTimers.has(uid)) {
    clearTimeout(pendingUserDigestTimers.get(uid));
  }
  const timer = setTimeout(async () => {
    pendingUserDigestTimers.delete(uid);
    try {
      await sendCombinedUserDigests(true, uid);
    } catch (err) {
      console.error(`[CombinedDigest:User:${uid}] Error:`, err.message);
    }
  }, delayMs);
  pendingUserDigestTimers.set(uid, timer);
};

module.exports = {
  initCronJobs,
  markOverdueTasksDelayed,
  checkDueSoonTasks,
  sendCombinedUserDigests,
  scheduleCombinedDigestForUser,
  expireOverdueQuotations,
  checkSubscriptionReminders,
};
