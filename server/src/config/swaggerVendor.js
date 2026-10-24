/**
 * OpenAPI 3.0 Documentation Definitions for Module 22: Vendor Management
 */

const vendorTags = [
  {
    name: 'Vendor Management',
    description:
      'Module 22: Vendor Master (VND-XXXXX), Profiles, Single-Primary Contacts, Material Categories, Legal & Compliance Documents, Procurement-Fed Price History & Delivery Performance, Rolling Performance Rating Engine (A/B/C/D), Conditional Blocking/Unblocking, Service Contract & Reports.',
  },
];

const vendorSchemas = {
  VendorContact: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '67a8cf129031ef001a4e5501' },
      name: { type: 'string', example: 'Rajesh Sharma' },
      designation: { type: 'string', example: 'Sales Director' },
      mobile: { type: 'string', example: '9876543210' },
      email: { type: 'string', example: 'rajesh@asianpaints.com' },
      isPrimary: { type: 'boolean', example: true },
      active: { type: 'boolean', example: true },
    },
  },

  VendorContactInput: {
    type: 'object',
    required: ['name'],
    properties: {
      name: { type: 'string', example: 'Rajesh Sharma' },
      designation: { type: 'string', example: 'Sales Director' },
      mobile: { type: 'string', example: '9876543210' },
      email: { type: 'string', example: 'rajesh@asianpaints.com' },
      isPrimary: { type: 'boolean', default: false, example: true },
    },
  },

  VendorAddress: {
    type: 'object',
    properties: {
      line1: { type: 'string', example: 'Plot No. 42, GIDC Industrial Estate' },
      line2: { type: 'string', example: 'Phase 2' },
      city: { type: 'string', example: 'Vapi' },
      state: { type: 'string', example: 'Gujarat' },
      pincode: { type: 'string', example: '396195' },
      country: { type: 'string', example: 'India' },
    },
  },

  VendorRating: {
    type: 'object',
    properties: {
      score: { type: 'number', nullable: true, example: 92 },
      grade: { type: 'string', enum: ['A', 'B', 'C', 'D', 'NOT_RATED'], example: 'A' },
      deliveryScore: { type: 'number', nullable: true, example: 95 },
      qualityScore: { type: 'number', nullable: true, example: 90 },
      basis: {
        type: 'object',
        properties: {
          from: { type: 'string', format: 'date-time' },
          to: { type: 'string', format: 'date-time' },
          lineCount: { type: 'integer', example: 12 },
          onTimePercent: { type: 'number', example: 95 },
          rejectionPercent: { type: 'number', example: 2 },
        },
      },
      computedAt: { type: 'string', format: 'date-time' },
    },
  },

  Vendor: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '67a8cf129031ef001a4e5500' },
      vendorCode: { type: 'string', example: 'VND-00001' },
      vendorName: { type: 'string', example: 'Asian Paints Industrial Coatings Ltd' },
      gstin: { type: 'string', nullable: true, example: '24AAACA0000A1Z5' },
      pan: { type: 'string', nullable: true, example: 'AAACA0000A' },
      address: { $ref: '#/components/schemas/VendorAddress' },
      materialCategories: {
        type: 'array',
        items: {
          type: 'string',
          enum: ['COLOUR_POWDER', 'CHEMICAL', 'PACKING_MATERIAL', 'GENERAL_ITEM'],
        },
        example: ['COLOUR_POWDER', 'CHEMICAL'],
      },
      status: { type: 'string', enum: ['ACTIVE', 'BLOCKED'], example: 'ACTIVE' },
      blockReason: { type: 'string', nullable: true, example: null },
      blockedBy: { type: 'string', nullable: true, example: null },
      blockedAt: { type: 'string', format: 'date-time', nullable: true },
      contacts: {
        type: 'array',
        items: { $ref: '#/components/schemas/VendorContact' },
      },
      primaryContact: { $ref: '#/components/schemas/VendorContact' },
      rating: { $ref: '#/components/schemas/VendorRating' },
      remarks: { type: 'string', example: 'Preferred supplier for RAL powders' },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },

  VendorCreateInput: {
    type: 'object',
    required: ['vendorName', 'materialCategories', 'contacts'],
    properties: {
      vendorName: { type: 'string', example: 'Asian Paints Industrial Coatings Ltd' },
      gstin: { type: 'string', example: '24AAACA0000A1Z5' },
      pan: { type: 'string', example: 'AAACA0000A' },
      address: { $ref: '#/components/schemas/VendorAddress' },
      materialCategories: {
        type: 'array',
        items: {
          type: 'string',
          enum: ['COLOUR_POWDER', 'CHEMICAL', 'PACKING_MATERIAL', 'GENERAL_ITEM'],
        },
        example: ['COLOUR_POWDER'],
      },
      contacts: {
        type: 'array',
        items: { $ref: '#/components/schemas/VendorContactInput' },
      },
      remarks: { type: 'string', example: 'Authorised distributor' },
    },
  },

  VendorUpdateInput: {
    type: 'object',
    properties: {
      vendorName: { type: 'string', example: 'Asian Paints Industrial Coatings Ltd' },
      gstin: { type: 'string', example: '24AAACA0000A1Z5' },
      pan: { type: 'string', example: 'AAACA0000A' },
      address: { $ref: '#/components/schemas/VendorAddress' },
      materialCategories: {
        type: 'array',
        items: {
          type: 'string',
          enum: ['COLOUR_POWDER', 'CHEMICAL', 'PACKING_MATERIAL', 'GENERAL_ITEM'],
        },
      },
      remarks: { type: 'string', example: 'Updated remarks' },
    },
  },

  VendorBlockInput: {
    type: 'object',
    required: ['reason'],
    properties: {
      reason: {
        type: 'string',
        example: 'Repeated quality failures and high rejection rate over last 3 consignments.',
      },
    },
  },

  VendorDocumentType: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '67a8cf129031ef001a4e5510' },
      typeKey: { type: 'string', example: 'GST_CERTIFICATE' },
      label: { type: 'string', example: 'GST Registration Certificate' },
      active: { type: 'boolean', example: true },
    },
  },

  VendorDocumentTypeInput: {
    type: 'object',
    required: ['typeKey', 'label'],
    properties: {
      typeKey: { type: 'string', example: 'ISO_CERTIFICATE' },
      label: { type: 'string', example: 'ISO 9001:2015 Quality Certificate' },
    },
  },

  VendorDocument: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '67a8cf129031ef001a4e5520' },
      vendorId: { type: 'string', example: '67a8cf129031ef001a4e5500' },
      documentTypeId: { type: 'string', example: '67a8cf129031ef001a4e5510' },
      documentTypeKey: { type: 'string', example: 'GST_CERTIFICATE' },
      documentNumber: { type: 'string', example: '24AAACA0000A1Z5' },
      issueDate: { type: 'string', format: 'date' },
      expiryDate: { type: 'string', format: 'date', nullable: true },
      isExpired: { type: 'boolean', example: false },
      file: {
        type: 'object',
        properties: {
          url: { type: 'string', example: 'https://res.cloudinary.com/.../gst_cert.pdf' },
          name: { type: 'string', example: 'gst_certificate.pdf' },
          size: { type: 'integer', example: 1048576 },
          mimeType: { type: 'string', example: 'application/pdf' },
        },
      },
      status: { type: 'string', enum: ['ACTIVE', 'REMOVED'], example: 'ACTIVE' },
      removedReason: { type: 'string', nullable: true },
      remarks: { type: 'string', example: 'Valid GST filing certificate' },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },

  VendorRatingConfig: {
    type: 'object',
    properties: {
      deliveryWeight: { type: 'number', example: 50 },
      qualityWeight: { type: 'number', example: 50 },
      gradeAMin: { type: 'number', example: 85 },
      gradeBMin: { type: 'number', example: 70 },
      gradeCMin: { type: 'number', example: 50 },
      rollingMonths: { type: 'integer', example: 12 },
      minLines: { type: 'integer', example: 3 },
      maxFileSizeMb: { type: 'integer', example: 10 },
    },
  },
};

const vendorPaths = {
  '/api/vendors': {
    post: {
      tags: ['Vendor Management'],
      summary: 'Create a new vendor profile with contacts and categories',
      description:
        'Generates atomic vendorCode (VND-XXXXX), validates GSTIN/PAN and category requirements, guarantees single active primary contact, and returns duplicate warnings if matching supplier exists.',
      requestBody: {
        required: true,
        content: {
          'application/json': { schema: { $ref: '#/components/schemas/VendorCreateInput' } },
        },
      },
      responses: {
        201: {
          description: 'Vendor successfully created',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { $ref: '#/components/schemas/Vendor' },
                  warning: { type: 'string', nullable: true },
                },
              },
            },
          },
        },
        400: { description: 'Validation error (e.g., GSTIN/PAN format mismatch or duplicate)' },
      },
    },
    get: {
      tags: ['Vendor Management'],
      summary: 'List vendors with multi-attribute filtering and pagination',
      parameters: [
        { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Search by vendor name, code, GSTIN, or city' },
        { name: 'materialCategory', in: 'query', schema: { type: 'string', enum: ['COLOUR_POWDER', 'CHEMICAL', 'PACKING_MATERIAL', 'GENERAL_ITEM'] } },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['ACTIVE', 'BLOCKED'] } },
        { name: 'grade', in: 'query', schema: { type: 'string', enum: ['A', 'B', 'C', 'D', 'NOT_RATED'] } },
        { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', default: 50 } },
      ],
      responses: {
        200: {
          description: 'Vendors list with pagination',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { type: 'array', items: { $ref: '#/components/schemas/Vendor' } },
                  pagination: { type: 'object' },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/vendors/lookup': {
    get: {
      tags: ['Vendor Management'],
      summary: 'Fast lookup of ACTIVE vendors for procurement and inventory dropdowns',
      parameters: [
        { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Query by name or code' },
        { name: 'materialCategory', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'List of active vendors with ID, code, name, and categories',
        },
      },
    },
  },

  '/api/vendors/{id}': {
    get: {
      tags: ['Vendor Management'],
      summary: 'Get vendor by ID with live performance summaries and pending order facts',
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: {
          description: 'Full vendor profile',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { $ref: '#/components/schemas/Vendor' },
                },
              },
            },
          },
        },
        404: { description: 'Vendor not found' },
      },
    },
    patch: {
      tags: ['Vendor Management'],
      summary: 'Update vendor profile, categories, address, or remarks',
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': { schema: { $ref: '#/components/schemas/VendorUpdateInput' } },
        },
      },
      responses: {
        200: { description: 'Vendor updated successfully' },
      },
    },
  },

  '/api/vendors/{id}/block': {
    patch: {
      tags: ['Vendor Management'],
      summary: 'Block a vendor conditionally with a mandatory reason',
      description:
        'Atomic status update (ACTIVE -> BLOCKED). Prevents new RFQs and POs while allowing goods receipts on existing issued POs. Returns open orders list.',
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': { schema: { $ref: '#/components/schemas/VendorBlockInput' } },
        },
      },
      responses: {
        200: { description: 'Vendor blocked successfully and open orders returned' },
      },
    },
  },

  '/api/vendors/{id}/unblock': {
    patch: {
      tags: ['Vendor Management'],
      summary: 'Unblock a previously blocked vendor',
      description: 'Atomic status update (BLOCKED -> ACTIVE) re-enabling vendor in lookups and RFQs.',
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Vendor unblocked successfully' },
      },
    },
  },

  '/api/vendors/{id}/contacts': {
    post: {
      tags: ['Vendor Management'],
      summary: 'Add a new contact to a vendor',
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': { schema: { $ref: '#/components/schemas/VendorContactInput' } },
        },
      },
      responses: {
        201: { description: 'Contact added successfully' },
      },
    },
  },

  '/api/vendors/{id}/contacts/{contactId}': {
    patch: {
      tags: ['Vendor Management'],
      summary: 'Update contact details',
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'contactId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': { schema: { $ref: '#/components/schemas/VendorContactInput' } },
        },
      },
      responses: {
        200: { description: 'Contact updated successfully' },
      },
    },
    delete: {
      tags: ['Vendor Management'],
      summary: 'Deactivate a contact (soft delete)',
      description: 'Deactivates contact. Enforces retaining at least one usable contact.',
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'contactId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Contact deactivated successfully' },
      },
    },
  },

  '/api/vendors/{id}/contacts/{contactId}/primary': {
    patch: {
      tags: ['Vendor Management'],
      summary: 'Set a contact as the primary recipient',
      description: 'Atomically demotes existing primary contact and sets target contact as the single primary contact.',
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'contactId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'Primary contact updated' },
      },
    },
  },

  '/api/vendors/document-types': {
    get: {
      tags: ['Vendor Management'],
      summary: 'List dynamic vendor document types master',
      responses: {
        200: {
          description: 'Document types list',
          content: {
            'application/json': {
              schema: {
                type: 'array',
                items: { $ref: '#/components/schemas/VendorDocumentType' },
              },
            },
          },
        },
      },
    },
    post: {
      tags: ['Vendor Management'],
      summary: 'Create a new vendor document type',
      requestBody: {
        required: true,
        content: {
          'application/json': { schema: { $ref: '#/components/schemas/VendorDocumentTypeInput' } },
        },
      },
      responses: {
        201: { description: 'Document type created' },
      },
    },
  },

  '/api/vendors/{id}/documents': {
    post: {
      tags: ['Vendor Management'],
      summary: 'Upload a compliance, legal, or banking document',
      description: 'Multipart file upload (PDF/JPG/PNG up to configured size limit, default 10MB).',
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'multipart/form-data': {
            schema: {
              type: 'object',
              required: ['file'],
              properties: {
                file: { type: 'string', format: 'binary' },
                documentTypeId: { type: 'string' },
                documentNumber: { type: 'string' },
                issueDate: { type: 'string', format: 'date' },
                expiryDate: { type: 'string', format: 'date' },
                remarks: { type: 'string' },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Document uploaded successfully' },
      },
    },
    get: {
      tags: ['Vendor Management'],
      summary: 'List documents for a vendor with dynamic isExpired calculation',
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'status', in: 'query', schema: { type: 'string', enum: ['ACTIVE', 'REMOVED'] } },
        { name: 'documentTypeId', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: {
          description: 'Vendor documents list',
          content: {
            'application/json': {
              schema: {
                type: 'array',
                items: { $ref: '#/components/schemas/VendorDocument' },
              },
            },
          },
        },
      },
    },
  },

  '/api/vendors/{id}/documents/{docId}': {
    patch: {
      tags: ['Vendor Management'],
      summary: 'Update document metadata (number, dates, remarks)',
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'docId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                documentNumber: { type: 'string' },
                issueDate: { type: 'string', format: 'date' },
                expiryDate: { type: 'string', format: 'date' },
                remarks: { type: 'string' },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Document metadata updated' },
      },
    },
    delete: {
      tags: ['Vendor Management'],
      summary: 'Remove document with mandatory removal reason (soft delete)',
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'docId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['reason'],
              properties: {
                reason: { type: 'string', example: 'Superseded by renewed GST certificate.' },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Document soft-deleted' },
      },
    },
  },

  '/api/vendors/{id}/price-history': {
    get: {
      tags: ['Vendor Management'],
      summary: 'Read-only price history fed directly from Procurement POs (Zero duplication)',
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'itemType', in: 'query', schema: { type: 'string' } },
        { name: 'itemId', in: 'query', schema: { type: 'string' } },
        { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
      ],
      responses: {
        200: { description: 'Price history lines and rate statistics summary' },
      },
    },
  },

  '/api/vendors/{id}/delivery-performance': {
    get: {
      tags: ['Vendor Management'],
      summary: 'Read-only delivery performance fed directly from Goods Receipts & QC (Zero duplication)',
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
      ],
      responses: {
        200: { description: 'Delivery metrics: on-time %, delays, and rejection %' },
      },
    },
  },

  '/api/vendors/{id}/pending-orders': {
    get: {
      tags: ['Vendor Management'],
      summary: 'Read-only pending purchase orders fed directly from Procurement',
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Open PO lines and total pending exposure value in paise' },
      },
    },
  },

  '/api/vendors/{id}/rating': {
    get: {
      tags: ['Vendor Management'],
      summary: 'Get current server-computed performance rating and historical basis',
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: {
          description: 'Performance rating',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/VendorRating' } },
          },
        },
      },
    },
  },

  '/api/vendors/{id}/rating/recalculate': {
    post: {
      tags: ['Vendor Management'],
      summary: 'Trigger on-demand server recalculation of vendor performance rating',
      description:
        'Calculates rolling delivery and quality scores using configured weights (default 50/50). Sets NOT_RATED if fewer than 3 lines delivered.',
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Rating recomputed successfully' },
      },
    },
  },

  '/api/vendors/rating-config': {
    get: {
      tags: ['Vendor Management'],
      summary: 'Get vendor rating weights and threshold configuration',
      responses: {
        200: {
          description: 'Rating configuration',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/VendorRatingConfig' } },
          },
        },
      },
    },
    patch: {
      tags: ['Vendor Management'],
      summary: 'Update vendor rating weights and thresholds (Admin)',
      requestBody: {
        required: true,
        content: {
          'application/json': { schema: { $ref: '#/components/schemas/VendorRatingConfig' } },
        },
      },
      responses: {
        200: { description: 'Rating configuration updated' },
      },
    },
  },

  '/api/vendors/reports/vendors': {
    get: {
      tags: ['Vendor Management'],
      summary: 'Vendor performance report with procurement activity aggregations',
      parameters: [
        { name: 'materialCategory', in: 'query', schema: { type: 'string' } },
        { name: 'status', in: 'query', schema: { type: 'string' } },
        { name: 'grade', in: 'query', schema: { type: 'string' } },
        { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
      ],
      responses: {
        200: { description: 'Aggregated vendor performance report' },
      },
    },
  },

  '/api/vendors/export': {
    get: {
      tags: ['Vendor Management'],
      summary: 'Export vendor report in CSV or PDF format',
      parameters: [
        { name: 'format', in: 'query', schema: { type: 'string', enum: ['csv', 'pdf'], default: 'csv' } },
        { name: 'materialCategory', in: 'query', schema: { type: 'string' } },
        { name: 'status', in: 'query', schema: { type: 'string' } },
        { name: 'grade', in: 'query', schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'File stream (CSV or PDF)' },
      },
    },
  },
};

module.exports = {
  vendorTags,
  vendorSchemas,
  vendorPaths,
};
