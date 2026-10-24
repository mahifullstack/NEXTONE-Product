const mongoose = require('mongoose');

const holidayReminderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    year: {
      type: Number, // Target upcoming year (e.g. 2027)
      required: true,
      index: true,
    },
    action: {
      type: String,
      enum: ['LATER', 'CREATE_TODAY'],
      default: 'LATER',
    },
    dismissedAt: {
      type: Date,
      default: Date.now,
    },
    dismissedUntil: {
      type: Date,
      required: true, // Dismissed until end of day (e.g. 23:59:59.999)
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

holidayReminderSchema.index({ userId: 1, year: 1, dismissedUntil: 1 });

const { createTenantModel } = require('../config/tenantManager');

module.exports = createTenantModel('HolidayReminder', holidayReminderSchema);
