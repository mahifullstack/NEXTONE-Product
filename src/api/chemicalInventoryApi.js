/**
 * NILTONE — Chemical Inventory Management API Client
 * Fully aligned with backend (/api/chemical-inventory) controller and models:
 * - Chemical Master (CRUD, lookup, live stock aggregates, deactivation)
 * - Stock Receipts & Batches (Idempotency-Key, FEFO lots, live counters)
 * - Consumption Engine (FEFO allocations, expected vs actual, PENDING_STOCK shortfalls, retry)
 * - Stock Adjustments (IN / OUT conditional on available stock, reason logging)
 * - Expiry Management & Alerts (Daily job, 30/15/7 day thresholds)
 * - Stock Movement & Variance Reports with CSV export
 */

import { crmApiClient } from './axios.js';

const API_PREFIX = '/chemical-inventory';

export const chemicalInventoryApi = {
  // ==========================================
  // 1. CHEMICAL MASTER
  // ==========================================

  getChemicals: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/chemicals`, { params });
      return {
        success: true,
        data: res.data?.data || [],
        pagination: res.data?.pagination,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] getChemicals error:', err);
      throw err;
    }
  },

  lookupChemicals: async (search = '') => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/chemicals/lookup`, {
        params: { q: search },
      });
      return {
        success: true,
        data: res.data?.data || [],
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] lookupChemicals error:', err);
      return { success: true, data: [] };
    }
  },

  getChemicalById: async (id) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/chemicals/${id}`);
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] getChemicalById error:', err);
      throw err;
    }
  },

  createChemical: async (data) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/chemicals`, data);
      return {
        success: true,
        data: res.data?.data,
        message: res.data?.message,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] createChemical error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Failed to create chemical');
    }
  },

  updateChemical: async (id, data) => {
    try {
      const res = await crmApiClient.patch(`${API_PREFIX}/chemicals/${id}`, data);
      return {
        success: true,
        data: res.data?.data,
        message: res.data?.message,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] updateChemical error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Failed to update chemical');
    }
  },

  deactivateChemical: async (id) => {
    try {
      const res = await crmApiClient.patch(`${API_PREFIX}/chemicals/${id}/deactivate`);
      return {
        success: true,
        data: res.data?.data,
        message: res.data?.message,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] deactivateChemical error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Failed to deactivate chemical');
    }
  },

  // ==========================================
  // 2. BATCHES & STOCK-IN
  // ==========================================

  receiveStock: async (data, idempotencyKey = null) => {
    try {
      const key = idempotencyKey || `CHM_REC_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const payload = {
        ...data,
        supplierBatchNumber: data.supplierBatchNumber || data.batchNumber || data.batchCode,
        receivedQty: data.receivedQty !== undefined ? data.receivedQty : data.receivedQuantity,
      };
      const res = await crmApiClient.post(`${API_PREFIX}/receipts`, payload, {
        headers: { 'Idempotency-Key': key },
      });
      return {
        success: true,
        data: res.data?.data,
        idempotentReplay: res.data?.idempotentReplay,
        message: res.data?.message,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] receiveStock error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Stock receipt failed');
    }
  },

  receiveBatch: async (data, idempotencyKey = null) => {
    return chemicalInventoryApi.receiveStock(data, idempotencyKey);
  },

  getBatches: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/batches`, { params });
      return {
        success: true,
        data: res.data?.data || [],
        pagination: res.data?.pagination,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] getBatches error:', err);
      throw err;
    }
  },

  getBatchById: async (id) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/batches/${id}`);
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] getBatchById error:', err);
      throw err;
    }
  },

  getBatchConsumptions: async (id) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/batches/${id}/consumptions`);
      return {
        success: true,
        data: res.data?.data || { batch: null, consumptions: [] },
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] getBatchConsumptions error:', err);
      throw err;
    }
  },

  updateBatch: async (id, data) => {
    try {
      const res = await crmApiClient.patch(`${API_PREFIX}/batches/${id}`, data);
      return {
        success: true,
        data: res.data?.data,
        message: res.data?.message,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] updateBatch error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Failed to update batch');
    }
  },

  // ==========================================
  // 3. CONSUMPTIONS & RETRIES
  // ==========================================

  recordConsumption: async (data) => {
    try {
      const payload = {
        ...data,
        actualQty: data.actualQty !== undefined ? data.actualQty : data.actualQuantity,
        expectedQty: data.expectedQty !== undefined ? data.expectedQty : data.expectedQuantity,
      };
      const res = await crmApiClient.post(`${API_PREFIX}/consumptions`, payload);
      return {
        success: true,
        data: res.data?.data,
        message: res.data?.message,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] recordConsumption error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Failed to record consumption');
    }
  },

  getConsumptions: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/consumptions`, { params });
      return {
        success: true,
        data: res.data?.data || [],
        pagination: res.data?.pagination,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] getConsumptions error:', err);
      throw err;
    }
  },

  retryConsumption: async (id) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/consumptions/${id}/retry`);
      return {
        success: true,
        data: res.data?.data,
        message: res.data?.message,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] retryConsumption error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Failed to retry consumption');
    }
  },

  // ==========================================
  // 4. STOCK ADJUSTMENTS
  // ==========================================

  adjustStock: async (data) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/adjustments`, data);
      return {
        success: true,
        data: res.data?.data,
        message: res.data?.message,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] adjustStock error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Stock adjustment failed');
    }
  },

  getAdjustments: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/adjustments`, { params });
      return {
        success: true,
        data: res.data?.data || [],
        pagination: res.data?.pagination,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] getAdjustments error:', err);
      throw err;
    }
  },

  // ==========================================
  // 5. SUMMARY, ALERTS & REPORTS
  // ==========================================

  getSummary: async () => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/summary`);
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] getSummary error:', err);
      throw err;
    }
  },

  getAlerts: async () => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/alerts`);
      return {
        success: true,
        data: res.data?.data || {
          lowStockAlerts: [],
          overstockAlerts: [],
          expiringBatches: [],
          expiredBatchesHoldingStock: [],
          pendingStockConsumptions: [],
        },
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] getAlerts error:', err);
      throw err;
    }
  },

  getStockMovementReport: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/reports/stock-movement`, { params });
      return {
        success: true,
        data: res.data?.data || { reportData: [], totalChemicals: 0 },
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] getStockMovementReport error:', err);
      throw err;
    }
  },

  getConsumptionVarianceReport: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/reports/consumption-variance`, { params });
      return {
        success: true,
        data: res.data?.data || { reportData: [], totalRecords: 0 },
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] getConsumptionVarianceReport error:', err);
      throw err;
    }
  },

  getComprehensiveReport: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/reports/comprehensive`, { params });
      return {
        success: true,
        data: res.data?.data || { reportData: [], totalChemicals: 0 },
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] getComprehensiveReport error:', err);
      throw err;
    }
  },

  // ==========================================
  // 6. 30-DAY PLANNING & AVERAGE CONSUMPTION
  // ==========================================

  getPlanningAndConsumption: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/planning`, { params });
      return {
        success: true,
        data: res.data?.data || { planningRows: [] },
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] getPlanningAndConsumption error:', err);
      throw err;
    }
  },

  recalculatePlanning: async () => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/recalculate`);
      return {
        success: true,
        data: res.data?.data,
        message: res.data?.message,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] recalculatePlanning error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Recalculation failed');
    }
  },

  // ==========================================
  // 7. CHEMICAL ISSUES / OUTWARD
  // ==========================================

  createIssue: async (data) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/issues`, data);
      return {
        success: true,
        data: res.data?.data,
        message: res.data?.message,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] createIssue error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Chemical issue failed');
    }
  },

  getIssues: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/issues`, { params });
      return {
        success: true,
        data: res.data?.data || [],
        pagination: res.data?.pagination,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] getIssues error:', err);
      throw err;
    }
  },

  getIssueById: async (id) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/issues/${id}`);
      return {
        success: true,
        data: res.data?.data || null,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] getIssueById error:', err);
      throw err;
    }
  },

  recordActualConsumption: async (data) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/consumptions/actual`, data);
      return {
        success: true,
        data: res.data?.data,
        message: res.data?.message,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] recordActualConsumption error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Recording consumption failed');
    }
  },

  // ==========================================
  // 8. CHEMICAL WASTAGE
  // ==========================================

  createWastage: async (data) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/wastages`, data);
      return {
        success: true,
        data: res.data?.data,
        message: res.data?.message,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] createWastage error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Recording wastage failed');
    }
  },

  getWastages: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/wastages`, { params });
      return {
        success: true,
        data: res.data?.data || [],
        pagination: res.data?.pagination,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] getWastages error:', err);
      throw err;
    }
  },

  // ==========================================
  // 9. CHEMICAL RETURN
  // ==========================================

  createReturn: async (data) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/returns`, data);
      return {
        success: true,
        data: res.data?.data,
        message: res.data?.message,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] createReturn error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Chemical return failed');
    }
  },

  getReturns: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/returns`, { params });
      return {
        success: true,
        data: res.data?.data || [],
        pagination: res.data?.pagination,
      };
    } catch (err) {
      console.error('[ChemicalInventoryApi] getReturns error:', err);
      throw err;
    }
  },

  exportReport: async ({ type = 'summary', format = 'csv', from, to, chemicalId, plantCode, departmentName }) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/export`, {
        params: { type, format, from, to, chemicalId, plantCode, departmentName },
      });
      return res.data;
    } catch (err) {
      console.error('[ChemicalInventoryApi] exportReport error:', err);
      throw err;
    }
  },
};

export default chemicalInventoryApi;
