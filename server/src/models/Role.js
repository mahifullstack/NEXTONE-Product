const mongoose = require('mongoose');

const ALL_SYSTEM_PERMISSIONS = [
  // Task Module Permissions
  'view_task',
  'create_task',
  'assign_task',
  'edit_task',
  'change_status',
  'complete_task',
  'cancel_task',
  'delete_task',
  'view_doer_score',
  'view_task_reports',
  'manage_task_settings',
  'manage_frequency',
  'manage_holidays',
  'manage_weekly_off',
  // CRM Module Permissions
  'view_leads',
  'create_lead',
  'edit_lead',
  'delete_lead',
  'assign_lead',
  'view_followups',
  'create_followup',
  'view_quotations',
  'create_quotation',
  'approve_quotation',
  'view_samples',
  'create_sample',
  'view_orders',
  'create_order',
  'view_payments',
  'create_payment',
  'view_tickets',
  'create_ticket',
  'view_rejections',
  'create_rejection',
  'view_customers',
  'manage_customers',
  'view_crm_reports',
  'manage_settings',
  // User & Master Management Permissions
  'manage_users',
  'manage_roles',
  'manage_departments',
  'manage_designations',
  // Colour Inventory Module Permissions
  'view_colour_inventory',
  'create_colour_inventory',
  'edit_colour_inventory',
  'adjust_colour_inventory',
  'reserve_colour_inventory',
  'consume_colour_inventory',
];

const roleSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
      index: true,
    },
    roleName: {
      type: String,
      required: [true, 'Role name is required'],
      trim: true,
    },
    roleCode: {
      type: String,
      trim: true,
      uppercase: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
      index: true,
    },
    designation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Designation',
      default: null,
      index: true,
    },
    module: {
      type: String,
      enum: ['TASK', 'CRM', 'ERP', 'ALL'],
      default: 'TASK',
      trim: true,
    },
    permissions: {
      type: [String],
      default: [
        'view_task',
        'create_task',
        'assign_task',
        'edit_task',
        'change_status',
        'complete_task',
        'cancel_task',
        'view_doer_score',
        'view_task_reports',
      ],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    isSystem: {
      type: Boolean,
      default: false,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual status field ('Active' | 'Inactive')
roleSchema
  .virtual('status')
  .get(function () {
    return this.isActive ? 'Active' : 'Inactive';
  })
  .set(function (val) {
    if (typeof val === 'string') {
      this.isActive = val.toLowerCase() === 'active';
    } else if (typeof val === 'boolean') {
      this.isActive = val;
    }
  });

// Pre-save to auto-generate uppercase roleCode
roleSchema.pre('save', function (next) {
  if (!this.roleCode && this.roleName) {
    this.roleCode = this.roleName
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '_')
      .slice(0, 30);
  }
  next();
});

const { createTenantModel } = require('../config/tenantManager');

module.exports = createTenantModel('Role', roleSchema, { ALL_SYSTEM_PERMISSIONS });
module.exports.ALL_SYSTEM_PERMISSIONS = ALL_SYSTEM_PERMISSIONS;
