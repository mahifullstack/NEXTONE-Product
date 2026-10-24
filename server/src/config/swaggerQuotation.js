/**
 * Swagger OpenAPI 3.0 Documentation Definitions for Quotation Management Module
 */

const quotationTags = [
  {
    name: 'Quotation Management',
    description:
      'Complete production-ready Quotation Management for Niltone powder coating: Customer selection, multi-item pricing, server-calculated totals (subtotal, discounts, GST, grand total), approval workflow, PDF generation, revision tracking, customer accept/reject, and auto-expiry.',
  },
];

const quotationSchemas = {
  QuotationItem: {
    type: 'object',
    required: ['productOrService', 'quantity', 'rate', 'uom'],
    properties: {
      _id: { type: 'string', example: '6aa99e1201ab34cd56ef7801' },
      productOrService: { type: 'string', example: 'Powder Coating Service' },
      productCode: { type: 'string', example: 'PC-AL-WHITE' },
      customerColourCode: { type: 'string', example: 'NIC.1004', description: 'Customer Colour Code' },
      niltoneColourCode: { type: 'string', example: 'NILTON4', description: 'Niltone Colour code' },
      description: { type: 'string', example: 'Pure Polyester Glossy White RAL 9016 coating' },
      quantity: { type: 'number', example: 500 },
      uom: { type: 'string', example: 'Meter', enum: ['Meter', 'SqFt', 'Kg', 'Pcs', 'Rft'] },
      rate: { type: 'number', example: 45 },
      discount: { type: 'number', example: 5, description: 'Discount percentage (0-100%)' },
      taxPercent: { type: 'number', example: 18, description: 'GST percentage' },
      amount: { type: 'number', example: 25222.5, description: 'Calculated item final amount' },
    },
  },

  CreateQuotationRequest: {
    type: 'object',
    required: ['customerId', 'validUntil', 'items'],
    properties: {
      customerId: {
        type: 'string',
        example: '6aa7d1340fdf7d458763d1be',
        description: 'Existing customer MongoDB ID or Customer Code (e.g. C-001 / NILTON1)',
      },
      quotationDate: { type: 'string', format: 'date', example: '2026-09-15' },
      validUntil: { type: 'string', format: 'date', example: '2026-09-30' },
      items: {
        type: 'array',
        items: {
          type: 'object',
          required: ['productOrService', 'quantity', 'rate'],
          properties: {
            productOrService: { type: 'string', example: 'Powder Coating Service' },
            productCode: { type: 'string', example: 'PC-AL-WHITE' },
            customerColourCode: { type: 'string', example: 'NIC.1004', description: 'Customer Colour Code' },
            niltoneColourCode: { type: 'string', example: 'NILTON4', description: 'Niltone Colour code' },
            description: { type: 'string', example: 'Pure Polyester Glossy White RAL 9016 coating' },
            quantity: { type: 'number', example: 100 },
            uom: { type: 'string', example: 'Meter' },
            rate: { type: 'number', example: 50 },
            discount: { type: 'number', example: 5 },
            taxPercent: { type: 'number', example: 18 },
          },
        },
      },
      paymentTerms: { type: 'string', example: '50% advance, 50% on delivery' },
      deliveryTerms: { type: 'string', example: '5-7 working days after receipt of material' },
      termsAndConditions: {
        type: 'string',
        example: '1. Quotation valid until specified date.\n2. Taxes extra as applicable.\n3. Delivery within 7 working days.',
      },
      notes: { type: 'string', example: 'Special surface cleaning requested' },
    },
  },

  RejectQuotationRequest: {
    type: 'object',
    required: ['reason'],
    properties: {
      reason: { type: 'string', example: 'Customer requested lower pricing on volume commitment' },
    },
  },

  Quotation: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '6aa99e1201ab34cd56ef7800' },
      quotationNo: { type: 'string', example: 'QT-00001' },
      quotationDate: { type: 'string', format: 'date-time' },
      validUntil: { type: 'string', format: 'date-time' },
      customerId: { type: 'string', example: '6aa7d1340fdf7d458763d1be' },
      customerCode: { type: 'string', example: 'C-001' },
      customerName: { type: 'string', example: 'Alpha Textiles' },
      companyName: { type: 'string', example: 'Alpha Textiles Pvt Ltd' },
      items: {
        type: 'array',
        items: { $ref: '#/components/schemas/QuotationItem' },
      },
      subtotal: { type: 'number', example: 5000 },
      discountTotal: { type: 'number', example: 250 },
      taxableAmount: { type: 'number', example: 4750 },
      taxTotal: { type: 'number', example: 855 },
      grandTotal: { type: 'number', example: 5605 },
      paymentTerms: { type: 'string', example: '50% advance' },
      deliveryTerms: { type: 'string', example: 'As discussed' },
      status: {
        type: 'string',
        enum: ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'CANCELLED'],
        example: 'DRAFT',
      },
      revisionNumber: { type: 'number', example: 0 },
      parentQuotationId: { type: 'string', example: null },
      createdBy: { type: 'string', example: '6aa89f1023ad12b9c9f01200' },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },
};

const quotationPaths = {
  '/api/quotations': {
    post: {
      tags: ['Quotation Management'],
      summary: 'Create a new quotation in DRAFT status with automatic calculations and QT-00001 number',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CreateQuotationRequest' },
          },
        },
      },
      responses: {
        201: {
          description: 'Quotation created successfully in DRAFT status',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string', example: "Quotation 'QT-00001' created successfully in DRAFT status" },
                  data: { $ref: '#/components/schemas/Quotation' },
                },
              },
            },
          },
        },
        400: { description: 'Validation error (invalid items, negative rates, or invalid dates)' },
        404: { description: 'Customer not found' },
      },
    },
    get: {
      tags: ['Quotation Management'],
      summary: 'List quotations with search, customer filter, status filter, and pagination',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Search by quotationNo, customerName, or code' },
        { name: 'status', in: 'query', schema: { type: 'string' }, description: 'Filter by status (DRAFT, APPROVED, SENT, etc.)' },
        { name: 'customerId', in: 'query', schema: { type: 'string' }, description: 'Filter by customer ID or customerCode' },
        { name: 'startDate', in: 'query', schema: { type: 'string', format: 'date' }, description: 'Filter by start date' },
        { name: 'endDate', in: 'query', schema: { type: 'string', format: 'date' }, description: 'Filter by end date' },
        { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
      ],
      responses: {
        200: {
          description: 'Paginated quotation list',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  totalCount: { type: 'number', example: 25 },
                  currentPage: { type: 'number', example: 1 },
                  data: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/Quotation' },
                  },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/quotations/{id}': {
    get: {
      tags: ['Quotation Management'],
      summary: 'Get single quotation by ID or quotationNo (e.g. QT-00001)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' }, example: 'QT-00001' }],
      responses: {
        200: { description: 'Complete quotation details' },
        404: { description: 'Quotation not found' },
      },
    },
    put: {
      tags: ['Quotation Management'],
      summary: 'Update quotation (editable only while in DRAFT status)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CreateQuotationRequest' },
          },
        },
      },
      responses: {
        200: { description: 'Quotation updated successfully' },
        400: { description: 'Cannot edit quotation that is not in DRAFT status' },
      },
    },
    delete: {
      tags: ['Quotation Management'],
      summary: 'Delete or cancel quotation',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Quotation deleted or cancelled successfully' },
        400: { description: 'ACCEPTED quotations cannot be deleted' },
      },
    },
  },

  '/api/quotations/{id}/submit-approval': {
    post: {
      tags: ['Quotation Management'],
      summary: 'Submit DRAFT quotation for approval (DRAFT -> PENDING_APPROVAL)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Quotation submitted for approval' },
        400: { description: 'Only DRAFT quotations can be submitted' },
      },
    },
  },

  '/api/quotations/{id}/approve': {
    post: {
      tags: ['Quotation Management'],
      summary: 'Approve quotation (PENDING_APPROVAL -> APPROVED)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Quotation approved' },
        400: { description: 'Only PENDING_APPROVAL quotations can be approved' },
      },
    },
  },

  '/api/quotations/{id}/reject': {
    post: {
      tags: ['Quotation Management'],
      summary: 'Reject quotation with required reason',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/RejectQuotationRequest' },
          },
        },
      },
      responses: {
        200: { description: 'Quotation rejected' },
        400: { description: 'Rejection reason is required' },
      },
    },
  },

  '/api/quotations/{id}/send': {
    post: {
      tags: ['Quotation Management'],
      summary: 'Mark approved quotation as SENT to customer (APPROVED -> SENT)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Quotation marked as SENT' },
        400: { description: 'Only APPROVED quotations can be marked as SENT' },
      },
    },
  },

  '/api/quotations/{id}/accept': {
    post: {
      tags: ['Quotation Management'],
      summary: 'Customer accepts quotation (SENT -> ACCEPTED, ready for Sales Order conversion)',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Quotation accepted by customer' },
        400: { description: 'Only SENT quotations can be accepted' },
      },
    },
  },

  '/api/quotations/{id}/expire': {
    post: {
      tags: ['Quotation Management'],
      summary: 'Mark quotation as EXPIRED',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Quotation marked as EXPIRED' },
      },
    },
  },

  '/api/quotations/{id}/revise': {
    post: {
      tags: ['Quotation Management'],
      summary: 'Create a new revision (e.g. QT-00001 -> QT-00001-R1) while preserving parent history',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CreateQuotationRequest' },
          },
        },
      },
      responses: {
        201: { description: 'New revision created successfully in DRAFT status' },
      },
    },
  },

  '/api/quotations/{id}/pdf': {
    get: {
      tags: ['Quotation Management'],
      summary: 'Generate and stream professional Niltone Quotation PDF',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' }, example: 'QT-00001' }],
      responses: {
        200: {
          description: 'Print-ready PDF stream',
          content: {
            'application/pdf': {
              schema: { type: 'string', format: 'binary' },
            },
          },
        },
      },
    },
  },
};

module.exports = {
  quotationTags,
  quotationSchemas,
  quotationPaths,
};
