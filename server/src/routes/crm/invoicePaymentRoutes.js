const express = require('express');
const router = express.Router();
const {
  generateInvoice,
  getInvoices,
  getInvoiceById,
  collectPayment,
  getPaymentCollectionScreen,
  updateInvoicePayment,
  deleteInvoicePayment,
} = require('../../controllers/crm/invoicePaymentController');
const { authenticate } = require('../../middlewares/authMiddleware');

// Invoices
router.route('/invoices')
  .get(authenticate, getInvoices)
  .post(authenticate, generateInvoice);

router.route('/invoices/:id')
  .get(authenticate, getInvoiceById)
  .put(authenticate, updateInvoicePayment)
  .delete(authenticate, deleteInvoicePayment);

// Payments & Collections
router.route('/payments')
  .get(authenticate, getPaymentCollectionScreen)
  .post(authenticate, generateInvoice);

router.route('/payments/:id')
  .get(authenticate, getInvoiceById)
  .put(authenticate, updateInvoicePayment)
  .delete(authenticate, deleteInvoicePayment);

router.post('/payments/:id/collect', authenticate, collectPayment);
router.post('/payments/:id/transactions', authenticate, collectPayment);

module.exports = router;
