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
  .get(authenticate, getRegistrationRequests)
  .post(createRegistrationRequest);

router
  .route('/:id')
  .get(authenticate, getRegistrationRequestById)
  .delete(authenticate, authorize('admin'), deleteRegistrationRequest);

router.post('/:id/approve', authenticate, authorize('admin'), approveRegistrationRequest);
router.post('/:id/reject', authenticate, authorize('admin'), rejectRegistrationRequest);

module.exports = router;