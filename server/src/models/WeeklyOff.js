const mongoose = require('mongoose');

const weeklyOffSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
      index: true,
    },
    scope: {
      type: String,
      enum: ['organization', 'user'],
      default: 'organization',
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    offDays: {
      type: [String],
      enum: [
        'Sunday',
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
      ],
      default: ['Sunday'],
    },
  },
  {
    timestamps: true,
  }
);

const { createTenantModel } = require('../config/tenantManager');

module.exports = createTenantModel('WeeklyOff', weeklyOffSchema);
