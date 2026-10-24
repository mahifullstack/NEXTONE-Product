const express = require('express');
const { body } = require('express-validator');
const {
  createWeeklyOff,
  getWeeklyOffs,
  getWeeklyOffById,
  updateWeeklyOff,
  deleteWeeklyOff,
} = require('../controllers/weeklyOffController');
const { authenticate } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');
const { validateRequest } = require('../middlewares/validateRequest');

const router = express.Router();

router.use(authenticate);

router
  .route('/')
  .post(
    authorize('admin'),
    [
      body('scope')
        .optional()
        .isIn(['organization', 'user'])
        .withMessage('Scope must be organization or user'),
      body('offDays')
        .isArray({ min: 1 })
        .withMessage('offDays must be a non-empty array of day names'),
    ],
    validateRequest,
    createWeeklyOff
  )
  .get(getWeeklyOffs);

router
  .route('/:id')
  .get(getWeeklyOffById)
  .put(authorize('admin'), updateWeeklyOff)
  .delete(authorize('admin'), deleteWeeklyOff);

module.exports = router;
