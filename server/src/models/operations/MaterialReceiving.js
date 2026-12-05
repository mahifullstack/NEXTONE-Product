const mongoose = require('mongoose');

const rejectionRecordSchema = new mongoose.Schema(
  {
    reason: {
      type: String,
      required: [true, 'Rejection reason is required'],
      trim: true,
    },
    qty: {
      type: Number,
      required: [true, 'Rejection quantity is required'],
      min: [1, 'Rejection quantity must be at least 1'],
    },
    actionTaken: {
      type: String,
      enum: ['RETURN', 'REWORK', 'HOLD'],
      required: [true, 'Action taken is required (RETURN, REWORK, or HOLD)'],
    },
    remarks: {
      type: String,
      default: '',
      trim: true,
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    recordedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const receivingItemSchema = new mongoose.Schema(
  {
    itemName: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
    },
    itemCode: {
      type: String,
      default: '',
      trim: true,
      uppercase: true,
    },
    itemPhoto: {
      type: String,
      default: '',
      trim: true,
    },
    itemDescription: {
      type: String,
      default: '',
      trim: true,
    },
    priceMasterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ItemPriceMaster',
      default: null,
    },
    customerColourCode: {
      type: String,
      default: '',
      trim: true,
    },
    niltoneColourCode: {
      type: String,
      default: '',
      trim: true,
      uppercase: true,
    },
    sizeHeight: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    uom: {
      type: String,
      default: 'PCS',
      uppercase: true,
      trim: true,
    },
    sizeMm: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    lengthFt: { type: Number, default: null },
    lengthIn: { type: Number, default: null },
    widthFt: { type: Number, default: null },
    widthIn: { type: Number, default: null },
    heightFt: { type: Number, default: null },
    heightIn: { type: Number, default: null },
    lengthMm: { type: Number, default: null },
    widthMm: { type: Number, default: null },
    heightMm: { type: Number, default: null },
    thickness: {
      type: Number,
      default: null,
      min: [0, 'Thickness must be at least 0 mm'],
      max: [5, 'Thickness cannot exceed 5 mm'],
    },
    price: {
      type: Number,
      default: null,
      min: [0, 'Price cannot be negative'],
    },
    rate: {
      type: Number,
      default: null,
      min: [0, 'Rate cannot be negative'],
    },

    challanQty: {
      type: Number,
      required: [true, 'Challan declared quantity is required'],
      min: [1, 'Challan quantity must be at least 1'],
    },
    receivedQty: {
      type: Number,
      default: null,
    },
    acceptedQty: {
      type: Number,
      default: 0,
      min: 0,
    },
    rejectedQty: {
      type: Number,
      default: 0,
      min: 0,
    },

    colourRequirement: {
      type: String,
      default: '',
      trim: true,
    },
    weight: {
      type: Number,
      default: null,
    },
    productionQcParameters: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    technicalParameters: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    specialInstructions: {
      type: String,
      default: '',
      trim: true,
    },
    priority: {
      type: String,
      enum: ['LOW', 'NORMAL', 'MEDIUM', 'HIGH', 'URGENT'],
      default: 'LOW',
    },
    materialCategory: {
      type: String,
      enum: ['WITH_PRETREATMENT', 'WITHOUT_PRETREATMENT', 'ONLY_PRETREATMENT'],
      default: 'WITH_PRETREATMENT',
    },
    processType: {
      type: String,
      enum: ['WITH_PRETREATMENT', 'WITHOUT_PRETREATMENT', 'ONLY_PRETREATMENT'],
      default: 'WITH_PRETREATMENT',
    },

    rejectionRecords: [rejectionRecordSchema],

    itemStatus: {
      type: String,
      enum: ['PENDING', 'VERIFIED', 'ACCEPTED', 'PARTIALLY_ACCEPTED', 'REJECTED'],
      default: 'PENDING',
    },
  },
  { _id: true }
);

/**
 * Module: Material Receiving & Verification
 * Entry gate for physical goods arrival at the plant.
 * Replaces manual Excel challan tracking with auditable digital entries.
 */
const materialReceivingSchema = new mongoose.Schema(
  {
    receivingNo: {
      type: String,
      required: [true, 'Receiving number is required'],
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    niltoneChallanNo: {
      type: String,
      uppercase: true,
      trim: true,
      index: true,
    },
    niltoneChallanNoTemp: {
      type: String,
      uppercase: true,
      trim: true,
    },
    receivingDatetime: {
      type: Date,
      required: [true, 'Receiving date and time is required'],
      default: Date.now,
      index: true,
    },
    receiverName: {
      type: String,
      required: [true, 'Receiver name is required'],
      trim: true,
    },
    vehicleDetails: {
      type: String,
      default: '',
      trim: true,
    },

    // Challan details from customer (optional, defaults to niltoneChallanNoTemp)
    customerChallanNo: {
      type: String,
      default: '',
      trim: true,
    },
    challanNo: {
      type: String,
      default: '',
      trim: true,
    },
    challanDate: {
      type: Date,
      required: [true, 'Customer Challan Date is required'],
    },
    challanNotes: {
      type: String,
      default: '',
      trim: true,
    },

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

    // Optional link to confirmed Sales Order
    salesOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SalesOrder',
      default: null,
      index: true,
    },

    expectedDeliveryDate: {
      type: Date,
      default: null,
    },
    priority: {
      type: String,
      enum: ['LOW', 'NORMAL', 'MEDIUM', 'HIGH', 'URGENT'],
      default: 'LOW',
      index: true,
    },

    materialCategory: {
      type: String,
      enum: ['WITH_PRETREATMENT', 'WITHOUT_PRETREATMENT', 'ONLY_PRETREATMENT'],
      default: null,
      index: true,
    },

    customerRequirementVerification: {
      type: String,
      default: '',
      trim: true,
    },

    items: [receivingItemSchema],

    materialImages: [
      {
        fileUrl: { type: String, trim: true },
        uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    attachments: [
      {
        fileUrl: { type: String, trim: true },
        fileType: { type: String, trim: true },
        uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],

    orderStatus: {
      type: String,
      default: '',
      trim: true,
    },
    remarks: {
      type: String,
      default: '',
      trim: true,
    },

    status: {
      type: String,
      enum: [
        'DRAFT',
        'PENDING_VERIFICATION',
        'VERIFIED',
        'ACCEPTED',
        'PARTIALLY_ACCEPTED',
        'REJECTED',
        'CANCELLED',
      ],
      default: 'DRAFT',
      index: true,
    },

    // Flips true on finalization when status is ACCEPTED or PARTIALLY_ACCEPTED
    availableForPlanning: {
      type: Boolean,
      default: false,
      index: true,
    },

    finalizedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    finalizedAt: {
      type: Date,
      default: null,
    },

    cancelReason: {
      type: String,
      default: null,
      trim: true,
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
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
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

materialReceivingSchema.pre('save', function (next) {
  if (!this.niltoneChallanNo && this.receivingNo) {
    this.niltoneChallanNo = this.receivingNo;
  }
  next();
});

// Compound indexes per PRD Section 10
materialReceivingSchema.index({ customer: 1, status: 1 });
materialReceivingSchema.index({ status: 1, availableForPlanning: 1 });
materialReceivingSchema.index({ challanNo: 1 });
materialReceivingSchema.index({ niltoneChallanNoTemp: 1 }, { unique: true, sparse: true });
materialReceivingSchema.index(
  { customer: 1, challanNo: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);

/**
 * Atomic helper to generate next temporary Niltone Challan number: TMP-YYYY-NNNN (e.g. TMP-2026-0001)
 * Concurrency-safe atomic counter to prevent race conditions when multiple users save simultaneously.
 */
materialReceivingSchema.statics.generateNextNiltoneChallanNoTemp = async function () {
  const Counter = require('../Counter');
  const currentYear = new Date().getFullYear();
  const counter = await Counter.findOneAndUpdate(
    { _id: `challanTemp-${currentYear}` },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `TMP-${currentYear}-${String(counter.seq).padStart(4, '0')}`;
};

/**
 * Preview/peek next temporary Niltone Challan number without incrementing counter
 */
materialReceivingSchema.statics.peekNextNiltoneChallanNoTemp = async function () {
  const Counter = require('../Counter');
  const currentYear = new Date().getFullYear();
  const counter = await Counter.findOne({ _id: `challanTemp-${currentYear}` });
  const nextSeq = (counter ? counter.seq : 0) + 1;
  return `TMP-${currentYear}-${String(nextSeq).padStart(4, '0')}`;
};

/**
 * Atomic helper to generate next receiving number: MR-YYYY-NNNN (e.g. MR-2026-0001)
 */
materialReceivingSchema.statics.generateNextReceivingNo = async function () {
  const currentYear = new Date().getFullYear();
  const prefix = `MR-${currentYear}-`;

  const lastEntry = await this.findOne({
    receivingNo: new RegExp(`^${prefix}`),
  })
    .sort({ receivingNo: -1 })
    .collation({ locale: 'en', numericOrdering: true });

  let nextSequence = 1;
  if (lastEntry && lastEntry.receivingNo) {
    const parts = lastEntry.receivingNo.split('-');
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastNum)) {
      nextSequence = lastNum + 1;
    }
  }

  return `${prefix}${String(nextSequence).padStart(4, '0')}`;
};

const MaterialReceiving =
  mongoose.models.MaterialReceiving ||
  mongoose.model('MaterialReceiving', materialReceivingSchema);

module.exports = MaterialReceiving;
