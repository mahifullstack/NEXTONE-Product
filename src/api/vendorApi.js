/**
 * NILTONE — Vendor Management API Client (Module 22)
 * Fully aligned with backend (/api/vendors) controller, service contract, and models:
 * - Vendor Master CRUD (auto VND-XXXXX, GSTIN/PAN validation, duplicate warning)
 * - Single-primary contact management (add, update, switch primary, deactivate)
 * - Legal & Compliance Documents (dynamic types, upload, metadata, soft-delete with reason)
 * - Procurement Passthrough Views (Price History, Delivery Performance, Pending Orders)
 * - Performance Rating Engine (rolling window, weights config, on-demand recalculation)
 * - Conditional Atomic Status (Block with reason & affected orders, Unblock)
 * - Vendor Performance Report & CSV/PDF Export
 */

import { crmApiClient } from './axios.js';

const API_PREFIX = '/vendors';

export const vendorApi = {
  // ==========================================
  // 1. BASE VENDOR CRUD & LOOKUP
  // ==========================================

  getVendors: async (params = {}) => {
    try {
      const res = await crmApiClient.get(API_PREFIX, { params });
      return {
        success: true,
        data: res.data?.data || [],
        pagination: res.data?.pagination || { page: 1, limit: 50, total: 0 },
      };
    } catch (err) {
      console.error('[VendorApi] getVendors error:', err);
      throw err;
    }
  },

  lookupVendors: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/lookup`, { params });
      return {
        success: true,
        data: res.data?.data || [],
      };
    } catch (err) {
      console.error('[VendorApi] lookupVendors error:', err);
      throw err;
    }
  },

  getVendor: async (id) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/${id}`);
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[VendorApi] getVendor error:', err);
      throw err;
    }
  },

  createVendor: async (payload) => {
    try {
      const res = await crmApiClient.post(API_PREFIX, payload);
      return {
        success: true,
        data: res.data?.data || null,
        warning: res.data?.warning || null,
        message: res.data?.message || 'Vendor created successfully',
      };
    } catch (err) {
      console.error('[VendorApi] createVendor error:', err);
      throw err;
    }
  },

  updateVendor: async (id, payload) => {
    try {
      const res = await crmApiClient.patch(`${API_PREFIX}/${id}`, payload);
      return {
        success: true,
        data: res.data?.data || null,
        message: res.data?.message || 'Vendor updated successfully',
      };
    } catch (err) {
      console.error('[VendorApi] updateVendor error:', err);
      throw err;
    }
  },

  blockVendor: async (id, reason) => {
    try {
      const res = await crmApiClient.patch(`${API_PREFIX}/${id}/block`, { reason });
      return {
        success: true,
        data: res.data?.data || null,
        affectedOrders: res.data?.affectedOrders || null,
        message: res.data?.message || 'Vendor blocked successfully',
      };
    } catch (err) {
      console.error('[VendorApi] blockVendor error:', err);
      throw err;
    }
  },

  unblockVendor: async (id) => {
    try {
      const res = await crmApiClient.patch(`${API_PREFIX}/${id}/unblock`);
      return {
        success: true,
        data: res.data?.data || null,
        message: res.data?.message || 'Vendor unblocked successfully',
      };
    } catch (err) {
      console.error('[VendorApi] unblockVendor error:', err);
      throw err;
    }
  },

  // ==========================================
  // 2. CONTACTS MANAGEMENT
  // ==========================================

  addContact: async (vendorId, contactData) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/${vendorId}/contacts`, contactData);
      return {
        success: true,
        data: res.data?.data || [],
        message: res.data?.message || 'Contact added',
      };
    } catch (err) {
      console.error('[VendorApi] addContact error:', err);
      throw err;
    }
  },

  updateContact: async (vendorId, contactId, contactData) => {
    try {
      const res = await crmApiClient.patch(`${API_PREFIX}/${vendorId}/contacts/${contactId}`, contactData);
      return {
        success: true,
        data: res.data?.data || [],
        message: res.data?.message || 'Contact updated',
      };
    } catch (err) {
      console.error('[VendorApi] updateContact error:', err);
      throw err;
    }
  },

  setPrimaryContact: async (vendorId, contactId) => {
    try {
      const res = await crmApiClient.patch(`${API_PREFIX}/${vendorId}/contacts/${contactId}/primary`);
      return {
        success: true,
        data: res.data?.data || [],
        message: res.data?.message || 'Primary contact updated',
      };
    } catch (err) {
      console.error('[VendorApi] setPrimaryContact error:', err);
      throw err;
    }
  },

  deactivateContact: async (vendorId, contactId) => {
    try {
      const res = await crmApiClient.delete(`${API_PREFIX}/${vendorId}/contacts/${contactId}`);
      return {
        success: true,
        data: res.data?.data || [],
        message: res.data?.message || 'Contact deactivated',
      };
    } catch (err) {
      console.error('[VendorApi] deactivateContact error:', err);
      throw err;
    }
  },

  // ==========================================
  // 3. DOCUMENTS & COMPLIANCE
  // ==========================================

  getDocumentTypes: async () => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/document-types`);
      return {
        success: true,
        data: res.data?.data || [],
      };
    } catch (err) {
      console.error('[VendorApi] getDocumentTypes error:', err);
      throw err;
    }
  },

  createDocumentType: async (payload) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/document-types`, payload);
      return {
        success: true,
        data: res.data?.data || null,
        message: res.data?.message || 'Document type created',
      };
    } catch (err) {
      console.error('[VendorApi] createDocumentType error:', err);
      throw err;
    }
  },

  getDocuments: async (vendorId, params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/${vendorId}/documents`, { params });
      return {
        success: true,
        data: res.data?.data || [],
      };
    } catch (err) {
      console.error('[VendorApi] getDocuments error:', err);
      throw err;
    }
  },

  uploadDocument: async (vendorId, formData) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/${vendorId}/documents`, formData);
      return {
        success: true,
        data: res.data?.data || null,
        message: res.data?.message || 'Document uploaded successfully',
      };
    } catch (err) {
      console.error('[VendorApi] uploadDocument error:', err);
      throw err;
    }
  },

  updateDocumentMetadata: async (vendorId, docId, payload) => {
    try {
      const res = await crmApiClient.patch(`${API_PREFIX}/${vendorId}/documents/${docId}`, payload);
      return {
        success: true,
        data: res.data?.data || null,
        message: res.data?.message || 'Document updated',
      };
    } catch (err) {
      console.error('[VendorApi] updateDocumentMetadata error:', err);
      throw err;
    }
  },

  removeDocument: async (vendorId, docId, reason) => {
    try {
      const res = await crmApiClient.delete(`${API_PREFIX}/${vendorId}/documents/${docId}`, {
        body: { reason },
      });
      return {
        success: true,
        data: res.data?.data || null,
        message: res.data?.message || 'Document removed',
      };
    } catch (err) {
      console.error('[VendorApi] removeDocument error:', err);
      throw err;
    }
  },

  // ==========================================
  // 4. PROCUREMENT PASSTHROUGH VIEWS
  // ==========================================

  getPriceHistory: async (vendorId, params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/${vendorId}/price-history`, { params });
      return {
        success: true,
        data: res.data?.data || [],
        summary: res.data?.summary || { lastRate: 0, minRate: 0, maxRate: 0, averageRate: 0, orderCount: 0, trend: 'FLAT' },
      };
    } catch (err) {
      console.error('[VendorApi] getPriceHistory error:', err);
      throw err;
    }
  },

  getDeliveryPerformance: async (vendorId, params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/${vendorId}/delivery-performance`, { params });
      return {
        success: true,
        data: res.data?.data || [],
        summary: res.data?.summary || { lineCount: 0, onTimePercent: 100, rejectionPercent: 0 },
      };
    } catch (err) {
      console.error('[VendorApi] getDeliveryPerformance error:', err);
      throw err;
    }
  },

  getPendingOrders: async (vendorId) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/${vendorId}/pending-orders`);
      return {
        success: true,
        data: res.data?.data || [],
        summary: res.data?.summary || { openPoCount: 0, pendingLineCount: 0, pendingValuePaise: 0 },
      };
    } catch (err) {
      console.error('[VendorApi] getPendingOrders error:', err);
      throw err;
    }
  },

  // ==========================================
  // 5. RATING ENGINE & CONFIG
  // ==========================================

  getRating: async (vendorId) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/${vendorId}/rating`);
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[VendorApi] getRating error:', err);
      throw err;
    }
  },

  recalculateRating: async (vendorId) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/${vendorId}/rating/recalculate`);
      return {
        success: true,
        data: res.data?.data || null,
        message: res.data?.message || 'Rating recalculated successfully',
      };
    } catch (err) {
      console.error('[VendorApi] recalculateRating error:', err);
      throw err;
    }
  },

  getRatingConfig: async () => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/rating-config`);
      return {
        success: true,
        data: res.data?.data || {},
      };
    } catch (err) {
      console.error('[VendorApi] getRatingConfig error:', err);
      throw err;
    }
  },

  updateRatingConfig: async (payload) => {
    try {
      const res = await crmApiClient.patch(`${API_PREFIX}/rating-config`, payload);
      return {
        success: true,
        data: res.data?.data || {},
        message: res.data?.message || 'Rating configuration updated',
      };
    } catch (err) {
      console.error('[VendorApi] updateRatingConfig error:', err);
      throw err;
    }
  },

  // ==========================================
  // 6. REPORTS & EXPORT
  // ==========================================

  getVendorReport: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/reports/vendors`, { params });
      return {
        success: true,
        data: res.data?.data || [],
      };
    } catch (err) {
      console.error('[VendorApi] getVendorReport error:', err);
      throw err;
    }
  },

  getExportUrl: (params = {}, format = 'csv') => {
    const qs = new URLSearchParams({ ...params, format }).toString();
    return `/api/vendors/export?${qs}`;
  },
};
