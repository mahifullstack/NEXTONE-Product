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

// Trigger manual run endpoint (Admin / Owner only)
router.post('/trigger-run', authorize('admin', 'company_owner', 'company_admin'), triggerRun);

// Config endpoint alias: POST /api/task-frequency/config (Authenticated task creators)
router.post('/config', createFrequency);

router
  .route('/')
  .post(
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
  .put(updateFrequency)
  .delete(deleteFrequency);

module.exports = router;
