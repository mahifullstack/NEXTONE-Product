import crmApiClient from './axios.js';

/**
 * Module 23: Packing Management API Client
 * Connects frontend to all backend endpoints under /api/packing
 */
export const packingApi = {
  /**
   * 1. GET /api/packing/types
   * Get active packing types master list
   */
  getActivePackingTypes: async () => {
    try {
      const response = await crmApiClient.get('/packing/types');
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 2. GET /api/packing/batches/pending
   * Get pending batches / QC ready queue
   */
  getPendingBatches: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/packing/batches/pending', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 3. POST /api/packing/batches
   * Create a Packing Batch from approved Production QC
   */
  createPackingBatch: async (data) => {
    try {
      const response = await crmApiClient.post('/packing/batches', data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 4. GET /api/packing/batches/:id
   * Get packing batch details with derived fields and live chain
   */
  getPackingBatchById: async (id) => {
    try {
      const response = await crmApiClient.get(`/packing/batches/${id}`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 5. POST /api/packing/bundles
   * Create a Packing Bundle with atomic reservation
   */
  createPackingBundle: async (data) => {
    try {
      const response = await crmApiClient.post('/packing/bundles', data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 5B. POST /api/packing/bundles/auto-generate
   * Auto-generate full bundles + odd bundle
   */
  autoGenerateBundles: async (data) => {
    try {
      const response = await crmApiClient.post('/packing/bundles/auto-generate', data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 6. GET /api/packing/bundles
   * List packing bundles with filters & pagination
   */
  listBundles: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/packing/bundles', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 7. GET /api/packing/bundles/search
   * Smart token search across packing bundles
   */
  searchBundles: async (q = '') => {
    try {
      const response = await crmApiClient.get('/packing/bundles/search', { params: { q } });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 8. GET /api/packing/export
   * Export packing bundles to CSV
   */
  exportBundles: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/packing/export', {
        params,
        responseType: 'blob',
      });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 9. GET /api/packing/bundles/:id
   * Get packing bundle by ID with live chain
   */
  getBundleById: async (id) => {
    try {
      const response = await crmApiClient.get(`/packing/bundles/${id}`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 10. GET /api/packing/bundles/:id/history
   * Get append-only audit trail for packing bundle
   */
  getBundleHistory: async (id) => {
    try {
      const response = await crmApiClient.get(`/packing/bundles/${id}/history`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 11. PATCH /api/packing/bundles/:id/progress
   * Update bundle fill progress (incremental packing)
   */
  updateBundleProgress: async (id, data) => {
    try {
      const response = await crmApiClient.patch(`/packing/bundles/${id}/progress`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 12. PATCH /api/packing/bundles/:id/complete
   * Mark bundle as PACKED and release unused reservation
   */
  completeBundle: async (id, data = {}) => {
    try {
      const response = await crmApiClient.patch(`/packing/bundles/${id}/complete`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 13. PATCH /api/packing/bundles/:id/cancel
   * Cancel bundle and release full reservation
   */
  cancelBundle: async (id, data = {}) => {
    try {
      const response = await crmApiClient.patch(`/packing/bundles/${id}/cancel`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 14. PATCH /api/packing/bundles/:id/inspect
   * Inspect bundle (PASS / FAIL) and trigger Module 24 Sticker/QR
   */
  inspectBundle: async (id, data) => {
    try {
      const response = await crmApiClient.patch(`/packing/bundles/${id}/inspect`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 15. DELETE /api/packing/bundles/:id
   * Delete packing bundle and restore allocated pcs
   */
  deleteBundle: async (id) => {
    try {
      const response = await crmApiClient.delete(`/packing/bundles/${id}`);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 16. DELETE /api/packing/batches/:id
   * Delete packing batch and cascade delete child bundles
   */
  deletePackingBatch: async (id) => {
    try {
      const response = await crmApiClient.delete(`/packing/batches/${id}`);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
};

export default packingApi;
