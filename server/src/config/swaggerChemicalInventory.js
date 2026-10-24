/**
 * OpenAPI 3.0 Documentation Definitions for Module 18: Chemical Inventory Management
 */

const chemicalInventoryTags = [
  {
    name: 'Chemical Inventory Management',
    description:
      'Module 18: Chemical Master Data, FEFO Batch Receipts with Idempotency, Batch-wise Consumption Tracking, Actual vs Expected Usage, PENDING_STOCK Shortfall & Retries, Conditional Stock Adjustments, Expiry Early Warning & Daily Jobs, Low/Critical/Overstock Alerts, and Audit Logging.',
  },
];

const chemicalInventorySchemas = {
  ChemicalMaster: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '6accb75d90dd6e5f156ce32a' },
      chemicalCode: { type: 'string', example: 'DEG-421' },
      chemicalName: { type: 'string', example: 'Degrease Concentrate 421' },
      uom: { type: 'string', enum: ['KG', 'LTR'], example: 'LTR' },
      minimumStockQty: { type: 'number', example: 50.0 },
      maximumStockQty: { type: 'number', example: 500.0, nullable: true },
      reorderLevelQty: { type: 'number', example: 100.0 },
      expiryTracked: { type: 'boolean', example: true },
      expectedUsagePerProcess: { type: 'number', example: 5.25, nullable: true },
      preferredVendorIds: {
        type: 'array',
        items: { type: 'string' },
        example: ['6a9bbf8a4d990c0197440532'],
      },
      stockStatus: {
        type: 'string',
        enum: ['OK', 'LOW', 'CRITICAL', 'OVERSTOCK'],
        example: 'OK',
      },
      stockStatusUpdatedAt: { type: 'string', format: 'date-time' },
      usableAvailableQty: { type: 'number', example: 245.5 },
      expiredQty: { type: 'number', example: 20.0 },
      totalAvailableQty: { type: 'number', example: 265.5 },
      activeBatchesCount: { type: 'number', example: 3 },
      expiredBatchesCount: { type: 'number', example: 1 },
      active: { type: 'boolean', example: true },
      remarks: { type: 'string', example: 'Primary degreaser for Tank 1' },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },

  ChemicalMasterInput: {
    type: 'object',
    required: ['chemicalCode', 'chemicalName', 'uom'],
    properties: {
      chemicalCode: { type: 'string', example: 'DEG-421' },
      chemicalName: { type: 'string', example: 'Degrease Concentrate 421' },
      uom: { type: 'string', enum: ['KG', 'LTR'], example: 'LTR' },
      minimumStockQty: { type: 'number', default: 0, example: 50.0 },
      maximumStockQty: { type: 'number', nullable: true, example: 500.0 },
      reorderLevelQty: { type: 'number', default: 0, example: 100.0 },
      expiryTracked: { type: 'boolean', default: true, example: true },
      expectedUsagePerProcess: { type: 'number', nullable: true, example: 5.25 },
      preferredVendorIds: {
        type: 'array',
        items: { type: 'string' },
        example: [],
      },
      remarks: { type: 'string', example: 'Primary degreaser for Tank 1' },
    },
  },

  ChemicalMasterUpdateInput: {
    type: 'object',
    properties: {
      chemicalName: { type: 'string', example: 'Degrease Concentrate 421 Premium' },
      minimumStockQty: { type: 'number', example: 60.0 },
      maximumStockQty: { type: 'number', example: 600.0 },
      reorderLevelQty: { type: 'number', example: 120.0 },
      expiryTracked: { type: 'boolean', example: true },
      expectedUsagePerProcess: { type: 'number', example: 5.5 },
      preferredVendorIds: { type: 'array', items: { type: 'string' } },
      remarks: { type: 'string', example: 'Updated vendor specs' },
    },
  },

  ChemicalBatch: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '6accb75d90dd6e5f156ce32b' },
      batchCode: { type: 'string', example: 'CHB-2026-00017' },
      chemicalId: { type: 'string', example: '6accb75d90dd6e5f156ce32a' },
      supplierName: { type: 'string', example: 'ChemCorp International' },
      supplierBatchNumber: { type: 'string', example: 'LOT-CC-9821' },
      source: {
        type: 'string',
        enum: ['PROCUREMENT', 'DIRECT_RECEIPT', 'OPENING_BALANCE'],
        example: 'DIRECT_RECEIPT',
      },
      referenceDocument: { type: 'string', example: 'INV-2026-8812' },
      receivedDate: { type: 'string', format: 'date-time' },
      expiryDate: { type: 'string', format: 'date-time', nullable: true },
      receivedQty: { type: 'number', example: 100.0 },
      adjustmentQty: { type: 'number', example: 0 },
      consumedQty: { type: 'number', example: 25.5 },
      availableQty: { type: 'number', example: 74.5 },
      status: { type: 'string', enum: ['ACTIVE', 'EXPIRED'], example: 'ACTIVE' },
      idempotencyKey: { type: 'string', example: 'REC-REQ-KEY-9912' },
      remarks: { type: 'string', example: 'Verified seal intact' },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },

  ChemicalReceiptInput: {
    type: 'object',
    required: ['chemicalId', 'supplierBatchNumber', 'receivedQty'],
    properties: {
      chemicalId: { type: 'string', example: '6accb75d90dd6e5f156ce32a' },
      supplierName: { type: 'string', example: 'ChemCorp International' },
      supplierBatchNumber: { type: 'string', example: 'LOT-CC-9821' },
      receivedQty: { type: 'number', example: 100.0 },
      source: {
        type: 'string',
        enum: ['PROCUREMENT', 'DIRECT_RECEIPT', 'OPENING_BALANCE'],
        default: 'DIRECT_RECEIPT',
        example: 'DIRECT_RECEIPT',
      },
      referenceDocument: { type: 'string', example: 'INV-2026-8812' },
      receivedDate: { type: 'string', format: 'date', example: '2026-10-12' },
      expiryDate: { type: 'string', format: 'date', example: '2027-04-12' },
      remarks: { type: 'string', example: 'Delivered in sealed 50L drums' },
    },
  },

  ChemicalConsumption: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '6accb75d90dd6e5f156ce32c' },
      chemicalId: { type: 'string', example: '6accb75d90dd6e5f156ce32a' },
      tankNumber: { type: 'number', example: 1 },
      pretreatmentProcessId: { type: 'string', example: '6accb75d90dd6e5f156ce329', nullable: true },
      tankStepId: { type: 'string', example: '6accb75d90dd6e5f156ce328', nullable: true },
      expectedQty: { type: 'number', example: 5.25, nullable: true },
      actualQty: { type: 'number', example: 6.0 },
      postedQty: { type: 'number', example: 6.0 },
      unpostedQty: { type: 'number', example: 0 },
      varianceQty: { type: 'number', example: 0.75, nullable: true },
      variancePercent: { type: 'number', example: 14.29, nullable: true },
      varianceFlag: { type: 'boolean', example: true },
      allocations: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            batchId: { type: 'string', example: '6accb75d90dd6e5f156ce32b' },
            batchCode: { type: 'string', example: 'CHB-2026-00017' },
            qty: { type: 'number', example: 6.0 },
          },
        },
      },
      status: {
        type: 'string',
        enum: ['POSTED', 'PENDING_STOCK'],
        example: 'POSTED',
      },
      source: {
        type: 'string',
        enum: ['PRETREATMENT', 'MANUAL'],
        example: 'MANUAL',
      },
      consumedAt: { type: 'string', format: 'date-time' },
    },
  },

  ChemicalConsumptionInput: {
    type: 'object',
    required: ['chemicalId', 'actualQty'],
    properties: {
      chemicalId: { type: 'string', example: '6accb75d90dd6e5f156ce32a' },
      actualQty: { type: 'number', example: 15.5 },
      tankNumber: { type: 'number', example: 1 },
      pretreatmentProcessId: { type: 'string', nullable: true },
      tankStepId: { type: 'string', nullable: true },
      source: { type: 'string', enum: ['PRETREATMENT', 'MANUAL'], default: 'MANUAL' },
    },
  },

  ChemicalAdjustment: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '6accb75d90dd6e5f156ce32d' },
      adjustmentNumber: { type: 'string', example: 'CHA-2026-00001' },
      batchId: { type: 'string', example: '6accb75d90dd6e5f156ce32b' },
      chemicalId: { type: 'string', example: '6accb75d90dd6e5f156ce32a' },
      direction: { type: 'string', enum: ['IN', 'OUT'], example: 'OUT' },
      qty: { type: 'number', example: 5.0 },
      reason: {
        type: 'string',
        enum: ['DAMAGE', 'SPILLAGE', 'COUNT_CORRECTION', 'EXPIRY_DISPOSAL', 'OTHER'],
        example: 'DAMAGE',
      },
      remarks: { type: 'string', example: 'Spilled during tank charging' },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },

  ChemicalAdjustmentInput: {
    type: 'object',
    required: ['batchId', 'direction', 'qty', 'reason'],
    properties: {
      batchId: { type: 'string', example: '6accb75d90dd6e5f156ce32b' },
      direction: { type: 'string', enum: ['IN', 'OUT'], example: 'OUT' },
      qty: { type: 'number', example: 5.0 },
      reason: {
        type: 'string',
        enum: ['DAMAGE', 'SPILLAGE', 'COUNT_CORRECTION', 'EXPIRY_DISPOSAL', 'OTHER'],
        example: 'DAMAGE',
      },
      remarks: { type: 'string', example: 'Drum punctured during forklift transit' },
    },
  },

  ChemicalSummaryResponse: {
    type: 'object',
    properties: {
      success: { type: 'boolean', example: true },
      data: {
        type: 'object',
        properties: {
          totals: {
            type: 'object',
            properties: {
              totalActiveChemicals: { type: 'number', example: 8 },
              totalUsableStockKg: { type: 'number', example: 450.0 },
              totalUsableStockLtr: { type: 'number', example: 1250.0 },
              criticalCount: { type: 'number', example: 1 },
              lowCount: { type: 'number', example: 2 },
              overstockCount: { type: 'number', example: 0 },
              okCount: { type: 'number', example: 5 },
              expiringBatchesCount: { type: 'number', example: 2 },
              expiredBatchesHoldingStockCount: { type: 'number', example: 1 },
              pendingStockCount: { type: 'number', example: 0 },
            },
          },
          chemicals: {
            type: 'array',
            items: { $ref: '#/components/schemas/ChemicalMaster' },
          },
          expiringBatches: {
            type: 'array',
            items: { $ref: '#/components/schemas/ChemicalBatch' },
          },
          expiredBatchesHoldingStock: {
            type: 'array',
            items: { $ref: '#/components/schemas/ChemicalBatch' },
          },
        },
      },
    },
  },

  ChemicalAlertsResponse: {
    type: 'object',
    properties: {
      success: { type: 'boolean', example: true },
      data: {
        type: 'object',
        properties: {
          lowStockAlerts: { type: 'array', items: { $ref: '#/components/schemas/ChemicalMaster' } },
          overstockAlerts: { type: 'array', items: { $ref: '#/components/schemas/ChemicalMaster' } },
          expiringBatches: { type: 'array', items: { $ref: '#/components/schemas/ChemicalBatch' } },
          expiredBatchesHoldingStock: { type: 'array', items: { $ref: '#/components/schemas/ChemicalBatch' } },
          pendingStockConsumptions: { type: 'array', items: { $ref: '#/components/schemas/ChemicalConsumption' } },
        },
      },
    },
  },
};

const chemicalInventoryPaths = {
  '/api/chemical-inventory/chemicals': {
    post: {
      tags: ['Chemical Inventory Management'],
      summary: 'Create a new Chemical Master',
      description: 'Creates a new chemical record with UOM (KG | LTR) and stock threshold limits.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ChemicalMasterInput' },
          },
        },
      },
      responses: {
        201: {
          description: 'Chemical created successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string' },
                  data: { $ref: '#/components/schemas/ChemicalMaster' },
                },
              },
            },
          },
        },
        400: { description: 'Validation failed' },
        409: { description: 'Chemical code already exists' },
      },
    },
    get: {
      tags: ['Chemical Inventory Management'],
      summary: 'List Chemicals with live stock aggregates',
      description: 'Filterable list of chemicals with live calculated usable stock, expired stock, and status.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Code or name search' },
        { name: 'active', in: 'query', schema: { type: 'boolean' }, description: 'Active status filter' },
        { name: 'stockStatus', in: 'query', schema: { type: 'string', enum: ['OK', 'LOW', 'CRITICAL', 'OVERSTOCK'] } },
        { name: 'uom', in: 'query', schema: { type: 'string', enum: ['KG', 'LTR'] } },
        { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
      ],
      responses: {
        200: {
          description: 'Chemicals list returned successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { type: 'array', items: { $ref: '#/components/schemas/ChemicalMaster' } },
                  pagination: { type: 'object' },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/chemical-inventory/chemicals/lookup': {
    get: {
      tags: ['Chemical Inventory Management'],
      summary: 'Lookup active chemicals for dropdowns',
      description: 'Lightweight lookup returning active chemicals with usable available stock for Pretreatment and Procurement modules.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Search term' },
      ],
      responses: {
        200: {
          description: 'Chemical dropdown items returned',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        _id: { type: 'string' },
                        chemicalCode: { type: 'string' },
                        chemicalName: { type: 'string' },
                        uom: { type: 'string' },
                        stockStatus: { type: 'string' },
                        usableAvailableQty: { type: 'number' },
                        expectedUsagePerProcess: { type: 'number' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/chemical-inventory/chemicals/{id}': {
    get: {
      tags: ['Chemical Inventory Management'],
      summary: 'Get Chemical details with active batch list',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: {
          description: 'Chemical details returned',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { $ref: '#/components/schemas/ChemicalMaster' },
                },
              },
            },
          },
        },
        404: { description: 'Chemical not found' },
      },
    },
    patch: {
      tags: ['Chemical Inventory Management'],
      summary: 'Update Chemical Master thresholds and settings',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ChemicalMasterUpdateInput' },
          },
        },
      },
      responses: {
        200: {
          description: 'Chemical updated successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { $ref: '#/components/schemas/ChemicalMaster' },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/chemical-inventory/chemicals/{id}/deactivate': {
    patch: {
      tags: ['Chemical Inventory Management'],
      summary: 'Deactivate Chemical (blocked if on-hand stock > 0)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Chemical deactivated' },
        400: { description: 'Blocked because on-hand stock is greater than 0' },
      },
    },
  },

  '/api/chemical-inventory/receipts': {
    post: {
      tags: ['Chemical Inventory Management'],
      summary: 'Receive Chemical Stock (Stock-In)',
      description: 'Creates a ChemicalBatch. Supports idempotent replay via `Idempotency-Key` header.',
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: 'Idempotency-Key',
          in: 'header',
          schema: { type: 'string' },
          description: 'Unique client-supplied idempotency key',
        },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ChemicalReceiptInput' },
          },
        },
      },
      responses: {
        201: {
          description: 'Batch received and stock allocated',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string' },
                  data: {
                    type: 'object',
                    properties: {
                      batch: { $ref: '#/components/schemas/ChemicalBatch' },
                      chemical: { $ref: '#/components/schemas/ChemicalMaster' },
                    },
                  },
                },
              },
            },
          },
        },
        200: { description: 'Idempotent replay: original batch returned' },
      },
    },
  },

  '/api/chemical-inventory/batches': {
    get: {
      tags: ['Chemical Inventory Management'],
      summary: 'List Batches',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'chemicalId', in: 'query', schema: { type: 'string' } },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['ACTIVE', 'EXPIRED'] } },
        { name: 'expiringWithinDays', in: 'query', schema: { type: 'integer' } },
        { name: 'search', in: 'query', schema: { type: 'string' } },
        { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
      ],
      responses: {
        200: {
          description: 'Batches list returned',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { type: 'array', items: { $ref: '#/components/schemas/ChemicalBatch' } },
                  pagination: { type: 'object' },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/chemical-inventory/batches/{id}': {
    get: {
      tags: ['Chemical Inventory Management'],
      summary: 'Get Batch details',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: {
          description: 'Batch details returned',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { $ref: '#/components/schemas/ChemicalBatch' },
                },
              },
            },
          },
        },
      },
    },
    patch: {
      tags: ['Chemical Inventory Management'],
      summary: 'Update Batch remarks or reference document',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                referenceDocument: { type: 'string' },
                remarks: { type: 'string' },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Batch updated' },
      },
    },
  },

  '/api/chemical-inventory/batches/{id}/consumptions': {
    get: {
      tags: ['Chemical Inventory Management'],
      summary: 'Batch-wise Consumption Traceability',
      description: 'Returns all consumption records that drew chemical stock from this batch.',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: {
          description: 'Batch traceability records returned',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: {
                    type: 'object',
                    properties: {
                      batch: { $ref: '#/components/schemas/ChemicalBatch' },
                      consumptions: {
                        type: 'array',
                        items: { $ref: '#/components/schemas/ChemicalConsumption' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/chemical-inventory/consumptions': {
    post: {
      tags: ['Chemical Inventory Management'],
      summary: 'Record Chemical Consumption (FEFO)',
      description: 'Consumes chemical stock FEFO from active batches. If linked to Pretreatment, shortfalls mark record PENDING_STOCK. If manual, rejects if stock insufficient.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ChemicalConsumptionInput' },
          },
        },
      },
      responses: {
        201: {
          description: 'Consumption recorded',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string' },
                  data: {
                    type: 'object',
                    properties: {
                      consumption: { $ref: '#/components/schemas/ChemicalConsumption' },
                      chemical: { $ref: '#/components/schemas/ChemicalMaster' },
                    },
                  },
                },
              },
            },
          },
        },
        400: { description: 'Insufficient stock or validation failure' },
      },
    },
    get: {
      tags: ['Chemical Inventory Management'],
      summary: 'List Consumptions',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'chemicalId', in: 'query', schema: { type: 'string' } },
        { name: 'pretreatmentProcessId', in: 'query', schema: { type: 'string' } },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['POSTED', 'PENDING_STOCK'] } },
        { name: 'source', in: 'query', schema: { type: 'string', enum: ['PRETREATMENT', 'MANUAL'] } },
        { name: 'varianceOnly', in: 'query', schema: { type: 'boolean' } },
        { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
      ],
      responses: {
        200: {
          description: 'Consumptions list returned',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { type: 'array', items: { $ref: '#/components/schemas/ChemicalConsumption' } },
                  pagination: { type: 'object' },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/chemical-inventory/consumptions/{id}/retry': {
    post: {
      tags: ['Chemical Inventory Management'],
      summary: 'Retry PENDING_STOCK remainder consumption',
      description: 'Allocates remaining unpostedQty after chemical stock has been replenished.',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: {
          description: 'Retry evaluated and posted',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string' },
                  data: {
                    type: 'object',
                    properties: {
                      consumption: { $ref: '#/components/schemas/ChemicalConsumption' },
                      chemical: { $ref: '#/components/schemas/ChemicalMaster' },
                      newlyPosted: { type: 'number' },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/chemical-inventory/adjustments': {
    post: {
      tags: ['Chemical Inventory Management'],
      summary: 'Record Stock Adjustment (IN or OUT)',
      description: 'Increments or conditionally decrements availableQty. Decrement fails if availableQty < qty.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ChemicalAdjustmentInput' },
          },
        },
      },
      responses: {
        201: {
          description: 'Adjustment recorded',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: {
                    type: 'object',
                    properties: {
                      adjustment: { $ref: '#/components/schemas/ChemicalAdjustment' },
                      batch: { $ref: '#/components/schemas/ChemicalBatch' },
                      chemical: { $ref: '#/components/schemas/ChemicalMaster' },
                    },
                  },
                },
              },
            },
          },
        },
        400: { description: 'Insufficient batch stock for OUT adjustment' },
      },
    },
    get: {
      tags: ['Chemical Inventory Management'],
      summary: 'List Stock Adjustments',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'batchId', in: 'query', schema: { type: 'string' } },
        { name: 'chemicalId', in: 'query', schema: { type: 'string' } },
        { name: 'direction', in: 'query', schema: { type: 'string', enum: ['IN', 'OUT'] } },
        { name: 'reason', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'Adjustments list returned',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { type: 'array', items: { $ref: '#/components/schemas/ChemicalAdjustment' } },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/chemical-inventory/summary': {
    get: {
      tags: ['Chemical Inventory Management'],
      summary: 'Get Chemical Inventory Summary (Dashboard)',
      description: 'Dashboard summary returning totals, per-chemical stock status, expiring batches, and pending stock count.',
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'Summary payload returned',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ChemicalSummaryResponse' },
            },
          },
        },
      },
    },
  },

  '/api/chemical-inventory/alerts': {
    get: {
      tags: ['Chemical Inventory Management'],
      summary: 'Get Active Chemical Alerts',
      description: 'Returns low stock, critical stock, overstock, expiring batches, expired batches with stock, and PENDING_STOCK items.',
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'Alerts returned',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ChemicalAlertsResponse' },
            },
          },
        },
      },
    },
  },

  '/api/chemical-inventory/reports/stock-movement': {
    get: {
      tags: ['Chemical Inventory Management'],
      summary: 'Chemical Stock Movement Report',
      description: 'Calculates opening, receipts, consumptions, net adjustments, and closing balances across a date range.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'from', in: 'query', required: true, schema: { type: 'string', format: 'date' } },
        { name: 'to', in: 'query', required: true, schema: { type: 'string', format: 'date' } },
        { name: 'chemicalId', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Stock movement report returned' },
      },
    },
  },

  '/api/chemical-inventory/reports/consumption-variance': {
    get: {
      tags: ['Chemical Inventory Management'],
      summary: 'Chemical Consumption Variance Report',
      description: 'Compares actual usage with expected usage, reporting variance quantity, variance percentage, and tolerance flags.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'from', in: 'query', required: true, schema: { type: 'string', format: 'date' } },
        { name: 'to', in: 'query', required: true, schema: { type: 'string', format: 'date' } },
        { name: 'chemicalId', in: 'query', schema: { type: 'string' } },
        { name: 'varianceOnly', in: 'query', schema: { type: 'boolean' } },
      ],
      responses: {
        200: { description: 'Variance report returned' },
      },
    },
  },

  '/api/chemical-inventory/export': {
    get: {
      tags: ['Chemical Inventory Management'],
      summary: 'Export Chemical Inventory Data',
      description: 'Exports summary, stock-movement, or consumption-variance in CSV or JSON format.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'type', in: 'query', schema: { type: 'string', enum: ['summary', 'stock-movement', 'consumption-variance'] } },
        { name: 'format', in: 'query', schema: { type: 'string', enum: ['csv', 'json'], default: 'json' } },
        { name: 'from', in: 'query', schema: { type: 'string' } },
        { name: 'to', in: 'query', schema: { type: 'string' } },
        { name: 'chemicalId', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'File download or JSON export' },
      },
    },
  },
};

module.exports = {
  chemicalInventoryTags,
  chemicalInventorySchemas,
  chemicalInventoryPaths,
};
