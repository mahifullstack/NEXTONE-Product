import crmApiClient from './axios.js';

export const areaApi = {
  getAreas: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/crm/areas', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  createArea: async (areaData) => {
    try {
      const response = await crmApiClient.post('/crm/areas', areaData);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  updateArea: async (id, areaData) => {
    try {
      const response = await crmApiClient.put(`/crm/areas/${id}`, areaData);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  assignAreaTeam: async (id, teamData) => {
    try {
      const response = await crmApiClient.put(`/crm/areas/${id}/assign`, teamData);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  deleteArea: async (id) => {
    try {
      const response = await crmApiClient.delete(`/crm/areas/${id}`);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
};

export default areaApi;
