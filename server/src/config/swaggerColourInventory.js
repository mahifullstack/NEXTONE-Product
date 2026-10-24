/**
 * OpenAPI 3.0 Documentation Definitions for Colour Inventory Management Module
 */

const colourInventoryTags = [
  {
    name: 'Colour Inventory Management',
    description:
      'Colour / Powder Master, Stock Receiving, Batch Lot Management, Available/Reserved/Consumed Tracking, FEFO Allocation, Stock Adjustments, Planned vs Actual Consumption, Expiry & Low-Stock Alerts, and Real-time Auditing.',
  },
];

const colourInventorySchemas = {
  ColourMaster: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '67a8bf129031ef001a4e21a1' },
      colourName: { type: 'string', example: 'Traffic White Pure Gloss' },
      colourCode: { type: 'string', example: 'RAL 9016' },
      powderType: { type: 'string', example: 'Polyester' },
      description: { type: 'string', example: 'Exterior grade polyester powder for architectural panels' },
      supplierId: { type: 'string', example: '67a8bf129031ef001a4e2100' },
      supplierName: { type: 'string', example: 'AkzoNobel Coatings' },
      unit: { type: 'string', example: 'kg' },
      minimumStock: { type: 'number', example: 50 },
      reorderLevel: { type: 'number', example: 100 },
      isActive: { type: 'boolean', example: true },
      stockSummary: {
        type: 'object',
        properties: {
          totalReceived: { type: 'number', example: 500 },
          totalAvailable: { type: 'number', example: 380 },
          totalReserved: { type: 'number', example: 50 },
          totalConsumed: { type: 'number', example: 70 },
          batchCount: { type: 'number', example: 3 },
          isLowStock: { type: 'boolean', example: false },
        },
      },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },

  ColourMasterInput: {
    type: 'object',
    required: ['colourName', 'colourCode'],
    properties: {
      colourName: { type: 'string', example: 'Traffic White Pure Gloss' },
      colourCode: { type: 'string', example: 'RAL 9016' },
      powderType: { type: 'string', example: 'Polyester' },
      description: { type: 'string', example: 'Exterior grade polyester powder' },
      supplierId: { type: 'string', example: '67a8bf129031ef001a4e2100' },
      supplierName: { type: 'string', example: 'AkzoNobel Coatings' },
      unit: { type: 'string', default: 'kg', example: 'kg' },
      minimumStock: { type: 'number', default: 0, example: 50 },
      reorderLevel: { type: 'number', default: 0, example: 100 },
      isActive: { type: 'boolean', default: true },
    },
  },

  ColourBatch: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '67a8bf129031ef001a4e21b2' },
      colourId: { type: 'string', example: '67a8bf129031ef001a4e21a1' },
      batchNumber: { type: 'string', example: 'BATCH-2026-001' },
      receivedQuantity: { type: 'number', example: 100 },
      availableQuantity: { type: 'number', example: 80 },
      reservedQuantity: { type: 'number', example: 15 },
      consumedQuantity: { type: 'number', example: 5 },
      unit: { type: 'string', example: 'kg' },
      receivedDate: { type: 'string', format: 'date-time' },
      expiryDate: { type: 'string', format: 'date-time' },
      isExpired: { type: 'boolean', example: false },
      daysUntilExpiry: { type: 'number', example: 120 },
      purchaseReference: { type: 'string', example: 'PO-2026-9041' },
      remarks: { type: 'string', example: 'Initial lot received' },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },

  ColourBatchReceiveInput: {
    type: 'object',
    required: ['colourId', 'batchNumber', 'receivedQuantity'],
    properties: {
      colourId: { type: 'string', example: '67a8bf129031ef001a4e21a1' },
      batchNumber: { type: 'string', example: 'BATCH-2026-001' },
      receivedQuantity: { type: 'number', example: 100 },
      receivedDate: { type: 'string', format: 'date', example: '2026-10-12' },
      expiryDate: { type: 'string', format: 'date', example: '2027-10-12' },
      supplierId: { type: 'string', example: '67a8bf129031ef001a4e2100' },
      supplierName: { type: 'string', example: 'AkzoNobel Coatings' },
      purchaseReference: { type: 'string', example: 'PO-2026-9041' },
      remarks: { type: 'string', example: 'Inspected upon arrival' },
      idempotencyKey: { type: 'string', example: 'RECEIVE_REQ_78192' },
    },
  },

  ColourStockTransaction: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '67a8bf129031ef001a4e21c3' },
      colourId: { type: 'string', example: '67a8bf129031ef001a4e21a1' },
      batchId: { type: 'string', example: '67a8bf129031ef001a4e21b2' },
      transactionType: {
        type: 'string',
        enum: ['OPENING', 'RECEIVE', 'RESERVE', 'RELEASE', 'CONSUME', 'ADJUSTMENT_IN', 'ADJUSTMENT_OUT'],
        example: 'RECEIVE',
      },
      quantity: { type: 'number', example: 100 },
      unit: { type: 'string', example: 'kg' },
      referenceType: { type: 'string', example: 'PURCHASE_RECEIPT' },
      referenceId: { type: 'string', example: 'PO-2026-9041' },
      quantityBefore: { type: 'number', example: 0 },
      quantityAfter: { type: 'number', example: 100 },
      stockSnapshot: {
        type: 'object',
        properties: {
          availableBefore: { type: 'number', example: 0 },
          availableAfter: { type: 'number', example: 100 },
          reservedBefore: { type: 'number', example: 0 },
          reservedAfter: { type: 'number', example: 0 },
          consumedBefore: { type: 'number', example: 0 },
          consumedAfter: { type: 'number', example: 0 },
        },
      },
      performedBy: { type: 'string', example: '67a8bf129031ef001a4e2099' },
      remarks: { type: 'string', example: 'Stock received' },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },

  ColourReservationInput: {
    type: 'object',
    required: ['quantity'],
    properties: {
      colourId: { type: 'string', description: 'Colour ID for FEFO auto-allocation across batches', example: '67a8bf129031ef001a4e21a1' },
      batchId: { type: 'string', description: 'Optional specific batch ID to reserve from', example: '67a8bf129031ef001a4e21b2' },
      quantity: { type: 'number', example: 20 },
      productionReference: { type: 'string', example: 'LOT-2026-1049' },
      remarks: { type: 'string', example: 'Reserved for Lot 1049 powder coating' },
      idempotencyKey: { type: 'string', example: 'RES_KEY_9812' },
    },
  },

  ColourReleaseInput: {
    type: 'object',
    required: ['batchId', 'quantity'],
    properties: {
      batchId: { type: 'string', example: '67a8bf129031ef001a4e21b2' },
      quantity: { type: 'number', example: 5 },
      remarks: { type: 'string', example: 'Excess reservation released back to available pool' },
    },
  },

  ColourConsumptionInput: {
    type: 'object',
    required: ['quantity'],
    properties: {
      colourId: { type: 'string', example: '67a8bf129031ef001a4e21a1' },
      batchId: { type: 'string', example: '67a8bf129031ef001a4e21b2' },
      quantity: { type: 'number', example: 10 },
      fromReserved: { type: 'boolean', default: false, example: true },
      productionReference: { type: 'string', example: 'LOT-2026-1049' },
      remarks: { type: 'string', example: 'Actual powder consumed in Booth 1' },
    },
  },

  ColourAdjustmentInput: {
    type: 'object',
    required: ['batchId', 'adjustmentType', 'quantity', 'reason'],
    properties: {
      batchId: { type: 'string', example: '67a8bf129031ef001a4e21b2' },
      adjustmentType: { type: 'string', enum: ['ADJUSTMENT_IN', 'ADJUSTMENT_OUT'], example: 'ADJUSTMENT_OUT' },
      quantity: { type: 'number', example: 2.5 },
      reason: { type: 'string', example: 'Audited physical count correction due to spillage' },
      remarks: { type: 'string', example: 'Approved by Plant Manager' },
    },
  },

  ColourConsumptionPlanInput: {
    type: 'object',
    required: ['colourId', 'plannedQuantity'],
    properties: {
      colourId: { type: 'string', example: '67a8bf129031ef001a4e21a1' },
      plannedQuantity: { type: 'number', example: 25 },
      productionReference: { type: 'string', example: 'PLAN-OCT-2026-004' },
      remarks: { type: 'string', example: 'Estimated powder for 500 pcs profile' },
    },
  },

  ColourActualConsumptionInput: {
    type: 'object',
    required: ['actualQuantity'],
    properties: {
      consumptionId: { type: 'string', example: '67a8bf129031ef001a4e21d4' },
      colourId: { type: 'string', example: '67a8bf129031ef001a4e21a1' },
      batchId: { type: 'string', example: '67a8bf129031ef001a4e21b2' },
      actualQuantity: { type: 'number', example: 27.5 },
      fromReserved: { type: 'boolean', default: false },
      remarks: { type: 'string', example: 'Actual run consumption recorded' },
    },
  },

  DashboardSummary: {
    type: 'object',
    properties: {
      totalActiveColours: { type: 'number', example: 18 },
      totalAvailableStock: { type: 'number', example: 1420.5 },
      totalReservedStock: { type: 'number', example: 180.0 },
      totalConsumedStock: { type: 'number', example: 3450.2 },
      totalReceivedStock: { type: 'number', example: 5050.7 },
      totalBatches: { type: 'number', example: 42 },
      lowStockCount: { type: 'number', example: 3 },
      expiringBatchesCount: { type: 'number', example: 2 },
      expiredBatchesCount: { type: 'number', example: 1 },
    },
  },
};

const colourInventoryPaths = {
  '/api/colour-inventory/colours': {
    post: {
      tags: ['Colour Inventory Management'],
      summary: 'Create a new Colour / Powder Master record',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ColourMasterInput' } } },
      },
      responses: {
        201: { description: 'Colour created successfully' },
        400: { description: 'Validation error or duplicate colour code' },
      },
    },
    get: {
      tags: ['Colour Inventory Management'],
      summary: 'Get all colours with filters, search, sorting and pagination',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Search name, code or powder type' },
        { name: 'colourCode', in: 'query', schema: { type: 'string' } },
        { name: 'powderType', in: 'query', schema: { type: 'string' } },
        { name: 'isActive', in: 'query', schema: { type: 'boolean' } },
        { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
      ],
      responses: {
        200: { description: 'Colours list with stock summary' },
      },
    },
  },

  '/api/colour-inventory/colours/{id}': {
    get: {
      tags: ['Colour Inventory Management'],
      summary: 'Get colour details with stock summary and batch list',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Colour details and stock figures' },
        404: { description: 'Colour not found' },
      },
    },
    put: {
      tags: ['Colour Inventory Management'],
      summary: 'Update colour master details',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ColourMasterInput' } } },
      },
      responses: {
        200: { description: 'Colour updated successfully' },
      },
    },
    delete: {
      tags: ['Colour Inventory Management'],
      summary: 'Delete colour (Only if no stock or transaction history exists)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Colour deleted successfully' },
        400: { description: 'Cannot delete colour with transaction history' },
      },
    },
  },

  '/api/colour-inventory/colours/{id}/status': {
    patch: {
      tags: ['Colour Inventory Management'],
      summary: 'Activate or deactivate a colour',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { type: 'object', properties: { isActive: { type: 'boolean' } } } } },
      },
      responses: {
        200: { description: 'Status updated' },
      },
    },
  },

  '/api/colour-inventory/colours/{id}/batches': {
    get: {
      tags: ['Colour Inventory Management'],
      summary: 'Get all batches for a specific colour',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'hasStock', in: 'query', schema: { type: 'boolean' } },
      ],
      responses: {
        200: { description: 'Batches list' },
      },
    },
  },

  '/api/colour-inventory/batches/receive': {
    post: {
      tags: ['Colour Inventory Management'],
      summary: 'Receive new stock and create a physical batch atomically',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ColourBatchReceiveInput' } } },
      },
      responses: {
        201: { description: 'Stock received and batch created' },
        400: { description: 'Validation failure' },
        409: { description: 'Duplicate batch number or idempotency key' },
      },
    },
  },

  '/api/colour-inventory/batches': {
    get: {
      tags: ['Colour Inventory Management'],
      summary: 'List batches with filtering, expiry flags, and pagination',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'colourId', in: 'query', schema: { type: 'string' } },
        { name: 'batchNumber', in: 'query', schema: { type: 'string' } },
        { name: 'isExpired', in: 'query', schema: { type: 'boolean' } },
        { name: 'expiringWithinDays', in: 'query', schema: { type: 'integer' } },
        { name: 'hasStock', in: 'query', schema: { type: 'boolean' } },
      ],
      responses: {
        200: { description: 'Batches retrieved' },
      },
    },
  },

  '/api/colour-inventory/batches/{id}': {
    get: {
      tags: ['Colour Inventory Management'],
      summary: 'Get individual batch details',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Batch details' },
        404: { description: 'Batch not found' },
      },
    },
  },

  '/api/colour-inventory/batches/{id}/transactions': {
    get: {
      tags: ['Colour Inventory Management'],
      summary: 'Get full immutable stock movement history for a batch',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Transaction history' },
      },
    },
  },

  '/api/colour-inventory/stock/reserve': {
    post: {
      tags: ['Colour Inventory Management'],
      summary: 'Reserve stock for production (Supports specific batch or FEFO auto-allocation)',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ColourReservationInput' } } },
      },
      responses: {
        200: { description: 'Stock reserved successfully' },
        400: { description: 'Insufficient stock or expired batch' },
      },
    },
  },

  '/api/colour-inventory/stock/release': {
    post: {
      tags: ['Colour Inventory Management'],
      summary: 'Release reserved stock back to available pool',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ColourReleaseInput' } } },
      },
      responses: {
        200: { description: 'Reserved stock released' },
        400: { description: 'Release quantity exceeds reserved quantity' },
      },
    },
  },

  '/api/colour-inventory/stock/consume': {
    post: {
      tags: ['Colour Inventory Management'],
      summary: 'Record physical stock consumption (from reserved or available pool)',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ColourConsumptionInput' } } },
      },
      responses: {
        200: { description: 'Stock consumed and transaction recorded' },
        400: { description: 'Insufficient stock or expired batch' },
      },
    },
  },

  '/api/colour-inventory/stock/adjust': {
    post: {
      tags: ['Colour Inventory Management'],
      summary: 'Perform authorized stock adjustment (ADJUSTMENT_IN / ADJUSTMENT_OUT)',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ColourAdjustmentInput' } } },
      },
      responses: {
        200: { description: 'Stock adjusted' },
        400: { description: 'Negative stock violation or missing reason' },
        403: { description: 'Unauthorized for stock adjustment' },
      },
    },
  },

  '/api/colour-inventory/consumption/plan': {
    post: {
      tags: ['Colour Inventory Management'],
      summary: 'Record planned colour consumption (Does NOT deduct stock)',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ColourConsumptionPlanInput' } } },
      },
      responses: {
        201: { description: 'Consumption plan recorded' },
      },
    },
  },

  '/api/colour-inventory/consumption/record-actual': {
    post: {
      tags: ['Colour Inventory Management'],
      summary: 'Record actual colour consumption against plan and deduct stock',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ColourActualConsumptionInput' } } },
      },
      responses: {
        200: { description: 'Actual consumption recorded and variance calculated' },
      },
    },
  },

  '/api/colour-inventory/reports/consumption': {
    get: {
      tags: ['Colour Inventory Management'],
      summary: 'Planned vs Actual Consumption Report with variance and difference analysis',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'colourId', in: 'query', schema: { type: 'string' } },
        { name: 'productionReference', in: 'query', schema: { type: 'string' } },
        { name: 'startDate', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'endDate', in: 'query', schema: { type: 'string', format: 'date' } },
      ],
      responses: {
        200: { description: 'Consumption variance report' },
      },
    },
  },

  '/api/colour-inventory/dashboard/summary': {
    get: {
      tags: ['Colour Inventory Management'],
      summary: 'Get dashboard overview metrics, live stock totals, and alert counts',
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'Dashboard metrics',
          content: { 'application/json': { schema: { $ref: '#/components/schemas/DashboardSummary' } } },
        },
      },
    },
  },

  '/api/colour-inventory/alerts/low-stock': {
    get: {
      tags: ['Colour Inventory Management'],
      summary: 'Get low stock alerts for colours at or below reorder threshold',
      security: [{ bearerAuth: [] }],
      responses: {
        200: { description: 'Low stock alerts list' },
      },
    },
  },

  '/api/colour-inventory/alerts/expiry': {
    get: {
      tags: ['Colour Inventory Management'],
      summary: 'Get batches nearing expiry and already expired batches',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'warningDays', in: 'query', schema: { type: 'integer', default: 30 }, description: 'Threshold days (default 30)' },
      ],
      responses: {
        200: { description: 'Expiry alerts list' },
      },
    },
  },

  '/api/colour-inventory/reports/stock': {
    get: {
      tags: ['Colour Inventory Management'],
      summary: 'Comprehensive Stock Summary Report by Colour and Batch',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'colourId', in: 'query', schema: { type: 'string' } },
        { name: 'search', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Stock report' },
      },
    },
  },

  '/api/colour-inventory/reports/transactions': {
    get: {
      tags: ['Colour Inventory Management'],
      summary: 'Stock Movement History Report with date, type, and user filters',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'colourId', in: 'query', schema: { type: 'string' } },
        { name: 'batchId', in: 'query', schema: { type: 'string' } },
        { name: 'transactionType', in: 'query', schema: { type: 'string' } },
        { name: 'startDate', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'endDate', in: 'query', schema: { type: 'string', format: 'date' } },
      ],
      responses: {
        200: { description: 'Transaction history report' },
      },
    },
  },
};

module.exports = {
  colourInventoryTags,
  colourInventorySchemas,
  colourInventoryPaths,
};
