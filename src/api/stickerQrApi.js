import crmApiClient from './axios.js';

/**
 * Module 24: Sticker / QR Code Management API Client
 * Connects frontend to all backend endpoints under /api/sticker-qr
 */
export const stickerQrApi = {
  /**
   * 1. POST /api/sticker-qr
   * Generate a Sticker / QR Code for an Inspected Bundle (Idempotent)
   */
  createStickerQR: async (data) => {
    try {
      const response = await crmApiClient.post('/sticker-qr', data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 2. GET /api/sticker-qr
   * List Sticker / QR records with filters & pagination
   */
  getStickers: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/sticker-qr', { params });
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 3. GET /api/sticker-qr/search
   * Smart search for Stickers / QR Codes
   */
  searchStickers: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/sticker-qr/search', { params });
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 4. GET /api/sticker-qr/export
   * Export Sticker / QR records to CSV
   */
  exportStickers: async (params = {}) => {
    try {
      const response = await crmApiClient.get('/sticker-qr/export', {
        params,
        responseType: 'blob',
      });
      return response.data;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 5. GET /api/sticker-qr/config
   * Get system lookup configuration (access mode)
   */
  getConfig: async () => {
    try {
      const response = await crmApiClient.get('/sticker-qr/config');
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 6. PATCH /api/sticker-qr/config
   * Update lookup access mode (Elevated Supervisor / Admin)
   */
  updateConfig: async (data) => {
    try {
      const response = await crmApiClient.patch('/sticker-qr/config', data);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 7. GET /api/sticker-qr/lookup/:qrCodeValue
   * Resolve Full Live Traceability via QR Code Value
   */
  lookupByQRCode: async (qrCodeValue) => {
    const PUBLIC_QR_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjZhOWU1ZDdhZjhiYzNiODRmNDJiMDViMCIsImlhdCI6MTc5MTg5NDM0MiwiZXhwIjoyMTA3NDcwMzQyfQ.HrBS9NmQoxXWcgWlRNrCoRntxmluPBvTu6I6UD0V3Co';
    try {
      const response = await crmApiClient.get(`/sticker-qr/lookup/${encodeURIComponent(qrCodeValue)}`, {
        headers: { Authorization: `Bearer ${PUBLIC_QR_TOKEN}` }
      });
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 8. GET /api/sticker-qr/:id
   * Get Sticker / QR record by ID
   */
  getStickerById: async (id) => {
    try {
      const response = await crmApiClient.get(`/sticker-qr/${id}`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 9. GET /api/sticker-qr/:id/render
   * Render Printable Sticker Template with QR Code Data URL
   */
  renderSticker: async (id) => {
    try {
      const response = await crmApiClient.get(`/sticker-qr/${id}/render`);
      return response.data?.data || response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 10. PATCH /api/sticker-qr/:id/mark-printed
   * Confirm Physical Sticker Print
   */
  markPrinted: async (id, data = {}) => {
    try {
      const response = await crmApiClient.patch(`/sticker-qr/${id}/mark-printed`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 11. PATCH /api/sticker-qr/:id/reprint
   * Reprint Existing Sticker (Duplicate Copy)
   */
  reprintSticker: async (id, data) => {
    try {
      const response = await crmApiClient.patch(`/sticker-qr/${id}/reprint`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },

  /**
   * 12. PATCH /api/sticker-qr/:id/regenerate
   * Regenerate Print Snapshot for Data Correction (Supervisor Only)
   */
  regenerateSticker: async (id, data) => {
    try {
      const response = await crmApiClient.patch(`/sticker-qr/${id}/regenerate`, data);
      return response.data || response;
    } catch (err) {
      throw err.response?.data || err;
    }
  },
};

export default stickerQrApi;
