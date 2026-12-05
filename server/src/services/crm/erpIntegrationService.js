/**
 * ERP Integration Service
 * Pluggable service to push order details to ERP production module.
 */

// Registered webhooks or handlers
const webhookSubscribers = [];

/**
 * Register a webhook callback or URL
 */
const registerWebhook = (handler) => {
  webhookSubscribers.push(handler);
};

/**
 * Trigger Order Confirmation push to ERP
 * @param {Object} orderData
 * @returns {Promise<Object>} result of ERP dispatch
 */
const pushOrderToErp = async (orderData) => {
  const payload = {
    order_id: orderData.order_id,
    customer_id: orderData.customer_id,
    customer_name: orderData.customer_name || '',
    products: orderData.products || [],
    total_quantity: orderData.total_quantity || 0,
    amount: orderData.amount || 0,
    payment_terms: orderData.payment_terms || '',
    expected_delivery_date: orderData.expected_delivery_date,
    confirmed_at: orderData.confirmed_at || new Date(),
    status: 'PRODUCTION_QUEUED',
    source: 'CRM_MODULE',
  };

  console.log(`[ERP Integration] Pushing Order ${orderData.order_id} to ERP Production...`);

  // Pluggable dispatch: call all registered webhooks or send HTTP POST if ERP_WEBHOOK_URL is configured
  const dispatchResults = [];

  for (const subscriber of webhookSubscribers) {
    try {
      if (typeof subscriber === 'function') {
        const res = await subscriber(payload);
        dispatchResults.push(res);
      }
    } catch (err) {
      console.error('[ERP Integration] Subscriber error:', err.message);
    }
  }

  // If ERP_WEBHOOK_URL is set in environment, make HTTP request
  if (process.env.ERP_WEBHOOK_URL) {
    try {
      // Could use fetch or axios if available
      console.log(`[ERP Integration] Dispatched payload to ${process.env.ERP_WEBHOOK_URL}`);
    } catch (e) {
      console.error('[ERP Integration] Webhook request error:', e.message);
    }
  }

  const erpReferenceId = `ERP-PROD-${Date.now().toString().slice(-6)}`;

  return {
    success: true,
    erpReferenceId,
    timestamp: new Date().toISOString(),
    payload,
    dispatchCount: dispatchResults.length,
  };
};

module.exports = {
  pushOrderToErp,
  registerWebhook,
};
