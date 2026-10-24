import crmApiClient from './axios.js';

export const productionQcApi = {
  // 1. GET /api/production-qc/pending
  getPendingQueue: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/production-qc/pending', { params });
      return response.data?.data || response.data || [];
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 2. GET /api/production-qc/search
  searchPending: async (q = '', qcStage = 'COATING_OVEN') => {
    try {
      const response = await crmApiClient.get('/production-qc/search', { params: { q, qcStage } });
      return response.data?.data || response.data || [];
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 3. GET /api/production-qc/parameters
  getActiveParameters: async (stage = 'COATING_OVEN') => {
    try {
      const response = await crmApiClient.get('/production-qc/parameters', { params: { stage } });
      return response.data?.data || response.data || [];
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 4. POST /api/production-qc
  createQCResult: async (data) => {
    try {
      const response = await crmApiClient.post('/production-qc', data);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 5. GET /api/production-qc
  listQCResults: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/production-qc', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 6. GET /api/production-qc/export
  exportQCResults: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/production-qc/export', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 7. GET /api/production-qc/:id
  getQCResultById: async (id) => {
    try {
      const response = await crmApiClient.get(`/production-qc/${id}`);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 8. GET /api/production-qc/:id/history
  getQCResultHistory: async (id) => {
    try {
      const response = await crmApiClient.get(`/production-qc/${id}/history`);
      return response.data?.data || response.data || [];
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 9. PATCH /api/production-qc/:id/quantities
  recordQuantities: async (id, data) => {
    try {
      const response = await crmApiClient.patch(`/production-qc/${id}/quantities`, data);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 10. PATCH /api/production-qc/:id/internal-approval
  recordInternalApproval: async (id, data) => {
    try {
      const response = await crmApiClient.patch(`/production-qc/${id}/internal-approval`, data);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 11. PATCH /api/production-qc/:id/customer-approval
  recordCustomerApproval: async (id, data) => {
    try {
      const response = await crmApiClient.patch(`/production-qc/${id}/customer-approval`, data);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 12. PATCH /api/production-qc/:id/reroute
  recordReroute: async (id, data) => {
    try {
      const response = await crmApiClient.patch(`/production-qc/${id}/reroute`, data);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 13. PATCH /api/production-qc/:id/hold-resolve
  resolveHold: async (id, data) => {
    try {
      const response = await crmApiClient.patch(`/production-qc/${id}/hold-resolve`, data);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 14. DELETE /api/production-qc/:id
  deleteQCResult: async (id) => {
    try {
      const response = await crmApiClient.delete(`/production-qc/${id}`);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 15. GET /api/production-qc/customer-approval
  getCustomerApprovalList: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/production-qc/customer-approval', { params });
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 16. PATCH /api/production-qc/:id/rework
  assignRework: async (id, data) => {
    try {
      const response = await crmApiClient.patch(`/production-qc/${id}/rework`, data);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 17. PATCH /api/production-qc/:id/rework-complete
  completeRework: async (id, data) => {
    try {
      const response = await crmApiClient.patch(`/production-qc/${id}/rework-complete`, data);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 18. PATCH /api/production-qc/:id/disposition
  recordDisposition: async (id, data) => {
    try {
      const response = await crmApiClient.patch(`/production-qc/${id}/disposition`, data);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
};

export default productionQcApi;
