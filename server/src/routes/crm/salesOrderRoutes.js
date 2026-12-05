const express = require('express');
const router = express.Router();
const {
  createSalesOrder,
  getSalesOrders,
  getSalesOrderById,
  approveSalesOrder,
  amendSalesOrder,
  rejectSalesOrder,
  getSalesOrderHistory,
  getPendingForReceiving,
  getSalesOrderSummary,
  exportSalesOrders,
  getSalesOrderPaymentStatus,

  // Compatibility aliases
  confirmSalesOrder,
  deleteSalesOrder,
  createSalesOrderFromQuotation,
  updateSalesOrder,
  updateSalesOrderStatus,
} = require('../../controllers/crm/salesOrderController');
const { authenticate } = require('../../middlewares/authMiddleware');

// All Sales Order routes require valid JWT authentication
router.use(authenticate);

// 1. Specialized query feeds & reports (placed before /:id to avoid param shadowing)
router.get('/pending-for-receiving', getPendingForReceiving);
router.get('/summary', getSalesOrderSummary);
router.get('/export', exportSalesOrders);

// 2. Base Collection Routes (Create from approved Quotation & List with dataScope)
router
  .route('/')
  .get(getSalesOrders)
  .post(createSalesOrder);

// 3. Conversion alias endpoint (Quotation -> Sales Order)
router.post('/from-quotation/:quotationId', createSalesOrderFromQuotation);

// 4. Single Order Detail
router
  .route('/:id')
  .get(getSalesOrderById)
  .put(updateSalesOrder)
  .patch(updateSalesOrder)
  .delete(deleteSalesOrder);

// 5. PRD Core Lifecycle Endpoints
router.patch('/:id/approve', approveSalesOrder);
router.post('/:id/confirm', confirmSalesOrder); // alias for approve
router.patch('/:id/amend', amendSalesOrder);
router.patch('/:id/reject', rejectSalesOrder);
router.patch('/:id/cancel', rejectSalesOrder); // alias for reject
router.patch('/:id/status', updateSalesOrderStatus); // alias for status update

// 6. Audit Trail & Payment Status
router.get('/:id/history', getSalesOrderHistory);
router.get('/:id/payment-status', getSalesOrderPaymentStatus);

module.exports = router;
