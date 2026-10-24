const mongoose = require('mongoose');

const SALES_ORDER_STATUSES = [
  'DRAFT',
  'PENDING_APPROVAL',
  'CONFIRMED',
  'RELEASED',
  'READY_FOR_RECEIVING',
  'MATERIAL_RECEIVED',
  'IN_PRODUCTION',
  'DISPATCHED',
  'BILLED',
  'CLOSED',
  'CANCELLED',
  // Backward compatibility alias
  'COMPLETED',
];

const SALES_ORDER_PRODUCTION_STATUSES = [
  'NOT_STARTED',
  'PLANNED',
  'IN_PRODUCTION',
  'COMPLETED',
];

const statusHistoryEntrySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    remark: {
      type: String,
      default: null,
      trim: true,
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const amendmentEntrySchema = new mongoose.Schema(
  {
    changedFields: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({}),
    },
    reason: {
      type: String,
      required: [true, 'Amendment reason is required'],
      trim: true,
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    attachments: [
      {
        url: { type: String, trim: true },
        filename: { type: String, trim: true },
        fileType: { type: String, trim: true },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const technicalParamsSchema = new mongoose.Schema(
  {
    totalPowderNeeded: { type: Number, default: null, min: 0 },
    airSpeed: { type: Number, default: null, min: 0 },
    gunSpeed: { type: Number, default: null, min: 0 },
    powderSpeed: { type: Number, default: null, min: 0 },
    conveyorSpeed: { type: Number, default: null, min: 0 },
    temperature: { type: Number, default: null, min: 0 },
    holdTime: { type: Number, default: null, min: 0 },
    totalGuns: { type: Number, default: null, min: 0 },
    gunsHeightMin: { type: Number, default: null, min: 0 },
    gunsHeightMax: { type: Number, default: null, min: 0 },
    gunHeightMin: { type: Number, default: null, min: 0 },
    gunHeightMax: { type: Number, default: null, min: 0 },
  },
  { _id: false }
);

const qcParamsSchema = new mongoose.Schema(
  {
    thickness: { type: Number, default: null, min: 0 },
    mek: { type: String, default: null, trim: true },
    gloss: { type: Number, default: null, min: 0 },
    micron: { type: Number, default: null, min: 0 },
  },
  { _id: false }
);

const salesOrderItemSchema = new mongoose.Schema(
  {
    product: {
      type: String,
      required: [true, 'Product or service name is required'],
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
    },
    unit: {
      type: String,
      required: [true, 'Unit of measurement (UOM) is required'],
      default: 'PCS',
      uppercase: true,
      trim: true,
    },
    uom: {
      type: String,
      default: 'PCS',
      uppercase: true,
      trim: true,
    },
    rate: {
      type: Number,
      required: [true, 'Rate / unit price is required'],
      min: [0, 'Rate cannot be negative'],
    },
    discount: {
      type: Number,
      default: 0,
      min: [0, 'Discount cannot be negative'],
      max: [100, 'Discount percentage cannot exceed 100%'],
    },
    tax: {
      type: Number,
      default: 18,
      min: [0, 'Tax / GST percent cannot be negative'],
    },
    amount: {
      type: Number,
      required: [true, 'Item total amount is required'],
      min: [0, 'Item amount cannot be negative'],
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
    niltoneColourCode: {
      type: String,
      default: '',
      trim: true,
    },
    lengthFt: { type: Number, default: 0, min: 0 },
    lengthIn: { type: Number, default: 0, min: 0 },
    widthFt: { type: Number, default: 0, min: 0 },
    widthIn: { type: Number, default: 0, min: 0 },
    heightFt: { type: Number, default: 0, min: 0 },
    heightIn: { type: Number, default: 0, min: 0 },
    lengthMm: { type: Number, default: 0, min: 0 },
    widthMm: { type: Number, default: 0, min: 0 },
    heightMm: { type: Number, default: 0, min: 0 },
    sizeMm: {
      type: String,
      default: '',
      trim: true,
    },
    sizeHeight: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { _id: true }
);

const salesOrderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: [true, 'Order number is required'],
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    orderDate: {
      type: Date,
      default: Date.now,
      index: true,
    },

    // Customer reference
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer reference is required'],
      index: true,
    },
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

    // Linked Quotation reference (immutable once set per PRD)
    quotation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quotation',
      default: null,
      index: true,
    },
    // Optional originating Lead reference
    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LeadCustomer',
      default: null,
      index: true,
    },
    // Originating CRM Order reference (if handed over from CRM Order)
    crmOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
      index: true,
    },
    crmOrderNumber: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    quotationNumber: {
      type: String,
      default: '',
      trim: true,
      uppercase: true,
      index: true,
    },

    // Job-work primary commitment fields (per Section 4 & 12)
    item: {
      type: String,
      default: 'Powder Coating Service',
      trim: true,
    },
    qty: {
      type: Number,
      default: 1,
      min: [0, 'Quantity cannot be negative'],
    },
    customerColourCode: {
      type: String,
      default: null,
      trim: true,
    },
    niltoneColourCode: {
      type: String,
      default: null,
      trim: true,
    },
    sizeHeight: {
      type: String,
      default: null,
      trim: true,
    },
    uom: {
      type: String,
      default: 'PCS',
      trim: true,
      uppercase: true,
    },
    sizeMM: {
      type: Number,
      default: null,
      min: 0,
    },
    materialCategory: {
      type: String,
      enum: ['WITH_PRETREATMENT', 'WITHOUT_PRETREATMENT', 'ONLY_PRETREATMENT'],
      default: 'WITH_PRETREATMENT',
      index: true,
    },

    // Financial commitment
    rate: {
      type: Number,
      default: 0,
      min: [0, 'Rate cannot be negative'],
    },
    totalOrderValue: {
      type: Number,
      default: 0,
      min: [0, 'Total order value cannot be negative'],
    },

    // Payment terms & Advance handling
    paymentTerms: {
      type: String,
      default: '50% advance',
      trim: true,
    },
    advanceRequired: {
      type: Boolean,
      default: false,
      index: true,
    },
    advancePercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    // Technical & QC Parameters (Optional, decoupled from Sales Management)
    technicalParams: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({}),
    },
    qcParams: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({}),
    },

    // Delivery & Priority
    expectedDeliveryDate: {
      type: Date,
      default: null,
      index: true,
    },
    priority: {
      type: String,
      enum: ['LOW', 'NORMAL', 'MEDIUM', 'HIGH'],
      default: 'NORMAL',
      index: true,
    },
    customerRequirements: {
      type: String,
      default: null,
      trim: true,
    },
    specialInstructions: {
      type: String,
      default: '',
      trim: true,
    },
    isSpecsConfirmed: {
      type: Boolean,
      default: false,
      index: true,
    },

    // File attachments (e.g. PO, technical drawings, colour swatches)
    attachments: [
      {
        url: { type: String, trim: true },
        filename: { type: String, trim: true },
        fileType: { type: String, trim: true },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],

    // Multi-item compatibility array
    items: {
      type: [salesOrderItemSchema],
      default: [],
    },
    subtotal: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalDiscount: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalTax: {
      type: Number,
      default: 0,
      min: 0,
    },
    grandTotal: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Lifecycle Status Workflow (per PRD Section 7 & 12)
    status: {
      type: String,
      enum: SALES_ORDER_STATUSES,
      default: 'DRAFT',
      index: true,
    },

    // Append-only Status History
    statusHistory: {
      type: [statusHistoryEntrySchema],
      default: [],
    },

    // Amendment History (Post-Confirmation change requests)
    amendments: {
      type: [amendmentEntrySchema],
      default: [],
    },

    // Production status linkage
    productionStatus: {
      type: String,
      enum: SALES_ORDER_PRODUCTION_STATUSES,
      default: 'NOT_STARTED',
      index: true,
    },
    plannedDate: {
      type: Date,
      default: null,
    },
    productionNotes: {
      type: String,
      default: '',
      trim: true,
    },

    // Audit attribution
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    confirmedAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    cancellationReason: {
      type: String,
      default: '',
      trim: true,
    },
    // ERP Queue Handover Tracking
    erpJobId: {
      type: String,
      default: null,
      trim: true,
      index: true,
    },
    erpQueueStatus: {
      type: String,
      enum: ['NOT_PUSHED', 'QUEUED', 'FAILED'],
      default: 'NOT_PUSHED',
      index: true,
    },
    erpHandoverAt: {
      type: Date,
      default: null,
    },

    // Soft deletion
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    deletedBy: {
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

// Performance compound indexes
salesOrderSchema.index({ customer: 1, status: 1 });
salesOrderSchema.index({ quotation: 1, isDeleted: 1 });
salesOrderSchema.index({ orderNumber: 1, isDeleted: 1 });
salesOrderSchema.index({ status: 1, createdAt: -1 });
salesOrderSchema.index({ expectedDeliveryDate: 1, status: 1 });
salesOrderSchema.index({ materialCategory: 1, status: 1 });

// Compatibility aliases
salesOrderSchema.virtual('customerId')
  .get(function () {
    return this.customer;
  })
  .set(function (val) {
    this.customer = val;
  });

salesOrderSchema.virtual('quotationId')
  .get(function () {
    return this.quotation;
  })
  .set(function (val) {
    this.quotation = val;
  });

salesOrderSchema.virtual('quotationNo')
  .get(function () {
    return this.quotationNumber;
  })
  .set(function (val) {
    this.quotationNumber = val;
  });

salesOrderSchema.virtual('totalValue')
  .get(function () {
    return this.totalOrderValue;
  })
  .set(function (val) {
    this.totalOrderValue = val;
  });

salesOrderSchema.virtual('salesOrderId').get(function () {
  return this._id;
});

// Pre-save hook: auto-sync primary single item with items array
salesOrderSchema.pre('save', function (next) {
  // Sync grandTotal with totalOrderValue if grandTotal not set
  if (!this.grandTotal && this.totalOrderValue) {
    this.grandTotal = this.totalOrderValue;
  }
  if (!this.totalOrderValue && this.grandTotal) {
    this.totalOrderValue = this.grandTotal;
  }

  // Populate items array from primary item if empty
  if ((!this.items || this.items.length === 0) && this.item) {
    this.items = [
      {
        product: this.item,
        quantity: this.qty || 1,
        rate: this.rate || 0,
        amount: this.totalOrderValue || 0,
        customerColourCode: this.customerColourCode || '',
        niltoneColourCode: this.niltoneColourCode || '',
        colourCode: this.niltoneColourCode || this.customerColourCode || '',
        uom: this.uom || 'PCS',
        unit: this.uom || 'PCS',
        sizeMm: this.sizeMM ? `${this.sizeMM} mm` : '',
        sizeHeight: this.sizeHeight || '',
      },
    ];
  }

  // Sync quotationNumber from quotation reference if populated
  if (this.quotation && typeof this.quotation === 'object' && this.quotation.quotationNumber) {
    this.quotationNumber = this.quotation.quotationNumber;
  }

  next();
});

// Helper to atomically generate sequential order numbers (e.g. SO-00001)
salesOrderSchema.statics.generateNextOrderNumber = async function () {
  const orders = await this.find(
    { orderNumber: { $regex: /^SO-(\d+)/i } },
    { orderNumber: 1 }
  ).lean();

  let maxNum = 0;
  for (const o of orders) {
    if (o.orderNumber) {
      const match = o.orderNumber.match(/^SO-(\d+)/i);
      if (match && match[1]) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    }
  }

  const nextNumber = maxNum + 1;
  const padded = String(nextNumber).padStart(5, '0');
  return `SO-${padded}`;
};

const SalesOrder = mongoose.models.SalesOrder || mongoose.model('SalesOrder', salesOrderSchema);

module.exports = {
  SalesOrder,
  SALES_ORDER_STATUSES,
  SALES_ORDER_PRODUCTION_STATUSES,
};
