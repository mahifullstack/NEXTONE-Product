/**
 * NILTONE — Colour Inventory Management API Client
 * Fully aligned with backend (/api/colour-inventory) controller and models:
 * - Colour Master (CRUD, status, batch details)
 * - Stock Receiving & Batches (/batches/receive, /batches, /batches/:id, /batches/:id/transactions)
 * - Stock Reservation & Release (/stock/reserve, /stock/release)
 * - Stock Consumption (/stock/consume)
 * - Stock Adjustments (/stock/adjust)
 * - Planned vs Actual Consumption (/consumption/plan, /consumption/record-actual, /reports/consumption)
 * - Dashboard Summary & Alerts (/dashboard/summary, /alerts/low-stock, /alerts/expiry)
 * - Reports & Ledger (/reports/stock, /reports/transactions)
 */

import { crmApiClient } from './axios.js';

const API_PREFIX = '/colour-inventory';

// Normalize Colour from backend representation to UI object
export const normalizeColour = (c) => {
  if (!c) return null;
  const stock = c.stockSummary || {};
  const available = Number(stock.totalAvailable ?? c.availableStockQty ?? 0);
  const reserved = Number(stock.totalReserved ?? c.reservedStockQty ?? 0);
  const received = Number(stock.totalReceived ?? c.totalReceived ?? 0);
  const consumed = Number(stock.totalConsumed ?? c.totalConsumed ?? 0);
  const onHand = Number((available + reserved).toFixed(4));
  const reorder = Number(c.reorderLevel ?? c.reorderLevelQty ?? 0);
  const minStock = Number(c.minimumStock ?? c.minimumStockQty ?? 0);

  let stockStatus = 'OK';
  if (onHand <= 0) {
    stockStatus = 'OUT_OF_STOCK';
  } else if (available <= minStock) {
    stockStatus = 'CRITICAL';
  } else if (available <= reorder) {
    stockStatus = 'LOW';
  }

  return {
    ...c,
    _id: c._id || c.id,
    colourCode: c.colourCode || c.niltoneColourCode || 'N/A',
    niltoneColourCode: c.colourCode || c.niltoneColourCode || 'N/A',
    colourName: c.colourName || 'Unnamed Colour',
    powderType: c.powderType || 'Polyester',
    description: c.description || c.remarks || '',
    remarks: c.description || c.remarks || '',
    unit: (c.unit || c.uom || 'kg').toLowerCase(),
    uom: (c.unit || c.uom || 'kg').toUpperCase(),
    minimumStock: minStock,
    minimumStockQty: minStock,
    reorderLevel: reorder,
    reorderLevelQty: reorder,
    availableStockQty: available,
    reservedStockQty: reserved,
    onHandStockQty: onHand,
    receivedStockQty: received,
    consumedStockQty: consumed,
    batchCount: stock.batchCount || (Array.isArray(c.batches) ? c.batches.length : 0),
    stockStatus,
    isActive: c.isActive !== undefined ? Boolean(c.isActive) : true,
    active: c.isActive !== undefined ? Boolean(c.isActive) : true,
    supplierName: c.supplierName || (c.supplierId?.customerName || c.supplierId?.name || ''),
    batches: Array.isArray(c.batches) ? c.batches.map(normalizeBatch) : [],
    stockSummary: {
      totalReceived: received,
      totalAvailable: available,
      totalReserved: reserved,
      totalConsumed: consumed,
      batchCount: stock.batchCount || (Array.isArray(c.batches) ? c.batches.length : 0),
      isLowStock: available <= reorder,
    },
  };
};

// Normalize Batch from backend representation to UI object
export const normalizeBatch = (b) => {
  if (!b) return null;
  const recQty = Number(b.receivedQuantity ?? b.receivedQty ?? 0);
  const availQty = Number(b.availableQuantity ?? b.availableQty ?? 0);
  const resQty = Number(b.reservedQuantity ?? b.reservedQty ?? 0);
  const consQty = Number(b.consumedQuantity ?? b.consumedQty ?? 0);
  const onHand = Number((availQty + resQty).toFixed(4));

  const isExpired = b.isExpired !== undefined
    ? Boolean(b.isExpired)
    : (b.expiryDate ? new Date(b.expiryDate).getTime() < Date.now() : false);

  const colourObj = b.colourId && typeof b.colourId === 'object' ? b.colourId : null;
  const colourCode = colourObj?.colourCode || colourObj?.niltoneColourCode || b.colourCode || 'N/A';
  const colourName = colourObj?.colourName || b.colourName || '';

  let status = 'ACTIVE';
  if (isExpired) {
    status = 'EXPIRED';
  } else if (availQty <= 0 && resQty <= 0) {
    status = 'EXHAUSTED';
  } else if (resQty > 0 && availQty === 0) {
    status = 'FULLY_RESERVED';
  }

  const daysLeft = b.expiryDate
    ? Math.ceil((new Date(b.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;

  return {
    ...b,
    _id: b._id || b.id,
    batchNumber: b.batchNumber || b.batchCode || 'UNKNOWN_BATCH',
    batchCode: b.batchNumber || b.batchCode || 'UNKNOWN_BATCH',
    colourId: colourObj?._id || b.colourId,
    colourCode,
    niltoneColourCode: colourCode,
    colourName,
    powderType: colourObj?.powderType || b.powderType || 'Polyester',
    receivedQuantity: recQty,
    receivedQty: recQty,
    availableQuantity: availQty,
    availableQty: availQty,
    reservedQuantity: resQty,
    reservedQty: resQty,
    consumedQuantity: consQty,
    consumedQty: consQty,
    onHandQty: onHand,
    unit: (b.unit || colourObj?.unit || 'kg').toLowerCase(),
    receivedDate: b.receivedDate ? new Date(b.receivedDate).toISOString().split('T')[0] : '',
    expiryDate: b.expiryDate ? new Date(b.expiryDate).toISOString().split('T')[0] : '',
    isExpired,
    daysUntilExpiry: b.daysUntilExpiry ?? daysLeft,
    purchaseReference: b.purchaseReference || b.supplierBatchNumber || '',
    supplierBatchNumber: b.purchaseReference || b.supplierBatchNumber || '',
    supplierName: b.supplierName || (b.supplierId?.customerName || b.supplierId?.name || ''),
    remarks: b.remarks || '',
    status: b.status || status,
  };
};

export const colourInventoryApi = {
  // ==========================================
  // 1. DASHBOARD & SUMMARY METRICS
  // ==========================================
  getSummary: async () => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/dashboard/summary`);
      const raw = res.data?.data || res.data || {};
      const totalAvailable = Number(raw.totalAvailableStock || 0);
      const totalReserved = Number(raw.totalReservedStock || 0);
      const totalOnHand = Number((totalAvailable + totalReserved).toFixed(4));

      return {
        success: true,
        data: {
          totalColours: raw.totalActiveColours || 0,
          totalActiveColours: raw.totalActiveColours || 0,
          totalAvailableStock: totalAvailable,
          totalAvailableQty: totalAvailable,
          totalReservedStock: totalReserved,
          totalReservedQty: totalReserved,
          totalOnHandQty: totalOnHand,
          totalConsumedStock: Number(raw.totalConsumedStock || 0),
          totalReceivedStock: Number(raw.totalReceivedStock || 0),
          totalBatches: raw.totalBatches || 0,
          lowStockCount: raw.lowStockCount || 0,
          criticalStockCount: 0,
          expiringBatchesCount: raw.expiringBatchesCount || 0,
          expiredBatchesCount: raw.expiredBatchesCount || 0,
        },
      };
    } catch (err) {
      console.warn('[ColourInventoryApi] Dashboard summary fallback:', err.message);
      return {
        success: true,
        data: {
          totalColours: 0,
          totalActiveColours: 0,
          totalAvailableStock: 0,
          totalAvailableQty: 0,
          totalReservedStock: 0,
          totalReservedQty: 0,
          totalOnHandQty: 0,
          totalConsumedStock: 0,
          totalReceivedStock: 0,
          totalBatches: 0,
          lowStockCount: 0,
          criticalStockCount: 0,
          expiringBatchesCount: 0,
          expiredBatchesCount: 0,
        },
      };
    }
  },

  getAlerts: async () => {
    try {
      const [lowRes, expRes] = await Promise.allSettled([
        crmApiClient.get(`${API_PREFIX}/alerts/low-stock?limit=100`),
        crmApiClient.get(`${API_PREFIX}/alerts/expiry?warningDays=30&limit=100`),
      ]);

      const lowStockAlerts = (lowRes.status === 'fulfilled' && (lowRes.value.data?.data || lowRes.value.data)) || [];
      const expiryItems = (expRes.status === 'fulfilled' && (expRes.value.data?.data || expRes.value.data)) || [];

      const expiringBatches = expiryItems.filter((b) => !b.isExpired);
      const expiredBatches = expiryItems.filter((b) => b.isExpired);

      return {
        success: true,
        data: {
          lowStockAlerts: Array.isArray(lowStockAlerts) ? lowStockAlerts : [],
          expiringBatches: Array.isArray(expiringBatches) ? expiringBatches : [],
          expiredBatches: Array.isArray(expiredBatches) ? expiredBatches : [],
          shortages: Array.isArray(lowStockAlerts) ? lowStockAlerts.filter(a => a.severity === 'CRITICAL_ZERO') : [],
        },
      };
    } catch (err) {
      console.warn('[ColourInventoryApi] Alerts fallback:', err.message);
      return {
        success: true,
        data: { lowStockAlerts: [], expiringBatches: [], expiredBatches: [], shortages: [] },
      };
    }
  },

  // ==========================================
  // 2. COLOUR MASTER MANAGEMENT
  // ==========================================
  getColours: async (params = {}) => {
    try {
      const queryParams = { limit: 100 };
      if (params.search) queryParams.search = params.search;
      if (params.active !== undefined) queryParams.isActive = params.active;
      if (params.powderType) queryParams.powderType = params.powderType;

      const res = await crmApiClient.get(`${API_PREFIX}/colours`, { params: queryParams });
      const rawList = res.data?.data || res.data || [];
      const data = Array.isArray(rawList) ? rawList.map(normalizeColour) : [];

      return { success: true, data, pagination: res.data?.pagination };
    } catch (err) {
      console.error('[ColourInventoryApi] getColours error:', err);
      throw err;
    }
  },

  getColourById: async (id) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/colours/${id}`);
      const raw = res.data?.data || res.data;
      return { success: true, data: normalizeColour(raw) };
    } catch (err) {
      console.error('[ColourInventoryApi] getColourById error:', err);
      throw err;
    }
  },

  getColourStockSummary: async (id) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/colours/${id}`);
      const raw = res.data?.data || res.data;
      const normalized = normalizeColour(raw);
      const batches = Array.isArray(raw.batches) ? raw.batches.map(normalizeBatch) : [];

      return {
        success: true,
        data: {
          colour: normalized,
          batches,
          summary: normalized.stockSummary || {},
        },
      };
    } catch (err) {
      console.error('[ColourInventoryApi] getColourStockSummary error:', err);
      throw err;
    }
  },

  createColour: async (formData) => {
    try {
      const payload = {
        colourName: (formData.colourName || '').trim(),
        colourCode: (formData.colourCode || formData.niltoneColourCode || '').trim().toUpperCase(),
        powderType: formData.powderType || 'Polyester',
        description: formData.description || formData.remarks || '',
        supplierId: formData.supplierId || null,
        supplierName: formData.supplierName || '',
        unit: (formData.unit || formData.uom || 'kg').toLowerCase(),
        minimumStock: Math.max(0, Number(formData.minimumStock ?? formData.minimumStockQty ?? 0)),
        reorderLevel: Math.max(0, Number(formData.reorderLevel ?? formData.reorderLevelQty ?? 0)),
        isActive: formData.isActive !== undefined ? Boolean(formData.isActive) : true,
      };

      const res = await crmApiClient.post(`${API_PREFIX}/colours`, payload);
      return { success: true, data: normalizeColour(res.data?.data || res.data) };
    } catch (err) {
      console.error('[ColourInventoryApi] createColour error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Failed to create colour');
    }
  },

  updateColour: async (id, formData) => {
    try {
      const payload = {
        colourName: formData.colourName?.trim(),
        powderType: formData.powderType,
        description: formData.description || formData.remarks || '',
        supplierId: formData.supplierId || null,
        supplierName: formData.supplierName || '',
        unit: (formData.unit || formData.uom || 'kg').toLowerCase(),
        minimumStock: Math.max(0, Number(formData.minimumStock ?? formData.minimumStockQty ?? 0)),
        reorderLevel: Math.max(0, Number(formData.reorderLevel ?? formData.reorderLevelQty ?? 0)),
      };

      const res = await crmApiClient.put(`${API_PREFIX}/colours/${id}`, payload);
      return { success: true, data: normalizeColour(res.data?.data || res.data) };
    } catch (err) {
      console.error('[ColourInventoryApi] updateColour error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Failed to update colour');
    }
  },

  setColourStatus: async (id, isActive) => {
    try {
      const res = await crmApiClient.patch(`${API_PREFIX}/colours/${id}/status`, { isActive });
      return { success: true, data: res.data?.data || res.data };
    } catch (err) {
      console.error('[ColourInventoryApi] setColourStatus error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Failed to update colour status');
    }
  },

  deactivateColour: async (id) => {
    return colourInventoryApi.setColourStatus(id, false);
  },

  deleteColour: async (id, options = {}) => {
    try {
      const url = options?.force ? `${API_PREFIX}/colours/${id}?force=true` : `${API_PREFIX}/colours/${id}`;
      const res = await crmApiClient.delete(url);
      return { success: true, message: res.data?.message || 'Colour deleted successfully' };
    } catch (err) {
      console.error('[ColourInventoryApi] deleteColour error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Failed to delete colour');
    }
  },

  deleteBatch: async (id) => {
    try {
      const res = await crmApiClient.delete(`${API_PREFIX}/batches/${id}`);
      return { success: true, message: res.data?.message || 'Batch deleted successfully' };
    } catch (err) {
      console.error('[ColourInventoryApi] deleteBatch error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Failed to delete batch');
    }
  },

  // ==========================================
  // 3. BATCH & GOODS RECEIPT MANAGEMENT
  // ==========================================
  getBatches: async (params = {}) => {
    try {
      const queryParams = { limit: 100 };
      if (params.colourId) queryParams.colourId = params.colourId;
      if (params.batchNumber || params.search) queryParams.batchNumber = params.batchNumber || params.search;
      if (params.hasStock) queryParams.hasStock = true;
      if (params.isExpired !== undefined) queryParams.isExpired = params.isExpired;

      const res = await crmApiClient.get(`${API_PREFIX}/batches`, { params: queryParams });
      const rawList = res.data?.data || res.data || [];
      const data = Array.isArray(rawList) ? rawList.map(normalizeBatch) : [];

      return { success: true, data, pagination: res.data?.pagination };
    } catch (err) {
      console.error('[ColourInventoryApi] getBatches error:', err);
      throw err;
    }
  },

  getBatchById: async (id) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/batches/${id}`);
      return { success: true, data: normalizeBatch(res.data?.data || res.data) };
    } catch (err) {
      console.error('[ColourInventoryApi] getBatchById error:', err);
      throw err;
    }
  },

  getBatchTransactions: async (batchId, params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/batches/${batchId}/transactions`, { params });
      return { success: true, data: res.data?.data || [] };
    } catch (err) {
      console.error('[ColourInventoryApi] getBatchTransactions error:', err);
      return { success: true, data: [] };
    }
  },

  createReceipt: async (receiptData) => {
    try {
      const payload = {
        colourId: receiptData.colourId,
        lotNumber: (receiptData.lotNumber?.trim() || receiptData.batchNumber?.trim() || '').toUpperCase() || undefined,
        batchNumber: (
          receiptData.batchNumber?.trim() ||
          receiptData.lotNumber?.trim() ||
          receiptData.supplierBatchNumber?.trim() ||
          `BATCH-${Date.now().toString().slice(-6)}`
        ),
        receivedQuantity: Number(receiptData.receivedQuantity ?? receiptData.receivedQty),
        boxes: Array.isArray(receiptData.boxes) && receiptData.boxes.length > 0 ? receiptData.boxes : undefined,
        location: receiptData.location || 'Main Powder Warehouse',
        receivedDate: receiptData.receivedDate || new Date().toISOString(),
        expiryDate: receiptData.expiryDate || null,
        supplierId: receiptData.supplierId || null,
        supplierName: receiptData.supplierName || '',
        purchaseReference: receiptData.purchaseReference || receiptData.referenceDocument || '',
        remarks: receiptData.remarks || '',
        idempotencyKey: receiptData.idempotencyKey || `RCPT_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      };

      const res = await crmApiClient.post(`${API_PREFIX}/batches/receive`, payload);
      const rawBatch = res.data?.data?.batch || res.data?.data || res.data;

      return {
        success: true,
        data: {
          batch: normalizeBatch(rawBatch),
          transaction: res.data?.data?.transaction,
        },
      };
    } catch (err) {
      console.error('[ColourInventoryApi] createReceipt error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Goods receipt failed');
    }
  },

  allocateBoxesToLot: async (batchId, { boxes, location, remarks } = {}) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/batches/${batchId}/boxes`, {
        boxes,
        location,
        remarks,
      });
      return {
        success: true,
        data: res.data?.data,
        message: res.data?.message,
      };
    } catch (err) {
      console.error('[ColourInventoryApi] allocateBoxesToLot error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Box allocation failed');
    }
  },

  // ==========================================
  // 4. STOCK RESERVATIONS & RELEASES
  // ==========================================
  reserveStock: async ({ colourId, batchId, quantity, productionReference, remarks }) => {
    try {
      const payload = {
        quantity: Number(quantity),
        productionReference: productionReference || '',
        remarks: remarks || '',
        idempotencyKey: `RES_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      };
      if (batchId) payload.batchId = batchId;
      if (colourId) payload.colourId = colourId;

      const res = await crmApiClient.post(`${API_PREFIX}/stock/reserve`, payload);
      return { success: true, data: res.data?.data || res.data };
    } catch (err) {
      console.error('[ColourInventoryApi] reserveStock error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Stock reservation failed');
    }
  },

  releaseStock: async ({ batchId, quantity, remarks }) => {
    try {
      const payload = {
        batchId,
        quantity: Number(quantity),
        remarks: remarks || '',
        idempotencyKey: `REL_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      };

      const res = await crmApiClient.post(`${API_PREFIX}/stock/release`, payload);
      return { success: true, data: res.data?.data || res.data };
    } catch (err) {
      console.error('[ColourInventoryApi] releaseStock error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Stock release failed');
    }
  },

  getReservations: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/reports/transactions`, {
        params: { transactionType: 'RESERVE', limit: 100 },
      });
      const raw = res.data?.data || [];
      const data = raw.map((t) => ({
        _id: t._id,
        reservationNumber: `RES-${t._id.slice(-6).toUpperCase()}`,
        referenceId: t.referenceId || 'PRODUCTION_PLAN',
        productionReference: t.referenceId || 'PRODUCTION_PLAN',
        colourCode: t.colourId?.colourCode || 'N/A',
        colourName: t.colourId?.colourName || '',
        batchId: t.batchId?._id || t.batchId,
        batchNumber: t.batchId?.batchNumber || 'AUTO_FEFO',
        batchCode: t.batchId?.batchNumber || 'AUTO_FEFO',
        reservedQty: t.quantity,
        quantity: t.quantity,
        unit: t.unit || 'kg',
        performedBy: t.performedBy?.name || 'User',
        createdAt: t.createdAt,
        remarks: t.remarks || '',
        status: 'ACTIVE',
      }));
      return { success: true, data };
    } catch (err) {
      console.error('[ColourInventoryApi] getReservations error:', err);
      return { success: true, data: [] };
    }
  },

  checkAvailability: async ({ colourCode, requiredQty }) => {
    try {
      const cRes = await crmApiClient.get(`${API_PREFIX}/colours`, { params: { search: colourCode } });
      const colour = cRes.data?.data?.[0];

      if (!colour) {
        return {
          success: true,
          data: {
            status: 'NOT_FOUND',
            colourCode,
            usableAvailableQty: 0,
            requiredQty: Number(requiredQty),
            shortfall: Number(requiredQty),
            fefoPreview: [],
          },
        };
      }

      const availableStock = colour.stockSummary?.totalAvailable || 0;
      const req = Number(requiredQty);
      const isAvailable = availableStock >= req;

      const bRes = await crmApiClient.get(`${API_PREFIX}/batches`, {
        params: { colourId: colour._id, hasStock: true },
      });
      const eligibleBatches = (bRes.data?.data || []).map(normalizeBatch);

      let allocatedSoFar = 0;
      const fefoPreview = [];
      for (const b of eligibleBatches) {
        if (allocatedSoFar >= req) break;
        const take = Math.min(b.availableQuantity, req - allocatedSoFar);
        fefoPreview.push({
          batchId: b._id,
          batchCode: b.batchNumber,
          takeQty: take,
          expiryDate: b.expiryDate,
        });
        allocatedSoFar += take;
      }

      return {
        success: true,
        data: {
          status: isAvailable ? 'SUFFICIENT' : 'SHORTAGE',
          colourCode: colour.colourCode,
          colourName: colour.colourName,
          usableAvailableQty: availableStock,
          requiredQty: req,
          shortfall: isAvailable ? 0 : Number((req - availableStock).toFixed(4)),
          fefoPreview,
        },
      };
    } catch (err) {
      console.error('[ColourInventoryApi] checkAvailability error:', err);
      throw err;
    }
  },

  // ==========================================
  // 5. STOCK CONSUMPTION & VARIANCE
  // ==========================================
  consumeStock: async (consumptionData) => {
    try {
      const payload = {
        quantity: Number(consumptionData.quantity),
        fromReserved: Boolean(consumptionData.fromReserved),
        productionReference: consumptionData.productionReference || '',
        remarks: consumptionData.remarks || '',
        idempotencyKey: `CONS_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      };
      if (consumptionData.batchId) payload.batchId = consumptionData.batchId;
      if (consumptionData.colourId) payload.colourId = consumptionData.colourId;
      if (consumptionData.plannedQuantity) payload.plannedQuantity = Number(consumptionData.plannedQuantity);

      const res = await crmApiClient.post(`${API_PREFIX}/stock/consume`, payload);
      return { success: true, data: res.data?.data || res.data };
    } catch (err) {
      console.error('[ColourInventoryApi] consumeStock error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Stock consumption failed');
    }
  },

  planConsumption: async (planData) => {
    try {
      const payload = {
        colourId: planData.colourId,
        plannedQuantity: Number(planData.plannedQuantity),
        productionReference: planData.productionReference || '',
        remarks: planData.remarks || '',
      };

      const res = await crmApiClient.post(`${API_PREFIX}/consumption/plan`, payload);
      return { success: true, data: res.data?.data || res.data };
    } catch (err) {
      console.error('[ColourInventoryApi] planConsumption error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Plan consumption failed');
    }
  },

  recordActualConsumption: async (actualData) => {
    try {
      const payload = {
        actualQuantity: Number(actualData.actualQuantity),
        fromReserved: Boolean(actualData.fromReserved),
        productionReference: actualData.productionReference || '',
        remarks: actualData.remarks || '',
      };
      if (actualData.consumptionId) payload.consumptionId = actualData.consumptionId;
      if (actualData.colourId) payload.colourId = actualData.colourId;
      if (actualData.batchId) payload.batchId = actualData.batchId;

      const res = await crmApiClient.post(`${API_PREFIX}/consumption/record-actual`, payload);
      return { success: true, data: res.data?.data || res.data };
    } catch (err) {
      console.error('[ColourInventoryApi] recordActualConsumption error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Recording actual consumption failed');
    }
  },

  getConsumptions: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/reports/consumption`, { params: { limit: 100 } });
      const raw = res.data?.data || [];
      const data = raw.map((c) => ({
        _id: c._id,
        consumptionDate: c.consumptionDate ? new Date(c.consumptionDate).toISOString().split('T')[0] : '',
        referenceDocument: c.productionReference || 'PRODUCTION_RUN',
        productionReference: c.productionReference || 'PRODUCTION_RUN',
        colourCode: c.colourId?.colourCode || 'N/A',
        colourName: c.colourId?.colourName || '',
        batchCode: c.batchId?.batchNumber || 'AUTO_FEFO',
        plannedQty: Number(c.plannedQuantity || 0),
        actualQty: Number(c.actualQuantity || 0),
        varianceQty: Number((c.difference ?? (c.actualQuantity - c.plannedQuantity)).toFixed(4)),
        variancePercent: Number(c.variancePercentage || 0),
        varianceStatus: c.varianceAnalysis || (c.difference > 0 ? 'EXCESS' : c.difference < 0 ? 'SAVING' : 'ON_TARGET'),
        status: c.status || 'CONSUMED',
        remarks: c.remarks || '',
      }));
      return { success: true, data };
    } catch (err) {
      console.error('[ColourInventoryApi] getConsumptions error:', err);
      return { success: true, data: [] };
    }
  },

  // ==========================================
  // 6. STOCK ADJUSTMENTS
  // ==========================================
  getAdjustments: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/reports/transactions`, {
        params: { limit: 100 },
      });
      const raw = (res.data?.data || []).filter(
        (t) => t.transactionType === 'ADJUSTMENT_IN' || t.transactionType === 'ADJUSTMENT_OUT'
      );

      const data = raw.map((t) => ({
        _id: t._id,
        adjustmentNumber: t.referenceId || `ADJ-${t._id.slice(-6).toUpperCase()}`,
        batchId: t.batchId?._id || t.batchId,
        batchCode: t.batchId?.batchNumber || 'BATCH',
        colourCode: t.colourId?.colourCode || 'N/A',
        colourName: t.colourId?.colourName || '',
        direction: t.transactionType === 'ADJUSTMENT_IN' ? 'IN' : 'OUT',
        qty: t.quantity,
        quantity: t.quantity,
        reasonKey: t.remarks?.split(']')[0]?.replace('[Adjustment: ', '') || 'Manual Stock Audit',
        remarks: t.remarks || '',
        status: 'EXECUTED',
        requestedBy: t.performedBy?.name || 'Authorized User',
        performedBy: t.performedBy?.name || 'Authorized User',
        createdAt: t.createdAt,
      }));

      return { success: true, data };
    } catch (err) {
      console.error('[ColourInventoryApi] getAdjustments error:', err);
      return { success: true, data: [] };
    }
  },

  createAdjustment: async (formData) => {
    try {
      const payload = {
        batchId: formData.batchId,
        adjustmentType: formData.direction === 'IN' ? 'ADJUSTMENT_IN' : 'ADJUSTMENT_OUT',
        quantity: Number(formData.qty || formData.quantity),
        reason: formData.reason || formData.reasonKey || formData.remarks || 'Stock Audit Adjustment',
        remarks: formData.remarks || '',
      };

      const res = await crmApiClient.post(`${API_PREFIX}/stock/adjust`, payload);
      return { success: true, data: res.data?.data || res.data };
    } catch (err) {
      console.error('[ColourInventoryApi] createAdjustment error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Stock adjustment failed');
    }
  },

  // ==========================================
  // 7. STOCK LEDGER & TRANSACTION AUDITING
  // ==========================================
  getLedger: async (params = {}) => {
    try {
      const queryParams = { limit: 100 };
      if (params.entryType && params.entryType !== 'ALL') {
        queryParams.transactionType = params.entryType;
      }

      const res = await crmApiClient.get(`${API_PREFIX}/reports/transactions`, { params: queryParams });
      const raw = res.data?.data || [];

      const data = raw.map((t, index) => ({
        _id: t._id,
        entryNumber: index + 1,
        timestamp: t.createdAt,
        createdAt: t.createdAt,
        entryType: t.transactionType,
        transactionType: t.transactionType,
        batchCode: t.batchId?.batchNumber || 'N/A',
        colourCode: t.colourId?.colourCode || 'N/A',
        colourName: t.colourId?.colourName || '',
        quantity: t.quantity,
        qty: t.quantity,
        runningBalance: t.quantityAfter,
        balanceBefore: t.quantityBefore,
        unit: t.unit || 'kg',
        performedBy: t.performedBy?.name || 'User',
        referenceDocument: t.referenceId || t.referenceType || '',
        referenceType: t.referenceType || '',
        referenceId: t.referenceId || '',
        remarks: t.remarks || '',
        balanceAfter: {
          available: t.stockSnapshot?.availableAfter ?? t.quantityAfter,
          reserved: t.stockSnapshot?.reservedAfter ?? 0,
          onHand: Number(((t.stockSnapshot?.availableAfter ?? t.quantityAfter) + (t.stockSnapshot?.reservedAfter ?? 0)).toFixed(4)),
        },
      }));

      return { success: true, data, pagination: res.data?.pagination };
    } catch (err) {
      console.error('[ColourInventoryApi] getLedger error:', err);
      return { success: true, data: [] };
    }
  },

  // ==========================================
  // 8. BATCH TRACEABILITY
  // ==========================================
  getBatchForwardTrace: async (batchId) => {
    try {
      const [batchRes, txRes] = await Promise.all([
        crmApiClient.get(`${API_PREFIX}/batches/${batchId}`),
        crmApiClient.get(`${API_PREFIX}/batches/${batchId}/transactions`),
      ]);

      const batch = normalizeBatch(batchRes.data?.data || {});
      const transactions = txRes.data?.data || [];

      const coatingRuns = transactions
        .filter((t) => t.transactionType === 'CONSUME' || t.transactionType === 'RESERVE')
        .map((t) => ({
          runNumber: t.referenceId || 'RUN',
          _id: t._id,
          qtyConsumed: t.quantity,
          type: t.transactionType,
          date: t.createdAt,
        }));

      return {
        success: true,
        data: {
          batch,
          colour: {
            niltoneColourCode: batch.colourCode,
            colourName: batch.colourName,
          },
          coatingRuns,
          transactions,
        },
      };
    } catch (err) {
      console.error('[ColourInventoryApi] getBatchForwardTrace error:', err);
      throw new Error('Could not trace batch details');
    }
  },

  getCoatingRunBackwardTrace: async (referenceId) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/reports/consumption`, {
        params: { productionReference: referenceId },
      });
      const data = res.data?.data || [];
      const batches = data.map((c) => ({
        batchCode: c.batchId?.batchNumber || 'BATCH',
        supplierBatchNumber: c.batchId?.purchaseReference || '',
        qty: c.actualQuantity || c.plannedQuantity,
        expiryDate: c.batchId?.expiryDate,
      }));

      return {
        success: true,
        data: {
          coatingRunId: referenceId,
          colourCode: data[0]?.colourId?.colourCode || 'N/A',
          batches,
        },
      };
    } catch (err) {
      return { success: true, data: { coatingRunId: referenceId, batches: [] } };
    }
  },

  // ==========================================
  // 9. REPORTS
  // ==========================================
  getStockReport: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/reports/stock`, { params });
      return { success: true, data: res.data?.data || [] };
    } catch (err) {
      return { success: true, data: [] };
    }
  },

  // Backward compatibility helpers for customer code mapping
  getColourMappings: async () => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/colours`);
      const colours = res.data?.data || [];
      const mappings = colours.map((c) => ({
        _id: `map_${c._id}`,
        colourId: {
          _id: c._id,
          niltoneColourCode: c.colourCode,
          colourName: c.colourName,
        },
        customerColourCode: c.colourCode,
        customerId: { name: 'Direct Specification' },
        notes: c.description || 'Standard Colour Master Mapping',
      }));
      return { success: true, data: mappings };
    } catch (err) {
      return { success: true, data: [] };
    }
  },

  createColourMapping: async (data) => {
    return { success: true, data: { ...data, _id: `map_${Date.now()}` } };
  },

  resolveColourMapping: async (customerId, customerCode) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/colours`, { params: { search: customerCode } });
      const found = res.data?.data?.[0];
      if (found) {
        return {
          success: true,
          data: {
            customerColourCode: customerCode,
            colour: normalizeColour(found),
          },
        };
      }
      throw new Error(`No colour matching '${customerCode}' found in Master`);
    } catch (err) {
      throw err;
    }
  },
  // ==========================================
  // 10. DYNAMIC CALCULATION & REFRESH
  // ==========================================
  getCalculationConfig: async () => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/config`);
      return { success: true, data: res.data?.data || null };
    } catch (err) {
      console.warn('[ColourInventoryApi] getCalculationConfig error:', err.message);
      return { success: false, data: null };
    }
  },

  recalculateDynamicStock: async (configParams = {}) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/recalculate`, configParams);
      return { success: true, data: res.data?.data || null, message: res.data?.message };
    } catch (err) {
      console.error('[ColourInventoryApi] recalculateDynamicStock error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Recalculation failed');
    }
  },

  getProductionForecast: async (days = 30) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/forecast`, { params: { days } });
      return { success: true, data: res.data?.data || [] };
    } catch (err) {
      console.error('[ColourInventoryApi] getProductionForecast error:', err);
      return { success: true, data: [] };
    }
  },

  // ==========================================
  // 11. COLOUR ISSUE MANAGEMENT
  // ==========================================
  getIssues: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/issues`, { params });
      return { success: true, data: res.data?.data || [], pagination: res.data?.pagination };
    } catch (err) {
      console.error('[ColourInventoryApi] getIssues error:', err);
      return { success: true, data: [] };
    }
  },

  getIssueById: async (id) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/issues/${id}`);
      return { success: true, data: res.data?.data || null };
    } catch (err) {
      console.error('[ColourInventoryApi] getIssueById error:', err);
      throw err;
    }
  },

  createIssue: async (issueData) => {
    try {
      const q = issueData.quantity ?? issueData.issuedQuantity ?? issueData.totalIssuedQuantity;
      const payload = {
        ...issueData,
        quantity: q !== undefined && q !== null ? Number(q) : undefined,
        issuedQuantity: q !== undefined && q !== null ? Number(q) : undefined,
        totalIssuedQuantity: q !== undefined && q !== null ? Number(q) : undefined,
        department: issueData.department || issueData.departmentName || 'Powder Coating',
        departmentName: issueData.departmentName || issueData.department || 'Powder Coating',
        plant: issueData.plant || issueData.plantName || 'Plant 1',
        plantName: issueData.plantName || issueData.plant || 'Plant 1',
        issuedTo: issueData.issuedTo || issueData.issuedToPerson || '',
        issuedToPerson: issueData.issuedToPerson || issueData.issuedTo || '',
      };
      const res = await crmApiClient.post(`${API_PREFIX}/issues`, payload);
      return { success: true, data: res.data?.data || null, message: res.data?.message };
    } catch (err) {
      console.error('[ColourInventoryApi] createIssue error:', err);
      const valErr = err.response?.data?.errors?.[0]?.msg;
      const backendMsg = valErr || err.response?.data?.message || err.message;
      throw new Error(backendMsg || 'Failed to issue colour');
    }
  },

  // ==========================================
  // 12. COLOUR RETURN & BOX CONTAINER TRACKING
  // ==========================================
  getReturns: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/returns`, { params });
      return { success: true, data: res.data?.data || [], pagination: res.data?.pagination };
    } catch (err) {
      console.error('[ColourInventoryApi] getReturns error:', err);
      return { success: true, data: [] };
    }
  },

  createReturn: async (returnData) => {
    try {
      const res = await crmApiClient.post(`${API_PREFIX}/returns`, returnData);
      return { success: true, data: res.data?.data || null, message: res.data?.message };
    } catch (err) {
      console.error('[ColourInventoryApi] createReturn error:', err);
      throw new Error(err.response?.data?.message || err.message || 'Failed to return colour');
    }
  },

  getBoxes: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/boxes`, { params });
      return { success: true, data: res.data?.data || [], pagination: res.data?.pagination, summary: res.data?.summary };
    } catch (err) {
      console.error('[ColourInventoryApi] getBoxes error:', err);
      return { success: true, data: [] };
    }
  },

  getAvailableBoxes: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/available-boxes`, { params });
      return { success: true, data: res.data?.data || [] };
    } catch (err) {
      console.error('[ColourInventoryApi] getAvailableBoxes error:', err);
      return { success: false, data: [] };
    }
  },

  generateLotNumber: async (colourCode = '') => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/generate-lot-number`, { params: { colourCode } });
      return res.data?.data?.lotNumber || `LOT-${Date.now()}`;
    } catch (err) {
      console.error('[ColourInventoryApi] generateLotNumber error:', err);
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const clean = colourCode ? colourCode.replace(/[^A-Za-z0-9]/g, '').toUpperCase() : '';
      return clean ? `LOT-${clean}-${dateStr}-0001` : `LOT-${dateStr}-0001`;
    }
  },

  getPlansForIssue: async (params = {}) => {
    try {
      const res = await crmApiClient.get(`${API_PREFIX}/plans-for-issue`, { params });
      return { success: true, data: res.data?.data || [] };
    } catch (err) {
      console.error('[ColourInventoryApi] getPlansForIssue error:', err);
      return { success: false, data: [] };
    }
  },

  receiveStock: async (receiptData) => {
    return colourInventoryApi.createReceipt(receiptData);
  },
};


export default colourInventoryApi;

