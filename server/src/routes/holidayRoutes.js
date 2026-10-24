const express = require('express');
const { body } = require('express-validator');
const {
  createHoliday,
  getHolidays,
  getHolidayById,
  updateHoliday,
  deleteHoliday,
  getHolidayReminderStatus,
  handleHolidayReminderAction,
} = require('../controllers/holidayController');
const { authenticate } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');
const { validateRequest } = require('../middlewares/validateRequest');

const router = express.Router();

router.use(authenticate);

// Annual Holiday Planning Reminder Endpoints (December Last Week Popup)
router.get('/reminder/status', getHolidayReminderStatus);
router.post('/reminder/action', handleHolidayReminderAction);
router.post('/reminder/dismiss', (req, res, next) => {
  req.body.action = 'LATER';
  handleHolidayReminderAction(req, res, next);
});

// Main Holiday collection routes
router
  .route('/')
  .post(
    authorize('admin'),
    [
      body('holidayName').trim().notEmpty().withMessage('Holiday name is required'),
      body().custom((value, { req }) => {
        const rawDate = req.body.holidayDate || req.body.date;
        if (!rawDate) {
          throw new Error('Valid holiday date is required (holidayDate or date)');
        }
        const d = new Date(rawDate);
        if (isNaN(d.getTime())) {
          throw new Error('Holiday date must be a valid date format (e.g. YYYY-MM-DD)');
        }
        return true;
      }),
    ],
    validateRequest,
    createHoliday
  )
  .get(getHolidays);

// Single Holiday Item routes
router
  .route('/:id')
  .get(getHolidayById)
  .put(authorize('admin'), updateHoliday)
  .delete(authorize('admin'), deleteHoliday);

module.exports = router;
