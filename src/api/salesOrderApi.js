import crmApiClient from './axios.js';

export const salesOrderApi = {
  // 1. GET /api/crm/sales-orders (List all sales orders with filtering & pagination)
  getAll: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/crm/sales-orders', { params });
      return response.data?.data || response.data;
    } catch (err) {
      if (err.response?.status === 404 || err.response?.status === 405) {
        const fallback = await crmApiClient.get('/sales-orders', { params });
        return fallback.data?.data || fallback.data;
      }
      throw err.response?.data || err;
    }
  },

  // 2. GET /api/crm/sales-orders/summary (KPI metrics, totals, counts)
  getSummary: async () => {
    try {
      const response = await crmApiClient.get('/crm/sales-orders/summary');
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 3. GET /api/crm/sales-orders/pending-for-receiving (Feeder for Material Receiving)
  getPendingForReceiving: async () => {
    try {
      const response = await crmApiClient.get('/crm/sales-orders/pending-for-receiving');
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 4. GET /api/crm/sales-orders/{id}
  getById: async (id) => {
    try {
      if (!id) return null;
      const response = await crmApiClient.get(`/crm/sales-orders/${id}`);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 5. POST /api/crm/sales-orders (Create new sales order)
  create: async (data) => {
    try {
      const response = await crmApiClient.post('/crm/sales-orders', data);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 6. POST /api/crm/sales-orders/from-quotation/{quotationId}
  createFromQuotation: async (quotationId, payload = {}) => {
    try {
      const response = await crmApiClient.post(`/crm/sales-orders/from-quotation/${quotationId}`, payload);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 7. PUT/PATCH /api/crm/sales-orders/{id}
  update: async (id, data) => {
    try {
      const response = await crmApiClient.put(`/crm/sales-orders/${id}`, data);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 8. PATCH /api/crm/sales-orders/{id}/approve
  approve: async (id, remark = '') => {
    try {
      const response = await crmApiClient.patch(`/crm/sales-orders/${id}/approve`, { remark });
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 9. POST /api/crm/sales-orders/{id}/confirm
  confirm: async (id, remark = '') => {
    try {
      const response = await crmApiClient.post(`/crm/sales-orders/${id}/confirm`, { remark });
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 10. PATCH /api/crm/sales-orders/{id}/amend
  amend: async (id, payload) => {
    try {
      const response = await crmApiClient.patch(`/crm/sales-orders/${id}/amend`, payload);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 11. PATCH /api/crm/sales-orders/{id}/reject
  reject: async (id, reason = '') => {
    try {
      const response = await crmApiClient.patch(`/crm/sales-orders/${id}/reject`, { reason });
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 12. PATCH /api/crm/sales-orders/{id}/status
  updateStatus: async (id, status, remark = '') => {
    try {
      const response = await crmApiClient.patch(`/crm/sales-orders/${id}/status`, { status, remark });
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 13. GET /api/crm/sales-orders/{id}/history
  getHistory: async (id) => {
    try {
      const response = await crmApiClient.get(`/crm/sales-orders/${id}/history`);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 14. GET /api/crm/sales-orders/{id}/payment-status
  getPaymentStatus: async (id) => {
    try {
      const response = await crmApiClient.get(`/crm/sales-orders/${id}/payment-status`);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 15. DELETE /api/crm/sales-orders/{id}
  delete: async (id, reason = 'Order deleted by user') => {
    try {
      const endpoints = [
        `/crm/sales-orders/${id}`,
        `/sales-orders/${id}`,
        `/crm/orders/${id}`,
        `/orders/${id}`,
      ];

      let lastErr = null;
      for (const url of endpoints) {
        try {
          const response = await crmApiClient.delete(url, { data: { reason } });
          if (response.data?.success !== false) {
            return response.data;
          }
        } catch (err) {
          lastErr = err;
          const status = err.response?.status;
          const msg = (err.response?.data?.message || '').toLowerCase();
          if (status === 404 || status === 405 || (status === 400 && msg.includes('not found'))) {
            continue;
          }
          if (err.response?.data?.message) {
            throw err.response.data;
          }
        }
      }
      if (lastErr) throw lastErr.response?.data || lastErr;
      return { success: true };
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 16. GET /api/sales-orders/export (Download CSV)
  exportCsv: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/sales-orders/export', {
        params,
        responseType: 'blob',
      });
      return response.data;
    } catch (err) {
      if (err.response?.status === 404 || err.response?.status === 405) {
        const fallback = await crmApiClient.get('/crm/sales-orders/export', {
          params,
          responseType: 'blob',
        });
        return fallback.data;
      }
      throw err.response?.data || err;
    }
  },
};

export default salesOrderApi;
