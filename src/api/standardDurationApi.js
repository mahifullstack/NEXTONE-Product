import crmApiClient from './axios.js';

/**
 * Standard Process Duration API Client
 * Manages standard expected durations for ERP production stages:
 * BASKET_LOADING, PRETREATMENT, HEATING, COATING, OVEN
 */
export const standardDurationApi = {
  /**
   * GET /api/standard-durations
   * Fetch all stage standard durations
   */
  getAllDurations: async () => {
    try {
      const response = await crmApiClient.get('/standard-durations');
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * GET /api/standard-durations/:stage
   * Fetch duration for a specific stage
   */
  getStageDuration: async (stage) => {
    try {
      const response = await crmApiClient.get(`/standard-durations/${stage}`);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * PUT /api/standard-durations/:stage
   * Update duration for a specific stage
   */
  updateStageDuration: async (stage, data) => {
    try {
      const response = await crmApiClient.put(`/standard-durations/${stage}`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * POST /api/standard-durations/bulk-update
   * Bulk update multiple stages
   */
  bulkUpdateDurations: async (stages) => {
    try {
      const response = await crmApiClient.post('/standard-durations/bulk-update', { stages });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
};

export default standardDurationApi;