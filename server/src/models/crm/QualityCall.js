const mongoose = require('mongoose');

const qualityCallSchema = new mongoose.Schema(
  {
    call_id: {
      type: String,
      unique: true,
      index: true,
    },
    order_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: [true, 'Order ID is required'],
      index: true,
    },
    customer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LeadCustomer',
      required: [true, 'Customer ID is required'],
      index: true,
    },
    call_date: {
      type: Date,
      default: Date.now,
      index: true,
    },
    quality_ok: {
      type: Boolean,
      required: [true, 'Quality OK status (true/false) is required'],
    },
    quantity_ok: {
      type: Boolean,
      required: [true, 'Quantity OK status (true/false) is required'],
    },
    feedback_remarks: {
      type: String,
      default: '',
      trim: true,
    },
    result: {
      type: String,
      enum: ['Happy Call', 'Rejected'],
      required: true,
      index: true,
    },
    linked_complaint_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      default: null,
    },
    logged_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

qualityCallSchema.pre('save', function (next) {
  if (!this.call_id) {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(1000 + Math.random() * 9000);
    this.call_id = `QC-${timestamp}-${random}`;
  }
  // Determine result automatically if not specified
  if (!this.result) {
    this.result = this.quality_ok && this.quantity_ok ? 'Happy Call' : 'Rejected';
  }
  next();
});

module.exports = mongoose.model('QualityCall', qualityCallSchema);
