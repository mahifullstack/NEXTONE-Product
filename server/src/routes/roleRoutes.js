const express = require('express');
const router = express.Router();
const {
  getRoles,
  getRoleById,
  createRole,
  updateRole,
  deleteRole,
  getRolePermissions,
  updateRolePermissions,
  removeRolePermissions,
} = require('../controllers/roleController');
const { authenticate } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

// Role Collection: List roles & Create role
router.route('/')
  .get(authenticate, getRoles)
  .post(authenticate, authorize('admin'), createRole);

// Dedicated Role Permissions: View, Edit/Replace & Delete permissions
router.route('/:id/permissions')
  .get(authenticate, getRolePermissions)
  .put(authenticate, authorize('admin'), updateRolePermissions)
  .delete(authenticate, authorize('admin'), removeRolePermissions);

// Single Role: View, Update & Delete role
router.route('/:id')
  .get(authenticate, getRoleById)
  .put(authenticate, authorize('admin'), updateRole)
  .delete(authenticate, authorize('admin'), deleteRole);

module.exports = router;
