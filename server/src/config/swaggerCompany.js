/**
 * Swagger OpenAPI 3.0 Documentation Module for Nextone Multi-Tenant Company Management
 */

const companyTags = [
  {
    name: "Enterprise - Company Management",
    description: "Multi-tenant company registration, dedicated MongoDB cluster routing, subscription lifecycle and tenant governance."
  }
];

const companySchemas = {
  Company: {
    type: "object",
    properties: {
      _id: { type: "string", example: "6adb4a779482727d1b1d3751" },
      name: { type: "string", example: "Acme Logistics Pvt Ltd" },
      companyCode: { type: "string", example: "ACME-4091" },
      email: { type: "string", format: "email", example: "admin@acme.com" },
      mobile: { type: "string", example: "9876543210" },
      startDate: { type: "string", format: "date", example: "2026-10-24" },
      endDate: { type: "string", format: "date", example: "2027-10-24" },
      mongoDbUri: { type: "string", example: "mongodb+srv://acme_user:password@cluster.mongodb.net/acme_db" },
      mongoDbIdentifier: { type: "string", example: "acme_db" },
      cloudinaryCloudName: { type: "string", example: "acme-cloud" },
      cloudinaryApiKey: { type: "string", example: "123456789" },
      isActive: { type: "boolean", example: true },
      userCount: { type: "number", example: 5 },
      taskCount: { type: "number", example: 18 }
    }
  },
  CreateCompanyPayload: {
    type: "object",
    required: ["name", "email", "password"],
    properties: {
      name: { type: "string", example: "Acme Logistics Pvt Ltd" },
      email: { type: "string", format: "email", example: "admin@acme.com" },
      password: { type: "string", example: "acmeSecure123!" },
      mobile: { type: "string", example: "9876543210" },
      addressLine1: { type: "string", example: "Plot 42, Tech Park" },
      addressLine2: { type: "string", example: "Phase 2" },
      city: { type: "string", example: "Ahmedabad" },
      state: { type: "string", example: "Gujarat" },
      country: { type: "string", example: "India" },
      postalCode: { type: "string", example: "380015" },
      startDate: { type: "string", format: "date", example: "2026-10-24" },
      endDate: { type: "string", format: "date", example: "2027-10-24" },
      mongoDbUri: { type: "string", description: "Dedicated MongoDB connection string for this company tenant", example: "mongodb+srv://user:pass@cluster.mongodb.net/acme_db" },
      cloudinaryCloudName: { type: "string", example: "acme-cloud" },
      cloudinaryApiKey: { type: "string", example: "123456789" },
      cloudinaryApiSecret: { type: "string", example: "secret_xyz" },
      isActive: { type: "boolean", default: true }
    }
  },
  TestDbPayload: {
    type: "object",
    required: ["mongoDbUri"],
    properties: {
      mongoDbUri: { type: "string", example: "mongodb+srv://user:pass@cluster.mongodb.net/tenant_db" }
    }
  },
  RenewCompanyPayload: {
    type: "object",
    required: ["endDate"],
    properties: {
      endDate: { type: "string", format: "date", example: "2028-10-24" },
      notes: { type: "string", example: "Annual renewal approved." },
      activate: { type: "boolean", example: true }
    }
  }
};

const companyPaths = {
  "/api/companies": {
    get: {
      tags: ["Enterprise - Company Management"],
      summary: "List all registered companies (Super Admin)",
      security: [{ bearerAuth: [] }],
      parameters: [
        { name: "search", in: "query", schema: { type: "string" }, description: "Filter by company name, email, code" },
        { name: "status", in: "query", schema: { type: "string", enum: ["active", "inactive", "expired"] }, description: "Filter by status" },
        { name: "sortBy", in: "query", schema: { type: "string", default: "createdAt" } },
        { name: "sortOrder", in: "query", schema: { type: "string", enum: ["asc", "desc"], default: "desc" } }
      ],
      responses: {
        200: {
          description: "List of companies returned successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  data: { type: "array", items: { $ref: "#/components/schemas/Company" } }
                }
              }
            }
          }
        },
        403: { description: "Forbidden - Super Admin privileges required" }
      }
    },
    post: {
      tags: ["Enterprise - Company Management"],
      summary: "Register new company with custom MongoDB URI (Super Admin)",
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: { "application/json": { schema: { $ref: "#/components/schemas/CreateCompanyPayload" } } }
      },
      responses: {
        201: {
          description: "Company registered and tenant database initialized successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: { type: "string", example: "Company registered successfully" },
                  data: { $ref: "#/components/schemas/Company" }
                }
              }
            }
          }
        },
        400: { description: "Invalid parameters or duplicate email/code" }
      }
    }
  },
  "/api/companies/test-db": {
    post: {
      tags: ["Enterprise - Company Management"],
      summary: "Live verify MongoDB connection string (Super Admin)",
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: { "application/json": { schema: { $ref: "#/components/schemas/TestDbPayload" } } }
      },
      responses: {
        200: {
          description: "Connection test result",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: { type: "string", example: "MongoDB connection successful! Server version: 7.0.12" }
                }
              }
            }
          }
        },
        400: { description: "Connection failed" }
      }
    }
  },
  "/api/companies/{id}": {
    get: {
      tags: ["Enterprise - Company Management"],
      summary: "Get company profile and validity details",
      security: [{ bearerAuth: [] }],
      parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
      responses: {
        200: {
          description: "Company details returned successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  data: { $ref: "#/components/schemas/Company" }
                }
              }
            }
          }
        },
        404: { description: "Company not found" }
      }
    },
    put: {
      tags: ["Enterprise - Company Management"],
      summary: "Update company profile and configuration",
      security: [{ bearerAuth: [] }],
      parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
      requestBody: {
        required: true,
        content: { "application/json": { schema: { $ref: "#/components/schemas/CreateCompanyPayload" } } }
      },
      responses: {
        200: {
          description: "Company updated successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  data: { $ref: "#/components/schemas/Company" }
                }
              }
            }
          }
        }
      }
    },
    delete: {
      tags: ["Enterprise - Company Management"],
      summary: "Delete company account (Super Admin)",
      security: [{ bearerAuth: [] }],
      parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
      responses: {
        200: {
          description: "Company deleted successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: { type: "string", example: "Company deleted successfully" }
                }
              }
            }
          }
        }
      }
    }
  },
  "/api/companies/{id}/toggle-status": {
    patch: {
      tags: ["Enterprise - Company Management"],
      summary: "Activate or deactivate company account (Super Admin)",
      security: [{ bearerAuth: [] }],
      parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
      responses: {
        200: {
          description: "Status toggled successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: { type: "string", example: "Company activated successfully" }
                }
              }
            }
          }
        }
      }
    }
  },
  "/api/companies/{id}/renew": {
    post: {
      tags: ["Enterprise - Company Management"],
      summary: "Renew company subscription validity (Super Admin)",
      security: [{ bearerAuth: [] }],
      parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
      requestBody: {
        required: true,
        content: { "application/json": { schema: { $ref: "#/components/schemas/RenewCompanyPayload" } } }
      },
      responses: {
        200: {
          description: "Company renewed successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  message: { type: "string", example: "Company subscription renewed successfully" }
                }
              }
            }
          }
        }
      }
    }
  },
  "/api/companies/{id}/users": {
    get: {
      tags: ["Enterprise - Company Management"],
      summary: "Get users created inside tenant company database",
      security: [{ bearerAuth: [] }],
      parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
      responses: {
        200: {
          description: "Tenant users returned successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  data: { type: "array", items: { $ref: "#/components/schemas/User" } }
                }
              }
            }
          }
        }
      }
    }
  },
  "/api/companies/{id}/tasks": {
    get: {
      tags: ["Enterprise - Company Management"],
      summary: "Get tasks stored inside tenant company database",
      security: [{ bearerAuth: [] }],
      parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
      responses: {
        200: {
          description: "Tenant tasks returned successfully",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: { type: "boolean", example: true },
                  data: { type: "array", items: { type: "object" } }
                }
              }
            }
          }
        }
      }
    }
  }
};

module.exports = {
  companyTags,
  companySchemas,
  companyPaths
};
