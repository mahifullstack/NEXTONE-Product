const express = require('express');
const router = express.Router();
const {
  getLeadsReport,
  getSalesReport,
  getQuotationsReport,
  getOrdersReport,
  getPaymentsReport,
  getCustomerServiceReport,
  getDailyActivityReport,
} = require('../../controllers/crm/crmReportController');
const { authenticate } = require('../../middlewares/authMiddleware');
const { checkCrmPermission } = require('../../middlewares/crm/crmRbacMiddleware');

router.use(authenticate);
router.use(checkCrmPermission('view_reports'));

router.get('/leads', getLeadsReport);
router.get('/sales', getSalesReport);
router.get('/quotations', getQuotationsReport);
router.get('/orders', getOrdersReport);
router.get('/payments', getPaymentsReport);
router.get('/service', getCustomerServiceReport);
router.get('/daily-activity', getDailyActivityReport);
router.get('/dsr', getDailyActivityReport);

module.exports = router;
