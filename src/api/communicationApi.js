import crmApiClient from './axios.js';

export const communicationApi = {
  // GET /api/crm/communications (or /api/communications) with optional filters
  getAll: async (params) => {
    try {
      try {
        const response = await crmApiClient.get('/crm/communications', { params });
        return response.data;
      } catch (err) {
        if (err.response?.status === 404) {
          const fallbackRes = await crmApiClient.get('/communications', { params });
          return fallbackRes.data;
        }
        throw err;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // GET /api/crm/communications/metrics
  getMetrics: async () => {
    try {
      try {
        const response = await crmApiClient.get('/crm/communications/metrics');
        return response.data;
      } catch (err) {
        if (err.response?.status === 404) {
          const fallbackRes = await crmApiClient.get('/communications/metrics');
          return fallbackRes.data;
        }
        throw err;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // GET /api/crm/communications/:id
  getById: async (id) => {
    try {
      try {
        const response = await crmApiClient.get(`/crm/communications/${id}`);
        return response.data;
      } catch (err) {
        if (err.response?.status === 404) {
          const fallbackRes = await crmApiClient.get(`/communications/${id}`);
          return fallbackRes.data;
        }
        throw err;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // POST /api/crm/communications
  create: async (data) => {
    try {
      try {
        const response = await crmApiClient.post('/crm/communications', data);
        return response.data;
      } catch (err) {
        if (err.response?.status === 404) {
          const fallbackRes = await crmApiClient.post('/communications', data);
          return fallbackRes.data;
        }
        throw err;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // PUT /api/crm/communications/:id
  update: async (id, data) => {
    try {
      try {
        const response = await crmApiClient.put(`/crm/communications/${id}`, data);
        return response.data;
      } catch (err) {
        if (err.response?.status === 404) {
          const fallbackRes = await crmApiClient.put(`/communications/${id}`, data);
          return fallbackRes.data;
        }
        throw err;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  // DELETE /api/crm/communications/:id
  delete: async (id) => {
    try {
      try {
        const response = await crmApiClient.delete(`/crm/communications/${id}`);
        return response.data;
      } catch (err) {
        if (err.response?.status === 404) {
          const fallbackRes = await crmApiClient.delete(`/communications/${id}`);
          return fallbackRes.data;
        }
        throw err;
      }
    } catch (err) {
      throw err.response?.data || err;
    }
  },
};

export default communicationApi;
