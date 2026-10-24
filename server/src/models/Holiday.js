const mongoose = require('mongoose');

const holidayCalendarSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
      index: true,
    },
    holidayDate: {
      type: Date,
      required: [true, 'Holiday date is required'],
      index: true,
    },
    holidayName: {
      type: String,
      required: [true, 'Holiday name is required'],
      trim: true,
    },
    holidayType: {
      type: String,
      enum: ['ONE_TIME', 'FIXED_YEARLY'],
      default: 'ONE_TIME',
      index: true,
    },
    month: {
      type: Number, // 1 - 12
      min: 1,
      max: 12,
      index: true,
    },
    day: {
      type: Number, // 1 - 31
      min: 1,
      max: 31,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    scope: {
      type: String,
      enum: ['organization', 'specific_users'],
      default: 'organization',
    },
    applicableUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    taskRule: {
      type: String,
      enum: ['remain', 'move_to_next_working_day', 'revise_as_configured'],
      default: 'move_to_next_working_day',
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
holidayCalendarSchema.index({ holidayDate: 1, scope: 1 });
holidayCalendarSchema.index({ holidayType: 1, month: 1, day: 1, scope: 1 });
holidayCalendarSchema.index({ holidayType: 1, holidayName: 1, scope: 1 });

// Automatically compute month and day before saving
holidayCalendarSchema.pre('validate', function (next) {
  if (this.holidayType) {
    this.holidayType = this.holidayType.toUpperCase();
  }
  if (this.holidayDate) {
    const d = new Date(this.holidayDate);
    if (!isNaN(d.getTime())) {
      this.month = d.getMonth() + 1;
      this.day = d.getDate();
    }
  }
  next();
});

const { createTenantModel } = require('../config/tenantManager');

module.exports = createTenantModel('HolidayCalendar', holidayCalendarSchema);

