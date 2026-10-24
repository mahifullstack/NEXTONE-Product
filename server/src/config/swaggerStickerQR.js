/**
 * Swagger OpenAPI Specification for Module 24: Sticker / QR Code Management
 */

const stickerQRTags = [
  {
    name: 'Sticker / QR Code Management',
    description:
      'Module 24: Unique QR code & printable sticker generation for Packing Bundles, physical printSnapshot freezing, and live production traceability lookup.',
  },
];

const stickerQRSchemas = {
  PrintSnapshot: {
    type: 'object',
    properties: {
      customerName: { type: 'string', example: 'Shreeji Aluminium Fab' },
      customerCode: { type: 'string', example: 'CUST-001' },
      orderNumber: { type: 'string', example: 'SO-20260918-001' },
      bundleNumber: { type: 'string', example: 'BDL-20260918-0001' },
      itemName: { type: 'string', example: 'Curtain Wall Section 65mm' },
      niltoneColourCode: { type: 'string', example: 'RAL 7016 Anthracite Grey' },
      customerColourCode: { type: 'string', example: 'NIC.1004' },
      sizeMM: { type: 'number', example: 3600 },
      totalPcsPacked: { type: 'integer', example: 10 },
      packingType: { type: 'string', example: 'Customised Wrapping' },
      dateGenerated: { type: 'string', format: 'date-time' },
    },
  },
  StickerQR: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '6aad1234598b46b333c6b888' },
      bundleId: { type: 'string', description: 'Reference to PackingBundle' },
      qrCodeValue: { type: 'string', example: 'NIL-Q7X9-A3F29C' },
      qrCodeImageUrl: {
        type: 'string',
        example: 'https://res.cloudinary.com/djn7ivlo7/image/upload/v1/niltone/stickers_qr/sticker_qr_NIL-Q7X9.png',
        description: 'Permanent Cloudinary CDN URL for the QR code image',
      },
      qrCodeCloudinaryId: { type: 'string', example: 'niltone/stickers_qr/sticker_qr_NIL-Q7X9' },
      printSnapshot: { $ref: '#/components/schemas/PrintSnapshot' },
      status: { type: 'string', enum: ['GENERATED', 'PRINTED'], example: 'GENERATED' },
      printedBy: { type: 'string', nullable: true },
      printedByName: { type: 'string', example: 'Vikram (Packing Op)' },
      printedAt: { type: 'string', format: 'date-time', nullable: true },
      reprintCount: { type: 'integer', example: 0 },
      reprintHistory: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            reason: { type: 'string' },
            byName: { type: 'string' },
            at: { type: 'string', format: 'date-time' },
          },
        },
      },
      regenerateHistory: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            reason: { type: 'string' },
            byName: { type: 'string' },
            at: { type: 'string', format: 'date-time' },
            previousSnapshot: { type: 'object' },
          },
        },
      },
      voided: { type: 'boolean', example: false },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },
  CreateStickerQRInput: {
    type: 'object',
    required: ['bundleId'],
    properties: {
      bundleId: {
        type: 'string',
        description: 'ID of the inspected PackingBundle (inspectionStatus must be PASS)',
        example: '6aacffb2598b46b333c6b7c3',
      },
    },
  },
  ReprintInput: {
    type: 'object',
    required: ['reason'],
    properties: {
      reason: {
        type: 'string',
        description: 'Explanation for reprinting the identical label',
        example: 'Physical label torn during bundle staging',
      },
    },
  },
  RegenerateInput: {
    type: 'object',
    required: ['reason'],
    properties: {
      reason: {
        type: 'string',
        description: 'Explanation for refreshing print snapshot from live chain (Elevated permission)',
        example: 'Correction of Sales Order number after amendment',
      },
    },
  },
  SystemConfigInput: {
    type: 'object',
    properties: {
      lookupAccessMode: {
        type: 'string',
        enum: ['INTERNAL_ONLY', 'PUBLIC_READ_ONLY'],
        example: 'PUBLIC_READ_ONLY',
      },
      appDomain: {
        type: 'string',
        example: 'http://localhost:5000',
      },
    },
  },
};

const stickerQRPaths = {
  '/api/sticker-qr': {
    post: {
      tags: ['Sticker / QR Code Management'],
      summary: 'Generate a Sticker / QR Code for an Inspected Bundle (Idempotent)',
      description:
        'Creates a single unique StickerQR record per bundle, freezes printSnapshot from live chain. If already generated, idempotently returns the existing record.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CreateStickerQRInput' },
          },
        },
      },
      responses: {
        201: { description: 'Sticker / QR record created successfully' },
        200: { description: 'Sticker / QR already existed; returned existing record' },
        400: { description: 'Validation error' },
      },
    },
    get: {
      tags: ['Sticker / QR Code Management'],
      summary: 'List Sticker / QR records with filters and pagination',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['GENERATED', 'PRINTED'] } },
        { name: 'bundleId', in: 'query', schema: { type: 'string' } },
        { name: 'search', in: 'query', schema: { type: 'string' } },
        { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
      ],
      responses: {
        200: { description: 'List of StickerQR records' },
      },
    },
  },
  '/api/sticker-qr/search': {
    get: {
      tags: ['Sticker / QR Code Management'],
      summary: 'Smart search for Stickers / QR Codes',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'q', in: 'query', required: true, schema: { type: 'string' }, description: 'Search term' },
      ],
      responses: {
        200: { description: 'Matching sticker records' },
      },
    },
  },
  '/api/sticker-qr/export': {
    get: {
      tags: ['Sticker / QR Code Management'],
      summary: 'Export Sticker / QR records to CSV',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'status', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'CSV file download' },
      },
    },
  },
  '/api/sticker-qr/config': {
    get: {
      tags: ['Sticker / QR Code Management'],
      summary: 'Get system lookup configuration (access mode)',
      security: [{ bearerAuth: [] }],
      responses: {
        200: { description: 'Current SystemConfig data' },
      },
    },
    patch: {
      tags: ['Sticker / QR Code Management'],
      summary: 'Update lookup access mode (Elevated Supervisor / Admin)',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/SystemConfigInput' },
          },
        },
      },
      responses: {
        200: { description: 'System configuration updated successfully' },
        403: { description: 'Forbidden: elevated role required' },
      },
    },
  },
  '/api/sticker-qr/lookup/{qrCodeValue}': {
    get: {
      tags: ['Sticker / QR Code Management'],
      summary: 'Resolve Full Live Traceability via QR Code Value',
      description:
        'Resolves full live pipeline data: PackingBundle -> PackingBatch -> ProductionQC -> OvenRun -> CoatingRun -> SegregationBatch -> Basket/Pretreatment/Heating -> Challan -> Sales Order. In PUBLIC_READ_ONLY mode without auth, returns sanitized public summary.',
      parameters: [
        { name: 'qrCodeValue', in: 'path', required: true, schema: { type: 'string' }, example: 'NIL-Q7X9-A3F29C' },
      ],
      responses: {
        200: { description: 'Traceability data (Internal or Public)' },
        401: { description: 'Authentication required in INTERNAL_ONLY mode' },
        404: { description: 'QR Code not found or voided' },
      },
    },
  },
  '/api/sticker-qr/{id}': {
    get: {
      tags: ['Sticker / QR Code Management'],
      summary: 'Get Sticker / QR record by ID',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Sticker / QR details with printSnapshot' },
        404: { description: 'Record not found' },
      },
    },
  },
  '/api/sticker-qr/{id}/render': {
    get: {
      tags: ['Sticker / QR Code Management'],
      summary: 'Render Printable Sticker Template with QR Code Data URL',
      description:
        'Generates QR code on-the-fly (base64 Data URL and SVG vector) deterministically encoding /qr/{qrCodeValue}, along with structured print layout fields.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Render payload with QR image and printable layout' },
        404: { description: 'Record not found' },
      },
    },
  },
  '/api/sticker-qr/{id}/mark-printed': {
    patch: {
      tags: ['Sticker / QR Code Management'],
      summary: 'Confirm Physical Sticker Print',
      description: 'Sets status to PRINTED and records operator timestamp.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
      ],
      requestBody: {
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                printedByName: { type: 'string', example: 'Vikram (Packing Op)' },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Marked printed successfully' },
      },
    },
  },
  '/api/sticker-qr/{id}/reprint': {
    patch: {
      tags: ['Sticker / QR Code Management'],
      summary: 'Reprint Existing Sticker (Duplicate Copy)',
      description:
        'Preserves identical qrCodeValue and printSnapshot. Increments reprintCount and logs reason into reprintHistory.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ReprintInput' },
          },
        },
      },
      responses: {
        200: { description: 'Reprint recorded successfully' },
      },
    },
  },
  '/api/sticker-qr/{id}/regenerate': {
    patch: {
      tags: ['Sticker / QR Code Management'],
      summary: 'Regenerate Print Snapshot for Data Correction (Supervisor Only)',
      description:
        'Refreshes printSnapshot from live chain data while preserving the original qrCodeValue. Preserves previous snapshot in regenerateHistory for full auditability.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/RegenerateInput' },
          },
        },
      },
      responses: {
        200: { description: 'Snapshot regenerated successfully' },
        403: { description: 'Forbidden: elevated supervisor role required' },
      },
    },
  },
};

module.exports = {
  stickerQRTags,
  stickerQRSchemas,
  stickerQRPaths,
};