const mongoose = require('mongoose');
require('../Customer');

const MAIN_PIPELINE_STAGES = [
  'New Lead',
  'Qualified',
  'Interested',
  'Need Sample',
  'Need Quotation',
  'Further Follow-up',
  'Quotation',
  'Joint Lead',
  'Order / Place Order',
  'Payment',
  'Customer Service',
  'Converted',
  // Compatibility aliases
  'Sample',
  'Order',
  'Order Confirmed',
  'Production/Dispatch',
  'Payment Collection',
];

const TERMINAL_STATUSES = [
  'Not Qualified',
  'Not Interested',
  'Quotation Rejected / Lost',
];

const contactPersonSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    designation: { type: String, default: '', trim: true },
    mobile: { type: String, trim: true },
    email: { type: String, lowercase: true, trim: true },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    stage: { type: String, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    timestamp: { type: Date, default: Date.now },
    remark: { type: String, required: true },
    followUpId: { type: mongoose.Schema.Types.ObjectId, ref: 'FollowUp' },
  },
  { _id: false }
);

const LEAD_PRIORITIES = ['Hot', 'Warm', 'Cold', 'High', 'Medium', 'Low'];

const attachmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    fileType: { type: String, default: '', trim: true },
    fileSize: { type: Number, default: 0 },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const leadCustomerSchema = new mongoose.Schema(
  {
    customerId: {
      type: String,
      unique: true,
      index: true,
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      index: true,
    },
    priority: {
      type: String,
      enum: LEAD_PRIORITIES,
      default: 'Medium',
      index: true,
    },
    expectedClosingDate: {
      type: Date,
      default: null,
      index: true,
    },
    contactPersons: [contactPersonSchema],
    mobile: {
      type: String,
      required: [true, 'Primary mobile number is required'],
      trim: true,
      index: true,
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      index: true,
    },
    country: {
      type: String,
      default: 'India',
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    area: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Area',
      index: true,
    },
    areaName: {
      type: String,
      trim: true,
    },
    productRequirement: {
      type: String,
      required: [true, 'Product requirement is required'],
      trim: true,
    },
    source: {
      type: String,
      enum: [
        'Manual Entry',
        'Manual',
        'Website',
        'Referral',
        'Cold Call',
        'Exhibition',
        'Trade Expo',
        'IndiaMART',
        'LinkedIn',
        'WhatsApp',
        'Direct Visit',
        'Other',
      ],
      default: 'Manual Entry',
      index: true,
    },
    sourceDetails: {
      type: String,
      default: '',
      trim: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner (sales executive / manager) is required'],
      index: true,
    },
    jointOwner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    jointRemarks: {
      type: String,
      default: '',
      trim: true,
    },
    assignedManager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    directToExecutive: {
      type: Boolean,
      default: false,
    },
    latitude: {
      type: Number,
      default: 0,
    },
    longitude: {
      type: Number,
      default: 0,
    },
    stage: {
      type: String,
      enum: [...MAIN_PIPELINE_STAGES, ...TERMINAL_STATUSES],
      default: 'New Lead',
      index: true,
    },
    isTerminalStatus: {
      type: Boolean,
      default: false,
      index: true,
    },
    status: {
      type: String,
      enum: ['Active', 'Won', 'Lost', 'Inactive'],
      default: 'Active',
      index: true,
    },
    statusHistory: [statusHistorySchema],
    ordersCount: {
      type: Number,
      default: 0,
    },
    totalOrderAmount: {
      type: Number,
      default: 0,
    },
    createdDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    // Conversion traceability references
    convertedCustomerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
      index: true,
    },
    isConverted: {
      type: Boolean,
      default: false,
      index: true,
    },
    convertedQuotationIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Quotation',
      },
    ],
    convertedSalesOrderIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SalesOrder',
      },
    ],
    attachments: [attachmentSchema],
  },
  {
    timestamps: true,
  }
);

// Pre-save hook to generate customerId if not provided and flag terminal/converted status
leadCustomerSchema.pre('save', function (next) {
  if (!this.customerId) {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(1000 + Math.random() * 9000);
    this.customerId = `CUST-${timestamp}-${random}`;
  }

  if (this.convertedCustomerId || this.stage === 'Converted') {
    this.isConverted = true;
    this.status = 'Won';
  }

  this.isTerminalStatus = TERMINAL_STATUSES.includes(this.stage);
  if (this.isTerminalStatus) {
    this.status = 'Lost';
  } else if (
    this.stage === 'Converted' ||
    this.convertedCustomerId ||
    this.isConverted ||
    this.stage === 'Customer Service' ||
    this.stage === 'Order / Place Order' ||
    this.stage === 'Order Confirmed' ||
    this.ordersCount > 0
  ) {
    this.status = 'Won';
  }

  next();
});

module.exports = {
  LeadCustomer: mongoose.model('LeadCustomer', leadCustomerSchema),
  MAIN_PIPELINE_STAGES,
  TERMINAL_STATUSES,
  LEAD_PRIORITIES,
};
