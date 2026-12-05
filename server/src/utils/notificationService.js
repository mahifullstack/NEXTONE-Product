const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const User = require('../models/User');
const {
  getTypeByKey,
  renderTemplate,
  ensureCatalogTypesSeeded,
} = require('../services/notifications/notificationMasterService');
const { dispatchByChannel } = require('../services/notifications/channelAdapters');

/**
 * Base helper to create and save a legacy notification (backward compatibility)
 * Dispatches both IN_APP and live EMAIL alert to recipient
 */
const createNotification = async ({
  recipient,
  sender = null,
  taskId = null,
  type,
  title,
  message,
  meta = {},
  sendEmail = true,
}) => {
  try {
    if (!recipient) return null;

    const recipientId = recipient._id ? recipient._id.toString() : recipient.toString();
    const senderId = sender ? (sender._id ? sender._id.toString() : sender.toString()) : null;

    const notification = await Notification.create({
      recipient: recipientId,
      sender: senderId,
      taskId: taskId ? (taskId._id ? taskId._id : taskId) : null,
      type,
      typeKey: type?.toUpperCase() || 'LEGACY_TASK',
      title,
      message,
      renderedMessage: message,
      channel: 'IN_APP',
      status: 'SENT',
      meta,
    });

    // Asynchronously dispatch real email notification to recipient (when enabled)
    if (sendEmail) (async () => {
      try {
        let recipientEmail = recipient.email;
        let recipientName = recipient.name;

        if (!recipientEmail && mongoose.Types.ObjectId.isValid(recipientId)) {
          let u = await User.findById(recipientId).select('name email').lean();
          if (!u) {
            const compId = meta?.company || meta?.companyId;
            if (compId) {
              try {
                const Company = require('../models/Company');
                const { withTenantContext } = require('../config/tenantManager');
                const comp = await Company.findById(compId).select('mongoDbUri');
                if (comp?.mongoDbUri) {
                  u = await withTenantContext(comp.mongoDbUri, async () => {
                    return await User.findById(recipientId).select('name email').lean();
                  });
                }
              } catch (lookupErr) { }
            }
          }
          if (u) {
            recipientEmail = u.email;
            recipientName = u.name;
          }
        }

        if (recipientEmail) {
          const { dispatchEmail } = require('./taskEmailService');
          const clientUrl = process.env.CLIENT_URL || process.env.FRONTEND_URL || 'https://nextone-product-ydyq.vercel.app';
          const taskUrl = taskId ? `${clientUrl}/tasks` : clientUrl;

          const emailHtml = `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>${title}</title>
            </head>
            <body style="margin: 0; padding: 24px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; background-color: #f8fafc; color: #1e293b;">
              <div style="max-width: 560px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 28px 24px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
                <div style="font-size: 18px; font-weight: 700; color: #0f172a; margin-bottom: 4px;">
                  NEXTONE
                </div>
                <div style="font-size: 12px; color: #64748b; margin-bottom: 20px; text-transform: uppercase; letter-spacing: 0.5px;">
                  Task Notification
                </div>
                
                <div style="font-size: 15px; color: #334155; line-height: 1.6; margin-bottom: 16px;">
                  Hello ${recipientName || 'Team Member'},
                </div>
                
                <div style="font-size: 15px; font-weight: 600; color: #0f172a; margin-bottom: 10px;">
                  ${title}
                </div>
                
                <div style="font-size: 14px; line-height: 1.6; color: #475569; background: #f1f5f9; padding: 14px 16px; border-radius: 6px; margin-bottom: 20px;">
                  ${message}
                </div>
                
                ${meta && (meta.priority || meta.dueDate) ? `
                  <div style="font-size: 13px; color: #64748b; margin-bottom: 20px; line-height: 1.8;">
                    ${meta.priority ? `<div><strong>Priority:</strong> <span style="text-transform: capitalize;">${meta.priority}</span></div>` : ''}
                    ${meta.dueDate ? `<div><strong>Due Date:</strong> ${new Date(meta.dueDate).toLocaleDateString()}</div>` : ''}
                  </div>
                ` : ''}
                
                <div style="margin: 24px 0 16px;">
                  <a href="${taskUrl}" style="background-color: #0284c7; color: #ffffff !important; display: inline-block; padding: 10px 22px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px;">
                    Open Task in Portal
                  </a>
                </div>
                
                <div style="font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 16px; margin-top: 24px;">
                  This is an automated notification from NEXTONE for your registered account (${recipientEmail}).
                </div>
              </div>
            </body>
            </html>
          `;

          const textContent = `
Hello ${recipientName || 'Team Member'},

${title}

${message}
${meta && meta.priority ? `Priority: ${meta.priority}\n` : ''}${meta && meta.dueDate ? `Due Date: ${new Date(meta.dueDate).toLocaleDateString()}\n` : ''}
Open task in NEXTONE portal:
${taskUrl}

NEXTONE Task Management.
          `.trim();

          await dispatchEmail({
            to: recipientEmail,
            subject: `Nexton: ${title}`,
            html: emailHtml,
            text: textContent,
            taskTitle: title,
          });
        }
      } catch (mailErr) {
        console.warn('[NotificationService] Email delivery warning:', mailErr.message);
      }
    })();

    return notification;
  } catch (error) {
    console.error('[NotificationService] Error creating legacy notification:', error.message);
    return null;
  }
};

/**
 * Helper to fetch user's display name
 */
const getUserName = async (userOrId) => {
  if (!userOrId) return 'System';
  if (userOrId.name) return userOrId.name;
  try {
    const user = await User.findById(userOrId).select('name');
    return user ? user.name : 'User';
  } catch {
    return 'User';
  }
};

/**
 * Resolve recipients based on recipient parameter or role list
 */
const resolveRecipients = async ({ recipient, recipientRoles = [] }) => {
  // 1. Direct user object or ID
  if (recipient) {
    if (typeof recipient === 'object' && recipient.role) {
      return await resolveRecipients({ recipientRoles: [recipient.role] });
    }

    const userId = recipient._id || recipient.user || (typeof recipient === 'string' || recipient instanceof mongoose.Types.ObjectId ? recipient : null);
    if (userId) {
      const user = await User.findById(userId);
      if (user) return [user];
    }
  }

  // 2. Role-based fan-out
  if (recipientRoles && recipientRoles.length > 0) {
    let users = await User.find({
      $or: [
        { role: { $in: recipientRoles } },
        { role: 'admin' }, // admin receives platform alerts
      ],
      isActive: true,
    });

    if (users.length === 0) {
      // Fallback to any active user so notifications are captured
      users = await User.find({ isActive: true }).limit(5);
    }
    return users;
  }

  // 3. Fallback: all active admins
  return await User.find({ role: 'admin', isActive: true });
};

/**
 * Core Module 30 Notification Dispatcher
 * Can be called by any module in the system
 *
 * @param {Object} options
 * @param {string} options.typeKey - e.g. 'NEW_CUSTOMER_ORDER', 'PAYMENT_DUE'
 * @param {Object|string} [options.recipient] - Specific User, UserId, or { role: 'sales_manager' }
 * @param {Array<string>} [options.channels] - Optional channel override ['IN_APP', 'WHATSAPP', 'SMS', 'EMAIL']
 * @param {string} [options.sourceModule] - Calling module identifier
 * @param {string} [options.sourceRefId] - ID of order, challan, invoice, etc.
 * @param {Object} [options.dynamicData] - Key/value tokens for template rendering
 * @param {string} [options.dedupeKey] - Unique key for 24h deduplication
 * @param {boolean} [options.force] - Bypass isActive checks
 */
const send = async ({
  typeKey,
  recipient = null,
  channels = null,
  sourceModule = '',
  sourceRefId = '',
  dynamicData = {},
  dedupeKey = '',
  force = false,
}) => {
  if (!typeKey) {
    throw new Error('typeKey is required to send a notification');
  }

  // 1. Deduplication check (within 24 hours)
  if (dedupeKey) {
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const existing = await Notification.findOne({
      dedupeKey,
      createdAt: { $gte: twentyFourHoursAgo },
    });

    if (existing) {
      return {
        deduplicated: true,
        message: `Notification deduplicated with key: ${dedupeKey}`,
        existingId: existing._id,
      };
    }
  }

  // 2. Resolve Notification Type Config
  let typeDef = await getTypeByKey(typeKey);
  if (!typeDef) {
    // If not found, try re-seeding catalog
    await ensureCatalogTypesSeeded();
    typeDef = await getTypeByKey(typeKey);
  }

  if (typeDef && !typeDef.isActive && !force) {
    return {
      skipped: true,
      reason: `Notification type '${typeKey}' is currently deactivated`,
    };
  }

  const titleTemplate = typeDef?.titleTemplate || `Notification: ${typeKey}`;
  const messageTemplate = typeDef?.messageTemplate || JSON.stringify(dynamicData);
  const targetChannels = channels || (typeDef?.defaultChannels && typeDef.defaultChannels.length > 0 ? typeDef.defaultChannels : ['IN_APP', 'EMAIL']);
  const moduleName = sourceModule || typeDef?.sourceModule || 'System';

  // 3. Render Title & Message
  const renderedTitle = renderTemplate(titleTemplate, dynamicData);
  const renderedMsg = renderTemplate(messageTemplate, dynamicData);

  // 4. Resolve Target Recipients
  const targetUsers = await resolveRecipients({
    recipient,
    recipientRoles: typeDef?.recipientRoles || ['admin'],
  });

  if (!targetUsers || targetUsers.length === 0) {
    return {
      success: false,
      message: 'No eligible recipients found for notification dispatch',
      deliveries: [],
    };
  }

  // 5. Fan-out deliveries to all resolved recipients across target channels
  const deliveries = [];

  for (const user of targetUsers) {
    for (const ch of targetChannels) {
      try {
        const dispatchResult = await dispatchByChannel(ch, {
          recipientId: user._id,
          recipientUser: user,
          typeKey,
          sourceModule: moduleName,
          sourceRefId,
          title: renderedTitle,
          message: renderedMsg,
          dynamicData,
          dedupeKey: dedupeKey || undefined,
        });

        // If non-IN_APP channel succeeded or failed, log record into Notification collection for tracking
        if (ch !== 'IN_APP') {
          const loggedNotif = await Notification.create({
            recipient: user._id,
            type: typeKey.toLowerCase(),
            typeKey,
            channel: ch,
            sourceModule: moduleName,
            sourceRefId,
            title: renderedTitle,
            message: renderedMsg,
            renderedMessage: renderedMsg,
            dynamicData,
            dedupeKey: dedupeKey || undefined,
            status: dispatchResult.success ? 'SENT' : 'FAILED',
            errorMessage: dispatchResult.error || null,
            providerMessageId: dispatchResult.providerMessageId || null,
            retryCount: dispatchResult.success ? 0 : 1,
          });

          deliveries.push({
            recipientId: user._id,
            channel: ch,
            notificationId: loggedNotif._id,
            status: loggedNotif.status,
            error: dispatchResult.error,
          });
        } else {
          deliveries.push({
            recipientId: user._id,
            channel: ch,
            notificationId: dispatchResult.notificationId,
            status: dispatchResult.success ? 'SENT' : 'FAILED',
            error: dispatchResult.error,
          });
        }
      } catch (dispErr) {
        deliveries.push({
          recipientId: user._id,
          channel: ch,
          status: 'FAILED',
          error: dispErr.message,
        });
      }
    }
  }

  return {
    success: true,
    typeKey,
    recipientCount: targetUsers.length,
    deliveries,
  };
};

/**
 * Generates Daily Production Summary Digest (Module 6/13/14/15/23 live rollup)
 */
const generateDailyProductionSummary = async () => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    // Dynamic model loading to prevent circular dependencies
    let totalInputPcs = 0;
    let coatingRuns = 0;
    let qcPassRate = 100;
    let dispatchedPcs = 0;

    try {
      const Challan = require('../models/operations/Challan');
      const challans = await Challan.find({ createdAt: { $gte: todayStart } });
      totalInputPcs = challans.reduce((sum, c) => sum + (c.quantity || 0), 0);
    } catch {}

    try {
      const CoatingRun = require('../models/production/CoatingRun');
      coatingRuns = await CoatingRun.countDocuments({ createdAt: { $gte: todayStart } });
    } catch {}

    try {
      const ProductionQCResult = require('../models/production/ProductionQCResult');
      const totalQC = await ProductionQCResult.countDocuments({ createdAt: { $gte: todayStart } });
      const passedQC = await ProductionQCResult.countDocuments({
        createdAt: { $gte: todayStart },
        status: { $in: ['PASSED', 'APPROVED'] },
      });
      if (totalQC > 0) {
        qcPassRate = Math.round((passedQC / totalQC) * 100);
      }
    } catch {}

    try {
      const DispatchLoad = require('../models/operations/DispatchLoad');
      const dispatches = await DispatchLoad.find({ createdAt: { $gte: todayStart } });
      dispatchedPcs = dispatches.reduce((sum, d) => sum + (d.totalPcs || d.loadedQuantity || 0), 0);
    } catch {}

    const summaryDate = todayStart.toISOString().split('T')[0];

    const result = await send({
      typeKey: 'DAILY_PRODUCTION_SUMMARY',
      sourceModule: 'Module 30 / Engine',
      dynamicData: {
        summaryDate,
        totalInputPcs,
        coatingRuns,
        qcPassRate,
        dispatchedPcs,
      },
      dedupeKey: `DAILY_PROD_SUMMARY_${summaryDate}`,
    });

    console.log(`[NotificationService] Daily Production Summary dispatched for ${summaryDate}`);
    return result;
  } catch (err) {
    console.error('[NotificationService] Error generating daily production summary:', err.message);
    throw err;
  }
};

/**
 * Retry a failed notification up to 3 times before setting FAILED_PERMANENT
 */
const retryFailedNotification = async (notificationId) => {
  const notif = await Notification.findById(notificationId);
  if (!notif) {
    throw new Error('Notification not found');
  }

  if (notif.status !== 'FAILED') {
    return {
      message: `Notification has status '${notif.status}', retry not applicable`,
      notification: notif,
    };
  }

  if (notif.retryCount >= 3) {
    notif.status = 'FAILED_PERMANENT';
    await notif.save();
    return {
      success: false,
      message: 'Max retry attempts reached (3). Marked as FAILED_PERMANENT',
      notification: notif,
    };
  }

  const user = await User.findById(notif.recipient);
  notif.retryCount += 1;

  const result = await dispatchByChannel(notif.channel, {
    recipientId: notif.recipient,
    recipientUser: user,
    typeKey: notif.typeKey || 'RETRY',
    sourceModule: notif.sourceModule,
    sourceRefId: notif.sourceRefId,
    title: notif.title,
    message: notif.message,
    dynamicData: notif.dynamicData,
  });

  if (result.success) {
    notif.status = 'SENT';
    notif.errorMessage = null;
    notif.providerMessageId = result.providerMessageId || notif.providerMessageId;
  } else {
    notif.errorMessage = result.error || 'Retry failed';
    if (notif.retryCount >= 3) {
      notif.status = 'FAILED_PERMANENT';
    }
  }

  await notif.save();
  return {
    success: result.success,
    retryCount: notif.retryCount,
    status: notif.status,
    notification: notif,
  };
};

/**
 * Get failed deliveries for admin dashboard
 */
const getFailedDeliveries = async ({ page = 1, limit = 20, channel }) => {
  const pageNum = parseInt(page, 10) || 1;
  const limitNum = parseInt(limit, 10) || 20;
  const skip = (pageNum - 1) * limitNum;

  const query = { status: { $in: ['FAILED', 'FAILED_PERMANENT'] } };
  if (channel) query.channel = channel.toUpperCase();

  const [total, items] = await Promise.all([
    Notification.countDocuments(query),
    Notification.find(query)
      .populate('recipient', 'name email mobile role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
  ]);

  return {
    total,
    page: pageNum,
    limit: limitNum,
    pages: Math.ceil(total / limitNum) || 1,
    data: items,
  };
};

/**
 * Export notification delivery log as JSON/array for CSV/Excel export
 */
const exportNotificationLog = async ({ fromDate, toDate, status, channel }) => {
  const query = {};
  if (fromDate || toDate) {
    query.createdAt = {};
    if (fromDate) query.createdAt.$gte = new Date(fromDate);
    if (toDate) query.createdAt.$lte = new Date(toDate);
  }
  if (status) query.status = status.toUpperCase();
  if (channel) query.channel = channel.toUpperCase();

  const logs = await Notification.find(query)
    .populate('recipient', 'name email mobile role')
    .sort({ createdAt: -1 })
    .limit(1000)
    .lean();

  return logs.map((l) => ({
    id: l._id,
    typeKey: l.typeKey || l.type,
    channel: l.channel || 'IN_APP',
    status: l.status || 'SENT',
    recipientName: l.recipient?.name || 'Unknown',
    recipientEmail: l.recipient?.email || '',
    title: l.title,
    message: l.message,
    sourceModule: l.sourceModule || '',
    retryCount: l.retryCount || 0,
    errorMessage: l.errorMessage || '',
    isRead: !!l.isRead,
    createdAt: l.createdAt,
  }));
};

/**
 * Trigger: Task Created / Assigned
 */
const notifyTaskCreated = async (task, creator = null) => {
  if (!task) return null;
  const creatorUser = creator || task.assignedBy;
  const creatorName = await getUserName(creatorUser);
  const assigneeName = await getUserName(task.assignedTo);
  const formattedDue = task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '';

  const creatorId = creatorUser ? (creatorUser._id ? creatorUser._id.toString() : creatorUser.toString()) : '';
  const assigneeId = task.assignedTo ? (task.assignedTo._id ? task.assignedTo._id.toString() : task.assignedTo.toString()) : '';
  const isSelfAssigned = Boolean(assigneeId && creatorId && assigneeId === creatorId);

  const notifications = [];

  if (isSelfAssigned) {
    // Single consolidated notification & email alert for self-assigned task
    const selfNotif = await createNotification({
      recipient: task.assignedTo || creatorUser,
      sender: null,
      taskId: task._id,
      type: 'task_assigned',
      title: 'New Task Assigned to You',
      message: `You created and assigned yourself task: "${task.title}"${formattedDue ? ` (Due: ${formattedDue})` : ''}.`,
      meta: { priority: task.priority, dueDate: task.dueDate, assignedTo: task.assignedTo, company: task.company },
      sendEmail: false,
    });
    if (selfNotif) notifications.push(selfNotif);
  } else {
    if (creatorUser) {
      const creatorNotif = await createNotification({
        recipient: creatorUser,
        sender: null,
        taskId: task._id,
        type: 'task_created',
        title: 'Task Created Successfully',
        message: `Task "${task.title}" created successfully and assigned to ${assigneeName}${formattedDue ? ` (Due: ${formattedDue})` : ''}.`,
        meta: { priority: task.priority, dueDate: task.dueDate, assignedTo: task.assignedTo, company: task.company },
        sendEmail: false,
      });
      if (creatorNotif) notifications.push(creatorNotif);
    }

    if (assigneeId) {
      const assigneeNotif = await createNotification({
        recipient: task.assignedTo,
        sender: creatorUser,
        taskId: task._id,
        type: 'task_assigned',
        title: 'New Task Assigned',
        message: `${creatorName} assigned you a new task: "${task.title}"${formattedDue ? ` (Due: ${formattedDue})` : ''}.`,
        meta: { priority: task.priority, dueDate: task.dueDate, company: task.company },
        sendEmail: false,
      });
      if (assigneeNotif) notifications.push(assigneeNotif);
    }
  }

  return notifications;
};

/**
 * Trigger: Task Completed
 */
const notifyTaskCompleted = async (task, completedBy = null) => {
  if (!task) return null;
  const completedByUser = completedBy || task.assignedTo;
  const completedByName = await getUserName(completedByUser);
  const timingText = task.isOnTime ? 'On-Time' : 'Delayed';

  const notifications = [];

  if (completedByUser) {
    const completerNotif = await createNotification({
      recipient: completedByUser,
      sender: null,
      taskId: task._id,
      type: 'task_completed',
      title: 'Task Completed Successfully',
      message: `You have successfully completed task "${task.title}" (${timingText}). Proof attached.`,
      meta: { isOnTime: task.isOnTime, completionDate: task.completionDate },
    });
    if (completerNotif) notifications.push(completerNotif);
  }

  const completedById = completedByUser ? (completedByUser._id ? completedByUser._id.toString() : completedByUser.toString()) : '';
  const assignedById = task.assignedBy ? (task.assignedBy._id ? task.assignedBy._id.toString() : task.assignedBy.toString()) : '';

  if (assignedById && assignedById !== completedById) {
    const managerNotif = await createNotification({
      recipient: task.assignedBy,
      sender: completedByUser,
      taskId: task._id,
      type: 'task_completed',
      title: `Task Completed (${timingText})`,
      message: `${completedByName} completed task "${task.title}" (${timingText}). Proof attached.`,
      meta: { isOnTime: task.isOnTime, completionDate: task.completionDate },
    });
    if (managerNotif) notifications.push(managerNotif);
  }

  return notifications;
};

/**
 * Trigger: Task Status Changed
 */
const notifyTaskStatusChanged = async (task, changedBy = null, oldStatus = '', newStatus = '') => {
  if (!task) return null;
  const changedByName = await getUserName(changedBy);
  const changedById = changedBy ? (changedBy._id ? changedBy._id.toString() : changedBy.toString()) : '';
  const assignedToId = task.assignedTo ? (task.assignedTo._id ? task.assignedTo._id.toString() : task.assignedTo.toString()) : '';
  const assignedById = task.assignedBy ? (task.assignedBy._id ? task.assignedBy._id.toString() : task.assignedBy.toString()) : '';

  const notifications = [];

  if (changedById) {
    const updaterNotif = await createNotification({
      recipient: changedById,
      sender: null,
      taskId: task._id,
      type: 'task_status_changed',
      title: 'Task Status Updated Successfully',
      message: `Status of "${task.title}" was updated to ${newStatus.toUpperCase()}.`,
      meta: { oldStatus, newStatus },
    });
    if (updaterNotif) notifications.push(updaterNotif);
  }

  const recipientId = changedById === assignedToId ? assignedById : assignedToId;
  if (recipientId && recipientId !== changedById) {
    const counterpartNotif = await createNotification({
      recipient: recipientId,
      sender: changedBy,
      taskId: task._id,
      type: 'task_status_changed',
      title: 'Task Status Updated',
      message: `${changedByName} updated status of "${task.title}" to ${newStatus.toUpperCase()}${oldStatus ? ` (was ${oldStatus})` : ''}.`,
      meta: { oldStatus, newStatus },
    });
    if (counterpartNotif) notifications.push(counterpartNotif);
  }

  return notifications;
};

/**
 * Trigger: Task Cancelled
 */
const notifyTaskCancelled = async (task, cancelledBy = null) => {
  if (!task) return null;
  const cancelledByName = await getUserName(cancelledBy);
  const cancelledById = cancelledBy ? (cancelledBy._id ? cancelledBy._id.toString() : cancelledBy.toString()) : '';
  const assignedToId = task.assignedTo ? (task.assignedTo._id ? task.assignedTo._id.toString() : task.assignedTo.toString()) : '';

  const notifications = [];

  if (cancelledById) {
    const cancellerNotif = await createNotification({
      recipient: cancelledById,
      sender: null,
      taskId: task._id,
      type: 'task_cancelled',
      title: 'Task Cancelled Successfully',
      message: `You cancelled task "${task.title}".`,
    });
    if (cancellerNotif) notifications.push(cancellerNotif);
  }

  if (assignedToId && assignedToId !== cancelledById) {
    const assigneeNotif = await createNotification({
      recipient: assignedToId,
      sender: cancelledBy,
      taskId: task._id,
      type: 'task_cancelled',
      title: 'Task Cancelled',
      message: `${cancelledByName} cancelled task "${task.title}".`,
    });
    if (assigneeNotif) notifications.push(assigneeNotif);
  }

  return notifications;
};

/**
 * Trigger: Task Remark Added
 */
const notifyTaskRemarkAdded = async (task, addedBy = null, remarkText = '') => {
  if (!task) return null;
  const addedByName = await getUserName(addedBy);
  const addedById = addedBy ? (addedBy._id ? addedBy._id.toString() : addedBy.toString()) : '';
  const assignedToId = task.assignedTo ? (task.assignedTo._id ? task.assignedTo._id.toString() : task.assignedTo.toString()) : '';
  const assignedById = task.assignedBy ? (task.assignedBy._id ? task.assignedBy._id.toString() : task.assignedBy.toString()) : '';

  const preview = remarkText.length > 50 ? `${remarkText.substring(0, 47)}...` : remarkText;
  const notifications = [];

  if (addedById) {
    const authorNotif = await createNotification({
      recipient: addedById,
      sender: null,
      taskId: task._id,
      type: 'task_remark_added',
      title: 'Remark Added Successfully',
      message: `Your remark was added on "${task.title}".`,
      meta: { remarkPreview: preview },
    });
    if (authorNotif) notifications.push(authorNotif);
  }

  const recipientId = addedById === assignedToId ? assignedById : assignedToId;
  if (recipientId && recipientId !== addedById) {
    const counterpartNotif = await createNotification({
      recipient: recipientId,
      sender: addedBy,
      taskId: task._id,
      type: 'task_remark_added',
      title: 'New Remark on Task',
      message: `${addedByName} commented on "${task.title}": "${preview}"`,
      meta: { remarkPreview: preview },
    });
    if (counterpartNotif) notifications.push(counterpartNotif);
  }

  return notifications;
};

/**
 * Trigger: Attachment Added
 */
const notifyTaskAttachmentAdded = async (task, addedBy = null) => {
  if (!task) return null;
  const addedByName = await getUserName(addedBy);
  const addedById = addedBy ? (addedBy._id ? addedBy._id.toString() : addedBy.toString()) : '';
  const assignedToId = task.assignedTo ? (task.assignedTo._id ? task.assignedTo._id.toString() : task.assignedTo.toString()) : '';
  const assignedById = task.assignedBy ? (task.assignedBy._id ? task.assignedBy._id.toString() : task.assignedBy.toString()) : '';

  const notifications = [];

  if (addedById) {
    const uploaderNotif = await createNotification({
      recipient: addedById,
      sender: null,
      taskId: task._id,
      type: 'task_attachment_added',
      title: 'Attachment Uploaded Successfully',
      message: `Your proof file was uploaded on "${task.title}".`,
    });
    if (uploaderNotif) notifications.push(uploaderNotif);
  }

  const recipientId = addedById === assignedToId ? assignedById : assignedToId;
  if (recipientId && recipientId !== addedById) {
    const counterpartNotif = await createNotification({
      recipient: recipientId,
      sender: addedBy,
      taskId: task._id,
      type: 'task_attachment_added',
      title: 'New Attachment Uploaded',
      message: `${addedByName} uploaded a proof file on "${task.title}".`,
    });
    if (counterpartNotif) notifications.push(counterpartNotif);
  }

  return notifications;
};

/**
 * Trigger: Task Due Soon
 */
const notifyTaskDueSoon = async (task) => {
  return null;
};

/**
 * Trigger: Task Overdue Alert
 */
const notifyTaskOverdue = async (task) => {
  return [];
};

/**
 * Trigger: Recurring Task Generated
 */
const notifyRecurringTaskGenerated = async (task) => {
  if (!task || !task.assignedTo) return null;

  return await createNotification({
    recipient: task.assignedTo,
    sender: task.assignedBy || null,
    taskId: task._id,
    type: 'recurring_task_generated',
    title: 'New Recurring Task Created',
    message: `A new routine recurring task "${task.title}" has been generated for you today.`,
    meta: { frequency: task.frequency },
  });
};

module.exports = {
  createNotification,
  send,
  generateDailyProductionSummary,
  retryFailedNotification,
  getFailedDeliveries,
  exportNotificationLog,
  resolveRecipients,
  notifyTaskCreated,
  notifyTaskCompleted,
  notifyTaskStatusChanged,
  notifyTaskCancelled,
  notifyTaskRemarkAdded,
  notifyTaskAttachmentAdded,
  notifyTaskDueSoon,
  notifyTaskOverdue,
  notifyRecurringTaskGenerated,
};
