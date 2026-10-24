const mongoose = require('mongoose');

const COMMUNICATION_CHANNELS = [
  'Call',
  'WhatsApp',
  'Email',
  'Meeting',
  'Video Call',
  'SMS',
  'LinkedIn',
  'Other',
];

const COMMUNICATION_DIRECTIONS = ['Outbound', 'Inbound'];

const COMMUNICATION_STATUSES = [
  'Connected',
  'Meeting Concluded',
  'Sent / Delivered',
  'Left Message',
  'Busy / No Answer',
  'Follow-up Requested',
  'Other',
];

const communicationSchema = new mongoose.Schema(
  {
    lead_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LeadCustomer',
      default: null,
      index: true,
    },
    leadId: {
      type: String,
      default: null,
      index: true,
    },
    company: {
      type: String,
      required: [true, 'Customer or Company name is required'],
      trim: true,
      index: true,
    },
    contact_person: {
      type: String,
      default: '',
      trim: true,
    },
    phone: {
      type: String,
      default: '',
      trim: true,
    },
    email: {
      type: String,
      default: '',
      trim: true,
    },
    channel: {
      type: String,
      enum: COMMUNICATION_CHANNELS,
      default: 'Call',
      required: [true, 'Communication channel is required'],
      index: true,
    },
    direction: {
      type: String,
      enum: COMMUNICATION_DIRECTIONS,
      default: 'Outbound',
      index: true,
    },
    status: {
      type: String,
      enum: COMMUNICATION_STATUSES,
      default: 'Connected',
      index: true,
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
    },
    content: {
      type: String,
      required: [true, 'Discussion notes / content is required'],
      trim: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
    logged_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    logged_by_name: {
      type: String,
      default: '',
      trim: true,
    },
    next_followup_scheduled: {
      type: Boolean,
      default: false,
    },
    next_followup_date: {
      type: Date,
      default: null,
    },
    next_followup_note: {
      type: String,
      default: '',
      trim: true,
    },
    attachments: [
      {
        type: String,
      },
    ],
    is_active: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Composite indexes for fast search and timelines
communicationSchema.index({ company: 1, timestamp: -1 });
communicationSchema.index({ logged_by: 1, timestamp: -1 });
communicationSchema.index({ channel: 1, timestamp: -1 });

module.exports = {
  Communication: mongoose.model('Communication', communicationSchema),
  COMMUNICATION_CHANNELS,
  COMMUNICATION_DIRECTIONS,
  COMMUNICATION_STATUSES,
};
