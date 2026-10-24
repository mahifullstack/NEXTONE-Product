/**
 * Swagger OpenAPI 3.0 Documentation Definitions for Module 6: Production Planning (v2)
 */

const productionPlanTags = [
  {
    name: 'Production Planning',
    description:
      'Module 6: Production Planning (v2) — Concurrency-safe Available Qty management, referenced-row architecture, live Challan data integration, explicit Technical & QC deviations tracking, and live routing to Basket Filling or Conveyor Loading.',
  },
];

const productionPlanSchemas = {
  TechnicalParamsPlanning: {
    type: 'object',
    properties: {
      totalPowderNeeded: { type: 'number', example: 25.5 },
      airSpeed: { type: 'number', example: 12 },
      gunSpeed: { type: 'number', example: 35 },
      powderSpeed: { type: 'number', example: 40 },
      conveyorSpeed: { type: 'number', example: 1.8 },
      temperature: { type: 'number', example: 200 },
      holdTime: { type: 'number', example: 10 },
      totalGuns: { type: 'number', example: 8 },
      gunsHeightMin: { type: 'number', example: 300 },
      gunsHeightMax: { type: 'number', example: 1200 },
    },
  },

  QcParamsPlanning: {
    type: 'object',
    properties: {
      thickness: { type: 'number', example: 65 },
      mek: { type: 'string', example: 'Pass (50 double rubs)' },
      gloss: { type: 'number', example: 85 },
      micron: { type: 'number', example: 70 },
    },
  },

  CreateProductionPlanRowInput: {
    type: 'object',
    required: ['challanId', 'plannedQty'],
    properties: {
      challanId: { type: 'string', example: '6aa7d1340fdf7d458763d1cc' },
      plannedQty: { type: 'number', example: 250 },
      priorityLevel: { type: 'string', enum: ['LOW', 'NORMAL', 'HIGH', 'URGENT'], example: 'NORMAL' },
      planDateRow: { type: 'string', format: 'date', example: '2026-09-20' },
      remarks: { type: 'string', example: 'Priority job for automotive exterior' },
      unitSelection: { type: 'string', enum: ['UNIT_1', 'UNIT_2', 'UNIT_3'], example: 'UNIT_1' },
      machineSelection: { type: 'string', example: 'Booth Line 1' },
      technicalParams: { $ref: '#/components/schemas/TechnicalParamsPlanning' },
      qcParams: { $ref: '#/components/schemas/QcParamsPlanning' },
    },
  },

  CreateProductionPlanRequest: {
    type: 'object',
    required: ['targetColour', 'rows'],
    properties: {
      planDate: { type: 'string', format: 'date', example: '2026-09-20' },
      targetColour: { type: 'string', example: 'NILTON4' },
      planningBy: { type: 'string', enum: ['CUSTOMER', 'ITEM', 'COLOUR'], example: 'COLOUR' },
      remarks: { type: 'string', example: 'Production planning for white batch' },
      rows: {
        type: 'array',
        items: { $ref: '#/components/schemas/CreateProductionPlanRowInput' },
      },
    },
  },

  UpdateProductionPlanRowRequest: {
    type: 'object',
    properties: {
      plannedQty: { type: 'number', example: 300 },
      priorityLevel: { type: 'string', enum: ['LOW', 'NORMAL', 'HIGH', 'URGENT'], example: 'HIGH' },
      remarks: { type: 'string', example: 'Quantity increased by planner' },
      planDateRow: { type: 'string', format: 'date', example: '2026-09-21' },
      unitSelection: { type: 'string', enum: ['UNIT_1', 'UNIT_2', 'UNIT_3'], example: 'UNIT_2' },
      machineSelection: { type: 'string', example: 'Booth Line 2' },
    },
  },

  RouteProductionPlanRowRequest: {
    type: 'object',
    description:
      'Route row based on live Challan materialCategory (WITH_PRETREATMENT requires basketFillingId, WITHOUT_PRETREATMENT requires conveyorId)',
    properties: {
      basketFillingId: { type: 'string', example: 'BSK-00102', description: 'Used when WITH_PRETREATMENT' },
      conveyorId: { type: 'string', example: 'LINE-1-04', description: 'Used when WITHOUT_PRETREATMENT' },
    },
  },

  RequestChangeProductionPlanRowRequest: {
    type: 'object',
    required: ['reason'],
    properties: {
      reason: { type: 'string', example: 'Customer revised powder curing parameters' },
      changedFields: {
        type: 'object',
        example: {
          plannedQty: 280,
          technicalParams: { temperature: 210 },
        },
      },
      customerApprovedBy: { type: 'string', example: 'Mr. Rajesh Patel' },
      attachment: {
        type: 'object',
        properties: {
          url: { type: 'string', example: 'https://cloudinary.com/proof.pdf' },
          filename: { type: 'string', example: 'customer_approval.pdf' },
        },
      },
    },
  },

  ProductionPlanHeader: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '6aa99e1201ab34cd56ef8001' },
      planDate: { type: 'string', format: 'date-time' },
      targetColour: { type: 'string', example: 'NILTON4' },
      planningBy: { type: 'string', example: 'COLOUR' },
      remarks: { type: 'string' },
      createdBy: { type: 'object' },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },

  ProductionPlanRow: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '6aa99e1201ab34cd56ef8002' },
      plan: { type: 'string', example: '6aa99e1201ab34cd56ef8001' },
      challanId: { type: 'object', description: 'Live populated Challan reference' },
      plannedQty: { type: 'number', example: 250 },
      reservedQty: { type: 'number', example: 250 },
      planDateRow: { type: 'string', format: 'date-time' },
      priorityLevel: { type: 'string', example: 'NORMAL' },
      approvedBy: { type: 'object' },
      remarks: { type: 'string' },
      approvalStatus: { type: 'string', enum: ['PENDING', 'APPROVED', 'REJECTED'], example: 'PENDING' },
      unitSelection: { type: 'string', example: 'UNIT_1' },
      machineSelection: { type: 'string', example: 'Booth Line 1' },
      technicalParams: { $ref: '#/components/schemas/TechnicalParamsPlanning' },
      technicalParamsDeviation: { type: 'object' },
      qcParams: { $ref: '#/components/schemas/QcParamsPlanning' },
      qcParamsDeviation: { type: 'object' },
      routeStatus: {
        type: 'string',
        enum: ['UNROUTED', 'ROUTED_TO_BASKET_FILLING', 'ROUTED_TO_CONVEYOR'],
        example: 'UNROUTED',
      },
      changeRequests: { type: 'array', items: { type: 'object' } },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },
};

const productionPlanPaths = {
  '/api/production-plans/fetch-items': {
    get: {
      tags: ['Production Planning'],
      summary: 'Fetch Items for Production Planning (Live Challan Query)',
      description:
        'Directly queries Module 10 Inbound Challans matching targetColour with live availableQty (acceptedQty - reservedQty > 0). Zero duplication.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'targetColour', in: 'query', schema: { type: 'string' }, description: 'Target Niltone Colour Code (e.g. NILTON4)' },
        { name: 'planningBy', in: 'query', schema: { type: 'string' }, description: 'CUSTOMER, ITEM, or COLOUR' },
        { name: 'customerId', in: 'query', schema: { type: 'string' }, description: 'Customer ID filter' },
        { name: 'itemId', in: 'query', schema: { type: 'string' }, description: 'Item name substring filter' },
      ],
      responses: {
        200: {
          description: 'Live available Challan items ready for planning',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  count: { type: 'integer', example: 5 },
                  data: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        challanId: { type: 'string' },
                        challanNo: { type: 'string' },
                        customerName: { type: 'string' },
                        item: { type: 'string' },
                        niltoneColourCode: { type: 'string' },
                        materialCategory: { type: 'string' },
                        pretreatmentReq: { type: 'boolean' },
                        acceptedQty: { type: 'number' },
                        reservedQty: { type: 'number' },
                        availableQty: { type: 'number' },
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

  '/api/production-plans': {
    post: {
      tags: ['Production Planning'],
      summary: 'Create Production Plan with Rows (Atomic Reservation)',
      description:
        'Creates plan header + per-row concurrency-safe atomic reservation + stored Technical & QC deviations vs Sales Order baseline.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CreateProductionPlanRequest' },
          },
        },
      },
      responses: {
        201: {
          description: 'Plan created with rows (or partial success)',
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
                      plan: { $ref: '#/components/schemas/ProductionPlanHeader' },
                      createdRows: { type: 'array', items: { $ref: '#/components/schemas/ProductionPlanRow' } },
                      failedRows: { type: 'array', items: { type: 'object' } },
                    },
                  },
                },
              },
            },
          },
        },
        400: { description: 'Validation error or zero rows succeeded' },
      },
    },

    get: {
      tags: ['Production Planning'],
      summary: 'List Production Plans (Headers Only)',
      description: 'Returns paginated list of Production Plan headers.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'targetColour', in: 'query', schema: { type: 'string' } },
        { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
      ],
      responses: {
        200: {
          description: 'List of Production Plans',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  count: { type: 'integer' },
                  total: { type: 'integer' },
                  data: { type: 'array', items: { $ref: '#/components/schemas/ProductionPlanHeader' } },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/production-plans/{id}': {
    get: {
      tags: ['Production Planning'],
      summary: 'Get Production Plan Details by ID (Header + Populated Rows)',
      description: 'Returns the plan header together with all populated rows (live Challan and Customer data).',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: {
          description: 'Plan header with populated rows',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: {
                    type: 'object',
                    properties: {
                      plan: { $ref: '#/components/schemas/ProductionPlanHeader' },
                      rows: { type: 'array', items: { $ref: '#/components/schemas/ProductionPlanRow' } },
                    },
                  },
                },
              },
            },
          },
        },
        404: { description: 'Production Plan not found' },
      },
    },
  },

  '/api/production-plans/{id}/rows': {
    get: {
      tags: ['Production Planning'],
      summary: 'Get Rows Only for a Production Plan',
      description: 'Returns paginated list of rows belonging to a plan.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', default: 50 } },
        { name: 'approvalStatus', in: 'query', schema: { type: 'string' } },
        { name: 'routeStatus', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'Plan rows',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  count: { type: 'integer' },
                  total: { type: 'integer' },
                  data: { type: 'array', items: { $ref: '#/components/schemas/ProductionPlanRow' } },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/production-plans/{planId}/rows/{rowId}': {
    patch: {
      tags: ['Production Planning'],
      summary: 'Update Row (Pending Status Only)',
      description: 'Updates plannedQty, priority, or remarks while PENDING. Re-checks atomic reservation if plannedQty is modified.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'planId', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'rowId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      requestBody: {
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/UpdateProductionPlanRowRequest' },
          },
        },
      },
      responses: {
        200: { description: 'Row updated successfully' },
        400: { description: 'Row locked or insufficient available quantity' },
      },
    },
  },

  '/api/production-plans/{planId}/rows/{rowId}/approve': {
    patch: {
      tags: ['Production Planning'],
      summary: 'Approve Plan Row (Locks Editable Fields)',
      description: 'Sets approvalStatus to APPROVED and locks fields. Future changes must use /request-change.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'planId', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'rowId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Row approved successfully' },
      },
    },
  },

  '/api/production-plans/{planId}/rows/{rowId}/reject': {
    patch: {
      tags: ['Production Planning'],
      summary: 'Reject Plan Row (Releases Atomic Reservation)',
      description: 'Sets approvalStatus to REJECTED and atomically releases the reserved quantity on the Challan.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'planId', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'rowId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Row rejected and reservation released' },
      },
    },
  },

  '/api/production-plans/{planId}/rows/{rowId}/route': {
    patch: {
      tags: ['Production Planning'],
      summary: 'Route Row (Enforces Live Challan Category)',
      description:
        'Routes approved row to Basket Filling (WITH_PRETREATMENT) or Conveyor Loading (WITHOUT_PRETREATMENT) based on live Challan category. Permanently locks /request-change.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'planId', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'rowId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      requestBody: {
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/RouteProductionPlanRowRequest' },
          },
        },
      },
      responses: {
        200: { description: 'Row successfully routed' },
        400: { description: 'Routing mismatch with Challan materialCategory or row not approved' },
      },
    },
  },

  '/api/production-plans/{planId}/rows/{rowId}/request-change': {
    patch: {
      tags: ['Production Planning'],
      summary: 'Request Change Post-Approval (Blocked if Routed)',
      description: 'Submits a formal tracked change request for an approved row. Blocked if already routed.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'planId', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'rowId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/RequestChangeProductionPlanRowRequest' },
          },
        },
      },
      responses: {
        200: { description: 'Change request submitted successfully' },
        400: { description: 'Blocked: row already routed' },
      },
    },
  },

  '/api/production-plans/{planId}/rows/{rowId}/deviations': {
    get: {
      tags: ['Production Planning'],
      summary: 'Get Row Technical & QC Deviations Explicitly',
      description:
        'Dedicated endpoint returning stored technicalParamsDeviation and qcParamsDeviation compared against the linked Sales Order baseline (Change Log #3).',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'planId', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'rowId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'Stored deviations diff',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  rowId: { type: 'string' },
                  technicalParamsDeviation: { type: 'object' },
                  qcParamsDeviation: { type: 'object' },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/production-plans/export': {
    get: {
      tags: ['Production Planning'],
      summary: 'Export Production Plans to CSV',
      description: 'Downloads CSV of production planning sheet rows.',
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'CSV download',
          content: { 'text/csv': { schema: { type: 'string', format: 'binary' } } },
        },
      },
    },
  },
};

module.exports = {
  productionPlanTags,
  productionPlanSchemas,
  productionPlanPaths,
};
