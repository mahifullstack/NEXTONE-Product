import crmApiClient from './axios.js';

export const productionPlanApi = {

  // 1. GET /api/production-plans/fetch-items
  fetchItems: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/production-plans/fetch-items', { params });
      const rawData = response.data?.data || (Array.isArray(response.data) ? response.data : []);
      const list = Array.isArray(rawData) ? [...rawData] : [];
      list.availableColours = response.data?.availableColours || [];
      list.allColours = response.data?.allColours || [];
      list.fullyPlannedItems = response.data?.fullyPlannedItems || [];
      list.pendingVerificationItems = response.data?.pendingVerificationItems || [];
      list.rawResponse = response.data;
      return list;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 1b. GET /api/production-plans/challans-for-planning
  getChallansForPlanning: async () => {
    try {
      const response = await crmApiClient.get('/production-plans/challans-for-planning');
      return response.data?.data || (Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 1c. GET /api/production-plans/available-colours
  getAvailableColours: async () => {
    try {
      const response = await crmApiClient.get('/production-plans/available-colours');
      return response.data?.data || [];
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // Sync Inward Challans from Material Receiving
  syncChallans: async () => {
    try {
      const response = await crmApiClient.post('/production-plans/sync-challans');
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 2. POST /api/production-plans
  createPlan: async (data) => {
    try {
      const response = await crmApiClient.post('/production-plans', data);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 3. GET /api/production-plans
  getPlans: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/production-plans', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 4. GET /api/production-plans/:id
  getPlanById: async (id) => {
    try {
      const response = await crmApiClient.get(`/production-plans/${id}`);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // DELETE /api/production-plans/:id
  deletePlan: async (id) => {
    try {
      const response = await crmApiClient.delete(`/production-plans/${id}`);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 5. GET /api/production-plans/:id/rows
  getPlanRows: async (id, params = {}) => {
    try {
      const response = await crmApiClient.get(`/production-plans/${id}/rows`, { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 6. PATCH /api/production-plans/:planId/rows/:rowId
  updateRow: async (planId, rowId, data) => {
    try {
      const response = await crmApiClient.patch(`/production-plans/${planId}/rows/${rowId}`, data);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 6b. PATCH /api/production-plans/:planId/rows/:rowId/size
  updateRowSize: async (planId, rowId, data) => {
    try {
      const response = await crmApiClient.patch(`/production-plans/${planId}/rows/${rowId}/size`, data);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 7. PATCH /api/production-plans/:planId/rows/:rowId/approve
  approveRow: async (planId, rowId) => {
    try {
      const response = await crmApiClient.patch(`/production-plans/${planId}/rows/${rowId}/approve`);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 8. PATCH /api/production-plans/:planId/rows/:rowId/reject
  rejectRow: async (planId, rowId, reason = '') => {
    try {
      const response = await crmApiClient.patch(`/production-plans/${planId}/rows/${rowId}/reject`, { reason });
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 9. PATCH /api/production-plans/:planId/rows/:rowId/route
  routeRow: async (planId, rowId, data) => {
    try {
      const response = await crmApiClient.patch(`/production-plans/${planId}/rows/${rowId}/route`, data);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 10. PATCH /api/production-plans/:planId/rows/:rowId/request-change
  requestChange: async (planId, rowId, data) => {
    try {
      const response = await crmApiClient.patch(`/production-plans/${planId}/rows/${rowId}/request-change`, data);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 11. GET /api/production-plans/:planId/rows/:rowId/deviations
  getRowDeviations: async (planId, rowId) => {
    try {
      const response = await crmApiClient.get(`/production-plans/${planId}/rows/${rowId}/deviations`);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 12. GET /api/production-plans/export (CSV download)
  exportCsv: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/production-plans/export', {
        params,
        responseType: 'blob',
      });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
};

export default productionPlanApi;