import crmApiClient from './axios.js';

export const historyApi = {
  getAll: async (params) => {
    try {
      const response = await crmApiClient.get('/customers/all/history', { params });
      return response.data;
    } catch {
      return { success: true, data: [] };
    }
  },
  getByCustomer: async (customerId, params) => {
    try {
      const response = await crmApiClient.get(`/customers/${customerId}/history`, { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  getByUser: async (userId, params) => {
    try {
      const response = await crmApiClient.get(`/users/${userId}/history`, { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
  addEntry: async (entryData) => {
    try {
      const response = await crmApiClient.post('/history', entryData);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
};

export default historyApi;
