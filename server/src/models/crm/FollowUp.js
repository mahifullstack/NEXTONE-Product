const mongoose = require('mongoose');

const FOLLOW_UP_TYPES = [
  'Call',
  'SMS',
  'WhatsApp',
  'Personal Meeting',
  'Online Meeting',
  'LinkedIn',
  'Email',
  'Other',
];

const followUpSchema = new mongoose.Schema(
  {
    customer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LeadCustomer',
      required: [true, 'Customer / Lead ID is required'],
      index: true,
    },
    stage_at_followup: {
      type: String,
      required: [true, 'Stage at follow-up is required'],
      index: true,
    },
    follow_up_type: {
      type: String,
      enum: FOLLOW_UP_TYPES,
      required: [true, 'Follow-up type is required'],
      index: true,
    },
    remarks: {
      type: String,
      required: function () {
        return this.follow_up_type === 'Other';
      },
      trim: true,
    },
    outcome: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['Scheduled', 'Completed', 'Cancelled', 'Overdue'],
      default: 'Scheduled',
      index: true,
    },
    completed_at: {
      type: Date,
      default: null,
    },
    completion_notes: {
      type: String,
      default: '',
      trim: true,
    },
    next_follow_up_date: {
      type: Date,
      index: true,
    },
    attachment: {
      type: String,
      default: null, // OPTIONAL per spec
    },
    latitude: {
      type: Number,
      required: [true, 'Latitude is required to record follow-up location'],
    },
    longitude: {
      type: Number,
      required: [true, 'Longitude is required to record follow-up location'],
    },
    offline_captured: {
      type: Boolean,
      default: false,
      index: true,
    },
    offline_synced_at: {
      type: Date,
      default: null,
    },
    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    created_at: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = {
  FollowUp: mongoose.model('FollowUp', followUpSchema),
  FOLLOW_UP_TYPES,
};
