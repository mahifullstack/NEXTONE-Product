const SystemConfig = require('../../models/production/SystemConfig');

const CONFIG_KEY = 'REPORT_DEFINITIONS_MASTER';

const CATALOG_REPORTS = [
  {
    reportKey: 'CUSTOMER_ORDER_REPORT',
    label: 'Customer Order Report',
    dataSourceModule: 'Module 5 / Orders',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'sales_manager', 'sales_executive', 'accounts_manager'],
    active: true,
    columns: [
      { columnKey: 'orderNumber', label: 'Order Number', dataPath: 'orderNumber', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'customerName', label: 'Customer Name', dataPath: 'customerName', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'customerCode', label: 'Customer Code', dataPath: 'customerCode', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'orderDate', label: 'Order Date', dataPath: 'createdAt', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 4 },
      { columnKey: 'status', label: 'Order Status', dataPath: 'status', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 5 },
      { columnKey: 'totalItems', label: 'Total Items', dataPath: 'items.length', dataType: 'NUMBER', sortable: false, exportable: true, displayOrder: 6 },
      { columnKey: 'grandTotal', label: 'Grand Total (₹)', dataPath: 'grandTotal', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 7 },
      { columnKey: 'paymentTerms', label: 'Payment Terms', dataPath: 'paymentTerms', dataType: 'STRING', sortable: false, exportable: true, displayOrder: 8 },
    ],
  },
  {
    reportKey: 'MATERIAL_RECEIVING_REPORT',
    label: 'Material Receiving Report',
    dataSourceModule: 'Module 10 / Material Inward',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'store_keeper', 'production_manager', 'production_supervisor'],
    active: true,
    columns: [
      { columnKey: 'challanNo', label: 'Challan Number', dataPath: 'challanNo', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'customerName', label: 'Customer Name', dataPath: 'customerName', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'item', label: 'Item Description', dataPath: 'item', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'quantity', label: 'Inward Quantity', dataPath: 'quantity', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 4 },
      { columnKey: 'weightKg', label: 'Weight (kg)', dataPath: 'weightKg', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 5 },
      { columnKey: 'vehicleNumber', label: 'Vehicle No', dataPath: 'vehicleNumber', dataType: 'STRING', sortable: false, exportable: true, displayOrder: 6 },
      { columnKey: 'receivedDate', label: 'Received Date', dataPath: 'createdAt', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 7 },
    ],
  },
  {
    reportKey: 'PRODUCTION_PLANNING_REPORT',
    label: 'Production Planning Report',
    dataSourceModule: 'Module 6 / Production Planning',
    dateFilterField: 'planDate',
    defaultSort: { field: 'planDate', direction: -1 },
    applicableRoles: ['admin', 'management', 'production_manager', 'production_supervisor', 'plant_head'],
    active: true,
    columns: [
      { columnKey: 'challanNo', label: 'Challan No', dataPath: 'challanNo', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'item', label: 'Item Name', dataPath: 'item', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'customerName', label: 'Customer Name', dataPath: 'customerName', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'plannedQty', label: 'Planned Qty', dataPath: 'plannedQty', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 4 },
      { columnKey: 'planDate', label: 'Plan Date', dataPath: 'planDate', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 5 },
      { columnKey: 'approvalStatus', label: 'Approval Status', dataPath: 'approvalStatus', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 6 },
      { columnKey: 'routeStatus', label: 'Routing Status', dataPath: 'routeStatus', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 7 },
    ],
  },
  {
    reportKey: 'LOT_REPORT',
    label: 'Lot Report',
    dataSourceModule: 'Module 8 / Lot Planning & Creation',
    dateFilterField: 'plannedDate',
    defaultSort: { field: 'plannedDate', direction: -1 },
    applicableRoles: ['admin', 'management', 'production_manager', 'production_supervisor'],
    active: true,
    columns: [
      { columnKey: 'lotNumber', label: 'Lot Number', dataPath: 'lotNumber', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'targetColour', label: 'Target Colour', dataPath: 'targetColour', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'plannedDate', label: 'Planned Date', dataPath: 'plannedDate', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'expectedCompletionDate', label: 'Expected Completion Date', dataPath: 'expectedCompletionDate', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 4 },
      { columnKey: 'currentStage', label: 'Current Stage', dataPath: 'currentStage', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 5 },
      { columnKey: 'status', label: 'Status', dataPath: 'status', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 6 },
      { columnKey: 'totalRows', label: 'Member Rows Count', dataPath: 'totalRows', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 7 },
    ],
  },
  {
    reportKey: 'TROLLEY_BASKET_REPORT',
    label: 'Trolley / Basket Report',
    dataSourceModule: 'Module 9 / Basket Trolley',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'production_manager', 'production_supervisor'],
    active: true,
    columns: [
      { columnKey: 'trolleyNumber', label: 'Trolley / Basket No', dataPath: 'trolleyNumber', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'status', label: 'Status', dataPath: 'status', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'totalItemsLoaded', label: 'Loaded Pieces', dataPath: 'totalItemsLoaded', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'loadedBy', label: 'Loaded By', dataPath: 'loadedByName', dataType: 'STRING', sortable: false, exportable: true, displayOrder: 4 },
      { columnKey: 'createdAt', label: 'Created Date', dataPath: 'createdAt', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 5 },
    ],
  },
  {
    reportKey: 'PRETREATMENT_REPORT',
    label: 'Pretreatment Report',
    dataSourceModule: 'Module 11 / Pretreatment',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'production_manager', 'production_supervisor', 'qc_inspector'],
    active: true,
    columns: [
      { columnKey: 'batchNumber', label: 'Batch Number', dataPath: 'batchNumber', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'status', label: 'Status', dataPath: 'status', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'totalTrolleys', label: 'Trolleys Processed', dataPath: 'trolleys.length', dataType: 'NUMBER', sortable: false, exportable: true, displayOrder: 3 },
      { columnKey: 'operatorName', label: 'Operator Name', dataPath: 'operatorName', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 4 },
      { columnKey: 'startTime', label: 'Start Time', dataPath: 'startTime', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 5 },
      { columnKey: 'endTime', label: 'End Time', dataPath: 'endTime', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 6 },
    ],
  },
  {
    reportKey: 'HEATING_REPORT',
    label: 'Heating Report',
    dataSourceModule: 'Module 12 / Heating',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'production_manager', 'production_supervisor', 'qc_inspector'],
    active: true,
    columns: [
      { columnKey: 'heatingRunNo', label: 'Heating Run No', dataPath: 'heatingRunNo', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'status', label: 'Status', dataPath: 'status', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'chamberTemperature', label: 'Temperature (°C)', dataPath: 'actualTemperature', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'holdTimeMinutes', label: 'Hold Time (mins)', dataPath: 'actualHoldTime', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 4 },
      { columnKey: 'operatorName', label: 'Operator Name', dataPath: 'operatorName', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 5 },
      { columnKey: 'startTime', label: 'Start Time', dataPath: 'startTime', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 6 },
    ],
  },
  {
    reportKey: 'COATING_REPORT',
    label: 'Coating Report',
    dataSourceModule: 'Module 13 / Coating',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'production_manager', 'production_supervisor', 'qc_inspector'],
    active: true,
    columns: [
      { columnKey: 'coatingRunNo', label: 'Coating Run No', dataPath: 'coatingRunNo', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'challanNo', label: 'Challan No', dataPath: 'challanNo', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'item', label: 'Item Name', dataPath: 'item', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'customerName', label: 'Customer Name', dataPath: 'customerName', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 4 },
      { columnKey: 'powderColourCode', label: 'Powder Shade', dataPath: 'powderColourCode', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 5 },
      { columnKey: 'actualPiecesCoated', label: 'Pieces Coated', dataPath: 'actualPiecesCoated', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 6 },
      { columnKey: 'boothOperatorName', label: 'Booth Operator', dataPath: 'boothOperatorName', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 7 },
      { columnKey: 'status', label: 'Status', dataPath: 'status', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 8 },
      { columnKey: 'parameterDeviationFlag', label: 'Has Deviation', dataPath: 'parameterDeviationFlag', dataType: 'BOOLEAN', sortable: true, exportable: true, displayOrder: 9 },
    ],
  },
  {
    reportKey: 'OVEN_REPORT',
    label: 'Oven Report',
    dataSourceModule: 'Module 14 / Oven',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'production_manager', 'production_supervisor', 'qc_inspector'],
    active: true,
    columns: [
      { columnKey: 'ovenRunNo', label: 'Oven Run No', dataPath: 'ovenRunNo', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'status', label: 'Status', dataPath: 'status', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'actualPeakTemp', label: 'Peak Temp (°C)', dataPath: 'actualPeakTemp', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'actualCuringTime', label: 'Curing Time (mins)', dataPath: 'actualCuringTime', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 4 },
      { columnKey: 'operatorName', label: 'Operator Name', dataPath: 'operatorName', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 5 },
      { columnKey: 'startTime', label: 'Start Time', dataPath: 'startTime', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 6 },
      { columnKey: 'endTime', label: 'End Time', dataPath: 'endTime', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 7 },
    ],
  },
  {
    reportKey: 'QC_REPORT',
    label: 'QC Report',
    dataSourceModule: 'Module 15 / Quality Control',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'production_manager', 'production_supervisor', 'qc_inspector'],
    active: true,
    columns: [
      { columnKey: 'qcNumber', label: 'QC Inspection No', dataPath: 'qcNumber', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'status', label: 'QC Decision', dataPath: 'status', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'passedQty', label: 'Passed Qty', dataPath: 'passedQty', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'rejectedQty', label: 'Rejected Qty', dataPath: 'rejectedQty', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 4 },
      { columnKey: 'reworkQty', label: 'Rework Qty', dataPath: 'reworkQty', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 5 },
      { columnKey: 'inspectedByName', label: 'Inspector', dataPath: 'inspectedByName', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 6 },
      { columnKey: 'inspectionDate', label: 'Inspection Date', dataPath: 'createdAt', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 7 },
    ],
  },
  {
    reportKey: 'QC_LAB_TEST_REPORT',
    label: 'QC Laboratory Test Report',
    dataSourceModule: 'Module 16 / QC Laboratory',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'qc_inspector'],
    active: false,
    columns: [],
  },
  {
    reportKey: 'COLOUR_INVENTORY_REPORT',
    label: 'Colour Inventory Report',
    dataSourceModule: 'Module 17 / Colour Inventory',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'store_keeper'],
    active: false,
    columns: [],
  },
  {
    reportKey: 'CHEMICAL_INVENTORY_REPORT',
    label: 'Chemical Inventory Report',
    dataSourceModule: 'Module 18 / Chemical Inventory',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'store_keeper', 'purchase_manager'],
    active: true,
    columns: [
      { columnKey: 'chemicalCode', label: 'Chemical Code', dataPath: 'chemicalCode', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'chemicalName', label: 'Chemical Name', dataPath: 'chemicalName', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'uom', label: 'UOM', dataPath: 'uom', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'openingQty', label: 'Opening Qty', dataPath: 'openingQty', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 4 },
      { columnKey: 'receivedQty', label: 'Received Qty', dataPath: 'receivedQty', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 5 },
      { columnKey: 'consumedQty', label: 'Consumed Qty', dataPath: 'consumedQty', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 6 },
      { columnKey: 'adjustedInQty', label: 'Adjusted In', dataPath: 'adjustedInQty', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 7 },
      { columnKey: 'adjustedOutQty', label: 'Adjusted Out', dataPath: 'adjustedOutQty', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 8 },
      { columnKey: 'closingQty', label: 'Closing Qty', dataPath: 'closingQty', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 9 },
      { columnKey: 'stockStatus', label: 'Stock Status', dataPath: 'stockStatus', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 10 },
    ],
  },
  {
    reportKey: 'PACKING_MATERIAL_INVENTORY_REPORT',
    label: 'Packing Material Inventory Report',
    dataSourceModule: 'Module 19 / Packing Material',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'materialName', direction: 1 },
    applicableRoles: ['admin', 'management', 'store_keeper', 'stores_manager'],
    active: true,
    columns: [
      { columnKey: 'materialCode', label: 'Material Code', dataPath: 'materialCode', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'materialName', label: 'Material Name', dataPath: 'materialName', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'categoryName', label: 'Category', dataPath: 'categoryName', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'uom', label: 'UoM', dataPath: 'uom', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 4 },
      { columnKey: 'openingStock', label: 'Opening Stock', dataPath: 'openingStock', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 5 },
      { columnKey: 'receivedQty', label: 'Received Qty', dataPath: 'receivedQty', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 6 },
      { columnKey: 'consumedQty', label: 'Consumed Qty', dataPath: 'consumedQty', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 7 },
      { columnKey: 'adjustedQty', label: 'Adjusted Qty', dataPath: 'adjustedQty', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 8 },
      { columnKey: 'closingStock', label: 'Closing Stock', dataPath: 'closingStock', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 9 },
      { columnKey: 'stockStatus', label: 'Stock Status', dataPath: 'stockStatus', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 10 },
    ],
  },
  {
    reportKey: 'GENERAL_INVENTORY_REPORT',
    label: 'General Inventory Report',
    dataSourceModule: 'Module 20 / General Inventory',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'store_keeper', 'stores_manager'],
    active: true,
    columns: [
      { columnKey: 'category', label: 'Category', dataPath: 'category', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'source', label: 'Source', dataPath: 'source', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'itemCode', label: 'Item Code', dataPath: 'itemCode', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'itemName', label: 'Item Name', dataPath: 'itemName', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 4 },
      { columnKey: 'uom', label: 'UOM', dataPath: 'uom', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 5 },
      { columnKey: 'openingQty', label: 'Opening Qty', dataPath: 'openingQty', dataType: 'NUMBER', sortable: false, exportable: true, displayOrder: 6 },
      { columnKey: 'receivedQty', label: 'Received Qty', dataPath: 'receivedQty', dataType: 'NUMBER', sortable: false, exportable: true, displayOrder: 7 },
      { columnKey: 'consumedQty', label: 'Consumed Qty', dataPath: 'consumedQty', dataType: 'NUMBER', sortable: false, exportable: true, displayOrder: 8 },
      { columnKey: 'adjustedQty', label: 'Adjusted Qty', dataPath: 'adjustedQty', dataType: 'NUMBER', sortable: false, exportable: true, displayOrder: 9 },
      { columnKey: 'transferredInQty', label: 'Transfer In', dataPath: 'transferredInQty', dataType: 'NUMBER', sortable: false, exportable: true, displayOrder: 10 },
      { columnKey: 'transferredOutQty', label: 'Transfer Out', dataPath: 'transferredOutQty', dataType: 'NUMBER', sortable: false, exportable: true, displayOrder: 11 },
      { columnKey: 'closingQty', label: 'Closing Qty', dataPath: 'closingQty', dataType: 'NUMBER', sortable: false, exportable: true, displayOrder: 12 },
    ],
  },
  {
    reportKey: 'PROCUREMENT_REPORT',
    label: 'Procurement Report',
    dataSourceModule: 'Module 21 / Procurement',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'purchase_manager'],
    active: false,
    columns: [],
  },
  {
    reportKey: 'VENDOR_REPORT',
    label: 'Vendor Report',
    dataSourceModule: 'Module 22 / Vendor Master',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'purchase_manager'],
    active: false,
    columns: [],
  },
  {
    reportKey: 'PACKING_REPORT',
    label: 'Packing Report',
    dataSourceModule: 'Module 23 / Packing Management',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'production_manager', 'dispatch_manager'],
    active: true,
    columns: [
      { columnKey: 'bundleNumber', label: 'Bundle Number', dataPath: 'bundleNumber', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'totalPieces', label: 'Pieces in Bundle', dataPath: 'totalPieces', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'packingTypeName', label: 'Packing Type', dataPath: 'packingTypeName', dataType: 'STRING', sortable: false, exportable: true, displayOrder: 3 },
      { columnKey: 'status', label: 'Bundle Status', dataPath: 'status', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 4 },
      { columnKey: 'packedByName', label: 'Packed By', dataPath: 'packedByName', dataType: 'STRING', sortable: false, exportable: true, displayOrder: 5 },
      { columnKey: 'createdAt', label: 'Packing Date', dataPath: 'createdAt', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 6 },
    ],
  },
  {
    reportKey: 'STICKER_QR_REPORT',
    label: 'Sticker / QR Report',
    dataSourceModule: 'Module 24 / Sticker QR',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'production_manager', 'dispatch_manager'],
    active: true,
    columns: [
      { columnKey: 'stickerNumber', label: 'Sticker Number', dataPath: 'stickerNumber', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'qrCodeValue', label: 'QR Code Value', dataPath: 'qrCodeValue', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'status', label: 'Status', dataPath: 'status', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'scannedCount', label: 'Total Scans', dataPath: 'scannedCount', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 4 },
      { columnKey: 'createdAt', label: 'Generated At', dataPath: 'createdAt', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 5 },
    ],
  },
  {
    reportKey: 'DISPATCH_LOADING_REPORT',
    label: 'Dispatch / Loading Report',
    dataSourceModule: 'Module 25 / Dispatch Loading',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'dispatch_manager', 'sales_manager'],
    active: true,
    columns: [
      { columnKey: 'dispatchLoadNo', label: 'Dispatch Load No', dataPath: 'dispatchLoadNo', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'customerName', label: 'Customer Name', dataPath: 'customerName', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'vehicleNumber', label: 'Vehicle Number', dataPath: 'vehicleNumber', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'driverName', label: 'Driver Name', dataPath: 'driverName', dataType: 'STRING', sortable: false, exportable: true, displayOrder: 4 },
      { columnKey: 'status', label: 'Dispatch Status', dataPath: 'status', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 5 },
      { columnKey: 'loadedQuantity', label: 'Loaded Quantity', dataPath: 'loadedQuantity', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 6 },
      { columnKey: 'dispatchDate', label: 'Dispatch Date', dataPath: 'createdAt', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 7 },
    ],
  },
  {
    reportKey: 'BILLING_REPORT',
    label: 'Billing Report',
    dataSourceModule: 'Module 28 / Billing & Accounts',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'accounts_manager', 'sales_manager'],
    active: true,
    columns: [
      { columnKey: 'invoiceNumber', label: 'Invoice Number', dataPath: 'invoiceNumber', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'customerName', label: 'Customer Name', dataPath: 'customerId.customerName', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'customerCode', label: 'Customer Code', dataPath: 'customerId.customerCode', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'subtotal', label: 'Subtotal (₹)', dataPath: 'subtotal', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 4 },
      { columnKey: 'gstAmount', label: 'GST Amount (₹)', dataPath: 'gstAmount', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 5 },
      { columnKey: 'totalAmount', label: 'Total Amount (₹)', dataPath: 'totalAmount', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 6 },
      { columnKey: 'outstandingBalance', label: 'Balance Due (₹)', dataPath: 'outstandingBalance', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 7 },
      { columnKey: 'invoiceStatus', label: 'Status', dataPath: 'invoiceStatus', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 8 },
      { columnKey: 'dueDate', label: 'Due Date', dataPath: 'dueDate', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 9 },
      { columnKey: 'createdAt', label: 'Invoice Date', dataPath: 'createdAt', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 10 },
    ],
  },
  {
    reportKey: 'PAYMENT_FOLLOWUP_REPORT',
    label: 'Payment Follow-up Report',
    dataSourceModule: 'Module 29 / Payment Follow-Up',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'accounts_manager', 'sales_manager'],
    active: true,
    columns: [
      { columnKey: 'invoiceNumber', label: 'Invoice Number', dataPath: 'invoiceNumber', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'customerName', label: 'Customer Name', dataPath: 'customerId.customerName', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'totalAmount', label: 'Invoice Total (₹)', dataPath: 'totalAmount', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'outstandingBalance', label: 'Balance Due (₹)', dataPath: 'outstandingBalance', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 4 },
      { columnKey: 'dueDate', label: 'Due Date', dataPath: 'dueDate', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 5 },
      { columnKey: 'daysOverdue', label: 'Days Overdue', dataPath: 'followUpSchedule.daysOverdue', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 6 },
      { columnKey: 'escalationLevel', label: 'Escalation Level', dataPath: 'followUpSchedule.escalationLevel', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 7 },
      { columnKey: 'followUpStatus', label: 'Schedule Status', dataPath: 'followUpSchedule.status', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 8 },
    ],
  },
  {
    reportKey: 'OUTSTANDING_REPORT',
    label: 'Outstanding Report',
    dataSourceModule: 'Module 28 / Billing & Accounts',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'dueDate', direction: 1 },
    applicableRoles: ['admin', 'management', 'accounts_manager', 'sales_manager'],
    active: true,
    columns: [
      { columnKey: 'invoiceNumber', label: 'Invoice Number', dataPath: 'invoiceNumber', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'customerName', label: 'Customer Name', dataPath: 'customerId.customerName', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'totalAmount', label: 'Invoice Total (₹)', dataPath: 'totalAmount', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'outstandingBalance', label: 'Outstanding (₹)', dataPath: 'outstandingBalance', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 4 },
      { columnKey: 'dueDate', label: 'Due Date', dataPath: 'dueDate', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 5 },
      { columnKey: 'invoiceStatus', label: 'Invoice Status', dataPath: 'invoiceStatus', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 6 },
    ],
  },
  {
    reportKey: 'ACCOUNT_REPORT',
    label: 'Account Report',
    dataSourceModule: 'Module 28 / Customer Ledger',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'accounts_manager'],
    active: true,
    columns: [
      { columnKey: 'customerName', label: 'Customer Name', dataPath: 'customerId.customerName', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'entryType', label: 'Entry Type', dataPath: 'entryType', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'amount', label: 'Amount (₹)', dataPath: 'amount', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'runningBalance', label: 'Running Balance (₹)', dataPath: 'runningBalance', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 4 },
      { columnKey: 'referenceNumber', label: 'Reference Number', dataPath: 'referenceNumber', dataType: 'STRING', sortable: false, exportable: true, displayOrder: 5 },
      { columnKey: 'entryDate', label: 'Entry Date', dataPath: 'createdAt', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 6 },
    ],
  },
  {
    reportKey: 'ATTENDANCE_REPORT',
    label: 'Attendance Report',
    dataSourceModule: 'Module 26 / HR & Attendance',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management'],
    active: false,
    columns: [],
  },
  {
    reportKey: 'TASK_REPORT',
    label: 'Task Report',
    dataSourceModule: 'Module 27 / Task Management',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'sales_manager', 'sales_executive'],
    active: true,
    columns: [
      { columnKey: 'title', label: 'Task Title', dataPath: 'title', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'assignedTo', label: 'Assigned To', dataPath: 'assignedTo.name', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'assignedBy', label: 'Assigned By', dataPath: 'assignedBy.name', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'priority', label: 'Priority', dataPath: 'priority', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 4 },
      { columnKey: 'status', label: 'Status', dataPath: 'status', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 5 },
      { columnKey: 'dueDate', label: 'Due Date', dataPath: 'dueDate', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 6 },
      { columnKey: 'isOnTime', label: 'On Time?', dataPath: 'isOnTime', dataType: 'BOOLEAN', sortable: true, exportable: true, displayOrder: 7 },
    ],
  },
  {
    reportKey: 'ACTUAL_VS_EXPECTED_REPORT',
    label: 'Actual vs Expected Production Report',
    dataSourceModule: 'Modules 13 & 14 / Coating & Oven',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'production_manager', 'production_supervisor', 'qc_inspector'],
    active: true,
    columns: [
      { columnKey: 'coatingRunNo', label: 'Run Number', dataPath: 'coatingRunNo', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'powderColourCode', label: 'Powder Shade', dataPath: 'powderColourCode', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'actualPiecesCoated', label: 'Pieces Produced', dataPath: 'actualPiecesCoated', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'parameterDeviationFlag', label: 'Parameter Deviated?', dataPath: 'parameterDeviationFlag', dataType: 'BOOLEAN', sortable: true, exportable: true, displayOrder: 4 },
      { columnKey: 'status', label: 'Run Status', dataPath: 'status', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 5 },
      { columnKey: 'createdAt', label: 'Date', dataPath: 'createdAt', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 6 },
    ],
  },
  {
    reportKey: 'MATERIAL_CONSUMPTION_REPORT',
    label: 'Material Consumption Report',
    dataSourceModule: 'Module 6 & 13 / Material Consumption',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'production_manager', 'store_keeper'],
    active: true,
    columns: [
      { columnKey: 'coatingRunNo', label: 'Run No', dataPath: 'coatingRunNo', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'powderColourCode', label: 'Powder Code', dataPath: 'powderColourCode', dataType: 'STRING', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'actualPiecesCoated', label: 'Coated Pieces', dataPath: 'actualPiecesCoated', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'conveyorSpeed', label: 'Conveyor Speed', dataPath: 'conveyorSpeed', dataType: 'NUMBER', sortable: false, exportable: true, displayOrder: 4 },
      { columnKey: 'createdAt', label: 'Run Date', dataPath: 'createdAt', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 5 },
    ],
  },
  {
    reportKey: 'PRODUCTION_EFFICIENCY_REPORT',
    label: 'Production Efficiency Report',
    dataSourceModule: 'Composite / Operations Efficiency',
    dateFilterField: 'createdAt',
    defaultSort: { field: 'createdAt', direction: -1 },
    applicableRoles: ['admin', 'management', 'production_manager', 'plant_head'],
    active: true,
    columns: [
      { columnKey: 'date', label: 'Date', dataPath: 'date', dataType: 'DATE', sortable: true, exportable: true, displayOrder: 1 },
      { columnKey: 'coatingRuns', label: 'Coating Runs', dataPath: 'coatingRuns', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 2 },
      { columnKey: 'piecesCoated', label: 'Total Pieces Coated', dataPath: 'piecesCoated', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 3 },
      { columnKey: 'qcPassRate', label: 'QC Pass Rate (%)', dataPath: 'qcPassRate', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 4 },
      { columnKey: 'piecesDispatched', label: 'Pieces Dispatched', dataPath: 'piecesDispatched', dataType: 'NUMBER', sortable: true, exportable: true, displayOrder: 5 },
    ],
  },
];

/**
 * Ensure all 29 reports are seeded in SystemConfig under REPORT_DEFINITIONS_MASTER
 */
const ensureReportsSeeded = async () => {
  try {
    let config = await SystemConfig.findOne({ key: CONFIG_KEY });
    if (!config) {
      config = await SystemConfig.create({
        key: CONFIG_KEY,
        extraSettings: { reports: CATALOG_REPORTS },
      });
      return config.extraSettings.reports;
    }

    const existingReports = config.extraSettings?.reports || [];
    const existingKeys = new Set(existingReports.map((r) => r.reportKey));

    let updated = false;
    for (const catReport of CATALOG_REPORTS) {
      const existing = existingReports.find((r) => r.reportKey === catReport.reportKey);
      if (!existing) {
        existingReports.push(catReport);
        updated = true;
      } else {
        // Synchronize default columns if empty or missing
        if (!existing.columns || existing.columns.length === 0) {
          existing.columns = catReport.columns;
          updated = true;
        }
      }
    }

    if (updated) {
      config.extraSettings = { ...config.extraSettings, reports: existingReports };
      config.markModified('extraSettings');
      await config.save();
    }

    return config.extraSettings.reports;
  } catch (err) {
    console.error('[ReportMasterService] Error ensuring reports seeded:', err.message);
    return CATALOG_REPORTS;
  }
};

const KEY_ALIASES = {
  BILLING_INVOICE_REPORT: 'BILLING_REPORT',
  PRODUCTION_QC_REPORT: 'QC_REPORT',
  DISPATCH_REPORT: 'DISPATCH_LOADING_REPORT',
  CUSTOMER_OUTSTANDING_REPORT: 'OUTSTANDING_REPORT',
  COLLECTION_AGING_REPORT: 'PAYMENT_FOLLOWUP_REPORT',
  PACKING_SLIP_REPORT: 'PACKING_REPORT',
  HEATING_CHAMBER_REPORT: 'HEATING_REPORT',
  COATING_CONVEYOR_REPORT: 'COATING_REPORT',
  OVEN_CURING_REPORT: 'OVEN_REPORT',
  PENDING_TASKS_REPORT: 'TASK_REPORT',
  CHEMICAL_BATH_REPORT: 'CHEMICAL_INVENTORY_REPORT',
  ANODIZING_PROCESS_REPORT: 'QC_LAB_TEST_REPORT',
};

/**
 * Get all report definitions
 */
const getAllReports = async () => {
  const reports = await ensureReportsSeeded();
  return reports || CATALOG_REPORTS;
};

/**
 * Get reports accessible to a specific user role
 */
const getReportsForRole = async (userRole = 'sales_executive', includeInactive = false) => {
  const all = await getAllReports();
  const roleLower = String(userRole).toLowerCase();

  return all.filter((r) => {
    if (roleLower === 'admin' || roleLower === 'management') return true;
    if (!includeInactive && !r.active) return false;
    return (
      r.applicableRoles &&
      r.applicableRoles.some((role) => role.toLowerCase() === roleLower)
    );
  });
};

/**
 * Get single report definition by reportKey (supports aliases)
 */
const getReportDefinition = async (reportKey) => {
  if (!reportKey) return null;
  const all = await getAllReports();
  const rawKey = reportKey.toUpperCase();
  const normalizedKey = KEY_ALIASES[rawKey] || rawKey;
  return all.find((r) => r.reportKey === normalizedKey || r.reportKey === rawKey) || null;
};

/**
 * Get columns for a report
 */
const getReportColumns = async (reportKey) => {
  const def = await getReportDefinition(reportKey);
  if (!def) return [];
  return (def.columns || []).sort((a, b) => a.displayOrder - b.displayOrder);
};

/**
 * Update report definition (Admin only)
 */
const updateReportDefinition = async (reportKey, updates) => {
  let config = await SystemConfig.findOne({ key: CONFIG_KEY });
  if (!config) {
    await ensureReportsSeeded();
    config = await SystemConfig.findOne({ key: CONFIG_KEY });
  }

  const reports = config.extraSettings?.reports || [];
  const idx = reports.findIndex((r) => r.reportKey === reportKey.toUpperCase());

  if (idx === -1) {
    throw new Error(`Report definition '${reportKey}' not found`);
  }

  const current = reports[idx];
  reports[idx] = {
    ...current,
    label: updates.label !== undefined ? updates.label : current.label,
    applicableRoles: updates.applicableRoles !== undefined ? updates.applicableRoles : current.applicableRoles,
    dateFilterField: updates.dateFilterField !== undefined ? updates.dateFilterField : current.dateFilterField,
    defaultSort: updates.defaultSort !== undefined ? updates.defaultSort : current.defaultSort,
    active: updates.active !== undefined ? updates.active : current.active,
    updatedAt: new Date(),
  };

  config.extraSettings = { ...config.extraSettings, reports };
  config.markModified('extraSettings');
  await config.save();

  return reports[idx];
};

/**
 * Update a column definition in a report (Admin only)
 */
const updateColumnDefinition = async (reportKey, columnKey, updates) => {
  let config = await SystemConfig.findOne({ key: CONFIG_KEY });
  if (!config) {
    await ensureReportsSeeded();
    config = await SystemConfig.findOne({ key: CONFIG_KEY });
  }

  const reports = config.extraSettings?.reports || [];
  const repIdx = reports.findIndex((r) => r.reportKey === reportKey.toUpperCase());

  if (repIdx === -1) {
    throw new Error(`Report definition '${reportKey}' not found`);
  }

  const columns = reports[repIdx].columns || [];
  const colIdx = columns.findIndex((c) => c.columnKey === columnKey);

  if (colIdx === -1) {
    // Add new column
    columns.push({
      columnKey,
      label: updates.label || columnKey,
      dataPath: updates.dataPath || columnKey,
      dataType: updates.dataType || 'STRING',
      sortable: updates.sortable !== undefined ? updates.sortable : true,
      exportable: updates.exportable !== undefined ? updates.exportable : true,
      displayOrder: updates.displayOrder || columns.length + 1,
    });
  } else {
    // Update existing
    columns[colIdx] = {
      ...columns[colIdx],
      ...updates,
    };
  }

  reports[repIdx].columns = columns;
  config.extraSettings = { ...config.extraSettings, reports };
  config.markModified('extraSettings');
  await config.save();

  return columns[colIdx !== -1 ? colIdx : columns.length - 1];
};

module.exports = {
  CATALOG_REPORTS,
  ensureReportsSeeded,
  getAllReports,
  getReportsForRole,
  getReportDefinition,
  getReportColumns,
  updateReportDefinition,
  updateColumnDefinition,
};
