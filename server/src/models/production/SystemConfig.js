const mongoose = require('mongoose');

/**
 * System Configuration Schema
 *
 * Stores operational toggles such as lookupAccessMode for QR code scanning (Module 24),
 * tolerance thresholds, and external endpoint configuration.
 */
const systemConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    lookupAccessMode: {
      type: String,
      enum: ['INTERNAL_ONLY', 'PUBLIC_READ_ONLY'],
      default: 'INTERNAL_ONLY',
    },
    appDomain: {
      type: String,
      default: 'http://localhost:5000',
    },
    extraSettings: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    updatedByName: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

const SystemConfig =
  mongoose.models.SystemConfig ||
  mongoose.model('SystemConfig', systemConfigSchema);

module.exports = SystemConfig;
