const mongoose = require('mongoose');

const doerScoreSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    totalAssigned: {
      type: Number,
      default: 0,
    },
    totalDone: {
      type: Number,
      default: 0,
    },
    doneOnTime: {
      type: Number,
      default: 0,
    },
    doneDelayed: {
      type: Number,
      default: 0,
    },
    pending: {
      type: Number,
      default: 0,
    },
    scoreValue: {
      type: Number,
      default: 0,
    },
    period: {
      type: String,
      required: [true, 'Period is required (e.g. 2026-09 or all_time)'],
      trim: true,
      index: true,
    },
    calculatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

doerScoreSchema.index({ user: 1, period: 1 }, { unique: true });

const { createTenantModel } = require('../config/tenantManager');

module.exports = createTenantModel('DoerScore', doerScoreSchema);
