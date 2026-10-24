/**
 * NILTONE — Packing Material Inventory API Client
 * Fully aligned with backend (/api/packing-material-inventory) controller and models:
 * - Material Categories (CRUD)
 * - Packing Material Master (CRUD, lookup, live stock aggregates, deactivation)
 * - Stock Receipts & Batches (Idempotency-Key, opening balance, single row vs batch rows)
 * - Consumption Engine (FIFO allocations, PENDING_STOCK shortfalls, retry)
 * - Stock Adjustments (IN / OUT conditional on available stock, reason logging)
 * - Alerts & Dashboard Summary
 * - Stock Movement Ledger & Inventory Reports with CSV export
 */

import { crmApiClient } from './axios.js';

const API_PREFIX = '/packing-material-inventory';

export const packingMaterialApi = {
  // ==========================================
  // 1. DASHBOARD & ALERTS
  // ==========================================

  getSummary: async () => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/summary`);
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[PackingMaterialApi] getSummary error:', err);
      throw err;
    }
  },

  getAlerts: async () => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/alerts`);
      return {
        success: true,
        data: res.data?.data || { lowStockMaterials: [], pendingShortfalls: [] },
      };
    } catch (err) {
      console.error('[PackingMaterialApi] getAlerts error:', err);
      throw err;
    }
  },

  // ==========================================
  // 2. CATEGORIES
  // ==========================================

  getCategories: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/categories`, { params });
      return {
        success: true,
        data: res.data?.data || [],
      };
    } catch (err) {
      console.error('[PackingMaterialApi] getCategories error:', err);
      throw err;
    }
  },

  createCategory: async (payload) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/categories`, payload);
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[PackingMaterialApi] createCategory error:', err);
      throw err;
    }
  },

  updateCategory: async (id, payload) => {
    try {
      const res = await crmApiClient.patch(`${API_PREFIX}/categories/${id}`, payload);
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[PackingMaterialApi] updateCategory error:', err);
      throw err;
    }
  },

  // ==========================================
  // 3. PACKING MATERIAL MASTER
  // ==========================================

  getMaterials: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/materials`, { params });
      return {
        success: true,
        items: res.data?.items || [],
        total: res.data?.total || 0,
        page: res.data?.page || 1,
        limit: res.data?.limit || 50,
        totalPages: res.data?.totalPages || 1,
      };
    } catch (err) {
      console.error('[PackingMaterialApi] getMaterials error:', err);
      throw err;
    }
  },

  lookupMaterials: async (search = '') => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/materials/lookup`, {
        params: { q: search },
      });
      return {
        success: true,
        data: res.data?.data || [],
      };
    } catch (err) {
      console.error('[PackingMaterialApi] lookupMaterials error:', err);
      return { success: true, data: [] };
    }
  },

  getMaterialById: async (id) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/materials/${id}`);
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[PackingMaterialApi] getMaterialById error:', err);
      throw err;
    }
  },

  createMaterial: async (payload) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/materials`, payload);
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[PackingMaterialApi] createMaterial error:', err);
      throw err;
    }
  },

  updateMaterial: async (id, payload) => {
    try {
      const res = await crmApiClient.patch(`${API_PREFIX}/materials/${id}`, payload);
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[PackingMaterialApi] updateMaterial error:', err);
      throw err;
    }
  },

  deactivateMaterial: async (id) => {
    try {
      const res = await crmApiClient.patch(`${API_PREFIX}/materials/${id}/deactivate`);
      return {
        success: true,
        data: res.data || null,
      };
    } catch (err) {
      console.error('[PackingMaterialApi] deactivateMaterial error:', err);
      throw err;
    }
  },

  // ==========================================
  // 4. STOCK-IN & RECEIPTS
  // ==========================================

  receiveStock: async (payload, idempotencyKey = null) => {
    try {
      const headers = {};
      if (idempotencyKey) {
        headers['Idempotency-Key'] = idempotencyKey;
      }
      const res = await crmApiClient.post(`${API_PREFIX}/receipts`, payload, { headers });
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[PackingMaterialApi] receiveStock error:', err);
      throw err;
    }
  },

  getStock: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/stock`, { params });
      return {
        success: true,
        data: res.data?.data || [],
      };
    } catch (err) {
      console.error('[PackingMaterialApi] getStock error:', err);
      throw err;
    }
  },

  // ==========================================
  // 5. MOVEMENTS
  // ==========================================

  getMovements: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/movements`, { params });
      return {
        success: true,
        items: res.data?.items || [],
        total: res.data?.total || 0,
        page: res.data?.page || 1,
        limit: res.data?.limit || 50,
      };
    } catch (err) {
      console.error('[PackingMaterialApi] getMovements error:', err);
      throw err;
    }
  },

  // ==========================================
  // 6. CONSUMPTION
  // ==========================================

  recordConsumption: async (payload) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/consumptions`, payload);
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[PackingMaterialApi] recordConsumption error:', err);
      throw err;
    }
  },

  getConsumptions: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/consumptions`, { params });
      return {
        success: true,
        items: res.data?.items || [],
        total: res.data?.total || 0,
      };
    } catch (err) {
      console.error('[PackingMaterialApi] getConsumptions error:', err);
      throw err;
    }
  },

  retryShortfallConsumption: async (consumptionId) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/consumptions/${consumptionId}/retry`);
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[PackingMaterialApi] retryShortfallConsumption error:', err);
      throw err;
    }
  },

  // ==========================================
  // 7. ADJUSTMENTS
  // ==========================================

  createAdjustment: async (payload) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/adjustments`, payload);
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[PackingMaterialApi] createAdjustment error:', err);
      throw err;
    }
  },

  getAdjustments: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/adjustments`, { params });
      return {
        success: true,
        items: res.data?.items || [],
        total: res.data?.total || 0,
      };
    } catch (err) {
      console.error('[PackingMaterialApi] getAdjustments error:', err);
      throw err;
    }
  },

  // ==========================================
  // 8. REPORTS & EXPORT
  // ==========================================

  getInventoryReport: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/reports/inventory`, { params });
      return {
        success: true,
        data: res.data?.data || [],
      };
    } catch (err) {
      console.error('[PackingMaterialApi] getInventoryReport error:', err);
      throw err;
    }
  },

  exportReportCsv: (reportData = [], filename = 'packing_material_inventory_report.csv') => {
    if (!reportData || reportData.length === 0) return;
    const headers = [
      'Material Code',
      'Material Name',
      'Category',
      'Main UoM',
      'Subdivision UoM',
      'Conversion Ratio',
      'Opening Stock',
      'Received Qty',
      'Consumed Qty',
      'Adjusted Qty',
      'Closing Stock (Main)',
      'Closing Stock (Subdivision)',
      'Stock Status',
    ];

    const rows = reportData.map((r) => [
      `"${r.materialCode || ''}"`,
      `"${r.materialName || ''}"`,
      `"${r.categoryName || ''}"`,
      `"${r.uom || ''}"`,
      `"${r.subdivisionUom || '—'}"`,
      r.subdivisionUom && r.conversionQuantity ? `"1 ${r.uom} = ${r.conversionQuantity} ${r.subdivisionUom}"` : '"—"',
      r.openingStock ?? 0,
      r.receivedQty ?? 0,
      r.consumedQty ?? 0,
      r.adjustedQty ?? 0,
      r.closingStock ?? 0,
      r.closingSubdivisionStock !== null && r.closingSubdivisionStock !== undefined ? `${r.closingSubdivisionStock} ${r.subdivisionUom || ''}` : '"—"',
      `"${r.stockStatus || 'OK'}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },
};
