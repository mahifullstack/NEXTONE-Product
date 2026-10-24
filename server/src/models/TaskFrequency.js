const mongoose = require('mongoose');

const taskFrequencySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Frequency rule title is required'],
      trim: true,
    },
    frequencyType: {
      type: String,
      required: [true, 'Frequency type is required'],
      trim: true,
    },
    // Flexible dynamic configuration (supports string array or object array)
    offConfig: {
      type: mongoose.Schema.Types.Mixed,
      default: [],
    },
    applicableTo: {
      type: {
        type: String,
        default: 'All',
      },
      userRef: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      departmentName: {
        type: String,
        trim: true,
        default: null,
      },
    },
    taskTemplate: {
      title: { type: String, required: true, trim: true },
      description: { type: String, default: '', trim: true },
      priority: {
        type: String,
        default: 'medium',
      },
      attachmentRule: {
        type: String,
        default: 'optional',
      },
      assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
      assignedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
    },
    originalTaskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    taskRule: {
      type: String,
      default: 'move_to_next_working_day',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastGeneratedDate: {
      type: Date,
      default: null,
    },
    nextRunDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const { createTenantModel } = require('../config/tenantManager');

module.exports = createTenantModel('TaskFrequency', taskFrequencySchema);
