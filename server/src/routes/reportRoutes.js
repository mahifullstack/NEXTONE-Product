const express = require('express');
const {
  getTaskListReport,
  getPendingReport,
  getCompletedReport,
  getDelayedReport,
  getUserPerformanceReport,
  getDoerScoreReport,
} = require('../controllers/reportController');
const { authenticate } = require('../middlewares/authMiddleware');
const { scopeTasksByRole } = require('../middlewares/roleMiddleware');

const router = express.Router();

// All report routes are strictly protected
router.use(authenticate);
router.use(scopeTasksByRole);

router.get('/user-performance', getUserPerformanceReport);
router.get('/task-list', getTaskListReport);
router.get('/pending', getPendingReport);
router.get('/completed', getCompletedReport);
router.get('/delayed', getDelayedReport);
router.get('/doer-score', getDoerScoreReport);

module.exports = router;
