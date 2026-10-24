import crmApiClient from './axios.js';

export const salesTargetApi = {
  // 1. GET /api/crm/targets (List sales targets)
  getAll: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/crm/targets', { params });
      return response.data?.data || response.data;
    } catch (err) {
      if (err.response?.status === 404 || err.response?.status === 405) {
        const fallback = await crmApiClient.get('/targets', { params });
        return fallback.data?.data || fallback.data;
      }
      throw err.response?.data || err;
    }
  },

  // 2. GET /api/crm/targets/performance (Performance analytics for executives)
  getPerformance: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/crm/targets/performance', { params });
      return response.data?.data || response.data;
    } catch (err) {
      if (err.response?.status === 404 || err.response?.status === 405) {
        const fallback = await crmApiClient.get('/targets/performance', { params });
        return fallback.data?.data || fallback.data;
      }
      throw err.response?.data || err;
    }
  },

  // 3. GET /api/crm/targets/{id}
  getById: async (id) => {
    try {
      if (!id) return null;
      const response = await crmApiClient.get(`/crm/targets/${id}`);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 4. POST /api/crm/targets (Create or Upsert target)
  create: async (data) => {
    try {
      const response = await crmApiClient.post('/crm/targets', data);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 5. PUT /api/crm/targets/{id}
  update: async (id, data) => {
    try {
      const response = await crmApiClient.put(`/crm/targets/${id}`, data);
      return response.data?.data || response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // 6. DELETE /api/crm/targets/{id}
  delete: async (id) => {
    try {
      const response = await crmApiClient.delete(`/crm/targets/${id}`);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  }
};

export default salesTargetApi;
