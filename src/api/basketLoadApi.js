import crmApiClient from './axios.js';

/**
 * Module 9: Basket / Trolley Management API Client
 * Connects frontend to all 10 backend endpoints under /api/basket-loads
 */
export const basketLoadApi = {
  /**
   * 1. GET /api/basket-loads/pending-plan-rows
   * List pending plan rows ready for Basket Loading (Strict 4-condition filter)
   * @param {Object} params - { page, limit }
   */
  getPendingPlanRows: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/basket-loads/pending-plan-rows', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 2. GET /api/basket-loads/search-plan-rows
   * Smart search for eligible plan rows by any token
   * @param {string} q - search token
   * @param {number} limit - max results
   */
  searchPlanRows: async (q = '', limit = 20) => {
    try {
      const response = await crmApiClient.get('/basket-loads/search-plan-rows', {
        params: { q, limit },
      });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 3. GET /api/basket-loads
   * Get all Basket / Trolley loads (paginated and filterable)
   * @param {Object} params - { status, planRowId, basketNo, date, page, limit }
   */
  getBasketLoads: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/basket-loads', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 4. POST /api/basket-loads
   * Create a new Basket / Trolley load (Zero manual Challan/Item entry)
   * @param {Object} data - { planRowId, trolleyBasketNumber, lineNo, toPlannedPcs, fillerName, date, startTime, remarks, mmMeasurement }
   */
  createBasketLoad: async (data) => {
    try {
      const response = await crmApiClient.post('/basket-loads', data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 4b. POST /api/basket-loads/auto-split
   * Auto-split Challan into multiple baskets by dynamic capacity limit
   * @param {Object} data - { challanId, maxCapacityPerBasket, items, lineNo, fillerName, date, startTime, remarks }
   */
  autoSplitChallanBaskets: async (data) => {
    try {
      const response = await crmApiClient.post('/basket-loads/auto-split', data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 5. GET /api/basket-loads/:id
   * Get Basket / Trolley load details by ID
   * @param {string} id - Basket Load MongoDB ID
   */
  getBasketLoadById: async (id) => {
    try {
      const response = await crmApiClient.get(`/basket-loads/${id}`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 6. PATCH /api/basket-loads/:id/progress
   * Update physical loading progress (toProcessedPcs & MM Measurement)
   * @param {string} id - Basket Load MongoDB ID
   * @param {Object} data - { toProcessedPcs, mmMeasurement, remarks }
   */
  updateProgress: async (id, data) => {
    try {
      const response = await crmApiClient.patch(`/basket-loads/${id}/progress`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 7. PATCH /api/basket-loads/:id/complete
   * Complete basket loading (Marks READY_FOR_PRETREATMENT)
   * @param {string} id - Basket Load MongoDB ID
   * @param {Object} data - { endTime }
   */
  completeBasket: async (id, data = {}) => {
    try {
      const response = await crmApiClient.patch(`/basket-loads/${id}/complete`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 8. PATCH /api/basket-loads/:id/cancel
   * Cancel basket load & release full reservation
   * @param {string} id - Basket Load MongoDB ID
   * @param {string} reason - Cancellation reason
   */
  cancelBasket: async (id, reason) => {
    try {
      const response = await crmApiClient.patch(`/basket-loads/${id}/cancel`, { reason });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 9. GET /api/basket-loads/:id/history
   * Get audit history trail for a basket load
   * @param {string} id - Basket Load MongoDB ID
   */
  getBasketHistory: async (id) => {
    try {
      const response = await crmApiClient.get(`/basket-loads/${id}/history`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 10. GET /api/basket-loads/export
   * Export Basket / Trolley loads (CSV or JSON)
   * @param {Object} params - { status, planRowId, date, format }
   */
  exportBasketLoads: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/basket-loads/export', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 11. DELETE /api/basket-loads/:id
   * Delete Basket / Trolley load by ID
   * @param {string} id - Basket Load MongoDB ID
   */
  deleteBasketLoad: async (id) => {
    try {
      const response = await crmApiClient.delete(`/basket-loads/${id}`);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 12. DELETE /api/basket-loads/plan-row/:planRowId
   * Delete / remove a pending plan row from queue
   */
  deletePendingPlanRow: async (planRowId) => {
    try {
      const response = await crmApiClient.delete(`/basket-loads/plan-row/${planRowId}`);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
};


export default basketLoadApi;
