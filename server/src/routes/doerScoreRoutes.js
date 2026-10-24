const express = require('express');
const {
  getUserScore,
  getTeamScores,
  getAllScores,
  getDepartmentScores,
  recalculateAllScores,
} = require('../controllers/doerScoreController');
const { authenticate } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

const router = express.Router();

router.use(authenticate);

// Department scores (Visible to all users: Admin, Sales Manager, Sales Executive, User)
router.get('/departments', getDepartmentScores);

// Team scores for Sales Manager
router.get('/team', authorize('admin', 'sales_manager'), getTeamScores);

// All scores (Role-scoped inside controller: Exec sees self, Manager sees self + subordinates, Admin sees all)
router.get('/', authorize('admin', 'sales_manager', 'sales_executive'), getAllScores);

// Recalculate (Admin only)
router.post('/recalculate', authorize('admin'), recalculateAllScores);

// Single user score (role-restricted in controller)
router.get('/:userId', getUserScore);

module.exports = router;
