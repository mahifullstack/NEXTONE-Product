const express = require('express');
const {
  createRenewalRequest,
  getRenewalRequests,
  getCompanyRenewalHistory,
  approveRenewalRequest,
  rejectRenewalRequest,
} = require('../controllers/renewalRequestController');
const { authenticate, requireSuperAdmin } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(authenticate);

router.route('/')
  .post(createRenewalRequest)
  .get(getRenewalRequests);

router.get('/company/:companyId', getCompanyRenewalHistory);

router.patch('/:id/approve', requireSuperAdmin, approveRenewalRequest);
router.patch('/:id/reject', requireSuperAdmin, rejectRenewalRequest);

module.exports = router;
