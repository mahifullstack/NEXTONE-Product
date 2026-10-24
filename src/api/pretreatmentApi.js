import crmApiClient from './axios.js';

/**
 * Module 11: Pretreatment Management & QC API Client
 * Connects frontend to all backend endpoints under /api/pretreatment
 */
export const pretreatmentApi = {
  /**
   * 1. GET /api/pretreatment/pending-baskets
   * List baskets ready for pretreatment loading
   */
  getPendingBaskets: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/pretreatment/pending-baskets', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 1b. DELETE /api/pretreatment/pending-baskets/:id
   * Delete pending basket from queue
   */
  deletePendingBasket: async (id) => {
    try {
      const response = await crmApiClient.delete(`/pretreatment/pending-baskets/${id}`);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 2. GET /api/pretreatment/search-baskets
   * Smart search pending baskets
   */
  searchBaskets: async (q = '') => {
    try {
      const response = await crmApiClient.get('/pretreatment/search-baskets', { params: { q } });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 3. GET /api/pretreatment/processes
   * Get all Pretreatment processes
   */
  getProcesses: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/pretreatment/processes', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 4. POST /api/pretreatment/processes
   * Initialize Pretreatment Process (9-tank sequence)
   */
  createProcess: async (data) => {
    try {
      const response = await crmApiClient.post('/pretreatment/processes', data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 5. GET /api/pretreatment/processes/:id
   * Get full Pretreatment Process details
   */
  getProcessById: async (id) => {
    try {
      const response = await crmApiClient.get(`/pretreatment/processes/${id}`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 5b. PATCH /api/pretreatment/processes/:id
   * Update Pretreatment Process Timeline (startTime, expectedCompletionTime, duration, operator, remarks)
   */
  updateProcess: async (id, data) => {
    try {
      const response = await crmApiClient.patch(`/pretreatment/processes/${id}`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 6. DELETE /api/pretreatment/processes/:id
   * Delete Pretreatment Process & reset basket
   */
  deleteProcess: async (id) => {
    try {
      const response = await crmApiClient.delete(`/pretreatment/processes/${id}`);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 7. GET /api/pretreatment/processes/:id/tanks
   * Tank-wise process tracking view
   */
  getProcessTanks: async (id) => {
    try {
      const response = await crmApiClient.get(`/pretreatment/processes/${id}/tanks`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 8. PATCH /api/pretreatment/processes/:id/tanks/:tankNumber/start
   * Start specific tank immersion in strict sequence
   */
  startTankStep: async (id, tankNumber, data = {}) => {
    try {
      const response = await crmApiClient.patch(`/pretreatment/processes/${id}/tanks/${tankNumber}/start`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 9. PATCH /api/pretreatment/processes/:id/tanks/:tankNumber/complete
   * Complete tank immersion and record chemical parameters
   */
  completeTankStep: async (id, tankNumber, data) => {
    try {
      const response = await crmApiClient.patch(`/pretreatment/processes/${id}/tanks/${tankNumber}/complete`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 9b. PATCH /api/pretreatment/processes/:id/complete-all-tanks
   * Complete all 9 tanks sequence
   */
  completeAllTanks: async (id, data = {}) => {
    try {
      const response = await crmApiClient.patch(`/pretreatment/processes/${id}/complete-all-tanks`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 10. POST /api/pretreatment/processes/:id/qc
   * Submit Pretreatment QC Result (Gatekeeper to Heating)
   */
  submitQC: async (id, data) => {
    try {
      const response = await crmApiClient.post(`/pretreatment/processes/${id}/qc`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 11. PATCH /api/pretreatment/qc/:qcId/reroute
   * Reroute rejected or rework material
   */
  rerouteQC: async (qcId, data) => {
    try {
      const response = await crmApiClient.patch(`/pretreatment/qc/${qcId}/reroute`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 12. GET /api/pretreatment/qc/:qcId/history
   * Get QC audit and approval history
   */
  getQCHistory: async (qcId) => {
    try {
      const response = await crmApiClient.get(`/pretreatment/qc/${qcId}/history`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 13. GET /api/pretreatment/rejections
   * Fetch all rejected and rework items from pretreatment QC
   */
  getRejections: async () => {
    try {
      const response = await crmApiClient.get('/pretreatment/rejections');
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 13b. DELETE /api/pretreatment/rejections/:id
   * Delete rejection/rework record and reset QC clearance
   */
  deleteRejection: async (id) => {
    try {
      const response = await crmApiClient.delete(`/pretreatment/rejections/${id}`);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 14. GET /api/pretreatment/export
   * Export Pretreatment Report (CSV or JSON)
   */
  exportPretreatment: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/pretreatment/export', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
};

export default pretreatmentApi;
