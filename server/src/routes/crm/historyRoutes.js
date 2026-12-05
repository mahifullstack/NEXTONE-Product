const express = require('express');
const router = express.Router();
const {
  getCustomerHistory,
  getUserActivityHistory,
} = require('../../controllers/crm/historyController');
const { authenticate } = require('../../middlewares/authMiddleware');

router.get('/customers/:id/history', authenticate, getCustomerHistory);
router.get('/users/:id/history', authenticate, getUserActivityHistory);

module.exports = router;
