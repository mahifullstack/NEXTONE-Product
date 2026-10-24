const express = require('express');
const { body } = require('express-validator');
const {
  createFrequency,
  getFrequencies,
  getFrequencyById,
  updateFrequency,
  deleteFrequency,
  triggerRun,
} = require('../controllers/frequencyController');
const { authenticate } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');
const { validateRequest } = require('../middlewares/validateRequest');

const router = express.Router();

router.use(authenticate);

// Trigger manual run endpoint (Admin only)
router.post('/trigger-run', authorize('admin'), triggerRun);

// Config endpoint alias as requested in prompt: POST /api/task-frequency/config (Admin only)
router.post('/config', authorize('admin'), createFrequency);

router
  .route('/')
  .post(
    authorize('admin'),
    [
      body('title').trim().notEmpty().withMessage('Rule title is required'),
    ],
    validateRequest,
    createFrequency
  )
  .get(getFrequencies);

router
  .route('/:id')
  .get(getFrequencyById)
  .put(authorize('admin'), updateFrequency)
  .delete(authorize('admin'), deleteFrequency);

module.exports = router;
