const mongoose = require('mongoose');

const taskSettingsSchema = new mongoose.Schema(
  {
    taskTypes: {
      type: [String],
      default: ['Feature', 'Bug', 'Documentation', 'Review', 'Support', 'Maintenance', 'General', 'Sales Call', 'Client Visit'],
    },
    priorities: {
      type: [String],
      default: ['low', 'medium', 'high', 'urgent'],
    },
    statuses: {
      type: [String],
      default: ['pending', 'in_progress', 'completed', 'delayed', 'cancelled'],
    },
    attachmentRules: {
      type: [String],
      default: ['compulsory', 'optional', 'not_required'],
    },
    scoreFormula: {
      type: mongoose.Schema.Types.Mixed,
      default: {
        onTimeWeight: 100,
        delayedWeight: 50,
        pendingPenalty: 10,
      },
    },
  },
  {
    timestamps: true,
  }
);

const { createTenantModel } = require('../config/tenantManager');

module.exports = createTenantModel('TaskSettings', taskSettingsSchema);
