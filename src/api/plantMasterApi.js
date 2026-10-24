import crmApiClient from './axios.js';

export const plantMasterApi = {
  /**
   * 1. GET /api/plant-master
   * List all plants with optional search, status filtering, and pagination
   */
  getPlants: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/plant-master', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 2. GET /api/plant-master/active
   * Retrieve only active plants (Used across Production Planning, Basket, Coating, etc.)
   */
  getActivePlants: async () => {
    try {
      const response = await crmApiClient.get('/plant-master/active');
      const data = response.data?.data || (Array.isArray(response.data) ? response.data : []);
      return data;
    } catch (err) {
      console.warn('[plantMasterApi] getActivePlants error:', err);
      return [];
    }
  },

  /**
   * 3. GET /api/plant-master/:id
   * Get single plant details by ObjectId or plantCode
   */
  getPlantById: async (id) => {
    try {
      const response = await crmApiClient.get(`/plant-master/${id}`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 4. POST /api/plant-master
   * Create new Plant Master entry (Admin Only)
   * Payload: { plantCode, plantNumber, plantName, plantLocation }
   */
  createPlant: async (data) => {
    try {
      const response = await crmApiClient.post('/plant-master', data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 5. PUT /api/plant-master/:id
   * Edit Plant Name or Location (plantCode & plantNumber are immutable)
   * Payload: { plantName, plantLocation }
   */
  updatePlant: async (id, data) => {
    try {
      const response = await crmApiClient.put(`/plant-master/${id}`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 6. POST /api/plant-master/:id/activate
   * Activate Plant (Sets status = ACTIVE)
   */
  activatePlant: async (id) => {
    try {
      const response = await crmApiClient.post(`/plant-master/${id}/activate`);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 7. POST /api/plant-master/:id/deactivate
   * Deactivate Plant (Soft-disable, Sets status = INACTIVE)
   */
  deactivatePlant: async (id) => {
    try {
      const response = await crmApiClient.post(`/plant-master/${id}/deactivate`);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
};

export default plantMasterApi;
