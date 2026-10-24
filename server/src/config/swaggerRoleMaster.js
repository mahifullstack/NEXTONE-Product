/**
 * Swagger OpenAPI 3.0 Documentation Definitions for Role Master, Department Master & Designation Master
 */

const roleMasterTags = [
  {
    name: 'Role Master',
    description: 'Role Master management with linked Department and Designation and customizable permissions',
  },
  {
    name: 'Department Master',
    description: 'Organizational Department Master and nested Designations management',
  },
  {
    name: 'Designation Master',
    description: 'Designation Master and hierarchy levels management',
  },
];

const roleMasterSchemas = {
  Department: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '6a9e5d7af8bc3b84f42b05b0' },
      departmentName: { type: 'string', example: 'Sales & Marketing' },
      departmentCode: { type: 'string', example: 'SALES' },
      description: { type: 'string', example: 'Sales and customer operations' },
      isActive: { type: 'boolean', example: true },
      status: { type: 'string', example: 'Active', enum: ['Active', 'Inactive'] },
      designationCount: { type: 'number', example: 2 },
      roleCount: { type: 'number', example: 2 },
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
      level: { type: 'number', example: 3 },
      description: { type: 'string', example: 'Managerial authority over regional teams' },
      isActive: { type: 'boolean', example: true },
      status: { type: 'string', example: 'Active', enum: ['Active', 'Inactive'] },
      roleCount: { type: 'number', example: 1 },
      userCount: { type: 'number', example: 2 },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },
  Role: {
    type: 'object',
    properties: {
      _id: { type: 'string', example: '6a9e5d7af8bc3b84f42b05b5' },
      roleName: { type: 'string', example: 'sales_manager' },
      roleCode: { type: 'string', example: 'SALES_MANAGER' },
      department: { $ref: '#/components/schemas/Department' },
      designation: { $ref: '#/components/schemas/Designation' },
      module: { type: 'string', enum: ['TASK', 'CRM', 'ERP', 'ALL'], example: 'TASK' },
      permissions: {
        type: 'array',
        items: { type: 'string' },
        example: ['view_task', 'create_task', 'assign_task', 'complete_task', 'view_task_reports'],
      },
      description: { type: 'string', example: 'Sales Manager role overseeing regional team' },
      isSystem: { type: 'boolean', example: true },
      isActive: { type: 'boolean', example: true },
      status: { type: 'string', example: 'Active', enum: ['Active', 'Inactive'] },
      userCount: { type: 'number', example: 2 },
      createdAt: { type: 'string', format: 'date-time' },
      updatedAt: { type: 'string', format: 'date-time' },
    },
  },
};

const roleMasterPaths = {
  // -------------------------------------------------------------
  // Role Master Endpoints
  // -------------------------------------------------------------
  '/api/roles': {
    get: {
      tags: ['Role Master'],
      summary: 'List All Roles in Role Master (with Department & Designation)',
      parameters: [
        { in: 'query', name: 'department', schema: { type: 'string' }, description: 'Filter by Department ID' },
        { in: 'query', name: 'designation', schema: { type: 'string' }, description: 'Filter by Designation ID' },
        { in: 'query', name: 'module', schema: { type: 'string', enum: ['TASK', 'CRM', 'ERP', 'ALL'] } },
        { in: 'query', name: 'isActive', schema: { type: 'boolean' } },
        { in: 'query', name: 'search', schema: { type: 'string' }, description: 'Search by role name or code' },
      ],
      responses: {
        200: {
          description: 'Array of roles with populated Department & Designation',
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  success: { type: 'boolean', example: true },
                  count: { type: 'number', example: 3 },
                  data: {
                    type: 'array',
                    items: { $ref: '#/components/schemas/Role' },
                  },
                },
              },
            },
          },
        },
      },
    },
    post: {
      tags: ['Role Master'],
      summary: 'Create New Role in Role Master (Linked with Department & Designation)',
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['roleName'],
              properties: {
                roleName: { type: 'string', example: 'Senior Sales Consultant' },
                roleCode: { type: 'string', example: 'SR_SALES_CONSULTANT' },
                department: { type: 'string', example: '6a9e5d7af8bc3b84f42b05b0', description: 'Department ID' },
                designation: { type: 'string', example: '6a9e5d7af8bc3b84f42b05b2', description: 'Designation ID' },
                module: { type: 'string', enum: ['TASK', 'CRM', 'ERP', 'ALL'], default: 'TASK' },
                permissions: {
                  type: 'array',
                  items: { type: 'string' },
                  example: ['view_task', 'create_task', 'assign_task', 'complete_task', 'view_task_reports'],
                },
                description: { type: 'string', example: 'Handles enterprise customer sales tasks' },
                status: { type: 'string', enum: ['Active', 'Inactive'], default: 'Active', example: 'Active' },
                isActive: { type: 'boolean', default: true },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Role created successfully in Role Master' },
        400: { description: 'Duplicate role name or invalid department/designation' },
      },
    },
  },

  '/api/roles/{id}': {
    get: {
      tags: ['Role Master'],
      summary: 'Get Role Details by ID (includes Assigned Users List)',
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Role details with populated Department, Designation & Users' },
        404: { description: 'Role not found' },
      },
    },
    put: {
      tags: ['Role Master'],
      summary: 'Update Role in Role Master',
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                roleName: { type: 'string', example: 'Senior Sales Consultant' },
                department: { type: 'string', example: '6a9e5d7af8bc3b84f42b05b0' },
                designation: { type: 'string', example: '6a9e5d7af8bc3b84f42b05b2' },
                permissions: {
                  type: 'array',
                  items: { type: 'string' },
                  example: ['view_task', 'create_task', 'complete_task', 'view_task_reports'],
                },
                description: { type: 'string', example: 'Updated description' },
                isActive: { type: 'boolean' },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Role updated successfully' },
        400: { description: 'Core system role cannot be renamed or deactivated' },
      },
    },
    delete: {
      tags: ['Role Master'],
      summary: 'Delete Role (Protected against System Roles & Active Users)',
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Role deleted successfully' },
        400: { description: 'Cannot delete core system role or role with assigned users' },
        404: { description: 'Role not found' },
      },
    },
  },

  '/api/roles/{id}/permissions': {
    get: {
      tags: ['Role Master'],
      summary: 'Get Role Permissions (Current permissions & available permissions list)',
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Role permissions retrieved successfully' },
        404: { description: 'Role not found' },
      },
    },
    put: {
      tags: ['Role Master'],
      summary: 'Edit/Replace Entire Permissions of a Role',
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
                  example: ['view_leads', 'create_lead', 'view_quotations', 'create_quotation'],
                },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Role permissions updated successfully' },
        400: { description: 'Invalid input or role ID format' },
      },
    },
    delete: {
      tags: ['Role Master'],
      summary: 'Remove/Delete Specific Permissions from Role',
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
                  example: ['delete_lead'],
                },
              },
            },
          },
        },
      },
      responses: {
        200: { description: 'Permissions removed from role successfully' },
        400: { description: 'Invalid input' },
      },
    },
  },

  // -------------------------------------------------------------
  // Department Master Endpoints
  // -------------------------------------------------------------
  '/api/departments': {
    get: {
      tags: ['Department Master'],
      summary: 'List All Departments (includes Designation, Role & User Counts)',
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
                departmentName: { type: 'string', example: 'Quality Assurance' },
                departmentCode: { type: 'string', example: 'QA' },
                description: { type: 'string', example: 'Product and field quality inspection' },
                isActive: { type: 'boolean', default: true },
              },
            },
          },
        },
      },
      responses: {
        201: { description: 'Department created successfully' },
        400: { description: 'Duplicate department name or code' },
      },
    },
  },

  '/api/departments/{id}': {
    get: {
      tags: ['Department Master'],
      summary: 'Get Department Details with Child Designations & Roles',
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
                departmentName: { type: 'string', example: 'Quality Assurance & Audits' },
                departmentCode: { type: 'string', example: 'QA_AUDIT' },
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
      summary: 'Safe Delete Department (Rejects if Designations, Roles, or Users exist)',
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Department deleted successfully' },
        400: { description: 'Cannot delete department: associated designations, roles or users exist' },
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
                designationName: { type: 'string', example: 'Senior Quality Auditor' },
                designationCode: { type: 'string', example: 'SR_QA' },
                level: { type: 'number', example: 2 },
                description: { type: 'string', example: 'Lead quality auditor' },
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
        { in: 'query', name: 'departmentId', schema: { type: 'string' }, description: 'Filter by Department ID' },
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
                designationName: { type: 'string', example: 'Operations Lead' },
                designationCode: { type: 'string', example: 'OPS_LEAD' },
                department: { type: 'string', example: '6a9e5d7af8bc3b84f42b05b0', description: 'Department ID' },
                level: { type: 'number', example: 2 },
                description: { type: 'string', example: 'Coordinates operational workflow' },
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
      summary: 'Get Designation Details with Child Roles and Users',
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
                designationName: { type: 'string', example: 'Senior Operations Lead' },
                designationCode: { type: 'string', example: 'SR_OPS_LEAD' },
                department: { type: 'string', example: '6a9e5d7af8bc3b84f42b05b0' },
                level: { type: 'number', example: 3 },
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
      summary: 'Safe Delete Designation (Rejects if Roles or Users are assigned)',
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
      responses: {
        200: { description: 'Designation deleted successfully' },
        400: { description: 'Cannot delete designation: associated roles or users exist' },
      },
    },
  },
};

module.exports = {
  roleMasterTags,
  roleMasterSchemas,
  roleMasterPaths,
};
