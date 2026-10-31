const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const companySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      index: true,
    },
    companyCode: {
      type: String,
      uppercase: true,
      trim: true,
      sparse: true,
      index: true,
    },
    email: {
      type: String,
      required: [true, 'Company email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid company email'],
      index: true,
    },
    mobile: {
      type: String,
      required: [true, 'Mobile number is required'],
      unique: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters long'],
      select: false,
    },
    addressLine1: { type: String, trim: true, default: '' },
    addressLine2: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, default: 'India' },
    postalCode: { type: String, trim: true, default: '' },
    startDate: {
      type: Date,
      required: [true, 'Subscription start date is required'],
      index: true,
    },
    endDate: {
      type: Date,
      required: [true, 'Subscription end date is required'],
      index: true,
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'expired'],
      default: 'active',
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    // MongoDB Database/Connection Identifier & credentials
    mongoDbIdentifier: { type: String, trim: true, default: '' },
    mongoDbHost: { type: String, trim: true, default: '' },
    mongoDbPort: { type: Number, default: 27017 },
    mongoDbUser: { type: String, trim: true, default: '' },
    mongoDbPassword: { type: String, default: '', select: false },
    mongoDbUri: { type: String, trim: true, default: '' },

    // Cloudinary Storage credentials
    cloudinaryCloudName: { type: String, trim: true, default: '' },
    cloudinaryApiKey: { type: String, trim: true, default: '' },
    cloudinaryApiSecret: { type: String, default: '', select: false },

    // Cloudflare & Custom Domain / Link Mapping
    customDomain: { type: String, trim: true, default: '' },
    companyLink: { type: String, trim: true, default: '' },
    cloudflareDnsRecordId: { type: String, trim: true, default: '' },

    // Subscription Expiration Reminder Tracking (30, 15, 7, 1 days before expiry)
    subscriptionRemindersSent: {
      d30: { type: Boolean, default: false },
      d15: { type: Boolean, default: false },
      d7: { type: Boolean, default: false },
      d1: { type: Boolean, default: false },
    },

    // User visibility control for tenant
    hideUsers: {
      type: Boolean,
      default: false,
    },

    // User creation permission: if true, company admin can create users; if false, only Super Admin can create users
    allowCompanyUserCreation: {
      type: Boolean,
      default: false,
    },

    // Department creation permission: if true, company admin can create departments; if false, only Super Admin can create departments
    allowCompanyDepartmentCreation: {
      type: Boolean,
      default: false,
    },

    // Allowed User Limit (Capacity for non-root company users)
    userLimit: {
      type: Number,
      default: 5,
      min: [1, 'User limit must be at least 1'],
    },

    // User Subscription Validity Dates (Separated from company validity)
    userSubscriptionStartDate: {
      type: Date,
      default: null,
    },
    userSubscriptionEndDate: {
      type: Date,
      default: null,
    },

    adminUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    renewalHistory: [
      {
        renewedAt: { type: Date, default: Date.now },
        renewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        type: { type: String, enum: ['company_validity', 'user_limit', 'user_subscription'], default: 'user_limit' },
        previousLimit: { type: Number },
        newLimit: { type: Number },
        additionalSlots: { type: Number },
        previousEndDate: { type: Date },
        newEndDate: { type: Date },
        previousUserSubscriptionEndDate: { type: Date },
        newUserSubscriptionEndDate: { type: Date },
        notes: { type: String, default: '' },
        requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'RenewalRequest' },
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Auto-generate companyCode if not provided
companySchema.pre('save', async function (next) {
  if (!this.companyCode && this.name) {
    const cleanPrefix = this.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase() || 'CMP';
    const rand = Math.floor(1000 + Math.random() * 9000);
    this.companyCode = `${cleanPrefix}-${rand}`;
  }

  if (this.isModified('password')) {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
  }
  next();
});

// Compare password helper
companySchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

/**
 * Check if company validity dates are currently active (inclusive).
 * Start date starts at 00:00:00.000 of startDate.
 * End date expires at 23:59:59.999 of endDate.
 */
companySchema.methods.checkValidity = function () {
  const now = new Date();
  
  const start = new Date(this.startDate);
  start.setHours(0, 0, 0, 0);

  const end = new Date(this.endDate);
  end.setHours(23, 59, 59, 999);

  if (now < start) {
    return {
      isValid: false,
      reason: 'not_started',
      message: `Company subscription has not started yet. Valid from ${start.toLocaleDateString()}`,
    };
  }

  if (now > end) {
    return {
      isValid: false,
      reason: 'expired',
      message: `Company subscription expired on ${end.toLocaleDateString()}. Please contact administrator to renew.`,
    };
  }

  if (!this.isActive || this.status === 'inactive') {
    return {
      isValid: false,
      reason: 'inactive',
      message: 'Company account is deactivated. Please contact administrator.',
    };
  }

  return { isValid: true };
};

const { registerSchema } = require('../config/tenantManager');
registerSchema('Company', companySchema);

module.exports = mongoose.model('Company', companySchema);

