/**
 * Swagger OpenAPI 3.0 Documentation Definitions for Module: Material Receiving & Verification
 */

const materialReceivingTags = [
  {
    name: 'Material Receiving & Verification',
    description:
      'Module: Material Receiving & Verification — Entry-gate for physical material intake. Challan logging, line-item quantity verification (accepted + rejected == received), category classification (With/Without Pretreatment), rejection records, and auto-flip to availableForPlanning.',
  },
];

const materialReceivingSchemas = {
  ReceivingItemInput: {
    type: 'object',
    required: ['itemName', 'challanQty'],
    properties: {
      itemName: { type: 'string', example: 'Aluminium Extrusion Section 6063' },
      customerColourCode: { type: 'string', example: 'NIC.2001' },
      niltoneColourCode: { type: 'string', example: 'NILTON4' },
      sizeHeight: { type: 'number', example: 12 },
      uom: { type: 'string', example: 'PCS' },
      sizeMm: { type: 'number', example: 3657 },
      challanQty: { type: 'number', example: 500 },
      colourRequirement: { type: 'string', example: 'Glossy Pure Polyester White' },
      weight: { type: 'number', example: 1250.5 },
      specialInstructions: { type: 'string', example: 'Careful handling, thin gauge profiles' },
      priority: { type: 'string', enum: ['LOW', 'NORMAL', 'MEDIUM', 'HIGH', 'URGENT'], example: 'LOW' },
    },
  },

  CreateMaterialReceivingRequest: {
    type: 'object',
    required: ['challanNo', 'challanDate', 'customer', 'items'],
    properties: {
      challanNo: { type: 'string', example: 'CH-2026-9812' },
      challanDate: { type: 'string', format: 'date', example: '2026-09-16' },
      challanNotes: { type: 'string', example: 'Delivered by client driver' },
      customer: { type: 'string', example: '6aa7d1340fdf7d458763d1be' },
      salesOrderId: { type: 'string', example: '6aaa35eb154298dc9b82d9ac', description: 'Optional linked Sales Order' },
      receiverName: { type: 'string', example: 'Ramesh Patel (Gate Officer)' },
      vehicleDetails: { type: 'string', example: 'GJ-01-AB-1234 (Tata 407)' },
      expectedDeliveryDate: { type: 'string', format: 'date', example: '2026-09-25' },
      priority: { type: 'string', enum: ['LOW', 'NORMAL', 'MEDIUM', 'HIGH', 'URGENT'], example: 'LOW', description: 'Priority level (auto-calculated from Expected Delivery Date or manual override)' },
      materialCategory: { type: 'string', enum: ['WITH_PRETREATMENT', 'WITHOUT_PRETREATMENT'], example: 'WITH_PRETREATMENT' },
      customerRequirementVerification: { type: 'string', example: 'Profiles inspected, mill finish good' },
      remarks: { type: 'string', example: 'Initial intake completed' },
      items: {
        type: 'array',
        items: { $ref: '#/components/schemas/ReceivingItemInput' },
      },
    },
  },

  AddMaterialReceivingItemsRequest: {
    type: 'object',
    required: ['items'],
    properties: {
      items: {
        type: 'array',
        items: { $ref: '#/components/schemas/ReceivingItemInput' },
      },
    },
  },

  UpdateMaterialReceivingHeaderRequest: {
    type: 'object',
    properties: {
      receiverName: { type: 'string', example: 'Suresh Shah' },
      vehicleDetails: { type: 'string', example: 'GJ-01-XY-5678' },
      challanNo: { type: 'string', example: 'CH-2026-9812-REV' },
      challanDate: { type: 'string', format: 'date', example: '2026-09-16' },
      challanNotes: { type: 'string', example: 'Revised delivery note' },
      expectedDeliveryDate: { type: 'string', format: 'date', example: '2026-09-26' },
      priority: { type: 'string', enum: ['LOW', 'NORMAL', 'MEDIUM', 'HIGH', 'URGENT'], example: 'LOW' },
      customerRequirementVerification: { type: 'string', example: 'Pre-check completed' },
      remarks: { type: 'string', example: 'Header updated' },
    },
  },

  VerifyItemRequest: {
    type: 'object',
    required: ['receivedQty', 'acceptedQty', 'rejectedQty'],
    description: 'Hard validation: acceptedQty + rejectedQty must strictly equal receivedQty',
    properties: {
      receivedQty: { type: 'number', example: 500 },
      acceptedQty: { type: 'number', example: 480 },
      rejectedQty: { type: 'number', example: 20 },
    },
  },

  VerifyEntryRequest: {
    type: 'object',
    description: 'Direct verification for entry or batch items. Hard validation: acceptedQty + rejectedQty strictly equals receivedQty.',
    properties: {
      receivedQty: { type: 'number', example: 500, description: 'Total received quantity for single item / entry' },
      acceptedQty: { type: 'number', example: 480, description: 'Accepted quantity passed QC' },
      rejectedQty: { type: 'number', example: 20, description: 'Defective/rejected quantity' },
      customerRequirementVerification: { type: 'string', example: 'Profiles inspected, mill finish good, dimensions verified' },
      rejectionRecords: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            reason: { type: 'string', example: 'Bent sections and transit scratches' },
            qty: { type: 'number', example: 20 },
            actionTaken: { type: 'string', enum: ['RETURN', 'REWORK', 'HOLD'], example: 'RETURN' },
            remarks: { type: 'string', example: 'To be returned on same vehicle' },
          },
        },
      },
      items: {
        type: 'array',
        description: 'Optional batch items verification',
        items: {
          type: 'object',
          properties: {
            itemId: { type: 'string', example: '6aa8e01234567890abcdef99' },
            itemName: { type: 'string', example: 'Aluminium Extrusion Section 6063' },
            receivedQty: { type: 'number', example: 500 },
            acceptedQty: { type: 'number', example: 480 },
            rejectedQty: { type: 'number', example: 20 },
          },
        },
      },
    },
  },

  LogRejectionRequest: {
    type: 'object',
    required: ['reason', 'qty', 'actionTaken'],
    properties: {
      reason: { type: 'string', example: 'Bent sections and heavy scratches from transit' },
      qty: { type: 'number', example: 20 },
      actionTaken: { type: 'string', enum: ['RETURN', 'REWORK', 'HOLD'], example: 'RETURN' },
      remarks: { type: 'string', example: 'To be returned on same vehicle' },
    },
  },

  ClassifyMaterialCategoryRequest: {
    type: 'object',
    required: ['materialCategory'],
    properties: {
      materialCategory: {
        type: 'string',
        enum: ['WITH_PRETREATMENT', 'WITHOUT_PRETREATMENT'],
        example: 'WITH_PRETREATMENT',
      },
    },
  },

  UploadAttachmentsRequest: {
    type: 'object',
    properties: {
      materialImages: {
        type: 'array',
        items: { type: 'string', example: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758' },
      },
      attachments: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            fileUrl: { type: 'string', example: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf' },
            fileType: { type: 'string', example: 'CHALLAN_SCAN' },
          },
        },
      },
    },
  },

  CancelMaterialReceivingRequest: {
    type: 'object',
    required: ['reason'],
    properties: {
      reason: { type: 'string', example: 'Entry created in error; wrong customer vehicle' },
    },
  },

  MaterialReceiving: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '6aa8e01234567890abcdef12' },
      receivingNo: { type: 'string', example: 'MR-2026-0001' },
      niltoneChallanNo: { type: 'string', example: 'MR-2026-0001', description: 'Internal Niltone Challan / Receiving sequence number' },
      receivingDatetime: { type: 'string', format: 'date-time' },
      receiverName: { type: 'string', example: 'Ramesh Patel' },
      vehicleDetails: { type: 'string', example: 'GJ-01-AB-1234' },
      challanNo: { type: 'string', example: 'CH-2026-9812' },
      challanDate: { type: 'string', format: 'date-time' },
      customer: { type: 'object' },
      customerCode: { type: 'string', example: 'C-001' },
      customerName: { type: 'string', example: 'Apex Windows & Facades' },
      salesOrder: { type: 'object' },
      materialCategory: { type: 'string', enum: ['WITH_PRETREATMENT', 'WITHOUT_PRETREATMENT'] },
      status: {
        type: 'string',
        enum: ['DRAFT', 'PENDING_VERIFICATION', 'VERIFIED', 'ACCEPTED', 'PARTIALLY_ACCEPTED', 'REJECTED', 'CANCELLED'],
        example: 'ACCEPTED',
      },
      availableForPlanning: { type: 'boolean', example: true },
      items: { type: 'array', items: { type: 'object' } },
      finalizedBy: { type: 'object' },
      finalizedAt: { type: 'string', format: 'date-time' },
      createdAt: { type: 'string', format: 'date-time' },
    },
  },
};

const materialReceivingPaths = {
  '/api/material-receiving': {
    post: {
      tags: ['Material Receiving & Verification'],
      summary: 'Create Inbound Material Receiving Entry (DRAFT)',
      description: 'Creates new Material Receiving entry from customer delivery challan. Generates atomic MR-YYYY-NNNN sequence.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CreateMaterialReceivingRequest' },
          },
        },
      },
      responses: {
        201: {
          description: 'Entry created in DRAFT status',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string' },
                  data: { $ref: '#/components/schemas/MaterialReceiving' },
                },
              },
            },
          },
        },
      },
    },

    get: {
      tags: ['Material Receiving & Verification'],
      summary: 'List & Filter Material Receiving Entries',
      description: 'Returns paginated list of Material Receiving entries with status, customer, date, and category filters.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'status', in: 'query', schema: { type: 'string' }, description: 'Filter by status (e.g. ACCEPTED, PENDING_VERIFICATION)' },
        { name: 'customer', in: 'query', schema: { type: 'string' }, description: 'Customer ID' },
        { name: 'materialCategory', in: 'query', schema: { type: 'string' }, description: 'WITH_PRETREATMENT / WITHOUT_PRETREATMENT' },
        { name: 'challanNo', in: 'query', schema: { type: 'string' }, description: 'Challan Number filter' },
        { name: 'availableForPlanning', in: 'query', schema: { type: 'boolean' }, description: 'true / false' },
        { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
        { name: 'search', in: 'query', schema: { type: 'string' } },
        { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
        { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
      ],
      responses: {
        200: {
          description: 'List of Material Receiving entries',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  count: { type: 'integer' },
                  total: { type: 'integer' },
                  data: { type: 'array', items: { $ref: '#/components/schemas/MaterialReceiving' } },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/material-receiving/available-for-planning': {
    get: {
      tags: ['Material Receiving & Verification'],
      summary: 'Available for Planning Feed (Consumed by Production Planning)',
      description: 'Returns verified material items where availableForPlanning === true and status is ACCEPTED or PARTIALLY_ACCEPTED.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'targetColour', in: 'query', schema: { type: 'string' }, description: 'Target colour filter' },
        { name: 'customer', in: 'query', schema: { type: 'string' }, description: 'Customer ID' },
      ],
      responses: {
        200: {
          description: 'Planning feed items',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  count: { type: 'integer' },
                  data: { type: 'array', items: { type: 'object' } },
                },
              },
            },
          },
        },
      },
    },
  },

  '/api/material-receiving/export': {
    get: {
      tags: ['Material Receiving & Verification'],
      summary: 'Export Material Receiving Report to CSV',
      description: 'Exports filtered receiving and verification records as CSV file.',
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'CSV download',
          content: { 'text/csv': { schema: { type: 'string', format: 'binary' } } },
        },
      },
    },
  },

  '/api/material-receiving/{id}': {
    get: {
      tags: ['Material Receiving & Verification'],
      summary: 'Get Material Receiving Entry by ID',
      description: 'Returns full entry details including line items, verification statuses, rejection records, and audit timestamps.',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: {
          description: 'Entry detail',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { $ref: '#/components/schemas/MaterialReceiving' },
                },
              },
            },
          },
        },
      },
    },

    put: {
      tags: ['Material Receiving & Verification'],
      summary: 'Update Header (DRAFT / PENDING_VERIFICATION only)',
      description: 'Edits vehicle, receiver, or challan details prior to finalization.',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/UpdateMaterialReceivingHeaderRequest' },
          },
        },
      },
      responses: {
        200: { description: 'Header updated successfully' },
        400: { description: 'Entry is already finalized' },
      },
    },

    delete: {
      tags: ['Material Receiving & Verification'],
      summary: 'Delete Material Receiving Entry (Pre-finalization only)',
      description:
        'Soft deletes an entry while in DRAFT, PENDING_VERIFICATION, VERIFIED, or CANCELLED status. Finalized entries cannot be deleted to protect production planning integrity.',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: {
          description: 'Entry deleted successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string', example: 'Material Receiving entry #MR-2026-0001 has been deleted successfully.' },
                },
              },
            },
          },
        },
        400: { description: 'Cannot delete finalized entry' },
        404: { description: 'Entry not found' },
      },
    },
  },

  '/api/material-receiving/{id}/items': {
    post: {
      tags: ['Material Receiving & Verification'],
      summary: 'Add Line Items to Entry',
      description: 'Appends line items while in DRAFT or PENDING_VERIFICATION status.',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/AddMaterialReceivingItemsRequest' },
          },
        },
      },
      responses: {
        200: { description: 'Items added successfully' },
      },
    },
  },

  '/api/material-receiving/{id}/submit': {
    post: {
      tags: ['Material Receiving & Verification'],
      summary: 'Submit Entry for Verification (DRAFT -> PENDING_VERIFICATION)',
      description: 'Transitions entry to PENDING_VERIFICATION stage ready for inspection and physical counting.',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Submitted for verification' },
      },
    },
  },

  '/api/material-receiving/{id}/verify': {
    put: {
      tags: ['Material Receiving & Verification'],
      summary: 'Verify Receiving Entry (Direct / Whole Challan Verification)',
      description:
        'Verifies material intake either directly ({ receivedQty, acceptedQty, rejectedQty }) or via batch items. Enforces hard rule: acceptedQty + rejectedQty === receivedQty. Auto-transitions status to VERIFIED.',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/VerifyEntryRequest' },
          },
        },
      },
      responses: {
        200: {
          description: 'Entry verified successfully',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string' },
                  data: { $ref: '#/components/schemas/MaterialReceiving' },
                },
              },
            },
          },
        },
        400: { description: 'Quantity mismatch or entry already finalized' },
        404: { description: 'Entry not found' },
      },
    },
  },

  '/api/material-receiving/{id}/items/{itemId}/verify': {
    put: {
      tags: ['Material Receiving & Verification'],
      summary: 'Verify Line Item Quantities (Hard Validation: accepted + rejected == received)',
      description: 'Records receivedQty, acceptedQty, rejectedQty. Hard error if accepted + rejected !== received.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'itemId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/VerifyItemRequest' },
          },
        },
      },
      responses: {
        200: { description: 'Item verified successfully' },
        400: { description: 'Quantity mismatch validation error' },
      },
    },
  },

  '/api/material-receiving/{id}/items/{itemId}/reject': {
    post: {
      tags: ['Material Receiving & Verification'],
      summary: 'Log Rejection Record for Defective Pieces',
      description: 'Logs rejection reason, defective quantity, and action taken (RETURN / REWORK / HOLD). Mandatory when rejectedQty > 0.',
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        { name: 'itemId', in: 'path', required: true, schema: { type: 'string' } },
      ],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/LogRejectionRequest' },
          },
        },
      },
      responses: {
        200: { description: 'Rejection record logged successfully' },
      },
    },
  },

  '/api/material-receiving/{id}/classify': {
    put: {
      tags: ['Material Receiving & Verification'],
      summary: 'Classify Material Category (WITH_PRETREATMENT / WITHOUT_PRETREATMENT)',
      description: 'Sets treatment routing category. Mandatory prior to finalization.',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ClassifyMaterialCategoryRequest' },
          },
        },
      },
      responses: {
        200: { description: 'Material category classified' },
      },
    },
  },

  '/api/material-receiving/{id}/attachments': {
    post: {
      tags: ['Material Receiving & Verification'],
      summary: 'Upload Challan Copy & Material Inspection Images',
      description: 'Attaches physical inspection photos and delivery challan documents.',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'multipart/form-data': {
            schema: {
              type: 'object',
              properties: {
                file: {
                  type: 'string',
                  format: 'binary',
                  description: 'Select actual image or PDF document from your computer to upload to Cloudinary',
                },
              },
            },
          },
          'application/json': {
            schema: { $ref: '#/components/schemas/UploadAttachmentsRequest' },
          },
        },
      },
      responses: {
        200: { description: 'Attachments uploaded successfully' },
      },
    },
  },

  '/api/material-receiving/{id}/finalize': {
    post: {
      tags: ['Material Receiving & Verification'],
      summary: 'Finalize Material Receiving (Locks Verification & Enables Production Planning)',
      description:
        'Computes header status (ACCEPTED / PARTIALLY_ACCEPTED / REJECTED), flips availableForPlanning, creates/syncs verified Challan records for Module 6, and updates Sales Order to MATERIAL_RECEIVED.',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Material Receiving entry finalized successfully' },
        400: { description: 'Validation error (missing classification, quantity mismatch, or unrecorded rejection)' },
      },
    },
  },

  '/api/material-receiving/{id}/cancel': {
    post: {
      tags: ['Material Receiving & Verification'],
      summary: 'Cancel Entry (Pre-finalization only)',
      description: 'Cancels entry raised in error. Blocked once verified or finalized.',
      security: [{ bearerAuth: [] }],
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/CancelMaterialReceivingRequest' },
          },
        },
      },
      responses: {
        200: { description: 'Entry cancelled successfully' },
        400: { description: 'Cancellation blocked: entry already finalized' },
      },
    },
  },
};

module.exports = {
  materialReceivingTags,
  materialReceivingSchemas,
  materialReceivingPaths,
};
