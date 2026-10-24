const mongoose = require('mongoose');

const QUOTATION_STATUSES = [
  'DRAFT',
  'PENDING_APPROVAL',
  'APPROVED',
  'SENT',
  'ACCEPTED',
  'REJECTED',
  'EXPIRED',
  'CANCELLED',
  // CRM Backward compatibility aliases
  'Draft',
  'Pending',
  'Pending Approval',
  'Approved',
  'Sent',
  'Accepted',
  'Rejected',
  'Expired',
  'Cancelled',
];

const quotationItemSchema = new mongoose.Schema(
  {
    productOrService: {
      type: String,
      required: [true, 'Product or service name is required'],
      trim: true,
      default: function () {
        return this.product || this.product_name || this.productName || this.name || this.item || 'Powder Coating Service';
      },
    },
    name: {
      type: String,
      trim: true,
    },
    product: {
      type: String,
      trim: true,
    },
    productName: {
      type: String,
      trim: true,
    },
    product_name: {
      type: String,
      trim: true,
    },
    item: {
      type: String,
      trim: true,
    },
    productCode: {
      type: String,
      default: '',
      trim: true,
    },
    customerColourCode: {
      type: String,
      default: '',
      trim: true,
    },
    colourCode: {
      type: String,
      default: '',
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0.0001, 'Quantity must be greater than 0'],
      default: 1,
    },
    uom: {
      type: String,
      required: [true, 'Unit of measurement (UOM) is required'],
      default: 'PCS',
      uppercase: true,
      trim: true,
    },
    unit: {
      type: String,
      default: 'PCS',
      uppercase: true,
      trim: true,
    },
    rate: {
      type: Number,
      required: [true, 'Rate / unit price is required'],
      min: [0, 'Rate cannot be negative'],
      default: 0,
    },
    unit_price: {
      type: Number,
      default: 0,
      min: 0,
    },
    discount: {
      type: Number,
      default: 0,
      min: [0, 'Discount cannot be negative'],
    },
    taxPercent: {
      type: Number,
      default: 18,
      min: [0, 'Tax percent cannot be negative'],
    },
    tax: {
      type: Number,
      default: 18,
      min: 0,
    },
    tax_percentage: {
      type: Number,
      default: 18,
      min: 0,
    },
    gst_rate: {
      type: Number,
      default: 18,
      min: 0,
    },
    amount: {
      type: Number,
      required: [true, 'Calculated amount is required'],
      min: [0, 'Item amount cannot be negative'],
      default: 0,
    },

    // Dimensions for UNIT (in FT and IN)
    lengthFt: { type: Number, default: 0, min: 0 },
    lengthIn: { type: Number, default: 0, min: 0 },
    widthFt: { type: Number, default: 0, min: 0 },
    widthIn: { type: Number, default: 0, min: 0 },
    heightFt: { type: Number, default: 0, min: 0 },
    heightIn: { type: Number, default: 0, min: 0 },

    // Auto-converted dimensions into MM (1 FT = 304.8 MM, 1 IN = 25.4 MM)
    lengthMm: { type: Number, default: 0, min: 0 },
    widthMm: { type: Number, default: 0, min: 0 },
    heightMm: { type: Number, default: 0, min: 0 },

    sizeMm: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    _id: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

const quotationContactPersonSchema = new mongoose.Schema(
  {
    name: { type: String, default: '', trim: true },
    mobile: { type: String, default: '', trim: true },
    email: { type: String, default: '', trim: true },
    designation: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const quotationSchema = new mongoose.Schema(
  {
    quotationNo: {
      type: String,
      required: [true, 'Quotation number is required'],
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    quotationDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    validUntil: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      required: [true, 'Quotation validity expiry date (validUntil) is required'],
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer ID is required'],
      index: true,
    },
    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LeadCustomer',
      default: null,
      index: true,
    },

    // Snapshot fields preserved for historical integrity
    customerCode: {
      type: String,
      default: '',
      trim: true,
      uppercase: true,
      index: true,
    },
    customerName: {
      type: String,
      default: '',
      trim: true,
    },
    companyName: {
      type: String,
      default: '',
      trim: true,
    },
    contactPerson: {
      type: quotationContactPersonSchema,
      default: () => ({}),
    },

    // Line items
    items: {
      type: [quotationItemSchema],
      validate: {
        validator: function (v) {
          return Array.isArray(v) && v.length > 0;
        },
        message: 'A quotation must contain at least one item',
      },
    },

    // Server-calculated financial totals
    subtotal: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    discountTotal: {
      type: Number,
      default: 0,
      min: 0,
    },
    taxableAmount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    taxTotal: {
      type: Number,
      default: 0,
      min: 0,
    },
    grandTotal: {
      type: Number,
      required: [true, 'Grand total is required'],
      min: 0,
    },

    // Commercial Terms & Conditions
    paymentTerms: {
      type: String,
      default: '50% advance',
      trim: true,
    },
    deliveryTerms: {
      type: String,
      default: 'As discussed',
      trim: true,
    },
    termsAndConditions: {
      type: String,
      default: '1. Quotation valid until specified validity date.\n2. Taxes extra as applicable.\n3. Delivery within agreed working days.',
      trim: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },

    // Status Workflow
    status: {
      type: String,
      enum: QUOTATION_STATUSES,
      default: 'DRAFT',
      index: true,
    },

    // Audit and workflow transition timestamps & actors
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    submittedAt: {
      type: Date,
      default: null,
    },

    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approvedAt: {
      type: Date,
      default: null,
    },

    rejectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    rejectedAt: {
      type: Date,
      default: null,
    },
    rejectionReason: {
      type: String,
      default: '',
      trim: true,
    },

    sentBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    sentAt: {
      type: Date,
      default: null,
    },

    acceptedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    acceptedAt: {
      type: Date,
      default: null,
    },

    // Revision Management
    revisionNumber: {
      type: Number,
      default: 0,
      min: 0,
    },
    parentQuotationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quotation',
      default: null,
      index: true,
    },

    // Prepared for future Sales Order conversion
    convertedToOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
      index: true,
    },
    linked_sample_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SampleRequest',
      default: null,
      index: true,
    },
    convertedAt: {
      type: Date,
      default: null,
    },

    // Soft deletion
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    // Stored fields for legacy indexes & CRM backward compatibility
    quotation_no: {
      type: String,
      default: '',
    },
    version: {
      type: Number,
      default: 1,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Pre-save hook to ensure legacy fields match current model fields
quotationSchema.pre('save', function (next) {
  if (this.quotationNo) {
    this.quotation_no = this.quotationNo;
  }
  this.version = (this.revisionNumber || 0) + 1;
  next();
});

// Indexes for high performance
quotationSchema.index({ customerId: 1, status: 1 });
quotationSchema.index({ quotationNo: 1, isDeleted: 1 });
quotationSchema.index({ quotationDate: -1 });
quotationSchema.index({ validUntil: 1, status: 1 });

// Backward compatibility virtuals for existing CRM code
quotationSchema.virtual('quoteNumber').get(function () {
  return this.quotationNo;
}).set(function (val) {
  this.quotationNo = val;
});

quotationSchema.virtual('total_amount').get(function () {
  return this.grandTotal;
}).set(function (val) {
  this.grandTotal = val;
});

quotationSchema.virtual('customer_id').get(function () {
  return this.customerId;
}).set(function (val) {
  this.customerId = val;
});

quotationSchema.virtual('products').get(function () {
  return this.items || [];
}).set(function (val) {
  if (Array.isArray(val)) {
    this.items = val;
  }
});

// Helper to atomically generate the next quotation number (e.g. QT-00001, QT-00002)
quotationSchema.statics.generateNextQuotationNo = async function () {
  const quotations = await this.find(
    { quotationNo: { $regex: /^QT-(\d+)/i } },
    { quotationNo: 1 }
  ).lean();

  let maxNum = 0;
  for (const q of quotations) {
    if (q.quotationNo) {
      const match = q.quotationNo.match(/^QT-(\d+)/i);
      if (match && match[1]) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    }
  }

  const nextNumber = maxNum + 1;
  const padded = String(nextNumber).padStart(5, '0');
  return `QT-${padded}`;
};

// Helper to generate the next revision code for a parent quotation (e.g. QT-00001-R1)
quotationSchema.statics.generateNextRevisionNo = async function (parentQuotationNo) {
  const baseNo = parentQuotationNo.replace(/-R\d+$/i, '');
  const existingRevisions = await this.find(
    { quotationNo: { $regex: new RegExp(`^${baseNo}-R(\\d+)$`, 'i') } },
    { quotationNo: 1 }
  ).lean();

  let maxRev = 0;
  for (const r of existingRevisions) {
    const match = r.quotationNo.match(/-R(\d+)$/i);
    if (match && match[1]) {
      const num = parseInt(match[1], 10);
      if (num > maxRev) maxRev = num;
    }
  }

  const nextRev = maxRev + 1;
  return {
    quotationNo: `${baseNo}-R${nextRev}`,
    revisionNumber: nextRev,
  };
};

const Quotation = mongoose.models.Quotation || mongoose.model('Quotation', quotationSchema);

// Safely drop stale legacy compound index if still present in collection
const dropStaleIndexes = async () => {
  try {
    if (mongoose.connection && mongoose.connection.readyState === 1) {
      const col = mongoose.connection.collection('quotations');
      const indexes = await col.indexes();
      const hasStale = indexes.some((idx) => idx.name === 'quotation_no_1_version_1');
      if (hasStale) {
        await col.dropIndex('quotation_no_1_version_1').catch(() => { });
      }
    }
  } catch (e) { }
};

if (mongoose.connection.readyState === 1) {
  dropStaleIndexes();
} else {
  mongoose.connection.once('open', dropStaleIndexes);
}

module.exports = {
  Quotation,
  QUOTATION_STATUSES,
};