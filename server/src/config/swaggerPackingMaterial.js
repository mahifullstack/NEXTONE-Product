/**
 * OpenAPI 3.0 Documentation Definitions for Module 19: Packing Material Inventory Management
 */

const packingMaterialTags = [
  {
    name: 'Packing Material Inventory',
    description:
      'Module 19: Categories & Material Master, Stock Receipts with Idempotency, FIFO Consumptions with Shortfall Handling, Stock Adjustments, Inventory Movements, Real-time Stock Alerts, and CSV/JSON Reports.',
  },
];

const packingMaterialSchemas = {
  PackingMaterialCategory: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '67a8cf129031ef001a4e5501' },
      name: { type: 'string', example: 'Corrugated Rolls & Sheets' },
      active: { type: 'boolean', example: true },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },

  PackingMaterialCategoryInput: {
    type: 'object',
    required: ['name'],
    properties: {
      name: { type: 'string', example: 'Corrugated Rolls & Sheets' },
      active: { type: 'boolean', default: true, example: true },
    },
  },

  PackingMaterial: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '67a8cf129031ef001a4e5502' },
      materialCode: { type: 'string', example: 'PKG-ROLL-001' },
      materialName: { type: 'string', example: 'Heavy Duty Bubble Wrap Roll 100M' },
      categoryId: { type: 'string', example: '67a8cf129031ef001a4e5501' },
      category: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          name: { type: 'string', example: 'Protective Films' },
        },
      },
      specification: { type: 'string', example: '100m x 1.2m 70 GSM' },
      uom: {
        type: 'string',
        enum: ['PCS', 'ROLL', 'MTR', 'KG', 'BOX', 'OTHER'],
        example: 'ROLL',
      },
      minimumStockQty: { type: 'number', example: 10 },
      reorderLevelQty: { type: 'number', example: 25 },
      batchTracked: { type: 'boolean', example: true },
      stockStatus: {
        type: 'string',
        enum: ['OK', 'LOW', 'CRITICAL', 'OVERSTOCK'],
        example: 'OK',
      },
      stockStatusUpdatedAt: { type: 'string', format: 'date-time' },
      active: { type: 'boolean', example: true },
      remarks: { type: 'string', example: 'Primary bubble roll for extrusions' },
      openingQty: { type: 'number', example: 5 },
      receivedQty: { type: 'number', example: 45 },
      consumedQty: { type: 'number', example: 18 },
      availableQty: { type: 'number', example: 32 },
      adjustmentQty: { type: 'number', example: 0 },
      stockRowsCount: { type: 'number', example: 2 },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },

  PackingMaterialInput: {
    type: 'object',
    required: ['materialCode', 'materialName', 'categoryId', 'uom'],
    properties: {
      materialCode: { type: 'string', example: 'PKG-ROLL-001' },
      materialName: { type: 'string', example: 'Heavy Duty Bubble Wrap Roll 100M' },
      categoryId: { type: 'string', example: '67a8cf129031ef001a4e5501' },
      specification: { type: 'string', example: '100m x 1.2m 70 GSM' },
      uom: {
        type: 'string',
        enum: ['PCS', 'ROLL', 'MTR', 'KG', 'BOX', 'OTHER'],
        example: 'ROLL',
      },
      minimumStockQty: { type: 'number', default: 0, example: 10 },
      reorderLevelQty: { type: 'number', default: 0, example: 25 },
      batchTracked: { type: 'boolean', default: false, example: true },
      preferredVendorIds: {
        type: 'array',
        items: { type: 'string' },
        example: ['67a8cf129031ef001a4e5510'],
      },
      remarks: { type: 'string', example: 'Used for window framing profiles' },
    },
  },

  PackingMaterialUpdateInput: {
    type: 'object',
    properties: {
      materialName: { type: 'string', example: 'Heavy Duty Bubble Wrap Roll 100M (Super)' },
      categoryId: { type: 'string', example: '67a8cf129031ef001a4e5501' },
      specification: { type: 'string', example: '100m x 1.2m 80 GSM' },
      minimumStockQty: { type: 'number', example: 15 },
      reorderLevelQty: { type: 'number', example: 30 },
      preferredVendorIds: {
        type: 'array',
        items: { type: 'string' },
      },
      remarks: { type: 'string', example: 'Updated vendor specs' },
    },
  },

  PackingReceiptInput: {
    type: 'object',
    required: ['materialId', 'receivedQty'],
    properties: {
      materialId: { type: 'string', example: '67a8cf129031ef001a4e5502' },
      receivedQty: { type: 'number', example: 50 },
      vendorId: { type: 'string', example: '67a8cf129031ef001a4e5510' },
      supplierName: { type: 'string', example: 'Universal Packaging Ltd' },
      batchNumber: { type: 'string', example: 'PKG-LOT-2026-08' },
      receivedDate: { type: 'string', format: 'date-time', example: '2026-10-12T10:00:00.000Z' },
      referenceDocument: { type: 'string', example: 'INV-PKG-9921' },
      source: {
        type: 'string',
        enum: ['PROCUREMENT', 'DIRECT_RECEIPT', 'OPENING_BALANCE'],
        default: 'DIRECT_RECEIPT',
        example: 'DIRECT_RECEIPT',
      },
      remarks: { type: 'string', example: 'Standard replenishment' },
      idempotencyKey: { type: 'string', example: 'RECEIPT-PKG-2026-0091' },
    },
  },

  PackingConsumptionInput: {
    type: 'object',
    required: ['materialId', 'requestedQty'],
    properties: {
      materialId: { type: 'string', example: '67a8cf129031ef001a4e5502' },
      requestedQty: { type: 'number', example: 5 },
      referenceType: {
        type: 'string',
        enum: ['PACKING_BUNDLE', 'PRODUCTION_PLAN_ROW', 'MANUAL'],
        default: 'MANUAL',
        example: 'MANUAL',
      },
      referenceId: { type: 'string', example: 'BDL-20261012-001' },
      source: {
        type: 'string',
        enum: ['PACKING', 'MANUAL'],
        default: 'MANUAL',
        example: 'MANUAL',
      },
      remarks: { type: 'string', example: 'Consumed for packing customer bundle 12' },
    },
  },

  PackingAdjustmentInput: {
    type: 'object',
    required: ['stockId', 'direction', 'qty', 'reason'],
    properties: {
      stockId: { type: 'string', example: '67a8cf129031ef001a4e5505' },
      materialId: { type: 'string', example: '67a8cf129031ef001a4e5502' },
      direction: { type: 'string', enum: ['IN', 'OUT'], example: 'OUT' },
      qty: { type: 'number', example: 2 },
      reason: {
        type: 'string',
        enum: ['DAMAGE', 'LOSS', 'COUNT_CORRECTION', 'OTHER'],
        example: 'DAMAGE',
      },
      remarks: { type: 'string', example: 'Damaged roll during forklift transit' },
    },
  },

  PackingStockMovement: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '67a8cf129031ef001a4e5599' },
      movementNumber: { type: 'string', example: 'PKGM-000124' },
      materialId: { type: 'string', example: '67a8cf129031ef001a4e5502' },
      materialCode: { type: 'string', example: 'PKG-ROLL-001' },
      materialName: { type: 'string', example: 'Heavy Duty Bubble Wrap Roll 100M' },
      uom: { type: 'string', example: 'ROLL' },
      stockId: { type: 'string', example: '67a8cf129031ef001a4e5505' },
      movementType: {
        type: 'string',
        enum: ['RECEIPT', 'CONSUMPTION', 'ADJUSTMENT', 'OPENING'],
        example: 'RECEIPT',
      },
      qty: { type: 'number', example: 50 },
      referenceType: { type: 'string', example: 'DIRECT_RECEIPT' },
      referenceId: { type: 'string', example: 'INV-PKG-9921' },
      balanceAfter: { type: 'number', example: 82 },
      performedByName: { type: 'string', example: 'Store Incharge' },
      remarks: { type: 'string', example: 'RECEIPT of 50 ROLL' },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },

  PackingConsumptionRecord: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '67a8cf129031ef001a4e5544' },
      materialId: { type: 'string', example: '67a8cf129031ef001a4e5502' },
      materialCode: { type: 'string', example: 'PKG-ROLL-001' },
      materialName: { type: 'string', example: 'Heavy Duty Bubble Wrap Roll 100M' },
      uom: { type: 'string', example: 'ROLL' },
      referenceType: { type: 'string', example: 'PACKING_BUNDLE' },
      referenceId: { type: 'string', example: 'BDL-20261012-001' },
      requestedQty: { type: 'number', example: 10 },
      postedQty: { type: 'number', example: 10 },
      unpostedQty: { type: 'number', example: 0 },
      status: { type: 'string', enum: ['POSTED', 'PENDING_STOCK'], example: 'POSTED' },
      source: { type: 'string', example: 'PACKING' },
      consumedAt: { type: 'string', format: 'date-time' },
      remarks: { type: 'string', example: 'Packed for bundle BDL-001' },
      operatorName: { type: 'string', example: 'Packing Supervisor' },
    },
  },

  PackingSummary: {
    type: 'object',
    properties: {
      totalMaterials: { type: 'number', example: 28 },
      totalCategories: { type: 'number', example: 6 },
      okStockCount: { type: 'number', example: 22 },
      lowStockCount: { type: 'number', example: 4 },
      criticalStockCount: { type: 'number', example: 2 },
      pendingShortfallsCount: { type: 'number', example: 1 },
    },
  },

  PackingAlerts: {
    type: 'object',
    properties: {
      lowStock: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            materialId: { type: 'string' },
            materialCode: { type: 'string', example: 'PKG-BOX-50' },
            materialName: { type: 'string', example: 'Outer Corrugated Box 50kg' },
            availableQty: { type: 'number', example: 12 },
            reorderLevelQty: { type: 'number', example: 30 },
            stockStatus: { type: 'string', example: 'LOW' },
          },
        },
      },
      criticalStock: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            materialId: { type: 'string' },
            materialCode: { type: 'string', example: 'PKG-TAPE-BROWN' },
            materialName: { type: 'string', example: 'BOPP Tape Brown 2 Inch' },
            availableQty: { type: 'number', example: 2 },
            minimumStockQty: { type: 'number', example: 15 },
            stockStatus: { type: 'string', example: 'CRITICAL' },
          },
        },
      },
      pendingShortfalls: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            consumptionId: { type: 'string' },
            materialCode: { type: 'string' },
            unpostedQty: { type: 'number' },
            referenceId: { type: 'string' },
          },
        },
      },
    },
  },
};

const packingMaterialPaths = {
  // =========================================================================
  // 1. DASHBOARD, ALERTS & REPORTS
  // =========================================================================
  '/api/packing-material-inventory/summary': {
    get: {
      tags: ['Packing Material Inventory'],
      summary: 'Get packing inventory summary metrics',
      description: 'Returns total packing materials, categories count, stock health breakdown (OK, LOW, CRITICAL), and pending shortfall count.',
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'Packing inventory summary metrics',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { $ref: '#/components/schemas/PackingSummary' },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/packing-material-inventory/alerts': {
    get: {
      tags: ['Packing Material Inventory'],
      summary: 'Get low stock, critical stock, and pending shortfall alerts',
      description: 'Fetches all packing materials requiring reorder, reaching critical levels below minimum safety threshold, or awaiting shortfall stock replenishment.',
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'Current alerts list',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { $ref: '#/components/schemas/PackingAlerts' },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/packing-material-inventory/reports/inventory': {
    get: {
      tags: ['Packing Material Inventory'],
      summary: 'Get periodic inventory stock report',
      description: 'Generates ledger report of packing materials with Opening Stock, Received Qty, Consumed Qty, Adjusted Qty, and Closing Stock across a date filter.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'categoryId', in: 'query', schema: { type: 'string' }, description: 'Filter by category ID' },
        { name: 'materialId', in: 'query', schema: { type: 'string' }, description: 'Filter by material ID' },
        { name: 'stockStatus', in: 'query', schema: { type: 'string', enum: ['OK', 'LOW', 'CRITICAL', 'OVERSTOCK'] } },
        { name: 'from', in: 'query', schema: { type: 'string', format: 'date' }, description: 'Start date (YYYY-MM-DD)' },
        { name: 'to', in: 'query', schema: { type: 'string', format: 'date' }, description: 'End date (YYYY-MM-DD)' },
      ],
      responses: {
        200: {
          description: 'Inventory report rows',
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
                        materialId: { type: 'string' },
                        materialCode: { type: 'string', example: 'PKG-ROLL-001' },
                        materialName: { type: 'string', example: 'Heavy Duty Bubble Wrap Roll 100M' },
                        categoryName: { type: 'string', example: 'Protective Films' },
                        uom: { type: 'string', example: 'ROLL' },
                        openingStock: { type: 'number', example: 10 },
                        receivedQty: { type: 'number', example: 50 },
                        consumedQty: { type: 'number', example: 28 },
                        adjustedQty: { type: 'number', example: -2 },
                        closingStock: { type: 'number', example: 30 },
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

  '/api/packing-material-inventory/export': {
    get: {
      tags: ['Packing Material Inventory'],
      summary: 'Export inventory stock report to CSV',
      description: 'Generates and downloads a CSV spreadsheet containing the full packing material inventory ledger.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'categoryId', in: 'query', schema: { type: 'string' } },
        { name: 'materialId', in: 'query', schema: { type: 'string' } },
        { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
      ],
      responses: {
        200: {
          description: 'CSV file download',
          content: {
            'text/csv': {
              schema: { type: 'string', example: 'Material Code,Material Name,Category,UoM,Opening Stock,Received Qty,Consumed Qty,Adjusted Qty,Closing Stock,Stock Status\n"PKG-ROLL-001","Heavy Duty Bubble Wrap Roll 100M","Protective Films","ROLL",10,50,28,-2,30,"OK"' },
            },
          },
        },
      },
    },
  },

  // =========================================================================
  // 2. CATEGORIES
  // =========================================================================
  '/api/packing-material-inventory/categories': {
    get: {
      tags: ['Packing Material Inventory'],
      summary: 'List all packing material categories',
      description: 'Fetches packing material categories sorted alphabetically.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'active', in: 'query', schema: { type: 'boolean' }, description: 'Filter by active status' },
      ],
      responses: {
        200: {
          description: 'Categories list',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/PackingMaterialCategory' },
                  },
                },
              },
            },
          },
        },
      },
    },
    post: {
      tags: ['Packing Material Inventory'],
      summary: 'Create a new packing material category',
      description: 'Creates a unique category for organizing packing items (e.g., Rolls, Boxes, Strapping, Labels).',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/PackingMaterialCategoryInput' },
          },
        },
      },
      responses: {
        201: {
          description: 'Category created successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { $ref: '#/components/schemas/PackingMaterialCategory' },
                },
              },
            },
          },
        },
        400: { description: 'Validation error' },
        409: { description: 'Category name already exists' },
      },
    },
  },

  '/api/packing-material-inventory/categories/{id}': {
    patch: {
      tags: ['Packing Material Inventory'],
      summary: 'Update packing material category',
      description: 'Renames or toggles active status of a category.',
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
                name: { type: 'string', example: 'Protective Film & Foam' },
                active: { type: 'boolean', example: true },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: 'Category updated',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { $ref: '#/components/schemas/PackingMaterialCategory' },
                },
              },
            },
          },
        },
        404: { description: 'Category not found' },
      },
    },
  },

  // =========================================================================
  // 3. MATERIALS MASTER & LOOKUP
  // =========================================================================
  '/api/packing-material-inventory/materials/lookup': {
    get: {
      tags: ['Packing Material Inventory'],
      summary: 'Fast autocomplete lookup for packing materials',
      description: 'Lightweight search endpoint for packing materials with available quantity, ideal for dropdowns and bundle allocation dialogs.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Search term for code or name' },
      ],
      responses: {
        200: {
          description: 'Matching materials list',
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
                        materialCode: { type: 'string', example: 'PKG-ROLL-001' },
                        materialName: { type: 'string', example: 'Heavy Duty Bubble Wrap Roll 100M' },
                        uom: { type: 'string', example: 'ROLL' },
                        batchTracked: { type: 'boolean', example: true },
                        stockStatus: { type: 'string', example: 'OK' },
                        availableQty: { type: 'number', example: 32 },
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

  '/api/packing-material-inventory/materials': {
    get: {
      tags: ['Packing Material Inventory'],
      summary: 'List packing materials master catalog',
      description: 'Retrieves paginated list of packing materials with live stock aggregates (opening, received, consumed, available, adjusted).',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Code, name or specification' },
        { name: 'categoryId', in: 'query', schema: { type: 'string' }, description: 'Category filter' },
        { name: 'stockStatus', in: 'query', schema: { type: 'string', enum: ['OK', 'LOW', 'CRITICAL', 'OVERSTOCK'] } },
        { name: 'active', in: 'query', schema: { type: 'boolean' } },
        { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', default: 50 } },
      ],
      responses: {
        200: {
          description: 'Paginated packing materials list',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  items: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/PackingMaterial' },
                  },
                  total: { type: 'number', example: 28 },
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
    post: {
      tags: ['Packing Material Inventory'],
      summary: 'Create a new packing material',
      description: 'Registers a new packing material in the master catalogue with minimum stock and reorder thresholds.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/PackingMaterialInput' },
          },
        },
      },
      responses: {
        201: {
          description: 'Material created',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { $ref: '#/components/schemas/PackingMaterial' },
                },
              },
            },
          },
        },
        400: { description: 'Missing required fields or invalid UoM' },
        409: { description: 'Material code already exists' },
      },
    },
  },

  '/api/packing-material-inventory/materials/{id}': {
    get: {
      tags: ['Packing Material Inventory'],
      summary: 'Get material details by ID with stock batches',
      description: 'Fetches detailed specification of the material alongside all individual batch or storage stock rows.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'Material details with stock rows',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { $ref: '#/components/schemas/PackingMaterial' },
                },
              },
            },
          },
        },
        404: { description: 'Material not found' },
      },
    },
    patch: {
      tags: ['Packing Material Inventory'],
      summary: 'Update packing material details or thresholds',
      description: 'Updates material name, specification, thresholds, or vendor assignments. Automatically re-evaluates stock health status.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/PackingMaterialUpdateInput' },
          },
        },
      },
      responses: {
        200: {
          description: 'Material updated successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { $ref: '#/components/schemas/PackingMaterial' },
                },
              },
            },
          },
        },
        404: { description: 'Material not found' },
      },
    },
  },

  '/api/packing-material-inventory/materials/{id}/deactivate': {
    patch: {
      tags: ['Packing Material Inventory'],
      summary: 'Deactivate packing material',
      description: 'Deactivates a packing material. Deactivation is blocked if the material has positive on-hand stock.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'Deactivated successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string', example: 'Material PKG-ROLL-001 deactivated successfully' },
                },
              },
            },
          },
        },
        400: { description: 'Cannot deactivate material with on-hand stock' },
        404: { description: 'Material not found' },
      },
    },
  },

  // =========================================================================
  // 4. STOCK-IN & RECEIPTS
  // =========================================================================
  '/api/packing-material-inventory/receipts': {
    post: {
      tags: ['Packing Material Inventory'],
      summary: 'Receive packing material stock (Stock-In)',
      description: 'Records incoming stock receipts. Supports batch tracking, direct receipt, procurement invoices, opening balance loads, and idempotency protection.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/PackingReceiptInput' },
          },
        },
      },
      responses: {
        201: {
          description: 'Stock receipt posted successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: {
                    type: 'object',
                    properties: {
                      movementNumber: { type: 'string', example: 'PKGM-000125' },
                      movementType: { type: 'string', example: 'RECEIPT' },
                      stockRowId: { type: 'string' },
                      materialId: { type: 'string' },
                      receivedQty: { type: 'number', example: 50 },
                      balanceAfter: { type: 'number', example: 82 },
                      stockStatus: { type: 'string', example: 'OK' },
                    },
                  },
                },
              },
            },
          },
        },
        200: { description: 'Idempotent replay of previously processed receipt' },
        400: { description: 'Validation error (e.g. missing batch for batch-tracked item)' },
        404: { description: 'Material not found' },
      },
    },
  },

  '/api/packing-material-inventory/stock': {
    get: {
      tags: ['Packing Material Inventory'],
      summary: 'Get stock rows by material or global inventory items',
      description: 'Returns stock rows for a specific material when `materialId` is supplied, or general list of active materials with on-hand balances.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'materialId', in: 'query', schema: { type: 'string' }, description: 'Specific material ID' },
      ],
      responses: {
        200: {
          description: 'Stock data',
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
                        holdsBatch: { type: 'boolean' },
                        batchNumber: { type: 'string' },
                        receivedQty: { type: 'number' },
                        availableQty: { type: 'number' },
                        consumedQty: { type: 'number' },
                        adjustmentQty: { type: 'number' },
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

  // =========================================================================
  // 5. MOVEMENTS
  // =========================================================================
  '/api/packing-material-inventory/movements': {
    get: {
      tags: ['Packing Material Inventory'],
      summary: 'Get append-only audit trail of stock movements',
      description: 'Returns chronologically ordered stock movements (RECEIPT, CONSUMPTION, ADJUSTMENT, OPENING).',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'materialId', in: 'query', schema: { type: 'string' } },
        { name: 'movementType', in: 'query', schema: { type: 'string', enum: ['RECEIPT', 'CONSUMPTION', 'ADJUSTMENT', 'OPENING'] } },
        { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', default: 50 } },
      ],
      responses: {
        200: {
          description: 'Stock movements audit trail',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  items: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/PackingStockMovement' },
                  },
                  total: { type: 'number' },
                  page: { type: 'number' },
                  limit: { type: 'number' },
                  totalPages: { type: 'number' },
                },
              },
            },
          },
        },
      },
    },
  },

  // =========================================================================
  // 6. CONSUMPTIONS
  // =========================================================================
  '/api/packing-material-inventory/consumptions': {
    get: {
      tags: ['Packing Material Inventory'],
      summary: 'List packing consumption logs',
      description: 'Returns historical packing material consumptions with linked bundle references, status (POSTED, PENDING_STOCK), and posted quantities.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'materialId', in: 'query', schema: { type: 'string' } },
        { name: 'referenceId', in: 'query', schema: { type: 'string' }, description: 'Bundle ID or order reference' },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['POSTED', 'PENDING_STOCK'] } },
        { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', default: 50 } },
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
                  items: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/PackingConsumptionRecord' },
                  },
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
    post: {
      tags: ['Packing Material Inventory'],
      summary: 'Record material consumption (FIFO engine)',
      description: 'Dispatches stock using First-In-First-Out (FIFO) allocation across oldest available stock batches. For production bundles, shortfall will NOT block operations; instead, a PENDING_STOCK record is created and stores are notified.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/PackingConsumptionInput' },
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
                  data: {
                    type: 'object',
                    properties: {
                      status: { type: 'string', enum: ['POSTED', 'PENDING_STOCK'], example: 'POSTED' },
                      requestedQty: { type: 'number', example: 5 },
                      postedQty: { type: 'number', example: 5 },
                      unpostedQty: { type: 'number', example: 0 },
                      allocations: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            stockId: { type: 'string' },
                            qty: { type: 'number' },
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
        400: { description: 'Insufficient stock (for manual consumption requests)' },
      },
    },
  },

  '/api/packing-material-inventory/consumptions/{id}/retry': {
    post: {
      tags: ['Packing Material Inventory'],
      summary: 'Retry shortfall for a pending consumption record',
      description: 'Attempts to allocate newly received stock against an existing PENDING_STOCK shortfall consumption.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: 'Consumption ID' },
      ],
      responses: {
        200: {
          description: 'Shortfall retry processed',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: {
                    type: 'object',
                    properties: {
                      status: { type: 'string', example: 'POSTED' },
                      postedQty: { type: 'number', example: 10 },
                      unpostedQty: { type: 'number', example: 0 },
                      newlyPostedQty: { type: 'number', example: 4 },
                    },
                  },
                },
              },
            },
          },
        },
        404: { description: 'Consumption record not found' },
      },
    },
  },

  // =========================================================================
  // 7. STOCK ADJUSTMENTS
  // =========================================================================
  '/api/packing-material-inventory/adjustments': {
    get: {
      tags: ['Packing Material Inventory'],
      summary: 'List stock adjustments',
      description: 'Fetches history of stock adjustments (DAMAGE, LOSS, COUNT_CORRECTION, OTHER) with before/after balances.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'materialId', in: 'query', schema: { type: 'string' } },
        { name: 'direction', in: 'query', schema: { type: 'string', enum: ['IN', 'OUT'] } },
        { name: 'reason', in: 'query', schema: { type: 'string', enum: ['DAMAGE', 'LOSS', 'COUNT_CORRECTION', 'OTHER'] } },
        { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', default: 50 } },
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
                  items: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        _id: { type: 'string' },
                        adjustmentNumber: { type: 'string', example: 'PKGA-000045' },
                        materialCode: { type: 'string', example: 'PKG-ROLL-001' },
                        direction: { type: 'string', example: 'OUT' },
                        qty: { type: 'number', example: 2 },
                        reason: { type: 'string', example: 'DAMAGE' },
                        remarks: { type: 'string', example: 'Damaged roll' },
                        createdAt: { type: 'string', format: 'date-time' },
                      },
                    },
                  },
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
    post: {
      tags: ['Packing Material Inventory'],
      summary: 'Create stock adjustment',
      description: 'Executes physical count correction or registers damaged/lost packing material with strict decrement guards and audit logs.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/PackingAdjustmentInput' },
          },
        },
      },
      responses: {
        201: {
          description: 'Adjustment created successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: {
                    type: 'object',
                    properties: {
                      adjustmentNumber: { type: 'string', example: 'PKGA-000045' },
                      direction: { type: 'string', example: 'OUT' },
                      qty: { type: 'number', example: 2 },
                      balanceAfter: { type: 'number', example: 30 },
                    },
                  },
                },
              },
            },
          },
        },
        400: { description: 'Adjustment exceeds available stock or missing mandatory reason' },
        404: { description: 'Stock row not found' },
      },
    },
  },
};

module.exports = {
  packingMaterialTags,
  packingMaterialSchemas,
  packingMaterialPaths,
};
