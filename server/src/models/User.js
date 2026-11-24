const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'User name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters long'],
      select: false,
    },
    role: {
      type: String,
      enum: ['super_admin', 'admin', 'manager', 'employee', 'sales_manager', 'sales_executive', 'owner'],
      default: 'employee',
      required: [true, 'Role is required'],
      index: true,
    },
    roleRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Role',
      default: null,
      index: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
      index: true,
    },
    departmentIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
        index: true,
      },
    ],
    isHod: {
      type: Boolean,
      default: false,
      index: true,
    },
    designation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Designation',
      default: null,
      index: true,
    },
    permissions: {
      type: [String],
      default: [],
    },
    mobile: {
      type: String,
      trim: true,
      default: null,
      sparse: true,
      index: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
      index: true,
    },
    isCompanyAccount: {
      type: Boolean,
      default: false,
      index: true,
    },
    isCompanyOwner: {
      type: Boolean,
      default: false,
      index: true,
    },
    allowCompanyUserCreation: {
      type: Boolean,
      default: false,
    },
    allowCompanyDepartmentCreation: {
      type: Boolean,
      default: false,
    },
    reportingManager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    approvalStatus: {
      type: String,
      enum: ['Approved', 'Pending Approval', 'Rejected'],
      default: 'Pending Approval',
      index: true,
    },
    validFrom: {
      type: Date,
      default: null,
    },
    validUntil: {
      type: Date,
      default: null,
      index: true,
    },
    resetPasswordOtp: {
      type: String,
      default: null,
      select: false,
    },
    resetPasswordOtpExpire: {
      type: Date,
      default: null,
      select: false,
    },
    isResetOtpVerified: {
      type: Boolean,
      default: false,
      select: false,
    },
    resetPasswordToken: {
      type: String,
      default: null,
      select: false,
      index: true,
    },
    resetPasswordExpire: {
      type: Date,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

// Keep department and departmentIds synchronized
userSchema.pre('save', function (next) {
  if (Array.isArray(this.departmentIds) && this.departmentIds.length > 0) {
    const deptStr = this.department ? this.department.toString() : null;
    const exists = this.departmentIds.some(d => (d?._id ? d._id.toString() : d.toString()) === deptStr);
    if (!this.department || !exists) {
      this.department = this.departmentIds[0];
    }
  } else if (this.department && (!this.departmentIds || this.departmentIds.length === 0)) {
    this.departmentIds = [this.department];
  } else if (Array.isArray(this.departmentIds) && this.departmentIds.length === 0) {
    this.department = null;
  }
  next();
});

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password helper
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Generate and hash secure random reset token (valid 30 minutes)
userSchema.methods.getResetPasswordToken = function () {
  const crypto = require('crypto');
  const resetToken = crypto.randomBytes(32).toString('hex');

  this.resetPasswordToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  this.resetPasswordExpire = Date.now() + 30 * 60 * 1000; // 30 minutes

  return resetToken;
};

// Generate and hash 6-digit numeric OTP for password reset (valid 10 minutes)
userSchema.methods.generateResetPasswordOtp = function () {
  const crypto = require('crypto');
  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  this.resetPasswordOtp = crypto
    .createHash('sha256')
    .update(otp)
    .digest('hex');

  this.resetPasswordOtpExpire = Date.now() + 10 * 60 * 1000; // 10 mins
  this.isResetOtpVerified = false;

  return otp;
};

const { createTenantModel } = require('../config/tenantManager');

module.exports = createTenantModel('User', userSchema);