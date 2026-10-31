const express = require('express');
const router = express.Router();
const {
  getRegistrationRequests,
  getRegistrationRequestById,
  createRegistrationRequest,
  approveRegistrationRequest,
  rejectRegistrationRequest,
  deleteRegistrationRequest,
} = require('../controllers/registrationRequestController');
const { authenticate } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

router
  .route('/')
  .get(authenticate, authorize('super_admin'), getRegistrationRequests)
  .post(createRegistrationRequest);

router
  .route('/:id')
  .get(authenticate, authorize('super_admin'), getRegistrationRequestById)
  .delete(authenticate, authorize('super_admin'), deleteRegistrationRequest);

router.post('/:id/approve', authenticate, authorize('super_admin'), approveRegistrationRequest);
router.post('/:id/reject', authenticate, authorize('super_admin'), rejectRegistrationRequest);

module.exports = router;