const express = require('express');
const { body } = require('express-validator');
const {
  createTask,
  importTasks,
  getTasks,
  getMyTasks,
  getTaskById,
  updateTask,
  updateTaskStatus,
  completeTask,
  cancelTask,
  addRemark,
  addAttachment,
  uploadProofFile,
  uploadCameraProof,
  addCameraProofToTask,
  deleteTask,
  getTaskDashboard,
  trigger24hRemindersNow,
  sendTaskEmailAlertNow,
} = require('../controllers/taskController');
const { authenticate } = require('../middlewares/authMiddleware');
const { authorize, scopeTasksByRole } = require('../middlewares/roleMiddleware');
const { uploadFlexible } = require('../middlewares/uploadMiddleware');
const { validateRequest } = require('../middlewares/validateRequest');
const { parseDueDateToEndOfDay } = require('../utils/dateHelper');

const router = express.Router();

router.use(authenticate);

// Direct standalone file upload (Cloudinary)
router.post(
  '/upload',
  uploadFlexible(),
  uploadProofFile
);

// Dedicated standalone camera photo upload (Cloudinary)
router.post(
  '/camera-upload',
  uploadFlexible(),
  uploadCameraProof
);
router.post(
  '/upload-camera',
  uploadFlexible(),
  uploadCameraProof
);

// Dashboard overview (auto-scoped)
router.get('/dashboard', scopeTasksByRole, getTaskDashboard);

// My tasks (logged-in user's assigned tasks)
router.get('/my-tasks', getMyTasks);

// Bulk import tasks from Excel
router.post(
  '/import',
  authorize('admin', 'sales_manager', 'manager', 'sales_executive', 'employee', 'user'),
  importTasks
);

// Main tasks collection routes
router
  .route('/')
  .post(
    authorize('admin', 'sales_manager', 'manager', 'sales_executive', 'employee', 'user'),
    uploadFlexible(),
    [
      body('title').trim().notEmpty().withMessage('Task title is required'),
      body('dueDate')
        .notEmpty()
        .withMessage('Due date is required')
        .custom((value) => {
          if (!parseDueDateToEndOfDay(value)) {
            throw new Error('Due date must be a valid date format (e.g. YYYY-MM-DD or DD-MM-YYYY)');
          }
          return true;
        }),
      body('assignedTo').optional(),
    ],
    validateRequest,
    createTask
  )
  .get(scopeTasksByRole, getTasks);

// Status update endpoint
router.put(
  '/:id/status',
  uploadFlexible(),
  [body('status').notEmpty().withMessage('Status is required')],
  validateRequest,
  updateTaskStatus
);

// Complete task endpoint (handles proof file attachment and remarks)
router.put(
  '/:id/complete',
  uploadFlexible(),
  completeTask
);

// Cancel task endpoint (Admin and Sales Manager)
router.put(
  '/:id/cancel',
  authorize('admin', 'sales_manager'),
  cancelTask
);

// Remarks endpoint
router.post(
  '/:id/remarks',
  [body('text').trim().notEmpty().withMessage('Remark text is required')],
  validateRequest,
  addRemark
);

// Attachments endpoint (File / Documents)
router.post(
  '/:id/attachments',
  uploadFlexible(),
  addAttachment
);

// Camera proof endpoint (Live Camera Photos stored to Cloudinary)
router.post(
  '/:id/camera-proof',
  uploadFlexible(),
  addCameraProofToTask
);

// Manual trigger for 24-hour reminder email scanner (Admin only)
router.post(
  '/alerts/trigger-24h-reminders',
  authorize('admin'),
  trigger24hRemindersNow
);

// Instant email alert dispatcher for a single task (Admin & Sales Manager)
router.post(
  '/:id/send-email-alert',
  authorize('admin', 'sales_manager'),
  sendTaskEmailAlertNow
);

// Single task item routes
router
  .route('/:id')
  .get(getTaskById)
  .put(uploadFlexible(), updateTask)
  .delete(deleteTask);

module.exports = router;