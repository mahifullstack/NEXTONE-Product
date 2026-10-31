const mongoose = require('mongoose');

const renewalRequestSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Company is required'],
      index: true,
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Requesting user is required'],
    },
    requestedSlots: {
      type: Number,
      required: [true, 'Requested user slots count is required'],
      min: [1, 'Requested slots must be at least 1'],
    },
    currentLimit: {
      type: Number,
      required: true,
      default: 5,
    },
    requestedUserSubscriptionEndDate: {
      type: Date,
      default: null,
    },
    reason: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected'],
      default: 'Pending',
      index: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    reviewNotes: {
      type: String,
      trim: true,
      default: '',
    },
    approvedSlots: {
      type: Number,
      default: 0,
    },
    newLimit: {
      type: Number,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Register with tenantManager if available
try {
  const { registerSchema } = require('../config/tenantManager');
  registerSchema('RenewalRequest', renewalRequestSchema);
} catch (e) { }

module.exports = mongoose.model('RenewalRequest', renewalRequestSchema);
