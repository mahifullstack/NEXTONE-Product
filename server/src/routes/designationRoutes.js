const express = require('express');
const router = express.Router();
const {
  getDesignations,
  getDesignationById,
  createDesignation,
  updateDesignation,
  deleteDesignation,
} = require('../controllers/designationController');
const { authenticate } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

router.route('/')
  .get(authenticate, getDesignations)
  .post(authenticate, authorize('admin'), createDesignation);

router.route('/:id')
  .get(authenticate, getDesignationById)
  .put(authenticate, authorize('admin'), updateDesignation)
  .delete(authenticate, authorize('admin'), deleteDesignation);

module.exports = router;
