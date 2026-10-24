const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
      index: true,
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Recipient is required'],
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    type: {
      type: String,
      trim: true,
    },
    typeKey: {
      type: String,
      trim: true,
      index: true,
    },
    channel: {
      type: String,
      enum: ['IN_APP', 'WHATSAPP', 'SMS', 'EMAIL'],
      default: 'IN_APP',
      index: true,
    },
    sourceModule: {
      type: String,
      trim: true,
    },
    sourceRefId: {
      type: String,
      trim: true,
    },
    dynamicData: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    renderedMessage: {
      type: String,
      trim: true,
    },
    dedupeKey: {
      type: String,
      trim: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'SENT', 'FAILED', 'FAILED_PERMANENT'],
      default: 'SENT',
      index: true,
    },
    retryCount: {
      type: Number,
      default: 0,
    },
    providerMessageId: {
      type: String,
      trim: true,
    },
    errorMessage: {
      type: String,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
      default: null,
    },
    meta: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Fast query indexes
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ dedupeKey: 1, createdAt: -1 });
notificationSchema.index({ status: 1, createdAt: -1 });

const { createTenantModel } = require('../config/tenantManager');

module.exports = createTenantModel('Notification', notificationSchema);

