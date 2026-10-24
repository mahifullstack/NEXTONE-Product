import crmApiClient from './axios.js';

/**
 * Module 14: Oven Management API Client
 * Connects frontend to all backend endpoints under /api/oven-runs
 */
export const ovenApi = {
  /**
   * 1. GET /api/oven-runs/pending-coating-runs
   * List Completed Coating Runs Pending Oven Curing
   */
  getPendingCoatingRuns: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/oven-runs/pending-coating-runs', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 2. GET /api/oven-runs/search-coating-runs
   * Search Coating Runs (Autocomplete)
   */
  searchCoatingRuns: async (q = '') => {
    try {
      const response = await crmApiClient.get('/oven-runs/search-coating-runs', { params: { q } });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 3. POST /api/oven-runs
   * Create Oven Run (Atomic Reservation & Baseline Snapshot)
   */
  createRun: async (data) => {
    try {
      const response = await crmApiClient.post('/oven-runs', data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 4. GET /api/oven-runs
   * List Oven Runs (Filter & Pagination)
   */
  getRuns: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/oven-runs', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 5. GET /api/oven-runs/export
   * Export Oven Runs (CSV)
   */
  exportRuns: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/oven-runs/export', {
        params,
        responseType: 'blob',
      });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 6. GET /api/oven-runs/config
   * Get Oven Management System Configuration
   */
  getConfig: async () => {
    try {
      const response = await crmApiClient.get('/oven-runs/config');
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 7. PUT /api/oven-runs/config
   * Update Oven Management System Configuration
   */
  updateConfig: async (data) => {
    try {
      const response = await crmApiClient.put('/oven-runs/config', data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 8. GET /api/oven-runs/:id
   * Get Oven Run Details & Audit History
   */
  getRunById: async (id) => {
    try {
      const response = await crmApiClient.get(`/oven-runs/${id}`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 9. GET /api/oven-runs/:id/history
   * Get Oven Run History Logs
   */
  getRunHistory: async (id) => {
    try {
      const response = await crmApiClient.get(`/oven-runs/${id}/history`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 10. PATCH /api/oven-runs/:id/complete
   * Complete Oven Run (Deviation Analysis & QC Notification)
   */
  completeRun: async (id, data) => {
    try {
      const response = await crmApiClient.patch(`/oven-runs/${id}/complete`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 11. PATCH /api/oven-runs/:id/cancel
   * Cancel Oven Run (Atomic Reservation Release)
   */
  cancelRun: async (id, data = {}) => {
    try {
      const response = await crmApiClient.patch(`/oven-runs/${id}/cancel`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
};

export default ovenApi;
