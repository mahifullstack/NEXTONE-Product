const express = require('express');
const router = express.Router();
const {
  createOrder,
  confirmOrder,
  getOrders,
  getOrderById,
  updateOrder,
  deleteOrder,
  updateOrderProgress,
  dispatchOrder,
} = require('../../controllers/crm/orderController');
const { authenticate } = require('../../middlewares/authMiddleware');
const { scopeOrdersByRole } = require('../../middlewares/crm/crmRbacMiddleware');

router.use(authenticate);

router.route('/').get(scopeOrdersByRole, getOrders).post(createOrder);
router
  .route('/:id')
  .get(getOrderById)
  .put(updateOrder)
  .patch(updateOrder)
  .delete(deleteOrder);
router.post('/:id/confirm', confirmOrder);
router.patch('/:id/progress', updateOrderProgress);
router.patch('/:id/dispatch', dispatchOrder);

module.exports = router;
