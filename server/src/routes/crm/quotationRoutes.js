const express = require('express');
const router = express.Router();
const {
  createQuotation,
  getQuotations,
  getQuotationById,
  updateQuotation,
  deleteQuotation,
  submitQuotationForApproval,
  approveQuotation,
  rejectQuotation,
  sendQuotation,
  acceptQuotation,
  expireQuotation,
  reviseQuotation,
  generateQuotationPdf,
  previewQuotation,
  updateQuotationStatus,
  getNextColourCode,
} = require('../../controllers/crm/quotationController');
const { convertQuotationToOrder } = require('../../controllers/crm/orderController');
const { authenticate } = require('../../middlewares/authMiddleware');
const { checkCrmPermission } = require('../../middlewares/crm/crmRbacMiddleware');

// All quotation routes require valid JWT authentication
router.use(authenticate);

// Auto-fetch series-wise colour codes (Must be placed before /:id to prevent param shadowing)
router.get('/next-colour-code', getNextColourCode);

// 1. Base List & Create
router
  .route('/')
  .get(getQuotations)
  .post(createQuotation);

// 2. Single Quotation Operations
router
  .route('/:id')
  .get(getQuotationById)
  .put(updateQuotation)
  .delete(deleteQuotation);

// 3. Workflow Action Endpoints
router.post('/:id/submit-approval', submitQuotationForApproval);

// Approve (supports both POST as requested and legacy PATCH)
router.post('/:id/approve', checkCrmPermission('approve_quotation'), approveQuotation);
router.patch('/:id/approve', checkCrmPermission('approve_quotation'), approveQuotation);

// Reject (supports both POST as requested and legacy PATCH)
router.post('/:id/reject', rejectQuotation);
router.patch('/:id/reject', rejectQuotation);

// Send to customer
router.post('/:id/send', sendQuotation);

// Customer Decision: Accept
router.post('/:id/accept', acceptQuotation);

// Expiry
router.post('/:id/expire', expireQuotation);

// Revision workflow
router.route('/:id/revise').post(reviseQuotation).put(reviseQuotation);

// PDF Generation & Download
router.get('/:id/pdf', generateQuotationPdf);

// Legacy Compatibility Routes
router.get('/:id/preview', previewQuotation);
router.patch('/:id/status', updateQuotationStatus);
router.post('/:id/convert-to-order', convertQuotationToOrder);

module.exports = router;
