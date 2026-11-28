const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Assignee (assignedTo) is required'],
      index: true,
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Assignor (assignedBy) is required'],
      index: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
      index: true,
    },
    createdDate: {
      type: Date,
      default: Date.now,
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
      index: true,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed', 'delayed', 'cancelled'],
      default: 'pending',
      index: true,
    },
    frequency: {
      type: String,
      enum: [
        'one_time',
        'daily',
        'weekly',
        'fortnight',
        'fortnightly',
        'monthly',
        'quarterly',
        'yearly',
        'fourth_quarterly',
        'custom',
      ],
      default: 'one_time',
    },
    frequencyConfig: {
      offConfig: {
        type: [String],
        default: [],
      },
      customRule: {
        type: mongoose.Schema.Types.Mixed,
        default: {},
      },
    },
    attachmentRule: {
      type: String,
      enum: ['compulsory', 'optional', 'not_required'],
      default: 'optional',
    },
    attachments: [
      {
        fileUrl: { type: String, required: true },
        publicId: { type: String, default: null },
        originalName: { type: String, default: null },
        fileType: { type: String, default: null },
        fileSize: { type: Number, default: null },
        sourceType: {
          type: String,
          enum: ['file', 'camera', 'url'],
          default: 'file',
        },
        capturedAt: { type: Date, default: null },
        location: {
          latitude: { type: Number, default: null },
          longitude: { type: Number, default: null },
          address: { type: String, default: null },
        },
        deviceInfo: { type: String, default: null },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    isRevised: {
      type: Boolean,
      default: false,
    },
    revisedDate: {
      type: Date,
      default: null,
    },
    revisionCount: {
      type: Number,
      default: 0,
    },
    revisionReason: {
      type: String,
      default: '',
    },
    revisions: [
      {
        revisionNumber: { type: Number },
        previousDate: { type: String },
        newDate: { type: String },
        previousTime: { type: String },
        newTime: { type: String },
        reason: { type: String, default: '' },
        revisedBy: { type: String, default: '' },
        revisedById: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        revisedAt: { type: Date, default: Date.now },
      },
    ],
    remarks: [
      {
        text: { type: String, required: true, trim: true },
        addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        addedAt: { type: Date, default: Date.now },
      },
    ],
    completionDate: {
      type: Date,
      default: null,
    },
    isOnTime: {
      type: Boolean,
      default: null,
    },
    parentTaskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
      index: true,
    },
    is24hReminderSent: {
      type: Boolean,
      default: false,
      index: true,
    },
    isDelayAlertSent: {
      type: Boolean,
      default: false,
      index: true,
    },
    isAssignmentEmailSent: {
      type: Boolean,
      default: false,
      index: true,
    },
    reminderConfig: {
      enabled: { type: Boolean, default: true },
      daysBefore: { type: Number, default: 1 },
      sentAt: { type: Date, default: null },
      isSent: { type: Boolean, default: false },
    },
    reminderHistory: [
      {
        sentAt: { type: Date, default: Date.now },
        recipientEmail: { type: String, default: null },
        recipientName: { type: String, default: null },
        reminderType: { type: String, default: 'due_date_reminder' },
        status: { type: String, default: 'sent' },
        messageId: { type: String, default: null },
      },
    ],
  },
  {
    timestamps: true,
  }
);

taskSchema.index({ status: 1, dueDate: 1 });
taskSchema.index({ assignedTo: 1, status: 1 });
taskSchema.index({ assignedBy: 1, status: 1 });

// By default, if dueDate has midnight (00:00:00.000) or date-only, normalize to end of day (23:59:59.999 / 11:59:59 PM).
// If user explicitly set custom hours/minutes, preserve them.
taskSchema.pre('save', function (next) {
  if (this.isModified('dueDate') && this.dueDate) {
    const d = new Date(this.dueDate);
    if (!isNaN(d.getTime())) {
      const isLocalMidnight = d.getHours() === 0 && d.getMinutes() === 0 && d.getSeconds() === 0 && d.getMilliseconds() === 0;
      const isUtcMidnight = d.getUTCHours() === 0 && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0 && d.getUTCMilliseconds() === 0;
      if (isLocalMidnight || isUtcMidnight) {
        d.setHours(23, 59, 59, 999);
        this.dueDate = d;
      }
    }
  }
  next();
});

const { createTenantModel } = require('../config/tenantManager');

module.exports = createTenantModel('Task', taskSchema);
