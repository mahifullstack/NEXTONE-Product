import crmApiClient from './axios.js';

/**
 * Module 8: Lot Planning & Lot Creation API Client
 * Connects frontend to all 9 backend endpoints under /api/lots
 */
export const lotApi = {
  /**
   * 1. GET /api/lots/claimable-rows
   * Get approved plan rows eligible to be claimed into a Lot
   * @param {Object} params - { targetColour, customerId, page, limit }
   */
  getClaimableRows: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/lots/claimable-rows', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 2. POST /api/lots
   * Create a new Lot with atomic per-row claim
   * @param {Object} data - { targetColour, planRowIds, expectedCompletionDate, remarks }
   */
  createLot: async (data) => {
    try {
      const response = await crmApiClient.post('/lots', data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 3. GET /api/lots
   * List Lots with live status and stage resolution
   * @param {Object} params - { status, targetColour, customerId, from, to, search, page, limit }
   */
  getLots: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/lots', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 4. GET /api/lots/:id
   * Get full Lot details by ID with computed stages and member rows
   * @param {string} id - Lot MongoDB ID
   */
  getLotById: async (id) => {
    try {
      const response = await crmApiClient.get(`/lots/${id}`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 5. PATCH /api/lots/:id/add-rows
   * Atomically add more approved plan rows to an existing Lot
   * @param {string} id - Lot MongoDB ID
   * @param {Array<string>} planRowIds - Array of plan row ObjectIds
   */
  addRowsToLot: async (id, planRowIds = []) => {
    try {
      const response = await crmApiClient.patch(`/lots/${id}/add-rows`, { planRowIds });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 6. PATCH /api/lots/:id/release-row
   * Release a plan row from a Lot before production begins
   * @param {string} id - Lot MongoDB ID
   * @param {string} planRowId - Plan row ObjectId
   */
  releaseRowFromLot: async (id, planRowId) => {
    try {
      const response = await crmApiClient.patch(`/lots/${id}/release-row`, { planRowId });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 7. PATCH /api/lots/:id/cancel
   * Cancel a Lot and release all member rows
   * @param {string} id - Lot MongoDB ID
   * @param {string} reason - Cancellation reason
   */
  cancelLot: async (id, reason) => {
    try {
      const response = await crmApiClient.patch(`/lots/${id}/cancel`, { reason });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 8. GET /api/lots/dashboard-summary
   * Get dashboard summary aggregate counts by status
   */
  getDashboardSummary: async () => {
    try {
      const response = await crmApiClient.get('/lots/dashboard-summary');
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 9. GET /api/lots/export
   * Export Lot Report as CSV or JSON
   * @param {Object} params - { status, targetColour, customerId, from, to, format }
   */
  exportLots: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/lots/export', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 10. DELETE /api/lots/:id
   * Delete a Lot and release member plan rows
   * @param {string} id - Lot MongoDB ID
   */
  deleteLot: async (id) => {
    try {
      const response = await crmApiClient.delete(`/lots/${id}`);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  }
};

export default lotApi;
