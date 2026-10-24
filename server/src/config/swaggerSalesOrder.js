/**
 * Swagger OpenAPI 3.0 Documentation Definitions for Module 5: Sales Management (Sales Orders)
 */

const salesOrderTags = [
  {
    name: 'Sales Management',
    description:
      'Module 5: Sales Management — Converts customer-approved Quotation into Confirmed Sales Order, locking commercial & technical terms and auto-releasing to Module 10 Material Receiving. Captures technical & QC parameter baselines for Production Planning.',
  },
];

const salesOrderSchemas = {
  TechnicalParams: {
    type: 'object',
    description: 'Technical Parameter Planning Baseline for Module 6 Production Planning',
    properties: {
      totalPowderNeeded: { type: 'number', example: 25.5, description: 'Total powder needed in KG' },
      airSpeed: { type: 'number', example: 12.0, description: 'Air speed' },
      gunSpeed: { type: 'number', example: 35.0, description: 'Gun speed' },
      powderSpeed: { type: 'number', example: 40.0, description: 'Powder output speed' },
      conveyorSpeed: { type: 'number', example: 1.8, description: 'Conveyor line speed in m/min' },
      temperature: { type: 'number', example: 200, description: 'Oven curing temperature in Celsius' },
      holdTime: { type: 'number', example: 10, description: 'Oven hold/curing time in minutes' },
      totalGuns: { type: 'number', example: 8, description: 'Total spray guns active' },
      gunsHeightMin: { type: 'number', example: 300, description: 'Minimum gun height in MM' },
      gunsHeightMax: { type: 'number', example: 1200, description: 'Maximum gun height in MM' },
    },
  },

  QcParams: {
    type: 'object',
    description: 'QC Parameter Planning Baseline for Production QC (Expected vs Actual)',
    properties: {
      thickness: { type: 'number', example: 65, description: 'Expected coating thickness in microns' },
      mek: { type: 'string', example: 'Pass (50 double rubs)', description: 'MEK solvent rub resistance standard' },
      gloss: { type: 'number', example: 85, description: 'Expected gloss level percentage (e.g. 85%)' },
      micron: { type: 'number', example: 70, description: 'Max allowed micron tolerance' },
    },
  },

  StatusHistoryEntry: {
    type: 'object',
    properties: {
      status: { type: 'string', example: 'CONFIRMED' },
      changedBy: { type: 'string', example: '6a9bbf8a4d990c0197440533' },
      remark: { type: 'string', example: 'Order confirmed and auto-released' },
      changedAt: { type: 'string', format: 'date-time' },
    },
  },

  AmendmentEntry: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '6aa99e1201ab34cd56ef7901' },
      reason: { type: 'string', example: 'Customer requested change in RAL colour shade to RAL 9010' },
      changedFields: { type: 'object' },
      requestedBy: { type: 'string', example: '6a9bbf8a4d990c0197440533' },
      approvedBy: { type: 'string', example: '6a9bbf8a4d990c0197440532' },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },

  CreateSalesOrderFromQuotationRequest: {
    type: 'object',
    required: ['quotationId'],
    properties: {
      quotationId: {
        type: 'string',
        example: '6aa99e1201ab34cd56ef7800',
        description: 'MongoDB ID of APPROVED Quotation (PRD Rule 1)',
      },
      expectedDeliveryDate: { type: 'string', format: 'date', example: '2026-09-25' },
      priority: { type: 'string', enum: ['LOW', 'NORMAL', 'HIGH'], default: 'NORMAL' },
      materialCategory: {
        type: 'string',
        enum: ['WITH_PRETREATMENT', 'WITHOUT_PRETREATMENT'],
        default: 'WITH_PRETREATMENT',
        description: 'Determines whether Module 11 Pretreatment routing applies',
      },
      technicalParams: { $ref: '#/components/schemas/TechnicalParams' },
      qcParams: { $ref: '#/components/schemas/QcParams' },
      customerRequirements: { type: 'string', example: 'Double coat on outer exposed flanges' },
      specialInstructions: { type: 'string', example: 'Pack with foam interleaves' },
    },
  },

  ApproveSalesOrderRequest: {
    type: 'object',
    properties: {
      remark: { type: 'string', example: 'Approved and committed to production schedule' },
    },
  },

  AmendSalesOrderRequest: {
    type: 'object',
    required: ['reason', 'changedFields'],
    properties: {
      reason: { type: 'string', example: 'Customer revised delivery date and increased quantity' },
      changedFields: {
        type: 'object',
        example: {
          qty: 600,
          expectedDeliveryDate: '2026-09-30',
          customerColourCode: 'NIC.2001',
        },
      },
    },
  },

  RejectSalesOrderRequest: {
    type: 'object',
    required: ['reason'],
    properties: {
      reason: { type: 'string', example: 'Customer cancelled project before sending material' },
    },
  },

  UpdateSalesOrderRequest: {
    type: 'object',
    properties: {
      expectedDeliveryDate: { type: 'string', format: 'date', example: '2026-10-15' },
      priority: { type: 'string', enum: ['LOW', 'NORMAL', 'HIGH', 'URGENT'], default: 'NORMAL' },
      materialCategory: {
        type: 'string',
        enum: ['WITH_PRETREATMENT', 'WITHOUT_PRETREATMENT'],
        default: 'WITH_PRETREATMENT',
      },
      customerPoNumber: { type: 'string', example: 'PO-2026-9901' },
      customerPoDate: { type: 'string', format: 'date', example: '2026-09-30' },
      paymentTerms: { type: 'string', example: '30% Advance, 70% against Proforma / Dispatch' },
      advanceRequired: { type: 'boolean', example: true },
      advancePercentage: { type: 'number', example: 30 },
      advancePaid: { type: 'number', example: 10000 },
      customerRequirements: { type: 'string', example: 'Special exterior weather-resistant powder' },
      specialInstructions: { type: 'string', example: 'Wrap with protective foam interleaves' },
      notes: { type: 'string', example: 'Order confirmed and ready for line loading' },
      status: { type: 'string', enum: ['DRAFT', 'CONFIRMED'], example: 'CONFIRMED' },
      isSpecsConfirmed: { type: 'boolean', example: true, description: 'True when technical parameters & QC standards have been confirmed' },
      technicalParams: { $ref: '#/components/schemas/TechnicalParams' },
      qcParams: { $ref: '#/components/schemas/QcParams' },
      items: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            product: { type: 'string', example: 'Aluminium Section Coating' },
            description: { type: 'string', example: 'Architectural grade' },
            customerColourCode: { type: 'string', example: 'NIC.1004' },
            niltoneColourCode: { type: 'string', example: 'NILTON4' },
            sizeMm: { type: 'string', example: '3600' },
            uom: { type: 'string', example: 'PCS' },
            quantity: { type: 'number', example: 100 },
            rate: { type: 'number', example: 150 },
            amount: { type: 'number', example: 15000 },
          },
        },
      },
    },
  },

  SalesOrder: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '6aa99e1201ab34cd56ef7900' },
      orderNumber: { type: 'string', example: 'SO-00001' },
      orderDate: { type: 'string', format: 'date-time' },
      customer: { type: 'string', example: '6aa7d1340fdf7d458763d1be' },
      customerCode: { type: 'string', example: 'C-001' },
      customerName: { type: 'string', example: 'Apex Windows & Facades' },
      quotation: { type: 'string', example: '6aa99e1201ab34cd56ef7800' },
      quotationNumber: { type: 'string', example: 'QUO-00001' },
      item: { type: 'string', example: 'Aluminium Section Powder Coating' },
      qty: { type: 'number', example: 500 },
      customerColourCode: { type: 'string', example: 'NIC.1004' },
      niltoneColourCode: { type: 'string', example: 'NILTON4' },
      sizeHeight: { type: 'string', example: '12 FT' },
      uom: { type: 'string', example: 'PCS' },
      sizeMM: { type: 'number', example: 3657.6 },
      materialCategory: { type: 'string', enum: ['WITH_PRETREATMENT', 'WITHOUT_PRETREATMENT'] },
      rate: { type: 'number', example: 45 },
      totalOrderValue: { type: 'number', example: 22500 },
      paymentTerms: { type: 'string', example: '50% advance, balance against delivery' },
      advanceRequired: { type: 'boolean', example: true },
      expectedDeliveryDate: { type: 'string', format: 'date' },
      priority: { type: 'string', enum: ['LOW', 'NORMAL', 'HIGH'] },
      technicalParams: { $ref: '#/components/schemas/TechnicalParams' },
      qcParams: { $ref: '#/components/schemas/QcParams' },
      isSpecsConfirmed: { type: 'boolean', example: true, description: 'True when technical parameters & QC standards have been confirmed' },
      items: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            product: { type: 'string', example: 'Aluminium Section Coating' },
            description: { type: 'string', example: 'Architectural grade' },
            customerColourCode: { type: 'string', example: 'NIC.1004' },
            niltoneColourCode: { type: 'string', example: 'NILTON4' },
            sizeMm: { type: 'string', example: '3600' },
            uom: { type: 'string', example: 'PCS' },
            quantity: { type: 'number', example: 100 },
            rate: { type: 'number', example: 150 },
            amount: { type: 'number', example: 15000 },
          },
        },
      },
      status: {
        type: 'string',
        enum: [
          'DRAFT',
          'PENDING_APPROVAL',
          'CONFIRMED',
          'RELEASED',
          'READY_FOR_RECEIVING',
          'MATERIAL_RECEIVED',
          'IN_PRODUCTION',
          'DISPATCHED',
          'BILLED',
          'CLOSED',
          'CANCELLED',
        ],
      },
      statusHistory: {
        type: 'array',
        items: { $ref: '#/components/schemas/StatusHistoryEntry' },
      },
      amendments: {
        type: 'array',
        items: { $ref: '#/components/schemas/AmendmentEntry' },
      },
      createdBy: { type: 'string', example: '6a9bbf8a4d990c0197440533' },
      approvedBy: { type: 'string', example: '6a9bbf8a4d990c0197440532' },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },
};

const salesOrderPaths = {
  '/api/sales-orders': {
    post: {
      tags: ['Sales Management'],
      summary: 'Create Sales Order from Approved Quotation',
      description:
        'Converts an approved Quotation into a confirmed Customer Order (Customer Order Entry stage). Takes a point-in-time snapshot of technical baseline, QC parameters, rate, and commercial terms. Sets initial status to DRAFT.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CreateSalesOrderFromQuotationRequest' },
          },
        },
      },
      responses: {
        201: {
          description: 'Sales Order drafted successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string' },
                  data: { $ref: '#/components/schemas/SalesOrder' },
                },
              },
            },
          },
        },
        400: { description: 'Quotation not approved or invalid parameters' },
      },
    },

    get: {
      tags: ['Sales Management'],
      summary: 'List Sales Orders with Filtering & Role-Based Scoping',
      description:
        'Returns paginated list of Sales Orders. Enforces role-based dataScope (Sales Executive sees own orders; Sales Manager & Admin see all).',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'status', in: 'query', schema: { type: 'string' }, description: 'Filter by status (e.g. RELEASED, CONFIRMED)' },
        { name: 'customer', in: 'query', schema: { type: 'string' }, description: 'Customer ID filter' },
        { name: 'materialCategory', in: 'query', schema: { type: 'string' }, description: 'WITH_PRETREATMENT or WITHOUT_PRETREATMENT' },
        { name: 'priority', in: 'query', schema: { type: 'string' }, description: 'LOW, NORMAL, or HIGH' },
        { name: 'from', in: 'query', schema: { type: 'string', format: 'date' }, description: 'From date (YYYY-MM-DD)' },
        { name: 'to', in: 'query', schema: { type: 'string', format: 'date' }, description: 'To date (YYYY-MM-DD)' },
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Search term' },
        { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
      ],
      responses: {
        200: {
          description: 'List of Sales Orders',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  count: { type: 'integer', example: 10 },
                  total: { type: 'integer', example: 45 },
                  page: { type: 'integer', example: 1 },
                  totalPages: { type: 'integer', example: 3 },
                  data: { type: 'array', items: { $ref: '#/components/schemas/SalesOrder' } },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/sales-orders/pending-for-receiving': {
    get: {
      tags: ['Sales Management'],
      summary: 'Pending for Material Receiving Feed (Module 10)',
      description:
        'Lists orders in RELEASED / READY_FOR_RECEIVING status. This is the authorization list consumed by security & plant gate for logging inbound challans.',
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'List of released orders ready for challan intake',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  count: { type: 'integer' },
                  data: { type: 'array', items: { $ref: '#/components/schemas/SalesOrder' } },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/sales-orders/summary': {
    get: {
      tags: ['Sales Management'],
      summary: 'Sales Target vs Achieved Summary & Metrics',
      description: 'Provides KPI metrics: total orders, order value, confirmed count, pending approval count, conversion rate.',
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'Sales Order metrics summary',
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

  '/api/sales-orders/export': {
    get: {
      tags: ['Sales Management'],
      summary: 'Export Sales Orders to CSV',
      description: 'Exports filtered Sales Orders as a CSV attachment.',
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'CSV file download',
          content: { 'text/csv': { schema: { type: 'string', format: 'binary' } } },
        },
      },
    },
  },

  '/api/sales-orders/{id}': {
    get: {
      tags: ['Sales Management'],
      summary: 'Get Sales Order Details by ID',
      description: 'Fetches single order details. Enforces role-based masking (production sees technical/QC parameters, financial rate masked if unprivileged).',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: {
          description: 'Sales Order details',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { $ref: '#/components/schemas/SalesOrder' },
                },
              },
            },
          },
        },
        404: { description: 'Sales Order not found' },
      },
    },

    put: {
      tags: ['Sales Management'],
      summary: 'Update & Confirm Sales Order Details & Parameters',
      description:
        'Updates sales order deliverables, expected delivery date, customer PO, payment terms, 10 plant technical parameters, and 4 QC standards. Setting isSpecsConfirmed: true transitions order from DRAFT to CONFIRMED.',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/UpdateSalesOrderRequest' },
          },
        },
      },
      responses: {
        200: {
          description: 'Sales Order updated & confirmed successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string', example: 'Sales Order updated successfully' },
                  data: { $ref: '#/components/schemas/SalesOrder' },
                },
              },
            },
          },
        },
        400: { description: 'Validation error or invalid status' },
        404: { description: 'Sales Order not found' },
      },
    },

    patch: {
      tags: ['Sales Management'],
      summary: 'Partial Update Sales Order',
      description: 'Partially updates fields and parameters of a Sales Order.',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/UpdateSalesOrderRequest' },
          },
        },
      },
      responses: {
        200: {
          description: 'Sales Order patched successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { $ref: '#/components/schemas/SalesOrder' },
                },
              },
            },
          },
        },
        404: { description: 'Sales Order not found' },
      },
    },

    delete: {
      tags: ['Sales Management'],
      summary: 'Delete Sales Order',
      description: 'Deletes a Sales Order (allowed for admin/sales_manager, or if in DRAFT status).',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: {
          description: 'Sales Order deleted successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string', example: 'Sales order deleted successfully' },
                },
              },
            },
          },
        },
        400: { description: 'Cannot delete order in active production or confirmed stage' },
        403: { description: 'Access denied' },
        404: { description: 'Sales Order not found' },
      },
    },
  },

  '/api/sales-orders/{id}/confirm': {
    post: {
      tags: ['Sales Management'],
      summary: 'Confirm Sales Order (Specs & Terms Locked)',
      description: 'Locks technical and QC parameters and transitions order status to CONFIRMED.',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: {
          description: 'Order confirmed successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string', example: 'Sales Order confirmed successfully' },
                  data: { $ref: '#/components/schemas/SalesOrder' },
                },
              },
            },
          },
        },
        400: { description: 'Validation error or cannot confirm' },
        404: { description: 'Sales Order not found' },
      },
    },
  },

  '/api/sales-orders/{id}/approve': {
    patch: {
      tags: ['Sales Management'],
      summary: 'Internal Manager Approval (Locks Fields & Auto-Releases)',
      description:
        'Sales Manager approves order. DRAFT/PENDING_APPROVAL -> CONFIRMED (locks commercial and technical fields) -> auto transitions to RELEASED (visible to Material Receiving). Enforces segregation of duties (creator cannot approve).',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: false,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ApproveSalesOrderRequest' },
          },
        },
      },
      responses: {
        200: {
          description: 'Order approved and released to Material Receiving',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string' },
                  data: { $ref: '#/components/schemas/SalesOrder' },
                },
              },
            },
          },
        },
        403: { description: 'Forbidden: Insufficient permissions or segregation of duties violation' },
        400: { description: 'Order not in approvable status' },
      },
    },
  },

  '/api/sales-orders/{id}/amend': {
    patch: {
      tags: ['Sales Management'],
      summary: 'Raise Formal Amendment (Post-Confirmation Changes)',
      description:
        'Submits tracked changes for a confirmed order. Logs to amendments[] with reason. If core commercial or technical/QC fields are altered, order re-opens as PENDING_APPROVAL.',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/AmendSalesOrderRequest' },
          },
        },
      },
      responses: {
        200: {
          description: 'Amendment recorded and re-approval triggered if required',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string' },
                  data: { $ref: '#/components/schemas/SalesOrder' },
                },
              },
            },
          },
        },
        400: { description: 'Invalid change fields or order in non-amendable status' },
      },
    },
  },

  '/api/sales-orders/{id}/reject': {
    patch: {
      tags: ['Sales Management'],
      summary: 'Reject or Cancel Sales Order (Pre-Material Receiving Only)',
      description:
        'Cancels a Sales Order before physical intake. PRD Rule 3: Rejection is blocked once status is MATERIAL_RECEIVED or later.',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/RejectSalesOrderRequest' },
          },
        },
      },
      responses: {
        200: {
          description: 'Sales Order cancelled successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string' },
                  data: { $ref: '#/components/schemas/SalesOrder' },
                },
              },
            },
          },
        },
        400: { description: 'Cancellation blocked: Material already received or in production' },
      },
    },
  },

  '/api/sales-orders/{id}/history': {
    get: {
      tags: ['Sales Management'],
      summary: 'Get Chronological Order History (Status + Amendments)',
      description: 'Returns full timeline combining status transitions, approvers, remarks, and amendment change requests.',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: {
          description: 'Unified order history timeline',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  orderNumber: { type: 'string' },
                  currentStatus: { type: 'string' },
                  timeline: { type: 'array', items: { type: 'object' } },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/sales-orders/{id}/payment-status': {
    get: {
      tags: ['Sales Management'],
      summary: 'Check Advance Payment Status',
      description: 'Checks linked payment records against advanceRequired and advancePercent terms.',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: {
          description: 'Payment and advance clearance status',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  orderNumber: { type: 'string' },
                  totalOrderValue: { type: 'number' },
                  advanceRequired: { type: 'boolean' },
                  requiredAdvanceAmount: { type: 'number' },
                  totalReceived: { type: 'number' },
                  isAdvanceCleared: { type: 'boolean' },
                },
              },
            },
          },
        },
      },
    },
  },
};

module.exports = {
  salesOrderTags,
  salesOrderSchemas,
  salesOrderPaths,
};
