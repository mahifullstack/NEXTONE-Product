const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
      index: true,
    },
    companyId: {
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
    name: {
      type: String,
      trim: true,
    },
    departmentCode: {
      type: String,
      trim: true,
      uppercase: true,
    },
    hodId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    hod: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    users: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        index: true,
      },
    ],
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

// Virtual userIds field (alias for users array)
departmentSchema
  .virtual('userIds')
  .get(function () {
    return this.users || [];
  })
  .set(function (val) {
    if (Array.isArray(val)) {
      this.users = val;
    }
  });

// Auto-sync aliases & generate uppercase department code if not provided
departmentSchema.pre('save', function (next) {
  // Sync name & departmentName
  if (this.isModified('name') && this.name) {
    this.departmentName = this.name;
  } else if (this.isModified('departmentName') && this.departmentName) {
    this.name = this.departmentName;
  } else if (!this.departmentName && this.name) {
    this.departmentName = this.name;
  } else if (!this.name && this.departmentName) {
    this.name = this.departmentName;
  }

  // Sync company & companyId
  if (this.isModified('companyId')) {
    this.company = this.companyId;
  } else if (this.isModified('company')) {
    this.companyId = this.company;
  } else if (!this.company && this.companyId) {
    this.company = this.companyId;
  } else if (!this.companyId && this.company) {
    this.companyId = this.company;
  }

  // Sync hod & hodId
  if (this.isModified('hodId')) {
    this.hod = this.hodId;
  } else if (this.isModified('hod')) {
    this.hodId = this.hod;
  } else if (!this.hod && this.hodId) {
    this.hod = this.hodId;
  } else if (!this.hodId && this.hod) {
    this.hodId = this.hod;
  }

  // Auto-generate code
  if (!this.departmentCode && (this.departmentName || this.name)) {
    const rawName = this.departmentName || this.name;
    this.departmentCode = rawName
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '_')
      .slice(0, 15);
  }
  next();
});

const { createTenantModel } = require('../config/tenantManager');

module.exports = createTenantModel('Department', departmentSchema);
