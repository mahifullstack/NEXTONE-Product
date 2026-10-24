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

/**
 * Marks overdue tasks as Delayed and triggers notifications
 * Logic: If dueDate < now and status is 'pending' or 'in_progress' -> set status to 'delayed'
 */
const markOverdueTasksDelayed = async () => {
  try {
    const now = new Date();
    const overdueTasks = await Task.find({
      dueDate: { $lt: now },
      status: { $in: ['pending', 'in_progress'] },
    })
      .populate('assignedTo', 'name email')
      .populate('assignedBy', 'name email');

    if (overdueTasks.length > 0) {
      for (const task of overdueTasks) {
        task.status = 'delayed';
        if (!task.isDelayAlertSent) {
          if (task.assignedTo && task.assignedTo.email) {
            await sendTaskOverdueEmail(task, task.assignedTo, task.assignedBy).catch(() => {});
            notifyTaskOverdue(task).catch(() => {});
          }
          task.isDelayAlertSent = true;
        }
        await task.save();
      }
      console.log(`[Cron:OverdueCheck] Automatically marked ${overdueTasks.length} task(s) as delayed with notifications dispatched`);
    }
    return overdueTasks.length;
  } catch (error) {
    console.error('[Cron:OverdueCheck] Error updating overdue tasks:', error.message);
    return 0;
  }
};

/**
 * Checks for tasks due in the next 24 hours (1 day prior) and sends 24h reminder email
 */
const checkDueSoonTasks = async () => {
  try {
    const now = new Date();
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    // Find tasks where dueDate is within the next 24 hours, not completed, and reminder not yet sent
    const dueSoonTasks = await Task.find({
      dueDate: { $gt: now, $lte: in24Hours },
      status: { $in: ['pending', 'in_progress'] },
      is24hReminderSent: false,
    })
      .populate('assignedTo', 'name email')
      .populate('assignedBy', 'name email');

    if (dueSoonTasks.length > 0) {
      console.log(`[Cron:24hReminder] Found ${dueSoonTasks.length} task(s) due within 24 hours. Dispatching SMTP email alerts...`);

      for (const task of dueSoonTasks) {
        if (task.assignedTo && task.assignedTo.email) {
          await sendTask24hReminderEmail(task, task.assignedTo, task.assignedBy).catch((e) => {
            console.error(`[Cron:24hReminder] Failed to send email for task ${task._id}:`, e.message);
          });
          notifyTaskDueSoon(task).catch(() => {});
        }
        task.is24hReminderSent = true;
        await task.save();
      }

      console.log(`[Cron:24hReminder] Successfully dispatched 24h email reminders for ${dueSoonTasks.length} task(s)`);
    }

    return dueSoonTasks.length;
  } catch (error) {
    console.error('[Cron:24hReminder] Error checking 24h due soon tasks:', error.message);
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

  // 2. 24-Hour & Overdue task status scanner and Quotation Expiry - runs every hour (at minute 0)
  cron.schedule('0 * * * *', async () => {
    console.log('[Cron:HourlyCheck] Running check for 24h due tasks, overdue tasks, expired quotations, and payment follow-up...');
    await markOverdueTasksDelayed();
    await checkDueSoonTasks();
    await expireOverdueQuotations();
    try {
      const paymentFollowUpService = require('../services/operations/paymentFollowUpService');
      await paymentFollowUpService.processDueRemindersAndEscalations();
    } catch (err) {
      console.error('[Cron:PaymentFollowUp] Hourly check error:', err.message);
    }
    try {
      const { processDueFollowUpReminders } = require('../services/crm/followUpReminderService');
      await processDueFollowUpReminders();
    } catch (err) {
      console.error('[Cron:CrmFollowUpReminder] Hourly check error:', err.message);
    }
    try {
      const { processDueReminders } = require('../services/notifications/dueReminderService');
      await processDueReminders();
    } catch (err) {
      console.error('[Cron:DueReminder] Hourly check error:', err.message);
    }
  });

  // Module 17: Colour Inventory Daily Expiry & Threshold Sweep - runs daily at 00:30
  cron.schedule('30 0 * * *', async () => {
    try {
      const colourInventoryService = require('../services/inventory/colourInventoryService');
      await colourInventoryService.runDailyExpiryJob();
    } catch (err) {
      console.error('[Cron:ColourExpiry] Daily expiry sweep error:', err.message);
    }
  });

  // 3. Daily Production Summary Digest - runs daily at 19:00 (7:00 PM)
  cron.schedule('0 19 * * *', async () => {
    console.log('[Cron:DailyProductionSummary] Running daily production summary digest...');
    try {
      const notificationService = require('../utils/notificationService');
      await notificationService.generateDailyProductionSummary();
    } catch (error) {
      console.error('[Cron:DailyProductionSummary] Error generating daily production summary:', error.message);
    }
  });
  // 4. Daily Chemical Inventory Expiry & Alert Scan - runs daily at 01:00 AM
  cron.schedule('0 1 * * *', async () => {
    console.log('[Cron:ChemicalExpiry] Running daily chemical expiry & threshold alert scan...');
    try {
      const chemicalInventoryService = require('../services/chemicalInventoryService');
      const res = await chemicalInventoryService.processExpiryAndAlerts();
      console.log(`[Cron:ChemicalExpiry] Expired: ${res.expiredBatchesCount}, Alerts: ${res.alertsDispatchedCount}`);
    } catch (error) {
      console.error('[Cron:ChemicalExpiry] Error running chemical expiry scan:', error.message);
    }
  });

  // Run initial scan on startup
  markOverdueTasksDelayed().catch((err) => {
    console.error('[Cron] Startup overdue check failed:', err.message);
  });

  checkDueSoonTasks().catch((err) => {
    console.error('[Cron] Startup 24h due soon check failed:', err.message);
  });

  expireOverdueQuotations().catch((err) => {
    console.error('[Cron] Startup quotation expiry check failed:', err.message);
  });

  try {
    const paymentFollowUpService = require('../services/operations/paymentFollowUpService');
    paymentFollowUpService.processDueRemindersAndEscalations().catch((err) => {
      console.error('[Cron] Startup payment follow-up check failed:', err.message);
    });
  } catch (err) {
    console.error('[Cron] Startup payment follow-up init error:', err.message);
  }

  try {
    const { processDueReminders } = require('../services/notifications/dueReminderService');
    processDueReminders().catch((err) => {
      console.error('[Cron] Startup due date reminder scan failed:', err.message);
    });
  } catch (err) {
    console.error('[Cron] Startup due reminder init error:', err.message);
  }
};

module.exports = {
  initCronJobs,
  markOverdueTasksDelayed,
  checkDueSoonTasks,
  expireOverdueQuotations,
};
