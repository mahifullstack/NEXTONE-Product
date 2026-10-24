const mongoose = require('mongoose');

/**
 * Module 33: ActivityLogEntry Schema (APPEND-ONLY, IMMUTABLE)
 * Persisted within the existing systemconfigs collection to strictly adhere
 * to the Atlas 500-collection hard limit (ZERO new collections created).
 */
const activityLogEntrySchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: () => `AUDIT_LOG_${new mongoose.Types.ObjectId()}`,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    userNameSnapshot: {
      type: String,
      required: true,
      trim: true,
    }, // frozen at log time, readable even if user is later deactivated/renamed

    moduleKey: {
      type: String,
      required: true,
      trim: true,
      index: true,
    }, // e.g. 'SALES_ORDER', 'COATING_RUN', 'PRODUCTION_QC', 'BILLING'

    actionType: {
      type: String,
      enum: [
        'CREATE',
        'UPDATE',
        'DELETE',
        'APPROVE',
        'ROUTE',
        'ALLOCATE',
        'QC',
        'PAYMENT',
        'ESCALATE',
        'REGENERATE',
        'LOGIN',
        'LOGOUT',
        'PERMISSION_CHANGE',
        'CONFIG_CHANGE',
        'SUPERSEDE',
        'REJECT',
      ],
      required: true,
      index: true,
    },

    entityType: {
      type: String,
      default: null,
      trim: true,
      index: true,
    }, // e.g. 'CoatingRun', 'BillingInvoice', 'SalesOrder' (null for LOGIN/LOGOUT)

    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      index: true,
    },

    entityLabel: {
      type: String,
      default: null,
      trim: true,
    }, // e.g. 'Invoice #INV-2026-0891'

    changeSummary: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    }, // reused diff, redacted per Section 7 unless fullDiffException applies

    fullDiffException: {
      type: Boolean,
      default: false,
      index: true,
    }, // true for Section 8 actions (Coating parameter approval, StickerQR regenerate, Permission changes)

    ipAddress: {
      type: String,
      default: null,
      trim: true,
    },

    userAgent: {
      type: String,
      default: null,
      trim: true,
    },

    status: {
      type: String,
      enum: ['SUCCESS'],
      default: 'SUCCESS',
    }, // only successful actions are logged
  },
  {
    collection: 'systemconfigs',
    timestamps: true,
  }
);

const { createTenantModel } = require('../config/tenantManager');

module.exports = createTenantModel('ActivityLogEntry', activityLogEntrySchema);
