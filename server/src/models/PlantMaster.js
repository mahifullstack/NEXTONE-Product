const mongoose = require('mongoose');

const plantMasterSchema = new mongoose.Schema(
  {
    plantCode: {
      type: String,
      required: [true, 'Plant code is required'],
      unique: true,
      uppercase: true,
      trim: true, // e.g. "UNIT1", "UNIT2", "UNIT3" — common reference key used everywhere
    },
    plantNumber: {
      type: Number,
      required: [true, 'Plant number is required'],
      unique: true, // e.g. 1, 2, 3 — simple sequential display number
    },
    plantLocation: {
      type: String,
      required: [true, 'Plant location is required'],
      trim: true, // physical address / area of the plant
    },
    plantName: {
      type: String,
      required: [true, 'Plant name is required'],
      trim: true, // e.g. "Unit 1 - Main Production"
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'INACTIVE'],
      default: 'ACTIVE',
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

plantMasterSchema.index({ status: 1 });

// Pre-save normalization
plantMasterSchema.pre('save', function (next) {
  if (this.plantCode) {
    this.plantCode = this.plantCode.trim().toUpperCase();
  }
  if (this.plantName) {
    this.plantName = this.plantName.trim();
  }
  if (this.plantLocation) {
    this.plantLocation = this.plantLocation.trim();
  }
  next();
});

const { createTenantModel } = require('../config/tenantManager');

module.exports = createTenantModel('PlantMaster', plantMasterSchema);
