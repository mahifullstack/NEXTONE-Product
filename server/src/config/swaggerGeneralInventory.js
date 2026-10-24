/**
 * OpenAPI 3.0 Documentation Definitions for Module 20: General Inventory Management
 */

const generalInventoryTags = [
  {
    name: 'General Inventory Management',
    description:
      'Module 20: Multi-Location Warehouse Management, Consumables & Raw Materials Master, Stock Receipts, Idempotent Transfers & Allocations, Reservations (Allocated/Available/Variance), Actual vs Expected Consumption, Batch/Lot Traceability, Live Stock Aggregations, and Periodic CSV/JSON Auditing.',
  },
];

const generalInventorySchemas = {
  StockLocation: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '67b1cb109031ef001a4e6001' },
      code: { type: 'string', example: 'MAIN-WH' },
      name: { type: 'string', example: 'Main Central Warehouse' },
      type: {
        type: 'string',
        enum: ['WAREHOUSE', 'SHOP_FLOOR', 'MAINTENANCE', 'SCRAP', 'OTHER'],
        example: 'WAREHOUSE',
      },
      isDefault: { type: 'boolean', example: true },
      active: { type: 'boolean', example: true },
      remarks: { type: 'string', example: 'Central holding bay for raw materials' },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },

  StockLocationInput: {
    type: 'object',
    required: ['code', 'name'],
    properties: {
      code: { type: 'string', example: 'SHOP-FLOOR-1' },
      name: { type: 'string', example: 'Line 1 Buffer Area' },
      type: {
        type: 'string',
        enum: ['WAREHOUSE', 'SHOP_FLOOR', 'MAINTENANCE', 'SCRAP', 'OTHER'],
        default: 'WAREHOUSE',
        example: 'SHOP_FLOOR',
      },
      isDefault: { type: 'boolean', default: false, example: false },
      remarks: { type: 'string', example: 'Point of use rack next to pretreatment tanks' },
    },
  },

  GeneralItem: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '67b1cb109031ef001a4e6002' },
      itemCode: { type: 'string', example: 'CNS-GLOVE-01' },
      itemName: { type: 'string', example: 'Heat Resistant Kevlar Gloves' },
      itemType: {
        type: 'string',
        enum: ['CONSUMABLE', 'RAW_MATERIAL'],
        example: 'CONSUMABLE',
      },
      uom: { type: 'string', example: 'PAIR' },
      minimumStockQty: { type: 'number', example: 20 },
      reorderLevelQty: { type: 'number', example: 50 },
      maximumStockQty: { type: 'number', example: 200 },
      batchTracked: { type: 'boolean', example: false },
      stockStatus: {
        type: 'string',
        enum: ['OK', 'LOW', 'CRITICAL', 'OVERSTOCK'],
        example: 'OK',
      },
      stockStatusUpdatedAt: { type: 'string', format: 'date-time' },
      totalAvailableQty: { type: 'number', example: 64 },
      totalReservedQty: { type: 'number', example: 10 },
      totalPhysicalQty: { type: 'number', example: 74 },
      active: { type: 'boolean', example: true },
      remarks: { type: 'string', example: 'PPE equipment for oven station' },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },

  GeneralItemInput: {
    type: 'object',
    required: ['itemCode', 'itemName', 'itemType', 'uom'],
    properties: {
      itemCode: { type: 'string', example: 'CNS-GLOVE-01' },
      itemName: { type: 'string', example: 'Heat Resistant Kevlar Gloves' },
      itemType: {
        type: 'string',
        enum: ['CONSUMABLE', 'RAW_MATERIAL'],
        example: 'CONSUMABLE',
      },
      uom: { type: 'string', example: 'PAIR' },
      minimumStockQty: { type: 'number', default: 0, example: 20 },
      reorderLevelQty: { type: 'number', default: 0, example: 50 },
      maximumStockQty: { type: 'number', example: 200 },
      batchTracked: { type: 'boolean', default: false, example: false },
      preferredVendorIds: {
        type: 'array',
        items: { type: 'string' },
        example: ['67a8cf129031ef001a4e5510'],
      },
      remarks: { type: 'string', example: 'Safety gear' },
    },
  },

  GeneralItemUpdateInput: {
    type: 'object',
    properties: {
      itemName: { type: 'string', example: 'Heat Resistant Kevlar Gloves (Grade A)' },
      uom: { type: 'string', example: 'PAIR' },
      minimumStockQty: { type: 'number', example: 25 },
      reorderLevelQty: { type: 'number', example: 60 },
      maximumStockQty: { type: 'number', example: 250 },
      preferredVendorIds: { type: 'array', items: { type: 'string' } },
      remarks: { type: 'string', example: 'Upgraded specifications' },
    },
  },

  GeneralReceiptInput: {
    type: 'object',
    required: ['itemId', 'locationId', 'receivedQty'],
    properties: {
      itemId: { type: 'string', example: '67b1cb109031ef001a4e6002' },
      locationId: { type: 'string', example: '67b1cb109031ef001a4e6001' },
      receivedQty: { type: 'number', example: 100 },
      batchNumber: { type: 'string', example: 'LOT-KV-2026-01' },
      supplierName: { type: 'string', example: 'Apex Safety Solutions' },
      referenceDocument: { type: 'string', example: 'INV-2026-0914' },
      receivedDate: { type: 'string', format: 'date-time', example: '2026-10-12T10:00:00.000Z' },
      source: {
        type: 'string',
        enum: ['PROCUREMENT', 'DIRECT_RECEIPT', 'OPENING_BALANCE'],
        default: 'DIRECT_RECEIPT',
        example: 'DIRECT_RECEIPT',
      },
      remarks: { type: 'string', example: 'Monthly consignment received' },
      idempotencyKey: { type: 'string', example: 'GRC-2026-00041' },
    },
  },

  GeneralReservationInput: {
    type: 'object',
    required: ['itemId', 'locationId', 'requiredQty', 'referenceType', 'referenceId'],
    properties: {
      itemId: { type: 'string', example: '67b1cb109031ef001a4e6002' },
      locationId: { type: 'string', example: '67b1cb109031ef001a4e6001' },
      requiredQty: { type: 'number', example: 15 },
      referenceType: {
        type: 'string',
        enum: ['PRODUCTION_PLAN_ROW', 'LOT', 'MANUAL'],
        example: 'LOT',
      },
      referenceId: { type: 'string', example: 'LOT-20261012-01' },
      remarks: { type: 'string', example: 'Reserved for upcoming line batch' },
    },
  },

  GeneralConsumptionInput: {
    type: 'object',
    required: ['itemId', 'locationId', 'qty', 'referenceType'],
    properties: {
      itemId: { type: 'string', example: '67b1cb109031ef001a4e6002' },
      locationId: { type: 'string', example: '67b1cb109031ef001a4e6001' },
      qty: { type: 'number', example: 5 },
      referenceType: {
        type: 'string',
        enum: ['PRODUCTION_PLAN_ROW', 'LOT', 'MAINTENANCE', 'MANUAL'],
        example: 'LOT',
      },
      referenceId: { type: 'string', example: 'LOT-20261012-01' },
      reservationId: { type: 'string', example: '67b1cb109031ef001a4e6099' },
      remarks: { type: 'string', example: 'Issued to operator team' },
      idempotencyKey: { type: 'string', example: 'CONS-2026-9901' },
    },
  },

  GeneralAdjustmentInput: {
    type: 'object',
    required: ['stockId', 'direction', 'qty', 'reason'],
    properties: {
      stockId: { type: 'string', example: '67b1cb109031ef001a4e6030' },
      direction: { type: 'string', enum: ['IN', 'OUT'], example: 'OUT' },
      qty: { type: 'number', example: 3 },
      reason: {
        type: 'string',
        enum: ['DAMAGE', 'LOSS', 'COUNT_CORRECTION', 'OTHER'],
        example: 'DAMAGE',
      },
      remarks: { type: 'string', example: 'Torn during packaging inspect' },
    },
  },

  GeneralTransferInput: {
    type: 'object',
    required: ['itemId', 'fromStockId', 'toLocationId', 'qty'],
    properties: {
      itemId: { type: 'string', example: '67b1cb109031ef001a4e6002' },
      fromStockId: { type: 'string', example: '67b1cb109031ef001a4e6030' },
      toLocationId: { type: 'string', example: '67b1cb109031ef001a4e6003' },
      qty: { type: 'number', example: 10 },
      remarks: { type: 'string', example: 'Transferred from Main WH to Shop Floor' },
      idempotencyKey: { type: 'string', example: 'TRF-2026-00018' },
    },
  },

  GeneralMovement: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '67b1cb109031ef001a4e6050' },
      movementNumber: { type: 'string', example: 'GM-000192' },
      itemId: { type: 'string', example: '67b1cb109031ef001a4e6002' },
      itemCode: { type: 'string', example: 'CNS-GLOVE-01' },
      itemName: { type: 'string', example: 'Heat Resistant Kevlar Gloves' },
      locationId: { type: 'string', example: '67b1cb109031ef001a4e6001' },
      locationName: { type: 'string', example: 'Main Central Warehouse' },
      movementType: {
        type: 'string',
        enum: ['RECEIPT', 'CONSUMPTION', 'RESERVATION', 'RESERVATION_RELEASE', 'TRANSFER_OUT', 'TRANSFER_IN', 'ADJUSTMENT', 'OPENING'],
        example: 'RECEIPT',
      },
      qty: { type: 'number', example: 100 },
      balanceAfter: { type: 'number', example: 164 },
      referenceType: { type: 'string', example: 'DIRECT_RECEIPT' },
      referenceId: { type: 'string', example: 'INV-2026-0914' },
      performedByName: { type: 'string', example: 'Stores Officer' },
      remarks: { type: 'string', example: 'Consignment arrival' },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },
};

const generalInventoryPaths = {
  // =========================================================================
  // 1. LOCATIONS MASTER
  // =========================================================================
  '/api/general-inventory/locations': {
    get: {
      tags: ['General Inventory Management'],
      summary: 'List stock warehouse locations',
      description: 'Fetches all configured warehouse, shop floor, scrap, and holding locations.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'active', in: 'query', schema: { type: 'boolean' } },
        { name: 'type', in: 'query', schema: { type: 'string', enum: ['WAREHOUSE', 'SHOP_FLOOR', 'MAINTENANCE', 'SCRAP', 'OTHER'] } },
      ],
      responses: {
        200: {
          description: 'Locations list',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/StockLocation' },
                  },
                },
              },
            },
          },
        },
      },
    },
    post: {
      tags: ['General Inventory Management'],
      summary: 'Create a new stock location',
      description: 'Creates a distinct storage location or buffer bin (e.g., MAIN-WH, SHOP-FLOOR-1).',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/StockLocationInput' },
          },
        },
      },
      responses: {
        201: {
          description: 'Stock location created',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string', example: 'Stock location created' },
                  data: { $ref: '#/components/schemas/StockLocation' },
                },
              },
            },
          },
        },
        400: { description: 'Missing required code or name' },
      },
    },
  },

  '/api/general-inventory/locations/{id}': {
    patch: {
      tags: ['General Inventory Management'],
      summary: 'Update stock location details',
      description: 'Modifies location name, type, default flag, or remarks.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                name: { type: 'string', example: 'Central Main Storage Bay' },
                type: { type: 'string', enum: ['WAREHOUSE', 'SHOP_FLOOR', 'MAINTENANCE', 'SCRAP', 'OTHER'] },
                isDefault: { type: 'boolean' },
                remarks: { type: 'string' },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: 'Location updated',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { $ref: '#/components/schemas/StockLocation' },
                },
              },
            },
          },
        },
        404: { description: 'Location not found' },
      },
    },
  },

  '/api/general-inventory/locations/{id}/deactivate': {
    patch: {
      tags: ['General Inventory Management'],
      summary: 'Deactivate a stock location',
      description: 'Deactivates an empty storage location. Action is prevented if on-hand physical stock remains in this location.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'Location deactivated',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string', example: 'Stock location deactivated' },
                },
              },
            },
          },
        },
        400: { description: 'Cannot deactivate location with on-hand stock' },
        404: { description: 'Location not found' },
      },
    },
  },

  // =========================================================================
  // 2. ITEMS MASTER
  // =========================================================================
  '/api/general-inventory/items/lookup': {
    get: {
      tags: ['General Inventory Management'],
      summary: 'Fast autocomplete lookup for general items',
      description: 'Lightweight search endpoint returning item code, name, UoM, and available quantities.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Code or name query' },
      ],
      responses: {
        200: {
          description: 'Lookup results',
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
                        itemCode: { type: 'string', example: 'CNS-GLOVE-01' },
                        itemName: { type: 'string', example: 'Heat Resistant Kevlar Gloves' },
                        itemType: { type: 'string', example: 'CONSUMABLE' },
                        uom: { type: 'string', example: 'PAIR' },
                        totalAvailableQty: { type: 'number', example: 64 },
                        stockStatus: { type: 'string', example: 'OK' },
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

  '/api/general-inventory/items': {
    get: {
      tags: ['General Inventory Management'],
      summary: 'List general inventory items master catalog',
      description: 'Retrieves paginated catalog of consumables and raw materials with aggregated on-hand, reserved, and available quantities.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'search', in: 'query', schema: { type: 'string' } },
        { name: 'itemType', in: 'query', schema: { type: 'string', enum: ['CONSUMABLE', 'RAW_MATERIAL'] } },
        { name: 'stockStatus', in: 'query', schema: { type: 'string', enum: ['OK', 'LOW', 'CRITICAL', 'OVERSTOCK'] } },
        { name: 'active', in: 'query', schema: { type: 'boolean' } },
        { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', default: 50 } },
      ],
      responses: {
        200: {
          description: 'Items catalogue',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/GeneralItem' },
                  },
                  pagination: {
                    type: 'object',
                    properties: {
                      total: { type: 'number', example: 45 },
                      page: { type: 'number', example: 1 },
                      limit: { type: 'number', example: 50 },
                      totalPages: { type: 'number', example: 1 },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    post: {
      tags: ['General Inventory Management'],
      summary: 'Create a new general inventory item',
      description: 'Registers a new consumable or raw material item in the catalogue.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/GeneralItemInput' },
          },
        },
      },
      responses: {
        201: {
          description: 'General item created',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string', example: 'General item created' },
                  data: { $ref: '#/components/schemas/GeneralItem' },
                },
              },
            },
          },
        },
        400: { description: 'Missing required code, name, or invalid itemType' },
        409: { description: 'Item code already exists' },
      },
    },
  },

  '/api/general-inventory/items/{id}': {
    get: {
      tags: ['General Inventory Management'],
      summary: 'Get item details by ID with location stock rows',
      description: 'Returns comprehensive item information alongside location-specific batch rows and stock health indicators.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'Item details',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { $ref: '#/components/schemas/GeneralItem' },
                },
              },
            },
          },
        },
        404: { description: 'Item not found' },
      },
    },
    patch: {
      tags: ['General Inventory Management'],
      summary: 'Update general inventory item',
      description: 'Updates item name, UoM, minimum/maximum thresholds, or preferred vendors.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/GeneralItemUpdateInput' },
          },
        },
      },
      responses: {
        200: {
          description: 'Item updated',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { $ref: '#/components/schemas/GeneralItem' },
                },
              },
            },
          },
        },
        404: { description: 'Item not found' },
      },
    },
  },

  '/api/general-inventory/items/{id}/deactivate': {
    patch: {
      tags: ['General Inventory Management'],
      summary: 'Deactivate general item',
      description: 'Deactivates an item from master catalog. Operation is blocked while positive available stock exists.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'Item deactivated',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string', example: 'General item deactivated' },
                },
              },
            },
          },
        },
        400: { description: 'Cannot deactivate item with on-hand stock' },
        404: { description: 'Item not found' },
      },
    },
  },

  // =========================================================================
  // 3. STOCK-IN & MOVEMENTS
  // =========================================================================
  '/api/general-inventory/receipts': {
    post: {
      tags: ['General Inventory Management'],
      summary: 'Receive stock into warehouse location (Stock-In)',
      description: 'Receives stock against an item and target location. Supports batch tracking, direct receipt, purchase invoices, and idempotency keying.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/GeneralReceiptInput' },
          },
        },
      },
      responses: {
        201: {
          description: 'Stock receipt posted',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string', example: 'Stock received successfully' },
                  data: {
                    type: 'object',
                    properties: {
                      movementNumber: { type: 'string', example: 'GM-000192' },
                      itemId: { type: 'string' },
                      locationId: { type: 'string' },
                      receivedQty: { type: 'number', example: 100 },
                      balanceAfter: { type: 'number', example: 164 },
                      stockStatus: { type: 'string', example: 'OK' },
                    },
                  },
                },
              },
            },
          },
        },
        200: { description: 'Idempotent replay' },
        400: { description: 'Validation error' },
      },
    },
  },

  '/api/general-inventory/stock': {
    get: {
      tags: ['General Inventory Management'],
      summary: 'List location-wise stock rows',
      description: 'Fetches paginated list of stock rows across warehouse locations, showing available, reserved, and physical quantities.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'itemId', in: 'query', schema: { type: 'string' } },
        { name: 'locationId', in: 'query', schema: { type: 'string' } },
        { name: 'batchNumber', in: 'query', schema: { type: 'string' } },
        { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', default: 50 } },
      ],
      responses: {
        200: {
          description: 'Stock rows list',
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
                        itemId: { type: 'string' },
                        locationId: { type: 'string' },
                        batchNumber: { type: 'string' },
                        availableQty: { type: 'number', example: 64 },
                        reservedQty: { type: 'number', example: 10 },
                        physicalQty: { type: 'number', example: 74 },
                        receivedDate: { type: 'string', format: 'date-time' },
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

  '/api/general-inventory/movements': {
    get: {
      tags: ['General Inventory Management'],
      summary: 'Get ledger of inventory movements',
      description: 'Fetches immutable audit log of all stock transactions (RECEIPT, CONSUMPTION, RESERVATION, TRANSFER, ADJUSTMENT).',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'itemId', in: 'query', schema: { type: 'string' } },
        { name: 'locationId', in: 'query', schema: { type: 'string' } },
        { name: 'movementType', in: 'query', schema: { type: 'string' } },
        { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', default: 50 } },
      ],
      responses: {
        200: {
          description: 'Movements list',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/GeneralMovement' },
                  },
                  pagination: {
                    type: 'object',
                    properties: {
                      total: { type: 'number' },
                      page: { type: 'number' },
                      limit: { type: 'number' },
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

  // =========================================================================
  // 4. RESERVATIONS & CONSUMPTIONS
  // =========================================================================
  '/api/general-inventory/reservations': {
    get: {
      tags: ['General Inventory Management'],
      summary: 'List material reservations',
      description: 'Fetches active and completed reservations linked to Production Plans or Production Lots.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'itemId', in: 'query', schema: { type: 'string' } },
        { name: 'locationId', in: 'query', schema: { type: 'string' } },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['PENDING', 'PARTIAL', 'ALLOCATED', 'CLOSED'] } },
        { name: 'referenceType', in: 'query', schema: { type: 'string' } },
        { name: 'referenceId', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'Reservations list',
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
                        itemId: { type: 'string' },
                        locationId: { type: 'string' },
                        requiredQty: { type: 'number', example: 15 },
                        allocatedQty: { type: 'number', example: 15 },
                        shortfallQty: { type: 'number', example: 0 },
                        consumedQty: { type: 'number', example: 10 },
                        status: { type: 'string', example: 'ALLOCATED' },
                        referenceType: { type: 'string', example: 'LOT' },
                        referenceId: { type: 'string', example: 'LOT-20261012-01' },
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
    post: {
      tags: ['General Inventory Management'],
      summary: 'Create material reservation',
      description: 'Locks available stock for upcoming production run or lot. If on-hand stock is insufficient, allocates partial stock and logs shortfall without hard crash.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/GeneralReservationInput' },
          },
        },
      },
      responses: {
        201: {
          description: 'Reservation created',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string', example: 'Reservation created successfully' },
                  data: {
                    type: 'object',
                    properties: {
                      reservationId: { type: 'string' },
                      status: { type: 'string', example: 'ALLOCATED' },
                      allocatedQty: { type: 'number', example: 15 },
                      shortfallQty: { type: 'number', example: 0 },
                    },
                  },
                },
              },
            },
          },
        },
        400: { description: 'Validation error' },
      },
    },
  },

  '/api/general-inventory/reservations/{id}/release': {
    post: {
      tags: ['General Inventory Management'],
      summary: 'Release unused reserved stock',
      description: 'Releases previously reserved stock back to unreserved general availability.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: 'Reservation ID' },
      ],
      requestBody: {
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                releaseQty: { type: 'number', example: 5, description: 'Optional quantity to release. If omitted, releases all remaining unconsumed allocated stock.' },
                remarks: { type: 'string', example: 'Released excess lot reservation' },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: 'Stock released',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string', example: 'Reserved stock released' },
                },
              },
            },
          },
        },
        404: { description: 'Reservation not found' },
      },
    },
  },

  '/api/general-inventory/reservations/{id}/close': {
    post: {
      tags: ['General Inventory Management'],
      summary: 'Close reservation and compute planned vs actual variance',
      description: 'Closes reservation, releases any unconsumed remaining allocated quantity, and logs final consumption variance.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'Reservation closed',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string', example: 'Reservation closed with variance computed' },
                  data: {
                    type: 'object',
                    properties: {
                      requiredQty: { type: 'number', example: 15 },
                      consumedQty: { type: 'number', example: 12 },
                      varianceQty: { type: 'number', example: -3 },
                      status: { type: 'string', example: 'CLOSED' },
                    },
                  },
                },
              },
            },
          },
        },
        404: { description: 'Reservation not found' },
      },
    },
  },

  '/api/general-inventory/consumptions': {
    get: {
      tags: ['General Inventory Management'],
      summary: 'List general material consumptions',
      description: 'Retrieves historical consumption logs filtered by item, location, process reference, or date range.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'itemId', in: 'query', schema: { type: 'string' } },
        { name: 'locationId', in: 'query', schema: { type: 'string' } },
        { name: 'referenceType', in: 'query', schema: { type: 'string' } },
        { name: 'referenceId', in: 'query', schema: { type: 'string' } },
        { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
      ],
      responses: {
        200: {
          description: 'Consumptions list',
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
                        itemId: { type: 'string' },
                        locationId: { type: 'string' },
                        qty: { type: 'number', example: 5 },
                        referenceType: { type: 'string', example: 'LOT' },
                        referenceId: { type: 'string', example: 'LOT-20261012-01' },
                        consumedAt: { type: 'string', format: 'date-time' },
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
    post: {
      tags: ['General Inventory Management'],
      summary: 'Record material consumption',
      description: 'Records actual consumption of consumable or raw material against an existing reservation or direct shop floor issue.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/GeneralConsumptionInput' },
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
                  message: { type: 'string', example: 'Material consumption recorded' },
                  data: {
                    type: 'object',
                    properties: {
                      movementNumber: { type: 'string', example: 'GM-000193' },
                      qty: { type: 'number', example: 5 },
                      balanceAfter: { type: 'number', example: 59 },
                    },
                  },
                },
              },
            },
          },
        },
        400: { description: 'Insufficient stock or validation error' },
      },
    },
  },

  // =========================================================================
  // 5. ADJUSTMENTS & TRANSFERS
  // =========================================================================
  '/api/general-inventory/adjustments': {
    get: {
      tags: ['General Inventory Management'],
      summary: 'List general stock adjustments',
      description: 'Fetches adjustment history with reason codes (DAMAGE, LOSS, COUNT_CORRECTION, OTHER).',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'itemId', in: 'query', schema: { type: 'string' } },
        { name: 'direction', in: 'query', schema: { type: 'string', enum: ['IN', 'OUT'] } },
        { name: 'reason', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'Adjustments list',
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
                        stockId: { type: 'string' },
                        direction: { type: 'string', example: 'OUT' },
                        qty: { type: 'number', example: 3 },
                        reason: { type: 'string', example: 'DAMAGE' },
                        remarks: { type: 'string' },
                        createdAt: { type: 'string', format: 'date-time' },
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
    post: {
      tags: ['General Inventory Management'],
      summary: 'Record stock adjustment',
      description: 'Executes physical inventory count adjustment or registers damaged/lost items.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/GeneralAdjustmentInput' },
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
                  message: { type: 'string', example: 'Stock adjustment recorded' },
                  data: {
                    type: 'object',
                    properties: {
                      movementNumber: { type: 'string', example: 'GM-000194' },
                      direction: { type: 'string', example: 'OUT' },
                      qty: { type: 'number', example: 3 },
                      balanceAfter: { type: 'number', example: 56 },
                    },
                  },
                },
              },
            },
          },
        },
        400: { description: 'Adjustment exceeds available stock or missing remarks' },
      },
    },
  },

  '/api/general-inventory/transfers': {
    get: {
      tags: ['General Inventory Management'],
      summary: 'List internal stock transfers',
      description: 'Fetches history of transfers between warehouse bins, storage racks, and shop floors.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'itemId', in: 'query', schema: { type: 'string' } },
        { name: 'fromLocationId', in: 'query', schema: { type: 'string' } },
        { name: 'toLocationId', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'Transfers list',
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
                        itemId: { type: 'string' },
                        fromLocationId: { type: 'string' },
                        toLocationId: { type: 'string' },
                        qty: { type: 'number', example: 10 },
                        transferredAt: { type: 'string', format: 'date-time' },
                        remarks: { type: 'string' },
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
    post: {
      tags: ['General Inventory Management'],
      summary: 'Transfer stock between locations',
      description: 'Executes atomic inter-location stock transfer with dual ledger movements (TRANSFER_OUT and TRANSFER_IN) and idempotency protection.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/GeneralTransferInput' },
          },
        },
      },
      responses: {
        201: {
          description: 'Transfer completed',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string', example: 'Stock transfer completed' },
                  data: {
                    type: 'object',
                    properties: {
                      itemId: { type: 'string' },
                      qty: { type: 'number', example: 10 },
                      fromLocationBalance: { type: 'number', example: 46 },
                      toLocationBalance: { type: 'number', example: 10 },
                    },
                  },
                },
              },
            },
          },
        },
        400: { description: 'Insufficient stock at source location' },
      },
    },
  },

  // =========================================================================
  // 6. UNIFIED VIEWS
  // =========================================================================
  '/api/general-inventory/live-stock/summary': {
    get: {
      tags: ['General Inventory Management'],
      summary: 'Get live inventory summary cards',
      description: 'Returns real-time KPI aggregates: total SKUs, active locations, low stock items, critical shortages, and pending reservations.',
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'KPI metrics summary',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: {
                    type: 'object',
                    properties: {
                      totalItems: { type: 'number', example: 45 },
                      totalLocations: { type: 'number', example: 4 },
                      okCount: { type: 'number', example: 38 },
                      lowCount: { type: 'number', example: 5 },
                      criticalCount: { type: 'number', example: 2 },
                      activeReservationsCount: { type: 'number', example: 3 },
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

  '/api/general-inventory/live-stock': {
    get: {
      tags: ['General Inventory Management'],
      summary: 'Unified real-time live stock view',
      description: 'Returns comprehensive matrix of all items across warehouse locations with available, reserved, and physical stock totals.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'search', in: 'query', schema: { type: 'string' } },
        { name: 'locationId', in: 'query', schema: { type: 'string' } },
        { name: 'itemType', in: 'query', schema: { type: 'string', enum: ['CONSUMABLE', 'RAW_MATERIAL'] } },
        { name: 'stockStatus', in: 'query', schema: { type: 'string', enum: ['OK', 'LOW', 'CRITICAL', 'OVERSTOCK'] } },
      ],
      responses: {
        200: {
          description: 'Live stock table',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  total: { type: 'number', example: 45 },
                  data: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        itemId: { type: 'string' },
                        itemCode: { type: 'string', example: 'CNS-GLOVE-01' },
                        itemName: { type: 'string', example: 'Heat Resistant Kevlar Gloves' },
                        itemType: { type: 'string', example: 'CONSUMABLE' },
                        uom: { type: 'string', example: 'PAIR' },
                        locationName: { type: 'string', example: 'Main Central Warehouse' },
                        availableQty: { type: 'number', example: 56 },
                        reservedQty: { type: 'number', example: 10 },
                        physicalQty: { type: 'number', example: 66 },
                        stockStatus: { type: 'string', example: 'OK' },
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

  '/api/general-inventory/consumption-view': {
    get: {
      tags: ['General Inventory Management'],
      summary: 'Unified consumption view across orders/lots',
      description: 'Aggregates consumption history grouped by production lot, plan, or maintenance activity.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'itemId', in: 'query', schema: { type: 'string' } },
        { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
      ],
      responses: {
        200: {
          description: 'Consumption grouped breakdown',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  total: { type: 'number' },
                  data: { type: 'array', items: { type: 'object' } },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/general-inventory/actual-vs-expected': {
    get: {
      tags: ['General Inventory Management'],
      summary: 'Actual vs planned material consumption analysis',
      description: 'Compares reserved/budgeted material quantity against actual recorded usage to detect process leakage or wastage.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'itemId', in: 'query', schema: { type: 'string' } },
        { name: 'referenceType', in: 'query', schema: { type: 'string' } },
        { name: 'referenceId', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'Actual vs expected variance report',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  total: { type: 'number' },
                  data: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        itemId: { type: 'string' },
                        itemCode: { type: 'string', example: 'CNS-GLOVE-01' },
                        expectedQty: { type: 'number', example: 15 },
                        actualConsumedQty: { type: 'number', example: 12 },
                        varianceQty: { type: 'number', example: -3 },
                        variancePercentage: { type: 'number', example: -20.0 },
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

  // =========================================================================
  // 7. BATCH & LOT SEARCH + TRACEABILITY
  // =========================================================================
  '/api/general-inventory/search/batch-lot': {
    get: {
      tags: ['General Inventory Management'],
      summary: 'Search batch and lot tracking records',
      description: 'Searches across batch numbers for complete provenance and current location balances.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'q', in: 'query', required: true, schema: { type: 'string' }, description: 'Batch or lot code query' },
      ],
      responses: {
        200: {
          description: 'Batch results',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  total: { type: 'number' },
                  data: { type: 'array', items: { type: 'object' } },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/general-inventory/trace/item/{itemId}': {
    get: {
      tags: ['General Inventory Management'],
      summary: 'Trace item lifecycle across all operations',
      description: 'Comprehensive provenance audit of an item including all receipts, transfers, reservations, and consumptions.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'itemId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'Item trace data',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { type: 'object' },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/general-inventory/trace/stock/{stockId}': {
    get: {
      tags: ['General Inventory Management'],
      summary: 'Trace specific stock row lifecycle',
      description: 'Traces a single stock row from original receipt timestamp through transfers and consumptions.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'stockId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'Stock trace data',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { type: 'object' },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/general-inventory/trace/challan/{challanId}': {
    get: {
      tags: ['General Inventory Management'],
      summary: 'Trace material pipeline progress by inward delivery challan',
      description: 'Traces items received on a specific delivery challan through material verification, storage, and processing.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'challanId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'Challan trace pipeline',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { type: 'object' },
                },
              },
            },
          },
        },
        404: { description: 'Challan not found' },
      },
    },
  },

  // =========================================================================
  // 8. ALERTS & REPORTS
  // =========================================================================
  '/api/general-inventory/alerts': {
    get: {
      tags: ['General Inventory Management'],
      summary: 'Get low stock, critical, and overstock alerts',
      description: 'Returns real-time alerts for items below safety minimums, breaching reorder thresholds, or exceeding warehouse capacity.',
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'Active inventory alerts',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  total: { type: 'number', example: 7 },
                  data: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        itemId: { type: 'string' },
                        itemCode: { type: 'string', example: 'CNS-GLOVE-01' },
                        itemName: { type: 'string', example: 'Heat Resistant Kevlar Gloves' },
                        alertType: { type: 'string', example: 'LOW_STOCK' },
                        availableQty: { type: 'number', example: 18 },
                        reorderLevelQty: { type: 'number', example: 50 },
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

  '/api/general-inventory/reports/inventory': {
    get: {
      tags: ['General Inventory Management'],
      summary: 'Get general inventory ledger report',
      description: 'Generates comprehensive stock ledger report with opening balances, receipts, consumptions, adjustments, transfers, and closing balances.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'itemType', in: 'query', schema: { type: 'string', enum: ['CONSUMABLE', 'RAW_MATERIAL'] } },
        { name: 'locationId', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'Periodic inventory report',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: {
                    type: 'object',
                    properties: {
                      from: { type: 'string' },
                      to: { type: 'string' },
                      data: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            itemCode: { type: 'string', example: 'CNS-GLOVE-01' },
                            itemName: { type: 'string', example: 'Heat Resistant Kevlar Gloves' },
                            uom: { type: 'string', example: 'PAIR' },
                            openingQty: { type: 'number', example: 20 },
                            receivedQty: { type: 'number', example: 100 },
                            consumedQty: { type: 'number', example: 45 },
                            adjustedQty: { type: 'number', example: -3 },
                            transferredInQty: { type: 'number', example: 10 },
                            transferredOutQty: { type: 'number', example: 10 },
                            closingQty: { type: 'number', example: 72 },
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
    },
  },

  '/api/general-inventory/export': {
    get: {
      tags: ['General Inventory Management'],
      summary: 'Export inventory ledger to CSV or JSON',
      description: 'Generates and downloads inventory report in CSV format (or JSON when format=json).',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'format', in: 'query', schema: { type: 'string', enum: ['csv', 'json'], default: 'csv' } },
        { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'itemType', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'Exported file content',
          content: {
            'text/csv': {
              schema: { type: 'string', example: 'category,source,itemCode,itemName,uom,openingQty,receivedQty,consumedQty,adjustedQty,transferredInQty,transferredOutQty,closingQty\n"CONSUMABLE","Direct","CNS-GLOVE-01","Heat Resistant Kevlar Gloves","PAIR",20,100,45,-3,10,10,72' },
            },
            'application/json': {
              schema: { type: 'object' },
            },
          },
        },
      },
    },
  },
};

module.exports = {
  generalInventoryTags,
  generalInventorySchemas,
  generalInventoryPaths,
};
