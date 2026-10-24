const mongoose = require('mongoose');

const customerHistorySchema = new mongoose.Schema(
  {
    customer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LeadCustomer',
      required: true,
      index: true,
    },
    customerId: {
      type: String,
      index: true,
    },
    order_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
      index: true,
    },
    action_type: {
      type: String,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    entity_type: {
      type: String,
      enum: [
        'Lead',
        'Customer',
        'Assignment',
        'FollowUp',
        'Quotation',
        'Sample',
        'Order',
        'SalesOrder',
        'Invoice',
        'Payment',
        'QualityCall',
        'Complaint',
        'Ticket',
        'MaterialReject',
        'Other',
      ],
      required: true,
      index: true,
    },
    entity_id: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    latitude: {
      type: Number,
      default: null,
    },
    longitude: {
      type: Number,
      default: null,
    },
    performed_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    performed_by_name: {
      type: String,
      default: '',
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for fast querying by customer and by user
customerHistorySchema.index({ customer_id: 1, timestamp: -1 });
customerHistorySchema.index({ performed_by: 1, timestamp: -1 });

customerHistorySchema.pre('save', function (next) {
  if (!this.customerId && this.customer_id) {
    this.customerId = this.customer_id.toString();
  }
  next();
});

module.exports = mongoose.model('CustomerHistory', customerHistorySchema);
