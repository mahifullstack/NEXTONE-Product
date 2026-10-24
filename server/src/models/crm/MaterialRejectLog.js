const mongoose = require('mongoose');

const materialRejectLogSchema = new mongoose.Schema(
  {
    reject_id: {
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
    stage: {
      type: String,
      required: [true, 'Stage of rejection is required'],
      trim: true,
    },
    rejected_by_type: {
      type: String,
      enum: ['Customer', 'Sales Manager', 'Production Manager'],
      required: true,
      index: true,
    },
    rejected_by_user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    rejected_by_name: {
      type: String,
      required: true,
      trim: true,
    },
    reason: {
      type: String,
      required: [true, 'Rejection reason is required'],
      trim: true,
    },
    approval_status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected'],
      default: 'Pending',
      index: true,
    },
    approved_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approved_by_role: {
      type: String,
      default: '',
    },
    approved_at: {
      type: Date,
      default: null,
    },
    approval_remarks: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

materialRejectLogSchema.pre('save', function (next) {
  if (!this.reject_id) {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(1000 + Math.random() * 9000);
    this.reject_id = `REJ-${timestamp}-${random}`;
  }
  next();
});

module.exports = mongoose.model('MaterialRejectLog', materialRejectLogSchema);
