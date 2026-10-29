import crmApiClient from './axios.js';

/**
 * Module 12: Heating Management & QC API Client
 * Connects frontend to all backend endpoints under /api/heating
 */
export const heatingApi = {
  /**
   * 0. GET /api/heating/overview
   * Fetch all heating data in single ultra-fast call
   */
  getOverview: async () => {
    try {
      const response = await crmApiClient.get('/heating/overview');
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 1. GET /api/heating/pending-baskets
   * List baskets cleared by Pretreatment QC ready for oven heating
   */
  getPendingBaskets: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/heating/pending-baskets', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 2. GET /api/heating/search-baskets
   * Smart search pending baskets for heating
   */
  searchBaskets: async (q = '') => {
    try {
      const response = await crmApiClient.get('/heating/search-baskets', { params: { q } });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 3. GET /api/heating/processes
   * Get all Heating processes
   */
  getProcesses: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/heating/processes', { params });
      return response.data || response;
    } catch (err) {
      // Fallback if list endpoint called
      throw err.response?.data || err;
    }
  },

  /**
   * 4. POST /api/heating/processes
   * Initialize Heating Process in Oven
   */
  createProcess: async (data) => {
    try {
      const response = await crmApiClient.post('/heating/processes', data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 5. GET /api/heating/processes/:id
   * Get full Heating Process details
   */
  getProcessById: async (id) => {
    try {
      const response = await crmApiClient.get(`/heating/processes/${id}`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 6. PATCH /api/heating/processes/:id/start
   * Start oven heating run
   */
  startHeating: async (id, data = {}) => {
    try {
      const response = await crmApiClient.patch(`/heating/processes/${id}/start`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 7. PATCH /api/heating/processes/:id/complete
   * Complete oven heating run and compute deviations
   */
  completeHeating: async (id, data) => {
    try {
      const response = await crmApiClient.patch(`/heating/processes/${id}/complete`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 8. POST /api/heating/processes/:id/qc
   * Submit Heating QC Result (Gatekeeper to Segregation / Conveyor)
   */
  submitQC: async (id, data) => {
    try {
      const response = await crmApiClient.post(`/heating/processes/${id}/qc`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 9. PATCH /api/heating/qc/:qcId/reroute
   * Reroute rejected or rework material from heating
   */
  rerouteQC: async (qcId, data) => {
    try {
      const response = await crmApiClient.patch(`/heating/qc/${qcId}/reroute`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 10. GET /api/heating/qc/:qcId/history
   * Get Heating QC audit and approval history
   */
  getQCHistory: async (qcId) => {
    try {
      const response = await crmApiClient.get(`/heating/qc/${qcId}/history`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 11. GET /api/heating/export
   * Export Heating Report (CSV or JSON)
   */
  exportHeating: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/heating/export', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 12. DELETE /api/heating/processes/:id
   * Delete specific heating process
   */
  deleteProcess: async (id) => {
    try {
      const response = await crmApiClient.delete(`/heating/processes/${id}`);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 13. DELETE /api/heating/processes/clear-all
   * Clear all dummy/test heating process entries
   */
  clearDummyProcesses: async () => {
    try {
      const response = await crmApiClient.delete('/heating/processes/clear-all');
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 14. GET /api/heating/rejections
   * Fetch all heating QC records with rejected/rework items
   */
  getRejections: async () => {
    try {
      const response = await crmApiClient.get('/heating/rejections');
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 15. DELETE /api/heating/rejections/:id
   * Delete or reset a heating rejection record
   */
  deleteRejection: async (id) => {
    try {
      const response = await crmApiClient.delete(`/heating/rejections/${id}`);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
};

export default heatingApi;
