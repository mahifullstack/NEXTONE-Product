/**
 * Swagger OpenAPI 3.0 Documentation Definitions for Customer Management Module
 */

const customerTags = [
  {
    name: 'Customer Management',
    description:
      'Customer Master management with auto-generated unique customer codes (C-001), multi-contacts, GST info, separate billing/delivery addresses, technical/QC specs, Cloudinary documents, and CRM lead conversion.',
  },
];

const customerSchemas = {
  ContactPerson: {
    type: 'object',
    required: ['name', 'mobile'],
    properties: {
      _id: { type: 'string', example: '6aa89f1023ad12b9c9f01201' },
      name: { type: 'string', example: 'Rajesh Sharma' },
      mobile: { type: 'string', example: '9876543210' },
      email: { type: 'string', example: 'rajesh@acmetextiles.com' },
      designation: { type: 'string', example: 'Procurement Head' },
      isPrimary: { type: 'boolean', example: true },
    },
  },

  CustomerDocument: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '6aa89f1023ad12b9c9f01205' },
      originalName: { type: 'string', example: 'GST_Certificate.pdf' },
      fileUrl: {
        type: 'string',
        example:
          'https://res.cloudinary.com/djn7ivlo7/image/upload/v1789366229/niltone/customer-docs/GST_1789366229.pdf',
      },
      fileType: { type: 'string', example: 'application/pdf' },
      fileSize: { type: 'number', example: 45020 },
      publicId: { type: 'string', example: 'niltone/customer-docs/GST_1789366229' },
      documentType: {
        type: 'string',
        enum: [
          'GST Certificate',
          'PAN Card',
          'MSME Certificate',
          'Company Profile',
          'Technical Spec',
          'QC Agreement',
          'NDA',
          'PO / Contract',
          'Other',
        ],
        example: 'GST Certificate',
      },
      uploadedAt: { type: 'string', format: 'date-time' },
    },
  },

  GSTDetails: {
    type: 'object',
    properties: {
      gstNumber: { type: 'string', example: '24AAAAA0000A1Z5' },
      panNumber: { type: 'string', example: 'AAAAA0000A' },
      legalName: { type: 'string', example: 'Acme Textiles Private Limited' },
      tradeName: { type: 'string', example: 'Acme Fabrics' },
      gstStatus: {
        type: 'string',
        enum: ['Active', 'Cancelled', 'Suspended', 'Unregistered', 'Other'],
        example: 'Active',
      },
      registeredState: { type: 'string', example: 'Gujarat' },
      stateCode: { type: 'string', example: '24' },
    },
  },

  CustomerAddress: {
    type: 'object',
    required: ['city'],
    properties: {
      addressLine1: { type: 'string', example: 'Plot No. 45, GIDC Pandesara' },
      addressLine2: { type: 'string', example: 'Near Water Tank' },
      city: { type: 'string', example: 'Surat' },
      state: { type: 'string', example: 'Gujarat' },
      pincode: { type: 'string', example: '394221' },
      country: { type: 'string', example: 'India' },
    },
  },

  DeliveryAddress: {
    type: 'object',
    properties: {
      addressLine1: { type: 'string', example: 'Factory Shed 12, Sachin Industrial Area' },
      addressLine2: { type: 'string', example: 'Road No. 6' },
      city: { type: 'string', example: 'Surat' },
      state: { type: 'string', example: 'Gujarat' },
      pincode: { type: 'string', example: '394230' },
      country: { type: 'string', example: 'India' },
      sameAsBilling: { type: 'boolean', example: false },
    },
  },

  Customer: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '6aa89f1023ad12b9c9f01200' },
      customerCode: { type: 'string', example: 'C-001' },
      niltoneCode: {
        type: 'string',
        example: 'NILTON1',
        description: 'Internal Niltone Code linked to customerCode (e.g. C-001 -> NILTON1)',
      },
      customerName: { type: 'string', example: 'Acme Textiles' },
      companyName: { type: 'string', example: 'Acme Textiles Pvt Ltd' },
      contactPersons: {
        type: 'array',
        items: { $ref: '#/components/schemas/ContactPerson' },
      },
      gstDetails: { $ref: '#/components/schemas/GSTDetails' },
      billingAddress: { $ref: '#/components/schemas/CustomerAddress' },
      deliveryAddress: { $ref: '#/components/schemas/DeliveryAddress' },
      category: {
        type: 'string',
        enum: [
          'Retail',
          'Wholesale',
          'Corporate',
          'Government',
          'Dealer',
          'Distributor',
          'OEM',
          'Other',
        ],
        example: 'Corporate',
      },
      customerRequirements: {
        type: 'string',
        example: 'Regular supplier for industrial yarn dyeing machines',
      },
      specialInstructions: {
        type: 'string',
        example: 'Delivery strictly between 9 AM and 5 PM on weekdays',
      },
      technicalRequirements: {
        type: 'string',
        example: 'Requires 415V 3-phase power compatibility, stainless steel grade SS316',
      },
      qcRequirements: {
        type: 'string',
        example: 'Mill test certificate required with each shipment',
      },
      documents: {
        type: 'array',
        items: { $ref: '#/components/schemas/CustomerDocument' },
      },
      paymentTerms: { type: 'string', example: 'Net 30' },
      status: { type: 'string', enum: ['Active', 'Inactive'], example: 'Active' },
      isActive: { type: 'boolean', example: true },
      isDeleted: { type: 'boolean', example: false },
      leadId: { type: 'string', example: '6aa78c250aa2f4e41aff5d47' },
      createdBy: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          name: { type: 'string', example: 'Admin User' },
          email: { type: 'string', example: 'admin@niltone.com' },
          role: { type: 'string', example: 'admin' },
        },
      },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },
};

const customerPaths = {
  '/api/customers': {
    get: {
      tags: ['Customer Management'],
      summary: 'List All Customers (with Search, Filters & Pagination)',
      parameters: [
        {
          in: 'query',
          name: 'search',
          schema: { type: 'string' },
          description:
            'Search across customer code, customer name, company name, mobile, email, or GST number',
        },
        {
          in: 'query',
          name: 'status',
          schema: { type: 'string', enum: ['Active', 'Inactive'] },
          description: 'Filter by customer status',
        },
        {
          in: 'query',
          name: 'category',
          schema: {
            type: 'string',
            enum: [
              'Retail',
              'Wholesale',
              'Corporate',
              'Government',
              'Dealer',
              'Distributor',
              'OEM',
              'Other',
            ],
          },
          description: 'Filter by customer category',
        },
        {
          in: 'query',
          name: 'city',
          schema: { type: 'string' },
          description: 'Filter by billing or delivery city',
        },
        {
          in: 'query',
          name: 'page',
          schema: { type: 'integer', default: 1 },
          description: 'Page number',
        },
        {
          in: 'query',
          name: 'limit',
          schema: { type: 'integer', default: 10 },
          description: 'Number of records per page (max 100)',
        },
        {
          in: 'query',
          name: 'sortBy',
          schema: { type: 'string', default: 'createdAt' },
        },
        {
          in: 'query',
          name: 'sortOrder',
          schema: { type: 'string', enum: ['asc', 'desc'], default: 'desc' },
        },
      ],
      responses: {
        200: {
          description: 'Paginated customer list',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  count: { type: 'number', example: 10 },
                  total: { type: 'number', example: 45 },
                  totalPages: { type: 'number', example: 5 },
                  currentPage: { type: 'number', example: 1 },
                  limit: { type: 'number', example: 10 },
                  data: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/Customer' },
                  },
                },
              },
            },
          },
        },
      },
    },

    post: {
      tags: ['Customer Management'],
      summary: 'Create New Customer (Auto-generates Customer Code CUST-00001)',
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['customerName', 'companyName', 'billingAddress'],
              properties: {
                customerName: { type: 'string', example: 'Acme Textiles' },
                companyName: { type: 'string', example: 'Acme Textiles Pvt Ltd' },
                contactPersons: {
                  type: 'array',
                  items: {
                    type: 'object',
                    required: ['name', 'mobile'],
                    properties: {
                      name: { type: 'string', example: 'Rajesh Sharma' },
                      mobile: { type: 'string', example: '9876543210' },
                      email: { type: 'string', example: 'rajesh@acmetextiles.com' },
                      designation: { type: 'string', example: 'Procurement Head' },
                      isPrimary: { type: 'boolean', example: true },
                    },
                  },
                },
                gstDetails: {
                  type: 'object',
                  properties: {
                    gstNumber: { type: 'string', example: '24AAAAA0000A1Z5' },
                    panNumber: { type: 'string', example: 'AAAAA0000A' },
                    legalName: { type: 'string', example: 'Acme Textiles Pvt Ltd' },
                    tradeName: { type: 'string', example: 'Acme Fabrics' },
                    gstStatus: {
                      type: 'string',
                      enum: ['Active', 'Cancelled', 'Suspended', 'Unregistered', 'Other'],
                      example: 'Active',
                    },
                    registeredState: { type: 'string', example: 'Gujarat' },
                    stateCode: { type: 'string', example: '24' },
                  },
                },
                billingAddress: {
                  type: 'object',
                  required: ['city'],
                  properties: {
                    addressLine1: { type: 'string', example: 'Plot 45, GIDC Pandesara' },
                    addressLine2: { type: 'string', example: 'Near Water Tank' },
                    city: { type: 'string', example: 'Surat' },
                    state: { type: 'string', example: 'Gujarat' },
                    pincode: { type: 'string', example: '394221' },
                    country: { type: 'string', example: 'India' },
                  },
                },
                deliveryAddress: {
                  type: 'object',
                  properties: {
                    addressLine1: { type: 'string', example: 'Factory Shed 12' },
                    city: { type: 'string', example: 'Surat' },
                    state: { type: 'string', example: 'Gujarat' },
                    pincode: { type: 'string', example: '394230' },
                    country: { type: 'string', example: 'India' },
                    sameAsBilling: { type: 'boolean', example: false },
                  },
                },
                category: {
                  type: 'string',
                  enum: [
                    'Retail',
                    'Wholesale',
                    'Corporate',
                    'Government',
                    'Dealer',
                    'Distributor',
                    'OEM',
                    'Other',
                  ],
                  example: 'Corporate',
                },
                customerRequirements: {
                  type: 'string',
                  example: 'Industrial yarn dyeing machines supplier',
                },
                specialInstructions: {
                  type: 'string',
                  example: 'Deliver only between 9 AM and 5 PM',
                },
                technicalRequirements: {
                  type: 'string',
                  example: '415V 3-phase power compatibility',
                },
                qcRequirements: {
                  type: 'string',
                  example: 'Mill test certificate required',
                },
                paymentTerms: { type: 'string', example: 'Net 30' },
                status: { type: 'string', enum: ['Active', 'Inactive'], default: 'Active' },
                leadId: { type: 'string', example: '6aa78c250aa2f4e41aff5d47' },
              },
            },
          },
        },
      },
      responses: {
        201: {
          description: 'Customer created successfully with unique customerCode',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  message: { type: 'string', example: "Customer created successfully with code 'CUST-00001'" },
                  data: { $ref: '#/components/schemas/Customer' },
                },
              },
            },
          },
        },
        400: { description: 'Validation error or duplicate GST/mobile' },
      },
    },
  },

  '/api/customers/{id}': {
    get: {
      tags: ['Customer Management'],
      summary: 'Get Customer Details by ID or Customer Code',
      description: 'Fetches full customer details. Accepts MongoDB ObjectId or Customer Code (e.g. CUST-00001).',
      parameters: [
        {
          in: 'path',
          name: 'id',
          required: true,
          schema: { type: 'string' },
          example: 'CUST-00001',
          description: 'MongoDB _id OR customerCode',
        },
      ],
      responses: {
        200: {
          description: 'Customer details with linked CRM history summary',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  data: { $ref: '#/components/schemas/Customer' },
                },
              },
            },
          },
        },
        404: { description: 'Customer not found' },
      },
    },

    put: {
      tags: ['Customer Management'],
      summary: 'Update Customer Details',
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                customerName: { type: 'string', example: 'Acme Textiles Updated' },
                companyName: { type: 'string', example: 'Acme Textiles Pvt Ltd' },
                contactPersons: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/ContactPerson' },
                },
                gstDetails: { $ref: '#/components/schemas/GSTDetails' },
                billingAddress: { $ref: '#/components/schemas/CustomerAddress' },
                deliveryAddress: { $ref: '#/components/schemas/DeliveryAddress' },
                category: { type: 'string', example: 'OEM' },
                technicalRequirements: { type: 'string', example: 'Updated technical specs' },
                qcRequirements: { type: 'string', example: 'Updated QC specs' },
                paymentTerms: { type: 'string', example: 'Net 45' },
                status: { type: 'string', enum: ['Active', 'Inactive'] },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Customer updated successfully' },
        400: { description: 'Validation error or duplicate GST' },
        404: { description: 'Customer not found' },
      },
    },

    delete: {
      tags: ['Customer Management'],
      summary: 'Soft Delete / Deactivate Customer',
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Customer deactivated / deleted successfully' },
        404: { description: 'Customer not found' },
      },
    },
  },

  '/api/customers/{id}/status': {
    patch: {
      tags: ['Customer Management'],
      summary: 'Activate or Deactivate Customer Status',
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['status'],
              properties: {
                status: { type: 'string', enum: ['Active', 'Inactive'], example: 'Inactive' },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Customer status updated successfully' },
        400: { description: 'Invalid status value' },
        404: { description: 'Customer not found' },
      },
    },
  },

  '/api/customers/{id}/documents': {
    post: {
      tags: ['Customer Management'],
      summary: 'Upload Customer Document / Attachment via Cloudinary',
      description: 'Accepts multipart/form-data with file upload. Uploads to Cloudinary and saves URL and metadata in Customer record.',
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'multipart/form-data': {
            schema: {
              type: 'object',
              required: ['file'],
              properties: {
                file: {
                  type: 'string',
                  format: 'binary',
                  description: 'Document or certificate to upload (PDF, image, doc)',
                },
                documentType: {
                  type: 'string',
                  enum: [
                    'GST Certificate',
                    'PAN Card',
                    'MSME Certificate',
                    'Company Profile',
                    'Technical Spec',
                    'QC Agreement',
                    'NDA',
                    'PO / Contract',
                    'Other',
                  ],
                  default: 'Other',
                  example: 'GST Certificate',
                },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Document uploaded to Cloudinary and attached to customer' },
        400: { description: 'No file provided' },
        404: { description: 'Customer not found' },
      },
    },
  },

  '/api/customers/from-lead/{leadId}': {
    post: {
      tags: ['Customer Management'],
      summary: 'Convert CRM Lead into Customer Record (Prevents Duplication)',
      description: 'Converts a CRM Lead into a full Customer record. Copies contact persons, requirements, company info, generates customerCode, and links leadId.',
      parameters: [
        {
          in: 'path',
          name: 'leadId',
          required: true,
          schema: { type: 'string' },
          example: '6aa78c250aa2f4e41aff5d47',
          description: 'MongoDB _id of the CRM Lead',
        },
      ],
      requestBody: {
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                category: { type: 'string', example: 'Corporate' },
                paymentTerms: { type: 'string', example: 'Net 30' },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Lead successfully converted to Customer' },
        200: { description: 'Customer already exists for this lead' },
        404: { description: 'CRM Lead not found' },
      },
    },
  },
};

module.exports = {
  customerTags,
  customerSchemas,
  customerPaths,
};
