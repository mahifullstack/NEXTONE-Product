import crmApiClient from './axios.js';

export const materialReceivingApi = {
  // 1. GET /api/material-receiving (List all entries)
  getAll: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/material-receiving', { params });
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 2. GET /api/material-receiving/available-for-planning
  getAvailableForPlanning: async () => {
    try {
      const response = await crmApiClient.get('/material-receiving/available-for-planning');
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // GET /api/material-receiving/next-shade-code
  getNextShadeCode: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/material-receiving/next-shade-code', { params });
      return response.data?.data || response.data;
    } catch (err) {
      return null;
    }
  },

  // GET /api/material-receiving/next-temp-challan-no
  getNextTempChallanNo: async () => {
    try {
      const response = await crmApiClient.get('/material-receiving/next-temp-challan-no');
      return response.data?.data || response.data;
    } catch (err) {
      return null;
    }
  },

  // 3. GET /api/material-receiving/{id}
  getById: async (id) => {
    try {
      if (!id) return null;
      const response = await crmApiClient.get(`/material-receiving/${id}`);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 4. POST /api/material-receiving (Create new receiving header)
  create: async (data) => {
    try {
      const response = await crmApiClient.post('/material-receiving', data);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 5. PUT /api/material-receiving/{id} (Update header)
  update: async (id, data) => {
    try {
      const response = await crmApiClient.put(`/material-receiving/${id}`, data);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 6. POST /api/material-receiving/{id}/items (Add line items)
  addItems: async (id, items) => {
    try {
      const response = await crmApiClient.post(`/material-receiving/${id}/items`, { items });
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 7. POST /api/material-receiving/{id}/submit (Submit for verification)
  submitForVerification: async (id) => {
    try {
      const response = await crmApiClient.post(`/material-receiving/${id}/submit`);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 8. PUT /api/material-receiving/{id}/verify (Verify entire entry)
  verifyEntry: async (id, verificationData = {}) => {
    try {
      const response = await crmApiClient.put(`/material-receiving/${id}/verify`, verificationData);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 9. PUT /api/material-receiving/{id}/items/{itemId}/verify (Verify individual line item)
  verifyItem: async (id, itemId, payload = {}) => {
    try {
      const response = await crmApiClient.put(`/material-receiving/${id}/items/${itemId}/verify`, payload);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 10. POST /api/material-receiving/{id}/items/{itemId}/reject (Log rejection)
  logRejection: async (id, itemId, rejectionData = {}) => {
    try {
      const response = await crmApiClient.post(`/material-receiving/${id}/items/${itemId}/reject`, rejectionData);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 11. PUT /api/material-receiving/{id}/classify (Classify WITH_PRETREATMENT or WITHOUT_PRETREATMENT)
  classify: async (id, materialCategory) => {
    try {
      const response = await crmApiClient.put(`/material-receiving/${id}/classify`, { materialCategory });
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 12. POST /api/material-receiving/{id}/attachments (Upload images/docs)
  uploadAttachments: async (id, data) => {
    try {
      const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;
      const config = isFormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : {};
      const response = await crmApiClient.post(`/material-receiving/${id}/attachments`, data, config);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 13. POST /api/material-receiving/{id}/finalize (Finalize entry & sync with sales orders)
  finalizeEntry: async (id) => {
    try {
      const response = await crmApiClient.post(`/material-receiving/${id}/finalize`);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 14. POST /api/material-receiving/{id}/cancel
  cancelEntry: async (id, reason = '') => {
    try {
      const response = await crmApiClient.post(`/material-receiving/${id}/cancel`, { reason });
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 15. DELETE /api/material-receiving/{id}
  deleteEntry: async (id) => {
    try {
      const response = await crmApiClient.delete(`/material-receiving/${id}`);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 16. GET /api/material-receiving/export (Download CSV)
  exportCsv: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/material-receiving/export', {
        params,
        responseType: 'blob',
      });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
};

export default materialReceivingApi;
