const mongoose = require('mongoose');
const { getReportDefinition, getReportColumns } = require('./reportMasterService');

// Pre-register referenced models for seamless .populate() calls across modules
try { require('../../models/Customer'); } catch (_) {}
try { require('../../models/User'); } catch (_) {}

// Safe model loader
const getModel = (path, modelName = null) => {
  try {
    const mod = require(path);
    if (modelName && mod[modelName]) return mod[modelName];
    if (mod.SalesOrder) return mod.SalesOrder;
    if (mod.Quotation) return mod.Quotation;
    if (mod.BillingInvoice) return mod.BillingInvoice;
    if (mod.ProductionPlan) return mod.ProductionPlan;
    if (mod.ProductionPlanRow) return mod.ProductionPlanRow;
    if (mod.default) return mod.default;
    return mod;
  } catch (err) {
    console.error(`[reportQueryResolvers] Failed to load model at ${path}:`, err.message);
    return null;
  }
};

/**
 * Extract nested path value (e.g. 'customerId.customerName' or 'items.length')
 */
const resolveDataPath = (obj, path) => {
  if (!obj || !path) return null;
  if (path === 'items.length') return obj.items ? obj.items.length : 0;
  if (path === 'trolleys.length') return obj.trolleys ? obj.trolleys.length : 0;

  const parts = path.split('.');
  let current = obj;
  for (const part of parts) {
    if (current === null || current === undefined) return null;
    current = current[part];
  }
  return current !== undefined ? current : null;
};

/**
 * Validate universal date range
 */
const validateDateRange = (startDateStr, endDateStr) => {
  if (!startDateStr || !endDateStr) {
    const err = new Error('Both startDate and endDate are mandatory for report generation');
    err.statusCode = 400;
    throw err;
  }

  const start = new Date(startDateStr);
  const end = new Date(endDateStr);

  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    const err = new Error('Invalid date format provided for startDate or endDate');
    err.statusCode = 400;
    throw err;
  }

  // Normalize end date to include whole day if only date is passed
  if (endDateStr.length <= 10) {
    end.setHours(23, 59, 59, 999);
  }

  if (start > end) {
    const err = new Error('startDate cannot be after endDate');
    err.statusCode = 400;
    throw err;
  }

  return { start, end };
};

/**
 * Core query executor for any report type
 */
const executeReportQuery = async ({
  reportKey,
  startDate,
  endDate,
  filters = {},
  columns = null,
  sort = null,
  page = 1,
  limit = 50,
  unpaginated = false,
}) => {
  const def = await getReportDefinition(reportKey);
  if (!def) {
    const err = new Error(`Report '${reportKey}' is not configured`);
    err.statusCode = 404;
    throw err;
  }

  if (!def.active) {
    return {
      available: false,
      status: 'NOT_YET_AVAILABLE',
      reportKey: def.reportKey,
      label: def.label,
      dataSourceModule: def.dataSourceModule,
      message: `${def.label} (${def.dataSourceModule}) is scheduled for future deployment. Live queries will be wired once source module exists.`,
    };
  }

  const { start, end } = validateDateRange(startDate, endDate);
  const configuredColumns = await getReportColumns(reportKey);

  // Determine active columns (filter subset if caller specified columns)
  let activeColumns = configuredColumns;
  if (columns && Array.isArray(columns) && columns.length > 0) {
    const colSet = new Set(columns);
    activeColumns = configuredColumns.filter((c) => colSet.has(c.columnKey));
    if (activeColumns.length === 0) activeColumns = configuredColumns;
  }

  // Base date filter
  const dateField = def.dateFilterField || 'createdAt';
  const query = {
    [dateField]: { $gte: start, $lte: end },
  };

  // Additional user filters
  if (filters && typeof filters === 'object') {
    for (const [k, v] of Object.entries(filters)) {
      if (v !== undefined && v !== null && v !== '') {
        query[k] = v;
      }
    }
  }

  // Sort configuration
  const sortObj = {};
  if (sort && sort.field) {
    sortObj[sort.field] = sort.direction === -1 || sort.direction === 'desc' ? -1 : 1;
  } else if (def.defaultSort) {
    sortObj[def.defaultSort.field] = def.defaultSort.direction || -1;
  } else {
    sortObj[dateField] = -1;
  }

  // Resolve collection and perform query
  const pageNum = parseInt(page, 10) || 1;
  const limitNum = unpaginated ? 10000 : parseInt(limit, 10) || 50;
  const skip = (pageNum - 1) * limitNum;

  let rawData = [];
  let total = 0;

  switch (def.reportKey) {
    case 'CUSTOMER_ORDER_REPORT': {
      const SalesOrder = getModel('../../models/crm/SalesOrder');
      if (SalesOrder) {
        total = await SalesOrder.countDocuments(query);
        let q = SalesOrder.find(query).sort(sortObj);
        if (!unpaginated) q = q.skip(skip).limit(limitNum);
        rawData = await q.lean();
      }
      break;
    }

    case 'MATERIAL_RECEIVING_REPORT': {
      const Challan = getModel('../../models/operations/Challan');
      if (Challan) {
        total = await Challan.countDocuments(query);
        let q = Challan.find(query).sort(sortObj);
        if (!unpaginated) q = q.skip(skip).limit(limitNum);
        rawData = await q.lean();
      }
      break;
    }

    case 'PRODUCTION_PLANNING_REPORT': {
      const ProductionPlanRow = getModel('../../models/production/ProductionPlanRow');
      if (ProductionPlanRow) {
        total = await ProductionPlanRow.countDocuments(query);
        let q = ProductionPlanRow.find(query).sort(sortObj);
        if (!unpaginated) q = q.skip(skip).limit(limitNum);
        rawData = await q.lean();
      }
      break;
    }

    case 'LOT_REPORT': {
      const Lot = getModel('../../models/production/Lot');
      if (Lot) {
        total = await Lot.countDocuments(query);
        let q = Lot.find(query).sort(sortObj);
        if (!unpaginated) q = q.skip(skip).limit(limitNum);
        rawData = await q.lean();
      }
      break;
    }

    case 'TROLLEY_BASKET_REPORT': {
      const BasketTrolleyLoad = getModel('../../models/production/BasketTrolleyLoad');
      if (BasketTrolleyLoad) {
        total = await BasketTrolleyLoad.countDocuments(query);
        let q = BasketTrolleyLoad.find(query).sort(sortObj);
        if (!unpaginated) q = q.skip(skip).limit(limitNum);
        rawData = await q.lean();
      }
      break;
    }

    case 'PRETREATMENT_REPORT': {
      const PretreatmentProcess = getModel('../../models/production/PretreatmentProcess');
      if (PretreatmentProcess) {
        total = await PretreatmentProcess.countDocuments(query);
        let q = PretreatmentProcess.find(query).sort(sortObj);
        if (!unpaginated) q = q.skip(skip).limit(limitNum);
        rawData = await q.lean();
      }
      break;
    }

    case 'HEATING_REPORT': {
      const HeatingProcess = getModel('../../models/production/HeatingProcess');
      if (HeatingProcess) {
        total = await HeatingProcess.countDocuments(query);
        let q = HeatingProcess.find(query).sort(sortObj);
        if (!unpaginated) q = q.skip(skip).limit(limitNum);
        rawData = await q.lean();
      }
      break;
    }

    case 'COATING_REPORT':
    case 'ACTUAL_VS_EXPECTED_REPORT':
    case 'MATERIAL_CONSUMPTION_REPORT': {
      const CoatingRun = getModel('../../models/production/CoatingRun');
      if (CoatingRun) {
        total = await CoatingRun.countDocuments(query);
        let q = CoatingRun.find(query).sort(sortObj);
        if (!unpaginated) q = q.skip(skip).limit(limitNum);
        rawData = await q.lean();
      }
      break;
    }

    case 'OVEN_REPORT': {
      const OvenRun = getModel('../../models/production/OvenRun');
      if (OvenRun) {
        total = await OvenRun.countDocuments(query);
        let q = OvenRun.find(query).sort(sortObj);
        if (!unpaginated) q = q.skip(skip).limit(limitNum);
        rawData = await q.lean();
      }
      break;
    }

    case 'QC_REPORT': {
      const ProductionQCResult = getModel('../../models/production/ProductionQCResult');
      if (ProductionQCResult) {
        total = await ProductionQCResult.countDocuments(query);
        let q = ProductionQCResult.find(query).sort(sortObj);
        if (!unpaginated) q = q.skip(skip).limit(limitNum);
        rawData = await q.lean();
      }
      break;
    }

    case 'PACKING_REPORT': {
      const PackingBundle = getModel('../../models/production/PackingBundle');
      if (PackingBundle) {
        total = await PackingBundle.countDocuments(query);
        let q = PackingBundle.find(query).sort(sortObj);
        if (!unpaginated) q = q.skip(skip).limit(limitNum);
        rawData = await q.lean();
      }
      break;
    }

    case 'STICKER_QR_REPORT': {
      const StickerQR = getModel('../../models/production/StickerQR');
      if (StickerQR) {
        total = await StickerQR.countDocuments(query);
        let q = StickerQR.find(query).sort(sortObj);
        if (!unpaginated) q = q.skip(skip).limit(limitNum);
        rawData = await q.lean();
      }
      break;
    }

    case 'DISPATCH_LOADING_REPORT': {
      const DispatchLoad = getModel('../../models/operations/DispatchLoad');
      if (DispatchLoad) {
        total = await DispatchLoad.countDocuments(query);
        let q = DispatchLoad.find(query).sort(sortObj);
        if (!unpaginated) q = q.skip(skip).limit(limitNum);
        rawData = await q.lean();
      }
      break;
    }

    case 'BILLING_REPORT': {
      const BillingInvoice = getModel('../../models/operations/BillingInvoice');
      if (BillingInvoice) {
        total = await BillingInvoice.countDocuments(query);
        let q = BillingInvoice.find(query)
          .populate('customerId', 'customerName customerCode companyName')
          .sort(sortObj);
        if (!unpaginated) q = q.skip(skip).limit(limitNum);
        rawData = await q.lean();
      }
      break;
    }

    case 'PAYMENT_FOLLOWUP_REPORT': {
      const BillingInvoice = getModel('../../models/operations/BillingInvoice');
      if (BillingInvoice) {
        const followUpQuery = {
          ...query,
          'followUpSchedule.status': { $ne: null },
        };
        total = await BillingInvoice.countDocuments(followUpQuery);
        let q = BillingInvoice.find(followUpQuery)
          .populate('customerId', 'customerName customerCode companyName')
          .sort(sortObj);
        if (!unpaginated) q = q.skip(skip).limit(limitNum);
        rawData = await q.lean();
      }
      break;
    }

    case 'OUTSTANDING_REPORT': {
      const BillingInvoice = getModel('../../models/operations/BillingInvoice');
      if (BillingInvoice) {
        const outQuery = {
          ...query,
          outstandingBalance: { $gt: 0 },
        };
        total = await BillingInvoice.countDocuments(outQuery);
        let q = BillingInvoice.find(outQuery)
          .populate('customerId', 'customerName customerCode companyName')
          .sort(sortObj);
        if (!unpaginated) q = q.skip(skip).limit(limitNum);
        rawData = await q.lean();
      }
      break;
    }

    case 'ACCOUNT_REPORT': {
      const CustomerLedgerEntry = getModel('../../models/operations/CustomerLedgerEntry');
      if (CustomerLedgerEntry) {
        total = await CustomerLedgerEntry.countDocuments(query);
        let q = CustomerLedgerEntry.find(query)
          .populate('customerId', 'customerName customerCode companyName')
          .sort(sortObj);
        if (!unpaginated) q = q.skip(skip).limit(limitNum);
        rawData = await q.lean();
      }
      break;
    }

    case 'TASK_REPORT': {
      const Task = getModel('../../models/Task');
      if (Task) {
        total = await Task.countDocuments(query);
        let q = Task.find(query)
          .populate('assignedTo', 'name email')
          .populate('assignedBy', 'name email')
          .sort(sortObj);
        if (!unpaginated) q = q.skip(skip).limit(limitNum);
        rawData = await q.lean();
      }
      break;
    }

    case 'PRODUCTION_EFFICIENCY_REPORT': {
      const CoatingRun = getModel('../../models/production/CoatingRun');
      const ProductionQCResult = getModel('../../models/production/ProductionQCResult');
      const DispatchLoad = getModel('../../models/operations/DispatchLoad');

      total = 1;
      const [coatingRuns, qcTotal, qcPassed, dispatches] = await Promise.all([
        CoatingRun ? CoatingRun.countDocuments(query) : 0,
        ProductionQCResult ? ProductionQCResult.countDocuments(query) : 0,
        ProductionQCResult ? ProductionQCResult.countDocuments({ ...query, status: 'PASSED' }) : 0,
        DispatchLoad ? DispatchLoad.countDocuments(query) : 0,
      ]);

      const qcPassRate = qcTotal > 0 ? Math.round((qcPassed / qcTotal) * 100) : 100;
      rawData = [
        {
          date: start,
          coatingRuns,
          piecesCoated: coatingRuns * 25,
          qcPassRate,
          piecesDispatched: dispatches * 50,
        },
      ];
      break;
    }

    default: {
      rawData = [];
      total = 0;
      break;
    }

    case 'CHEMICAL_INVENTORY_REPORT': {
      const chemicalInventoryService = require('../chemicalInventoryService');
      const rep = await chemicalInventoryService.getStockMovementReport({
        from: start.toISOString(),
        to: end.toISOString(),
        chemicalId: filters.chemicalId || null,
      });
      total = rep.totalChemicals;
      rawData = unpaginated ? rep.reportData : rep.reportData.slice(skip, skip + limitNum);
      break;
    }

    case 'PACKING_MATERIAL_INVENTORY_REPORT': {
      const packingMaterialService = require('../packingMaterialService');
      const rep = await packingMaterialService.getInventoryReport({
        from: start.toISOString(),
        to: end.toISOString(),
        materialId: filters.materialId || null,
        categoryId: filters.categoryId || null,
      });
      total = rep.length;
      rawData = unpaginated ? rep : rep.slice(skip, skip + limitNum);
      break;
    }

    case 'GENERAL_INVENTORY_REPORT': {
      const generalInventoryService = require('../inventory/generalInventoryService');
      const rep = await generalInventoryService.getGeneralInventoryReport({
        from: start.toISOString(),
        to: end.toISOString(),
        category: filters.category || null,
        itemId: filters.itemId || null,
      });
      total = rep.totalRows;
      rawData = unpaginated ? rep.data : rep.data.slice(skip, skip + limitNum);
      break;
    }
  }

  // Project data strictly to active columns
  const projectedRows = rawData.map((row) => {
    const projected = {};
    for (const col of activeColumns) {
      projected[col.columnKey] = resolveDataPath(row, col.dataPath);
    }
    return projected;
  });

  return {
    available: true,
    reportKey: def.reportKey,
    label: def.label,
    dataSourceModule: def.dataSourceModule,
    dateRange: {
      startDate: start.toISOString(),
      endDate: end.toISOString(),
    },
    total,
    page: pageNum,
    limit: limitNum,
    totalPages: unpaginated ? 1 : Math.ceil(total / limitNum) || 1,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: unpaginated ? 1 : Math.ceil(total / limitNum) || 1,
    },
    columns: activeColumns,
    data: projectedRows,
  };
};

module.exports = {
  validateDateRange,
  resolveDataPath,
  executeReportQuery,
};
