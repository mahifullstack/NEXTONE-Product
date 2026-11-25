const express = require('express');
const { body } = require('express-validator');
const {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  assignRole,
  getUserPermissions,
  updateUserPermissions,
  approveUser,
  rejectUser,
} = require('../controllers/userController');
const { authenticate } = require('../middlewares/authMiddleware');
const { authorize, authorizeWithPermission } = require('../middlewares/roleMiddleware');
const { validateRequest } = require('../middlewares/validateRequest');

const router = express.Router();

router.use(authenticate);

router
  .route('/')
  .get(getUsers)
  .post(
    authorizeWithPermission(['admin'], ['create_user']),
    [
      body('name').trim().notEmpty().withMessage('Name is required'),
      body('email').isEmail().withMessage('Valid email address is required'),
      body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
      body('role').optional().trim(),
      body('department').optional().isMongoId().withMessage('Invalid department ID'),
      body('designation').optional().isMongoId().withMessage('Invalid designation ID'),
      body('roleRef').optional().isMongoId().withMessage('Invalid roleRef ID'),
    ],
    validateRequest,
    createUser
  );

router.patch('/:id/approve', authorize('super_admin'), approveUser);
router.patch('/:id/reject', authorize('super_admin'), rejectUser);

router
  .route('/:id')
  .get(getUserById)
  .put(authorize('admin'), updateUser)
  .delete(authorize('admin'), deleteUser);

router.put(
  '/:id/assign-role',
  authorize('admin'),
  [body('role').isIn(['super_admin', 'admin', 'manager', 'employee', 'sales_manager', 'sales_executive']).withMessage('Valid role is required')],
  validateRequest,
  assignRole
);

// User Permissions routes (matches Frontend "Save Permissions" modal)
router
  .route('/:id/permissions')
  .get(authorize('admin'), getUserPermissions)
  .put(
    authorize('admin'),
    [body('permissions').isArray().withMessage('Permissions must be an array of keys')],
    validateRequest,
    updateUserPermissions
  );

module.exports = router;
