const mongoose = require('mongoose');

/**
 * SalesTarget Schema
 * Persisted within existing systemconfigs collection to adhere to Atlas 500-collection limit.
 */
const salesTargetSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: () => `CRM_SALES_TARGET_${new mongoose.Types.ObjectId()}`,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Sales representative / user is required'],
      index: true,
    },
    company: {
      type: String,
      enum: ['Niltone', 'Gitone', 'All'],
      default: 'Niltone',
      index: true,
    },
    periodType: {
      type: String,
      enum: ['Monthly', 'Quarterly', 'Yearly'],
      default: 'Monthly',
      index: true,
    },
    period: {
      type: String, // e.g. '2026-09', '2026-Q3', '2026'
      required: [true, 'Period identifier is required'],
      index: true,
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    targetRevenue: {
      type: Number,
      default: 0,
      min: 0,
    },
    targetLeads: {
      type: Number,
      default: 0,
      min: 0,
    },
    targetOrders: {
      type: Number,
      default: 0,
      min: 0,
    },
    targetQuotations: {
      type: Number,
      default: 0,
      min: 0,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['Active', 'Completed', 'Cancelled'],
      default: 'Active',
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    collection: 'systemconfigs',
    timestamps: true,
  }
);

salesTargetSchema.index({ user: 1, period: 1, company: 1 });

module.exports = mongoose.models.SalesTarget || mongoose.model('SalesTarget', salesTargetSchema);
