const express = require('express');
const router = express.Router();
const {
  createCustomer,
  getCustomers,
  getCustomerById,
  updateCustomer,
  updateCustomerStatus,
  deleteCustomer,
  uploadCustomerDocument,
  convertLeadToCustomer,
} = require('../controllers/customerController');
const { authenticate } = require('../middlewares/authMiddleware');
const { upload } = require('../middlewares/uploadMiddleware');

// All customer routes require authentication
router.use(authenticate);

// List Customers & Create Customer (supports optional multipart document upload)
router
  .route('/')
  .get(getCustomers)
  .post(upload.any(), createCustomer);

// Convert CRM Lead into Customer
router.post('/from-lead/:leadId', convertLeadToCustomer);

// Single Customer by ID or customerCode
router
  .route('/:id')
  .get(getCustomerById)
  .put(updateCustomer)
  .delete(deleteCustomer);

// Quick status activate/deactivate
router.patch('/:id/status', updateCustomerStatus);

// Upload documents to customer via Cloudinary
router.post('/:id/documents', upload.any(), uploadCustomerDocument);

module.exports = router;
