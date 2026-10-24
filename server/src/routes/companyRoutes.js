const express = require('express');
const {
  getCompanies,
  getCompanyById,
  createCompany,
  updateCompany,
  renewCompany,
  toggleCompanyStatus,
  deleteCompany,
  getCompanyUsers,
  createCompanyUser,
  approveCompanyUser,
  rejectCompanyUser,
  getCompanyTasks,
  getCompanyReports,
  testDbConnection,
} = require('../controllers/companyController');
const { authenticate, requireSuperAdmin } = require('../middlewares/authMiddleware');

const router = express.Router();

// All company routes require authentication
router.use(authenticate);

// Test MongoDB connection
router.post('/test-db', requireSuperAdmin, testDbConnection);

// Super Admin company listing & creation
router.route('/')
  .get(requireSuperAdmin, getCompanies)
  .post(requireSuperAdmin, createCompany);

// Single company management
router.route('/:id')
  .get(getCompanyById)
  .put(updateCompany)
  .delete(requireSuperAdmin, deleteCompany);

// Special company operations (Super Admin)
router.post('/:id/renew', requireSuperAdmin, renewCompany);
router.patch('/:id/status', requireSuperAdmin, toggleCompanyStatus);

// Company-wise Users
router.route('/:id/users')
  .get(getCompanyUsers)
  .post(createCompanyUser);

router.patch('/:id/users/:userId/approve', requireSuperAdmin, approveCompanyUser);
router.patch('/:id/users/:userId/reject', requireSuperAdmin, rejectCompanyUser);

// Company-wise Tasks & Reports
router.get('/:id/tasks', getCompanyTasks);
router.get('/:id/reports', getCompanyReports);

module.exports = router;
