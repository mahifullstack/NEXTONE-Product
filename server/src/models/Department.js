const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
      index: true,
    },
    departmentName: {
      type: String,
      required: [true, 'Department name is required'],
      trim: true,
    },
    departmentCode: {
      type: String,
      trim: true,
      uppercase: true,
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
departmentSchema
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

// Auto-generate uppercase department code if not provided
departmentSchema.pre('save', function (next) {
  if (!this.departmentCode && this.departmentName) {
    this.departmentCode = this.departmentName
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '_')
      .slice(0, 15);
  }
  next();
});

const { createTenantModel } = require('../config/tenantManager');

module.exports = createTenantModel('Department', departmentSchema);
