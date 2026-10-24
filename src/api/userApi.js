import crmApiClient from './axios.js';

export const userApi = {
  getUsers: async (params) => {
    try {
      const response = await crmApiClient.get('/users', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  createUser: async (userData) => {
    try {
      const response = await crmApiClient.post('/users', userData);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  updateUser: async (id, userData) => {
    try {
      const response = await crmApiClient.put(`/users/${id}`, userData);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  getAreas: async () => {
    try {
      const response = await crmApiClient.get('/crm/areas');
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
};

export default userApi;
