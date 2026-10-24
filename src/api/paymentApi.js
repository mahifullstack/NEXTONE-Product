import crmApiClient from './axios.js';

export const paymentApi = {
  getAll: async (params) => {
    try {
      const response = await crmApiClient.get('/payments', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  getInvoices: async (params) => {
    try {
      const response = await crmApiClient.get('/invoices', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  collectPayment: async (id, paymentData) => {
    try {
      const payload = {
        amount: Number(paymentData.amount || paymentData.paidAmount || 0),
        payment_mode: paymentData.mode || paymentData.payment_mode || 'Bank Transfer',
        reference_no: paymentData.referenceNo || paymentData.reference_no || `REF-${Date.now()}`,
        note: paymentData.notes || paymentData.note || 'Payment collection registered'
      };
      const response = await crmApiClient.post(`/payments/${id}/collect`, payload);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  recordPayment: async (paymentData) => {
    try {
      const paymentId = paymentData.id || paymentData._id || paymentData.invoiceId;
      if (paymentId) {
        return await paymentApi.collectPayment(paymentId, paymentData);
      }
      const response = await crmApiClient.post('/payments', paymentData);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  createInvoice: async (orderId, dueDate) => {
    try {
      const response = await crmApiClient.post('/invoices', { order_id: orderId, due_date: dueDate });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  updatePayment: async (id, updateData) => {
    try {
      const response = await crmApiClient.put(`/payments/${id}`, updateData);
      return response.data;
    } catch (err) {
      // Fallback try /invoices/:id
      try {
        const altResponse = await crmApiClient.put(`/invoices/${id}`, updateData);
        return altResponse.data;
      } catch {
        throw err.response?.data || err;
      }
    }
  },
  deletePayment: async (id) => {
    try {
      const response = await crmApiClient.delete(`/payments/${id}`);
      return response.data;
    } catch (err) {
      // Fallback try /invoices/:id
      try {
        const altResponse = await crmApiClient.delete(`/invoices/${id}`);
        return altResponse.data;
      } catch {
        throw err.response?.data || err;
      }
    }
  },
  updateInvoice: async (id, updateData) => {
    return await paymentApi.updatePayment(id, updateData);
  },
  deleteInvoice: async (id) => {
    return await paymentApi.deletePayment(id);
  }
};

export default paymentApi;
