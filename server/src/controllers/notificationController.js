const Notification = require('../models/Notification');
const notificationService = require('../utils/notificationService');
const notificationMasterService = require('../services/notifications/notificationMasterService');

/**
 * @desc    Get logged-in user's notifications (In-App feed)
 * @route   GET /api/notifications
 * @access  Private
 */
const getNotifications = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.json({
        success: true,
        count: 0,
        total: 0,
        unreadCount: 0,
        page: 1,
        pages: 1,
        data: [],
      });
    }

    const { isRead, type, typeKey, page = 1, limit = 20 } = req.query;
    const query = { recipient: req.user._id };

    if (isRead !== undefined) {
      query.isRead = isRead === 'true';
    }

    if (typeKey) {
      query.typeKey = typeKey.toUpperCase();
    } else if (type) {
      query.$or = [{ type }, { typeKey: type.toUpperCase() }];
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    // Run live due date reminders scan so any item due tomorrow is immediately notified
    try {
      const { processDueReminders } = require('../services/notifications/dueReminderService');
      await processDueReminders();
    } catch (e) {
      // silent
    }

    const [total, unreadCount, notifications] = await Promise.all([
      Notification.countDocuments(query),
      Notification.countDocuments({ recipient: req.user._id, isRead: false }),
      Notification.find(query)
        .populate('sender', 'name email role')
        .populate('taskId', 'title dueDate status priority')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
    ]);

    res.json({
      success: true,
      count: notifications.length,
      total,
      unreadCount,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      data: notifications,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get unread notification count for badge
 * @route   GET /api/notifications/unread-count
 * @access  Private
 */
const getUnreadCount = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.json({
        success: true,
        unreadCount: 0,
      });
    }

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
    });

    res.json({
      success: true,
      unreadCount,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark single notification as read
 * @route   PUT /api/notifications/:id/read
 * @access  Private
 */
const markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOne({
      _id: req.params.id,
      recipient: req.user._id,
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found or unauthorized',
      });
    }

    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();

    res.json({
      success: true,
      message: 'Notification marked as read',
      data: notification,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark all user notifications as read
 * @route   PUT /api/notifications/mark-all-read
 * @access  Private
 */
const markAllAsRead = async (req, res, next) => {
  try {
    const result = await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { isRead: true, readAt: new Date() }
    );

    res.json({
      success: true,
      message: 'All notifications marked as read',
      modifiedCount: result.modifiedCount,
      unreadCount: 0,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete single notification
 * @route   DELETE /api/notifications/:id
 * @access  Private
 */
const deleteNotification = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      recipient: req.user._id,
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found or unauthorized',
      });
    }

    res.json({
      success: true,
      message: 'Notification deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Clear all notifications for user
 * @route   DELETE /api/notifications
 * @access  Private
 */
const clearAllNotifications = async (req, res, next) => {
  try {
    const result = await Notification.deleteMany({
      recipient: req.user._id,
    });

    res.json({
      success: true,
      message: `Cleared ${result.deletedCount} notifications`,
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Send notification (Module 30 engine entry point)
 * @route   POST /api/notifications/send
 * @access  Private
 */
const sendNotification = async (req, res, next) => {
  try {
    const {
      typeKey,
      recipient,
      channels,
      sourceModule,
      sourceRefId,
      dynamicData,
      dedupeKey,
      force,
    } = req.body;

    if (!typeKey) {
      return res.status(400).json({
        success: false,
        message: 'typeKey is required',
      });
    }

    const result = await notificationService.send({
      typeKey,
      recipient,
      channels,
      sourceModule,
      sourceRefId,
      dynamicData,
      dedupeKey,
      force,
    });

    res.status(200).json({
      success: true,
      message: 'Notification processed',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get failed deliveries (Admin)
 * @route   GET /api/notifications/failed
 * @access  Private (Admin)
 */
const getFailedDeliveries = async (req, res, next) => {
  try {
    const { page, limit, channel } = req.query;
    const result = await notificationService.getFailedDeliveries({
      page,
      limit,
      channel,
    });

    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Retry a failed notification
 * @route   POST /api/notifications/:id/retry
 * @access  Private (Admin)
 */
const retryNotification = async (req, res, next) => {
  try {
    const result = await notificationService.retryFailedNotification(req.params.id);
    res.json({
      success: true,
      message: 'Notification retry processed',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all notification types from type master
 * @route   GET /api/notifications/types
 * @access  Private
 */
const getNotificationTypes = async (req, res, next) => {
  try {
    const types = await notificationMasterService.getAllTypes();
    res.json({
      success: true,
      count: types.length,
      data: types,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update notification type master configuration
 * @route   PUT /api/notifications/types/:typeKey
 * @access  Private (Admin)
 */
const updateNotificationType = async (req, res, next) => {
  try {
    const updated = await notificationMasterService.updateType(
      req.params.typeKey.toUpperCase(),
      req.body
    );
    res.json({
      success: true,
      message: `Notification type '${req.params.typeKey}' updated successfully`,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Trigger Daily Production Summary digest
 * @route   POST /api/notifications/daily-summary
 * @access  Private (Admin)
 */
const triggerDailySummary = async (req, res, next) => {
  try {
    const result = await notificationService.generateDailyProductionSummary();
    res.json({
      success: true,
      message: 'Daily production summary generated and dispatched',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Export notification delivery logs
 * @route   GET /api/notifications/export
 * @access  Private (Admin)
 */
const exportNotifications = async (req, res, next) => {
  try {
    const { fromDate, toDate, status, channel } = req.query;
    const logs = await notificationService.exportNotificationLog({
      fromDate,
      toDate,
      status,
      channel,
    });

    res.json({
      success: true,
      count: logs.length,
      data: logs,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    On-demand scan for expected completion & delivery dates due tomorrow
 * @route   GET /api/notifications/check-due-reminders
 * @access  Private
 */
const checkDueReminders = async (req, res, next) => {
  try {
    const { processDueReminders } = require('../services/notifications/dueReminderService');
    const count = await processDueReminders();
    res.json({
      success: true,
      count,
      message: '1-day prior due date reminders scan completed successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  clearAllNotifications,
  sendNotification,
  getFailedDeliveries,
  retryNotification,
  getNotificationTypes,
  updateNotificationType,
  triggerDailySummary,
  exportNotifications,
  checkDueReminders,
};
