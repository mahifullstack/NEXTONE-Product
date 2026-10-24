const mongoose = require('mongoose');

const designationSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
      index: true,
    },
    designationName: {
      type: String,
      required: [true, 'Designation name is required'],
      trim: true,
    },
    designationCode: {
      type: String,
      trim: true,
      uppercase: true,
      sparse: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: [true, 'Department is required for designation'],
      index: true,
    },
    level: {
      type: Number,
      default: 1,
      min: 1,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual status field ('Active' | 'Inactive')
designationSchema
  .virtual('status')
  .get(function () {
    return this.isActive ? 'Active' : 'Inactive';
  })
  .set(function (val) {
    if (typeof val === 'string') {
      this.isActive = val.toLowerCase() === 'active';
    } else if (typeof val === 'boolean') {
      this.isActive = val;
    }
  });

// Compound index to prevent duplicate designation inside the same department
designationSchema.index({ designationName: 1, department: 1 }, { unique: true });

// Auto-generate uppercase designation code if not provided
designationSchema.pre('save', function (next) {
  if (!this.designationCode && this.designationName) {
    this.designationCode = this.designationName
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '_')
      .slice(0, 15);
  }
  next();
});

const { createTenantModel } = require('../config/tenantManager');

module.exports = createTenantModel('Designation', designationSchema);
