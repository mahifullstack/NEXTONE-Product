/**
 * ERP Controller
 * Receives and processes ERP webhook callbacks or direct pushes
 */
const receiveOrderPush = async (req, res, next) => {
  try {
    const orderData = req.body;

    console.log(`[ERP Production Hook] Received Order push: ${orderData.order_id || 'UNKNOWN'}`);

    // In a real ERP, this queues the work order into MES / Shopfloor scheduling
    const erpJobId = `JOB-${Date.now().toString().slice(-6)}`;

    return res.status(200).json({
      success: true,
      message: 'Order successfully queued in ERP Production module',
      erpJobId,
      receivedAt: new Date().toISOString(),
      order_id: orderData.order_id,
      total_quantity: orderData.total_quantity,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  receiveOrderPush,
};
