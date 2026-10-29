/**
 * NEXTON — General Inventory Management API Client
 * Fully aligned with backend (/api/general-inventory) controller and models:
 * - Locations Master (CRUD, deactivation)
 * - Items Master (Consumables, Raw Materials, lookup, CRUD, deactivation)
 * - Stock Receipts & Batches (Idempotency-Key, location-specific stock rows)
 * - Reservations & Allocations (Create, Release, Close with variance)
 * - Consumptions (Linked to reservation or direct issue)
 * - Stock Adjustments (IN / OUT, damage, loss, count correction)
 * - Stock Transfers (Inter-location transfer with atomic ledger update)
 * - Unified Live Stock & Actual vs Expected views
 * - Batch / Lot Traceability
 * - Alerts & Inventory Ledger Reports with CSV export
 */

import { crmApiClient } from './axios.js';

const API_PREFIX = '/general-inventory';

export const generalInventoryApi = {
  // ==========================================
  // 1. DASHBOARD & ALERTS
  // ==========================================

  getLiveStockSummary: async () => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/live-stock/summary`);
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] getLiveStockSummary error:', err);
      throw err;
    }
  },

  getAlerts: async () => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/alerts`);
      return {
        success: true,
        total: res.data?.total || 0,
        data: res.data?.data || [],
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] getAlerts error:', err);
      throw err;
    }
  },

  // ==========================================
  // 2. LOCATIONS MASTER
  // ==========================================

  getLocations: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/locations`, { params });
      return {
        success: true,
        data: res.data?.data || [],
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] getLocations error:', err);
      throw err;
    }
  },

  createLocation: async (payload) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/locations`, payload);
      return {
        success: true,
        message: res.data?.message || 'Stock location created',
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] createLocation error:', err);
      throw err;
    }
  },

  updateLocation: async (id, payload) => {
    try {
      const res = await crmApiClient.patch(`${API_PREFIX}/locations/${id}`, payload);
      return {
        success: true,
        message: res.data?.message || 'Stock location updated',
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] updateLocation error:', err);
      throw err;
    }
  },

  deactivateLocation: async (id) => {
    try {
      const res = await crmApiClient.patch(`${API_PREFIX}/locations/${id}/deactivate`);
      return {
        success: true,
        message: res.data?.message || 'Stock location deactivated',
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] deactivateLocation error:', err);
      throw err;
    }
  },

  // ==========================================
  // 3. ITEMS MASTER
  // ==========================================

  getItems: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/items`, { params });
      return {
        success: true,
        data: res.data?.data || [],
        pagination: res.data?.pagination || { total: 0, page: 1, limit: 50, totalPages: 1 },
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] getItems error:', err);
      throw err;
    }
  },

  lookupItems: async (q = '') => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/items/lookup`, { params: { q } });
      return {
        success: true,
        data: res.data?.data || [],
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] lookupItems error:', err);
      throw err;
    }
  },

  getItemById: async (id) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/items/${id}`);
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] getItemById error:', err);
      throw err;
    }
  },

  createItem: async (payload) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/items`, payload);
      return {
        success: true,
        message: res.data?.message || 'Item created',
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] createItem error:', err);
      throw err;
    }
  },

  updateItem: async (id, payload) => {
    try {
      const res = await crmApiClient.patch(`${API_PREFIX}/items/${id}`, payload);
      return {
        success: true,
        message: res.data?.message || 'Item updated',
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] updateItem error:', err);
      throw err;
    }
  },

  deactivateItem: async (id) => {
    try {
      const res = await crmApiClient.patch(`${API_PREFIX}/items/${id}/deactivate`);
      return {
        success: true,
        message: res.data?.message || 'Item deactivated',
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] deactivateItem error:', err);
      throw err;
    }
  },

  // ==========================================
  // 4. STOCK-IN & RECEIPTS
  // ==========================================

  receiveStock: async (payload) => {
    try {
      const headers = {};
      if (payload.idempotencyKey) {
        headers['Idempotency-Key'] = payload.idempotencyKey;
      }
      const res = await crmApiClient.post(`${API_PREFIX}/receipts`, payload, { headers });
      return {
        success: true,
        message: res.data?.message || 'Stock received successfully',
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] receiveStock error:', err);
      throw err;
    }
  },

  getStock: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/stock`, { params });
      return {
        success: true,
        data: res.data?.data || [],
        pagination: res.data?.pagination || { total: 0, page: 1, limit: 50 },
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] getStock error:', err);
      throw err;
    }
  },

  getMovements: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/movements`, { params });
      return {
        success: true,
        data: res.data?.data || [],
        pagination: res.data?.pagination || { total: 0, page: 1, limit: 50 },
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] getMovements error:', err);
      throw err;
    }
  },

  // ==========================================
  // 5. RESERVATIONS & ALLOCATIONS
  // ==========================================

  getReservations: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/reservations`, { params });
      return {
        success: true,
        data: res.data?.data || [],
        pagination: res.data?.pagination || { total: 0, page: 1, limit: 50 },
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] getReservations error:', err);
      throw err;
    }
  },

  createReservation: async (payload) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/reservations`, payload);
      return {
        success: true,
        message: res.data?.message || 'Reservation created successfully',
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] createReservation error:', err);
      throw err;
    }
  },

  releaseReservation: async (id, payload = {}) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/reservations/${id}/release`, payload);
      return {
        success: true,
        message: res.data?.message || 'Reserved stock released',
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] releaseReservation error:', err);
      throw err;
    }
  },

  closeReservation: async (id) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/reservations/${id}/close`);
      return {
        success: true,
        message: res.data?.message || 'Reservation closed with variance computed',
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] closeReservation error:', err);
      throw err;
    }
  },

  // ==========================================
  // 6. CONSUMPTIONS
  // ==========================================

  getConsumptions: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/consumptions`, { params });
      return {
        success: true,
        data: res.data?.data || [],
        pagination: res.data?.pagination || { total: 0, page: 1, limit: 50 },
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] getConsumptions error:', err);
      throw err;
    }
  },

  recordConsumption: async (payload) => {
    try {
      const headers = {};
      if (payload.idempotencyKey) {
        headers['Idempotency-Key'] = payload.idempotencyKey;
      }
      const res = await crmApiClient.post(`${API_PREFIX}/consumptions`, payload, { headers });
      return {
        success: true,
        message: res.data?.message || 'Material consumption recorded',
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] recordConsumption error:', err);
      throw err;
    }
  },

  // ==========================================
  // 7. ADJUSTMENTS & TRANSFERS
  // ==========================================

  getAdjustments: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/adjustments`, { params });
      return {
        success: true,
        data: res.data?.data || [],
        pagination: res.data?.pagination || { total: 0, page: 1, limit: 50 },
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] getAdjustments error:', err);
      throw err;
    }
  },

  recordAdjustment: async (payload) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/adjustments`, payload);
      return {
        success: true,
        message: res.data?.message || 'Stock adjustment recorded',
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] recordAdjustment error:', err);
      throw err;
    }
  },

  getTransfers: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/transfers`, { params });
      return {
        success: true,
        data: res.data?.data || [],
        pagination: res.data?.pagination || { total: 0, page: 1, limit: 50 },
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] getTransfers error:', err);
      throw err;
    }
  },

  recordTransfer: async (payload) => {
    try {
      const headers = {};
      if (payload.idempotencyKey) {
        headers['Idempotency-Key'] = payload.idempotencyKey;
      }
      const res = await crmApiClient.post(`${API_PREFIX}/transfers`, payload, { headers });
      return {
        success: true,
        message: res.data?.message || 'Stock transfer completed',
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] recordTransfer error:', err);
      throw err;
    }
  },

  // ==========================================
  // 8. UNIFIED VIEWS & REPORTS
  // ==========================================

  getLiveStock: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/live-stock`, { params });
      return {
        success: true,
        total: res.data?.total || 0,
        data: res.data?.data || [],
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] getLiveStock error:', err);
      throw err;
    }
  },

  getConsumptionView: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/consumption-view`, { params });
      return {
        success: true,
        total: res.data?.total || 0,
        data: res.data?.data || [],
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] getConsumptionView error:', err);
      throw err;
    }
  },

  getActualVsExpected: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/actual-vs-expected`, { params });
      return {
        success: true,
        total: res.data?.total || 0,
        data: res.data?.data || [],
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] getActualVsExpected error:', err);
      throw err;
    }
  },

  getInventoryReport: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/reports/inventory`, { params });
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] getInventoryReport error:', err);
      throw err;
    }
  },

  exportReport: async (params = {}) => {
    try {
      const token = (localStorage.getItem('nexton_token') || localStorage.getItem('niltone_token')) || localStorage.getItem('token') || '';
      const qs = new URLSearchParams(params).toString();
      const url = `/api${API_PREFIX}/export${qs ? `?${qs}` : ''}`;
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        throw new Error(`Export failed with HTTP ${res.status}`);
      }

      const blob = await res.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `general-inventory-report-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(downloadUrl);
      return { success: true };
    } catch (err) {
      console.error('[GeneralInventoryApi] exportReport error:', err);
      throw err;
    }
  },

  // ==========================================
  // 9. TRACEABILITY
  // ==========================================

  searchBatchLot: async (q) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/search/batch-lot`, { params: { q } });
      return {
        success: true,
        total: res.data?.total || 0,
        data: res.data?.data || [],
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] searchBatchLot error:', err);
      throw err;
    }
  },

  getTraceByItem: async (itemId) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/trace/item/${itemId}`);
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] getTraceByItem error:', err);
      throw err;
    }
  },

  getTraceByStock: async (stockId) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/trace/stock/${stockId}`);
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] getTraceByStock error:', err);
      throw err;
    }
  },

  getTraceByChallan: async (challanId) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/trace/challan/${challanId}`);
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] getTraceByChallan error:', err);
      throw err;
    }
  },

  // ==========================================
  // 10. DEPARTMENT ISSUE ENTRY & STOCK SUMMARY
  // ==========================================

  createIssue: async (payload) => {
    try {
      const headers = {};
      if (payload.idempotencyKey) {
        headers['Idempotency-Key'] = payload.idempotencyKey;
      }
      const res = await crmApiClient.post(`${API_PREFIX}/issues`, payload, { headers });
      return {
        success: true,
        message: res.data?.message || 'Department issue recorded successfully',
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] createIssue error:', err);
      throw err;
    }
  },

  getIssues: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/issues`, { params });
      return {
        success: true,
        data: res.data?.data || [],
        pagination: res.data?.pagination || { total: 0, page: 1, limit: 50 },
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] getIssues error:', err);
      throw err;
    }
  },

  getStockSummary: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/stock-summary`, { params });
      return {
        success: true,
        total: res.data?.totalRecords || 0,
        data: res.data?.data || [],
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] getStockSummary error:', err);
      throw err;
    }
  },

  getDepartments: async () => {
    try {
      const res = await crmApiClient.get('/departments');
      return {
        success: true,
        data: res.data?.data || [],
      };
    } catch (err) {
      console.error('[GeneralInventoryApi] getDepartments error:', err);
      return { success: false, data: [] };
    }
  },
};
