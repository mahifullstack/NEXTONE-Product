const mongoose = require('mongoose');

const CRM_PERMISSIONS = [
  'view_leads',
  'add_lead',
  'edit_lead',
  'delete_lead',
  'assign_lead',
  'change_status',
  'approve_quotation',
  'view_payments',
  'manage_customers',
  'view_reports',
  'approve_material_rejection',
  'manage_tickets',
  'view_doer_independent_crm_reports',
  'manage_settings',
];

const crmRolePermissionSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['admin', 'sales_manager', 'sales_executive'],
      required: true,
      unique: true,
      index: true,
    },
    display_name: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      default: '',
    },
    permissions: [
      {
        type: String,
        enum: CRM_PERMISSIONS,
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Pre-defined standard CRM role permissions mapping
const DEFAULT_ROLE_PERMISSIONS = {
  admin: [...CRM_PERMISSIONS],
  sales_manager: [
    'view_leads',
    'add_lead',
    'edit_lead',
    'delete_lead',
    'assign_lead',
    'change_status',
    'approve_quotation',
    'view_payments',
    'manage_customers',
    'view_reports',
    'approve_material_rejection',
    'manage_tickets',
    'view_doer_independent_crm_reports',
  ],
  sales_executive: [
    'view_leads',
    'add_lead',
    'edit_lead',
    'change_status',
    'manage_customers',
    'view_reports',
    'manage_tickets',
  ],
};

module.exports = {
  CrmRolePermission: mongoose.model('CrmRolePermission', crmRolePermissionSchema),
  CRM_PERMISSIONS,
  DEFAULT_ROLE_PERMISSIONS,
};
