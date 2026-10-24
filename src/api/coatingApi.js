import crmApiClient from './axios.js';

/**
 * Module 13: Coating & Conveyor Management API Client
 * Connects frontend to all backend endpoints under /api/coating-runs
 */
export const coatingApi = {
  /**
   * 1. GET /api/coating-runs/pending-batches
   * List Pending Segregation Batches for Coating
   */
  getPendingBatches: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/coating-runs/pending-batches', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 2. GET /api/coating-runs/search-batches
   * Search Batches (Autocomplete)
   */
  searchBatches: async (q = '') => {
    try {
      const response = await crmApiClient.get('/coating-runs/search-batches', { params: { q } });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 3. POST /api/coating-runs
   * Create New Coating Run (Multi-plant spray booth Plant 1, 2, 3)
   */
  createRun: async (data) => {
    try {
      const response = await crmApiClient.post('/coating-runs', data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 4. GET /api/coating-runs
   * List Coating Runs (Filter & Pagination)
   */
  getRuns: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/coating-runs', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 5. GET /api/coating-runs/export
   * Export Coating Runs (CSV)
   */
  exportRuns: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/coating-runs/export', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 6. GET /api/coating-runs/:id
   * Get Coating Run Details & Audit History
   */
  getRunById: async (id) => {
    try {
      const response = await crmApiClient.get(`/coating-runs/${id}`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 7. PUT /api/coating-runs/:id/parameters
   * Update Technical Parameters (Deviation Detection)
   */
  updateParameters: async (id, data) => {
    try {
      const response = await crmApiClient.put(`/coating-runs/${id}/parameters`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 8. POST /api/coating-runs/:id/approve-parameters
   * Approve Parameter Deviations (Manager / Supervisor)
   */
  approveParameters: async (id, data = {}) => {
    try {
      const response = await crmApiClient.post(`/coating-runs/${id}/approve-parameters`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 9. PUT /api/coating-runs/:id/confirm-colour
   * Confirm Powder Colour / Shade
   */
  confirmColour: async (id, data) => {
    try {
      const response = await crmApiClient.put(`/coating-runs/${id}/confirm-colour`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 10. PUT /api/coating-runs/:id/qc-checklist
   * Record In-Line Booth QC Checklist
   */
  recordQCChecklist: async (id, data) => {
    try {
      const response = await crmApiClient.put(`/coating-runs/${id}/qc-checklist`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 11. PUT /api/coating-runs/:id/quantities
   * Record 4-Bucket Quantities
   */
  recordQuantities: async (id, data) => {
    try {
      const response = await crmApiClient.put(`/coating-runs/${id}/quantities`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 12. POST /api/coating-runs/:id/complete
   * Complete Coating Run (Gatekeeper to Oven / Packing)
   */
  completeRun: async (id, data = {}) => {
    try {
      const response = await crmApiClient.post(`/coating-runs/${id}/complete`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 13. DELETE /api/coating-runs/:id
   * Delete Coating Run & restore allocated quantity
   */
  deleteRun: async (id) => {
    try {
      const response = await crmApiClient.delete(`/coating-runs/${id}`);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
};

export default coatingApi;

