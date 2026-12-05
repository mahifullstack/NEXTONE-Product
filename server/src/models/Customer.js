const mongoose = require('mongoose');
require('./User');
require('./crm/LeadCustomer');

const contactPersonSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Contact person name is required'],
      trim: true,
    },
    mobile: {
      type: String,
      required: [true, 'Contact person mobile number is required'],
      trim: true,
      match: [/^[0-9+ -]{7,20}$/, 'Please provide a valid contact mobile number'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
      match: [/^(|^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+)$/, 'Please provide a valid email address'],
    },
    designation: {
      type: String,
      trim: true,
      default: '',
    },
    isPrimary: {
      type: Boolean,
      default: false,
    },
  },
  { _id: true }
);

const customerDocumentSchema = new mongoose.Schema(
  {
    originalName: {
      type: String,
      required: true,
      trim: true,
    },
    fileUrl: {
      type: String,
      required: true,
      trim: true,
    },
    fileType: {
      type: String,
      trim: true,
      default: 'document',
    },
    fileSize: {
      type: Number,
      default: 0,
    },
    publicId: {
      type: String,
      trim: true,
      default: '',
    },
    documentType: {
      type: String,
      enum: [
        'GST Certificate',
        'PAN Card',
        'MSME Certificate',
        'Company Profile',
        'Technical Spec',
        'QC Agreement',
        'NDA',
        'PO / Contract',
        'Other',
      ],
      default: 'Other',
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { _id: true }
);

const addressSchema = new mongoose.Schema(
  {
    addressLine1: {
      type: String,
      trim: true,
      default: '',
    },
    addressLine2: {
      type: String,
      trim: true,
      default: '',
    },
    city: {
      type: String,
      trim: true,
      required: [true, 'City is required'],
    },
    state: {
      type: String,
      trim: true,
      default: '',
    },
    pincode: {
      type: String,
      trim: true,
      default: '',
    },
    country: {
      type: String,
      trim: true,
      default: 'India',
    },
  },
  { _id: false }
);

const deliveryAddressSchema = new mongoose.Schema(
  {
    addressLine1: {
      type: String,
      trim: true,
      default: '',
    },
    addressLine2: {
      type: String,
      trim: true,
      default: '',
    },
    city: {
      type: String,
      trim: true,
      default: '',
    },
    state: {
      type: String,
      trim: true,
      default: '',
    },
    pincode: {
      type: String,
      trim: true,
      default: '',
    },
    country: {
      type: String,
      trim: true,
      default: 'India',
    },
    sameAsBilling: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const gstDetailsSchema = new mongoose.Schema(
  {
    gstNumber: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    panNumber: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    legalName: {
      type: String,
      trim: true,
      default: '',
    },
    tradeName: {
      type: String,
      trim: true,
      default: '',
    },
    gstStatus: {
      type: String,
      enum: ['Active', 'Cancelled', 'Suspended', 'Unregistered', 'Other'],
      default: 'Active',
    },
    registeredState: {
      type: String,
      trim: true,
      default: '',
    },
    stateCode: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const customerSchema = new mongoose.Schema(
  {
    customerCode: {
      type: String,
      required: [true, 'Customer code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    niltoneCode: {
      type: String,
      uppercase: true,
      trim: true,
      index: true,
      default: '',
    },
    customerColourCode: {
      type: String,
      trim: true,
      default: '',
    },
    niltoneColourCode: {
      type: String,
      trim: true,
      default: '',
    },
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
      index: true,
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      index: true,
    },
    contactPersons: {
      type: [contactPersonSchema],
      default: [],
    },
    gstDetails: {
      type: gstDetailsSchema,
      default: () => ({}),
    },
    billingAddress: {
      type: addressSchema,
      required: [true, 'Billing address is required'],
    },
    deliveryAddress: {
      type: deliveryAddressSchema,
      default: () => ({ country: 'India', sameAsBilling: false }),
    },
    category: {
      type: String,
      enum: [
        'Retail',
        'Wholesale',
        'Corporate',
        'Government',
        'Dealer',
        'Distributor',
        'OEM',
        'Other',
      ],
      default: 'Corporate',
      index: true,
    },
    categoryCode: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    customerRequirements: {
      type: String,
      trim: true,
      default: '',
    },
    specialInstructions: {
      type: String,
      trim: true,
      default: '',
    },
    technicalRequirements: {
      type: String,
      trim: true,
      default: '',
    },
    qcRequirements: {
      type: String,
      trim: true,
      default: '',
    },
    documents: {
      type: [customerDocumentSchema],
      default: [],
    },
    paymentTerms: {
      type: String,
      trim: true,
      default: 'Net 30',
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive'],
      default: 'Active',
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LeadCustomer',
      default: null,
      index: true,
    },
    originatingLeadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LeadCustomer',
      default: null,
      index: true,
    },
    stage: {
      type: String,
      default: 'Order',
    },
    ordersCount: {
      type: Number,
      default: 0,
    },
    totalOrderAmount: {
      type: Number,
      default: 0,
    },
    statusHistory: {
      type: Array,
      default: [],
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
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for high performance search & unique validation
customerSchema.index({ companyName: 1, 'contactPersons.mobile': 1 });
customerSchema.index({ 'gstDetails.gstNumber': 1 }, { sparse: true });
customerSchema.index({ isDeleted: 1, status: 1 });

// Helper to atomically generate the next customerCode in format C-001 (e.g. C-001, C-002, ..., C-010, C-019)
customerSchema.statics.generateNextCustomerCode = async function () {
  const customers = await this.find(
    { customerCode: { $regex: /^(?:C|CUST)-(\d+)$/i } },
    { customerCode: 1 }
  ).lean();

  let maxNumber = 0;
  for (const c of customers) {
    if (c.customerCode) {
      const match = c.customerCode.match(/^(?:C|CUST)-(\d+)$/i);
      if (match && match[1]) {
        const num = parseInt(match[1], 10);
        if (num > maxNumber) {
          maxNumber = num;
        }
      }
    }
  }

  const nextNumber = maxNumber + 1;
  const padded = String(nextNumber).padStart(3, '0');
  return `C-${padded}`;
};

// Helper to derive linked nextonCode from customerCode (e.g. C-001 -> NEXTON1, C-005 -> NEXTON5)
customerSchema.statics.deriveNextonCode = function (customerCode) {
  if (!customerCode) return 'NEXTON1';
  const match = customerCode.match(/\d+/);
  const num = match ? parseInt(match[0], 10) : 1;
  return `NEXTON${num}`;
};

// Helper to derive linked niltoneCode from customerCode (e.g. C-001 -> NILTON1, C-005 -> NILTON5, C-019 -> NILTON19)
customerSchema.statics.deriveNiltoneCode = function (customerCode) {
  if (!customerCode) return 'NILTON1';
  const match = customerCode.match(/\d+/);
  const num = match ? parseInt(match[0], 10) : 1;
  return `NILTON${num}`;
};

// Helper to derive linked customerColourCode from customerCode (e.g. C-004 -> NIC.1004)
customerSchema.statics.deriveCustomerColourCode = function (customerCode) {
  if (!customerCode) return 'NIC.1001';
  const match = customerCode.match(/\d+/);
  const num = match ? parseInt(match[0], 10) : 1;
  return `NIC.${1000 + num}`;
};

// Sync isActive and linked niltoneCode before save
customerSchema.pre('save', function (next) {
  if (this.status) {
    this.isActive = this.status === 'Active';
  } else if (this.isActive !== undefined) {
    this.status = this.isActive ? 'Active' : 'Inactive';
  }

  // Link and auto-generate niltoneCode and colour codes from customerCode if not explicitly provided
  if (this.customerCode) {
    const match = this.customerCode.match(/\d+/);
    const num = match ? parseInt(match[0], 10) : 1;
    if (!this.niltoneCode) {
      this.niltoneCode = `NILTON${num}`;
    }
    if (!this.niltoneColourCode) {
      this.niltoneColourCode = this.niltoneCode || `NILTON${num}`;
    }
    if (!this.customerColourCode) {
      this.customerColourCode = `NIC.${1000 + num}`;
    }
  }

  // If delivery address is same as billing, copy billing address fields
  if (this.deliveryAddress && this.deliveryAddress.sameAsBilling && this.billingAddress) {
    this.deliveryAddress.addressLine1 = this.billingAddress.addressLine1;
    this.deliveryAddress.addressLine2 = this.billingAddress.addressLine2;
    this.deliveryAddress.city = this.billingAddress.city;
    this.deliveryAddress.state = this.billingAddress.state;
    this.deliveryAddress.pincode = this.billingAddress.pincode;
    this.deliveryAddress.country = this.billingAddress.country;
  }

  // Ensure leadId and originatingLeadId remain in sync
  if (this.originatingLeadId && !this.leadId) {
    this.leadId = this.originatingLeadId;
  } else if (this.leadId && !this.originatingLeadId) {
    this.originatingLeadId = this.leadId;
  }

  next();
});

module.exports = mongoose.model('Customer', customerSchema);
