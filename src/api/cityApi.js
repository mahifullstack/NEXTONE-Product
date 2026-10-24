import crmApiClient from './axios.js';

export const cityApi = {
  /**
   * Get all cities from City Master
   * @param {Object} params - { search, state, isActive, tier, all }
   */
  getCities: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/cities', { params });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * Get single city by ID
   */
  getCityById: async (id) => {
    try {
      const response = await crmApiClient.get(`/cities/${id}`);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * Create new city in City Master
   */
  createCity: async (cityData) => {
    try {
      const response = await crmApiClient.post('/cities', cityData);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * Update city
   */
  updateCity: async (id, cityData) => {
    try {
      const response = await crmApiClient.put(`/cities/${id}`, cityData);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * Delete city
   */
  deleteCity: async (id) => {
    try {
      const response = await crmApiClient.delete(`/cities/${id}`);
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  }
};

export default cityApi;
