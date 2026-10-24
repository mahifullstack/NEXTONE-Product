import crmApiClient from './axios.js';

/**
 * Module 25: Dispatch / Material Loading API Client
 * Connects frontend to all 12 backend endpoints under /api/dispatch
 */
export const dispatchApi = {
  /**
   * 1. GET /api/dispatch/available-bundles
   * Get available packed bundles (Live Aggregate View ready for loading)
   * @param {Object} params - { search, customerId, challanNo }
   */
  getAvailableBundles: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/dispatch/available-bundles', { params });
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 2. POST /api/dispatch/loads
   * Create a new Dispatch Load trip in PENDING state
   * @param {Object} data - { vehicleDetails, driverDetails, transportDetails, deliveryChallanNumber, remarks, date }
   */
  createLoad: async (data) => {
    try {
      const response = await crmApiClient.post('/dispatch/loads', data);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 3. GET /api/dispatch/loads
   * List Dispatch Loads with Filters & Pagination
   * @param {Object} params - { page, limit, loadingStatus, search, from, to }
   */
  getLoads: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/dispatch/loads', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 4. GET /api/dispatch/loads/:id
   * Get Dispatch Load details by ID with populated items and live bundle chain
   * @param {string} id - Load ID
   */
  getLoadById: async (id) => {
    try {
      if (!id) return null;
      const response = await crmApiClient.get(`/dispatch/loads/${id}`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 5. POST /api/dispatch/loads/:loadId/items
   * Add Item Line to Load with Atomic Bundle Claiming
   * @param {string} loadId
   * @param {Object} data - { challanId, challanNo, item, bundleIds }
   */
  addItemToLoad: async (loadId, data) => {
    try {
      const response = await crmApiClient.post(`/dispatch/loads/${loadId}/items`, data);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 6. PATCH /api/dispatch/loads/:loadId/items/:itemId
   * Update Claimed Bundles on Item Line (add or remove bundle IDs)
   * @param {string} loadId
   * @param {string} itemId
   * @param {Object} data - { addBundleIds, removeBundleIds }
   */
  updateItemBundles: async (loadId, itemId, data) => {
    try {
      const response = await crmApiClient.patch(`/dispatch/loads/${loadId}/items/${itemId}`, data);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 7. DELETE /api/dispatch/loads/:loadId/items/:itemId
   * Remove Item Line from Load and release claimed bundles atomically
   * @param {string} loadId
   * @param {string} itemId
   */
  removeItemFromLoad: async (loadId, itemId) => {
    try {
      const response = await crmApiClient.delete(`/dispatch/loads/${loadId}/items/${itemId}`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 8. PATCH /api/dispatch/loads/:loadId/complete-loading
   * Finalize loading (transitions status to LOADED)
   * @param {string} loadId
   * @param {Object} data - { remarks }
   */
  completeLoading: async (loadId, data = {}) => {
    try {
      const response = await crmApiClient.patch(`/dispatch/loads/${loadId}/complete-loading`, data);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 9. PATCH /api/dispatch/loads/:loadId/dispatch
   * Physical Vehicle Dispatch (transitions status to DISPATCHED & updates bundle dispatch status)
   * @param {string} loadId
   */
  dispatchLoad: async (loadId) => {
    try {
      const response = await crmApiClient.patch(`/dispatch/loads/${loadId}/dispatch`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 10. PATCH /api/dispatch/loads/:loadId/cancel
   * Cancel Dispatch Load and release all claimed bundles back to available inventory
   * @param {string} loadId
   * @param {string} reason
   */
  cancelLoad: async (loadId, reason = '') => {
    try {
      const response = await crmApiClient.patch(`/dispatch/loads/${loadId}/cancel`, { reason });
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 10b. DELETE /api/dispatch/loads/:loadId
   * Delete Dispatch Load and release claimed bundles
   * @param {string} loadId
   */
  deleteLoad: async (loadId) => {
    try {
      const response = await crmApiClient.delete(`/dispatch/loads/${loadId}`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 11. GET /api/dispatch/loads/:loadId/history
   * Get complete dispatch history and audit log for a Load trip
   * @param {string} loadId
   */
  getLoadHistory: async (loadId) => {
    try {
      const response = await crmApiClient.get(`/dispatch/loads/${loadId}/history`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 12. GET /api/dispatch/export
   * Export Dispatch Records to CSV
   * @param {Object} params - { from, to, loadingStatus }
   */
  exportDispatchData: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/dispatch/export', {
        params,
        responseType: 'blob'
      });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 13. GET /api/dispatch/tracking-rows
   * Get 15-Column Live Tracking Rows matching the Excel Sheet
   * @param {Object} params - { loadingStatus, search, date }
   */
  getDispatchTrackingRows: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/dispatch/tracking-rows', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 14. PATCH /api/dispatch/items/:itemId/send-to-billing
   * Trigger "Send to Billing" for a single dispatch item line
   * @param {string} itemId
   */
  sendItemToBilling: async (itemId) => {
    try {
      const response = await crmApiClient.patch(`/dispatch/items/${itemId}/send-to-billing`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 15. PATCH /api/dispatch/loads/:loadId/send-to-billing
   * Trigger "Send to Billing" for all item lines of a trip
   * @param {string} loadId
   */
  sendLoadToBilling: async (loadId) => {
    try {
      const response = await crmApiClient.patch(`/dispatch/loads/${loadId}/send-to-billing`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  }
};

export default dispatchApi;
