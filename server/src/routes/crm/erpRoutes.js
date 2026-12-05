const express = require('express');
const router = express.Router();
const { receiveOrderPush } = require('../../controllers/crm/erpController');

// Internal / webhook receiver endpoint for ERP Order Push
router.post('/order-push', receiveOrderPush);

module.exports = router;
