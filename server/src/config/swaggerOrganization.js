/**
 * Swagger OpenAPI 3.0 Documentation Definitions for Department Master & Designation Master
 * (Pure Department & Designation hierarchy without redundant Role Master)
 */

const organizationTags = [
  {
    name: 'Department Master',
    description: 'Organizational Department Master: Create, update, list departments and view full hierarchy tree',
  },
  {
    name: 'Designation Master',
    description: 'Designation Master: Create and manage designations under departments with hierarchy levels',
  },
];

const organizationSchemas = {
  Department: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '6a9e5d7af8bc3b84f42b05b0' },
      departmentName: { type: 'string', example: 'Sales & Marketing' },
      departmentCode: { type: 'string', example: 'SALES' },
      description: { type: 'string', example: 'Sales and customer operations' },
      isActive: { type: 'boolean', example: true },
      designationCount: { type: 'number', example: 2 },
      userCount: { type: 'number', example: 6 },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },
  Designation: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '6a9e5d7af8bc3b84f42b05b2' },
      designationName: { type: 'string', example: 'Regional Sales Manager' },
      designationCode: { type: 'string', example: 'SALES_MGR' },
      department: { $ref: '#/components/schemas/Department' },
      level: { type: 'number', example: 2 },
      description: { type: 'string', example: 'Managerial authority over regional teams' },
      isActive: { type: 'boolean', example: true },
      userCount: { type: 'number', example: 2 },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },
};

const organizationPaths = {
  // -------------------------------------------------------------
  // Department Master Endpoints
  // -------------------------------------------------------------
  '/api/departments': {
    get: {
      tags: ['Department Master'],
      summary: 'List All Departments (includes Designation & User Counts)',
      parameters: [
        { in: 'query', name: 'isActive', schema: { type: 'boolean' } },
        { in: 'query', name: 'search', schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'List of departments with counts' },
      },
    },
    post: {
      tags: ['Department Master'],
      summary: 'Create New Department',
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['departmentName'],
              properties: {
                departmentName: { type: 'string', example: 'Accounts' },
                departmentCode: { type: 'string', example: 'ACC' },
                description: { type: 'string', example: 'Finance and billing department' },
                isActive: { type: 'boolean', default: true },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Department created successfully' },
        400: { description: 'Validation error or duplicate name/code' },
      },
    },
  },

  '/api/departments/{id}': {
    get: {
      tags: ['Department Master'],
      summary: 'Get Department Details with Child Designations',
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Department details' },
        404: { description: 'Department not found' },
      },
    },
    put: {
      tags: ['Department Master'],
      summary: 'Update Department Details',
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                departmentName: { type: 'string', example: 'Finance & Accounts' },
                departmentCode: { type: 'string', example: 'FIN_ACC' },
                description: { type: 'string' },
                isActive: { type: 'boolean' },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Department updated successfully' },
      },
    },
    delete: {
      tags: ['Department Master'],
      summary: 'Safe Delete Department (Rejects if Designations or Users exist)',
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Department deleted successfully' },
        400: { description: 'Cannot delete department: associated designations or users exist' },
      },
    },
  },

  '/api/departments/{departmentId}/designations': {
    get: {
      tags: ['Department Master'],
      summary: 'Get All Designations under a Department',
      parameters: [{ in: 'path', name: 'departmentId', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'List of designations under this department' },
      },
    },
    post: {
      tags: ['Department Master'],
      summary: 'Create Designation directly inside a Department',
      parameters: [{ in: 'path', name: 'departmentId', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['designationName'],
              properties: {
                designationName: { type: 'string', example: 'Accounts Executive' },
                designationCode: { type: 'string', example: 'ACC_EXEC' },
                level: { type: 'number', example: 3 },
                description: { type: 'string', example: 'Billing and invoice executive' },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Designation created under department successfully' },
      },
    },
  },

  // -------------------------------------------------------------
  // Designation Master Endpoints
  // -------------------------------------------------------------
  '/api/designations': {
    get: {
      tags: ['Designation Master'],
      summary: 'List All Designations (with populated Department)',
      parameters: [
        { in: 'query', name: 'department', schema: { type: 'string' }, description: 'Filter by Department ID' },
        { in: 'query', name: 'isActive', schema: { type: 'boolean' } },
        { in: 'query', name: 'search', schema: { type: 'string' } },
      ],
      responses: {
        200: { description: 'List of designations' },
      },
    },
    post: {
      tags: ['Designation Master'],
      summary: 'Create Designation (linked with Department)',
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['designationName', 'department'],
              properties: {
                designationName: { type: 'string', example: 'Accounts Manager' },
                designationCode: { type: 'string', example: 'ACC_MGR' },
                department: { type: 'string', example: '6a9e5d7af8bc3b84f42b05b0', description: 'Department ID' },
                level: { type: 'number', example: 2 },
                description: { type: 'string', example: 'Leads the accounts department team' },
                isActive: { type: 'boolean', default: true },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Designation created successfully' },
        400: { description: 'Duplicate designation or invalid department' },
      },
    },
  },

  '/api/designations/{id}': {
    get: {
      tags: ['Designation Master'],
      summary: 'Get Designation Details with Users Count',
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Designation details' },
        404: { description: 'Designation not found' },
      },
    },
    put: {
      tags: ['Designation Master'],
      summary: 'Update Designation Details',
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                designationName: { type: 'string', example: 'Senior Accounts Manager' },
                designationCode: { type: 'string', example: 'SR_ACC_MGR' },
                department: { type: 'string', example: '6a9e5d7af8bc3b84f42b05b0' },
                level: { type: 'number', example: 2 },
                description: { type: 'string' },
                isActive: { type: 'boolean' },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Designation updated successfully' },
      },
    },
    delete: {
      tags: ['Designation Master'],
      summary: 'Safe Delete Designation (Rejects if Users are assigned)',
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Designation deleted successfully' },
        400: { description: 'Cannot delete designation: assigned users exist' },
      },
    },
  },

  // -------------------------------------------------------------
  // User Permissions Endpoints (Matches Frontend Modal UI)
  // -------------------------------------------------------------
  '/api/users/{id}/permissions': {
    get: {
      tags: ['User Management (Admin)'],
      summary: 'Get User Permissions',
      description: 'Fetch current allowed permissions array for a specific user to populate the frontend toggles modal.',
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
      responses: {
        200: {
          description: 'User permissions retrieved successfully',
        },
      },
    },
    put: {
      tags: ['User Management (Admin)'],
      summary: 'Save User Permissions (Frontend Modal Action)',
      description: 'Update the 21 toggle controls for a user and persist them in the database.',
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['permissions'],
              properties: {
                permissions: {
                  type: 'array',
                  items: { type: 'string' },
                  example: [
                    'view_my_tasks',
                    'start_tasks',
                    'complete_tasks',
                    'create_tasks',
                    'edit_tasks',
                  ],
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: 'User permissions saved successfully',
        },
      },
    },
  },
};

module.exports = {
  organizationTags,
  organizationSchemas,
  organizationPaths,
};
