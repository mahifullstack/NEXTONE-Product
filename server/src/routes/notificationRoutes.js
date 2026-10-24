const express = require('express');
const {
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
} = require('../controllers/notificationController');
const { authenticate } = require('../middlewares/authMiddleware');

const router = express.Router();

// Enforce authentication on all notification routes
router.use(authenticate);

// 0. Due date 1-day prior reminder scanner
router.get('/check-due-reminders', checkDueReminders);

// 1. Unread count badge endpoint
router.get('/unread-count', getUnreadCount);

// 2. Mark all as read
router.put('/mark-all-read', markAllAsRead);

// 3. Notification Type Master endpoints
router.get('/types', getNotificationTypes);
router.put('/types/:typeKey', updateNotificationType);

// 4. Failed deliveries & Retry
router.get('/failed', getFailedDeliveries);
router.post('/:id/retry', retryNotification);

// 5. Daily Production Summary trigger
router.post('/daily-summary', triggerDailySummary);

// 6. Export delivery logs
router.get('/export', exportNotifications);

// 7. Dispatch notification
router.post('/send', sendNotification);

// 8. Base notifications collection (In-App Feed)
router
  .route('/')
  .get(getNotifications)
  .delete(clearAllNotifications);

// 9. Single notification actions
router
  .route('/:id')
  .delete(deleteNotification);

router.put('/:id/read', markAsRead);

module.exports = router;
