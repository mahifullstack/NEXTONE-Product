const mongoose = require('mongoose');

const SAMPLE_STATUSES = [
  'Requested',
  'Dispatched',
  'Delivered',
  'Done',
  'Approved',
  'Rejected',
];

const sampleItemSchema = new mongoose.Schema(
  {
    product: { type: String, required: true, trim: true },
    quantity: { type: Number, default: 1, min: 1 },
    specification: { type: String, default: '', trim: true },
    notes: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const sampleRequestSchema = new mongoose.Schema(
  {
    sample_no: {
      type: String,
      unique: true,
      index: true,
    },
    customer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LeadCustomer',
      required: [true, 'Customer / Lead ID is required'],
      index: true,
    },
    customer_name: {
      type: String,
      default: '',
      trim: true,
    },
    company_name: {
      type: String,
      default: '',
      trim: true,
    },
    contact_person: {
      type: String,
      default: '',
      trim: true,
    },
    mobile: {
      type: String,
      default: '',
      trim: true,
    },
    requested_on: {
      type: Date,
      default: Date.now,
      index: true,
    },
    items: [sampleItemSchema],
    status: {
      type: String,
      enum: SAMPLE_STATUSES,
      default: 'Requested',
      index: true,
    },
    linked_quotation_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quotation',
      default: null, // Nullable per spec: sample and quotation can happen in any order
      index: true,
    },
    dispatch_details: {
      courier_name: { type: String, default: '' },
      tracking_no: { type: String, default: '' },
      dispatched_at: { type: Date, default: null },
    },
    feedback: {
      type: String,
      default: '',
    },
    completed_at: {
      type: Date,
      default: null,
    },
    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

sampleRequestSchema.pre('save', async function (next) {
  if (!this.sample_no) {
    try {
      const SampleModel = this.constructor;
      const count = await SampleModel.countDocuments();
      let nextNum = count + 1;
      let candidate = `SMP-${String(nextNum).padStart(4, '0')}`;

      let existing = await SampleModel.findOne({ sample_no: candidate }).lean();
      while (existing) {
        nextNum++;
        candidate = `SMP-${String(nextNum).padStart(4, '0')}`;
        existing = await SampleModel.findOne({ sample_no: candidate }).lean();
      }
      this.sample_no = candidate;
    } catch (err) {
      const timestamp = Date.now().toString().slice(-6);
      const random = Math.floor(1000 + Math.random() * 9000);
      this.sample_no = `SMP-${timestamp}-${random}`;
    }
  }
  next();
});

module.exports = {
  SampleRequest: mongoose.model('SampleRequest', sampleRequestSchema),
  SAMPLE_STATUSES,
};
