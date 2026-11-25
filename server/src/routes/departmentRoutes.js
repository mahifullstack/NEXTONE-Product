const express = require('express');
const router = express.Router();
const {
  getDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getDepartmentDesignations,
  createDepartmentDesignation,
} = require('../controllers/departmentController');
const { authenticate } = require('../middlewares/authMiddleware');
const { authorize, authorizeWithPermission } = require('../middlewares/roleMiddleware');

// Root collection
router.route('/')
  .get(authenticate, getDepartments)
  .post(authenticate, authorizeWithPermission(['admin'], ['create_department']), createDepartment);

// Nested: Department -> Designations
router.route('/:departmentId/designations')
  .get(authenticate, getDepartmentDesignations)
  .post(authenticate, authorize('admin'), createDepartmentDesignation);

// Single department
router.route('/:id')
  .get(authenticate, getDepartmentById)
  .put(authenticate, authorize('admin'), updateDepartment)
  .delete(authenticate, authorize('admin'), deleteDepartment);

module.exports = router;
