const mongoose = require('mongoose');

const INVOICE_STATUSES = [
  'Pending',
  'Partially Paid',
  'Paid',
  'Overdue',
  'Cancelled',
];

const transactionSchema = new mongoose.Schema(
  {
    transaction_id: {
      type: String,
      required: true,
    },
    amount: {
      type: Number,
      required: [true, 'Payment amount is required'],
      min: 1,
    },
    payment_date: {
      type: Date,
      default: Date.now,
    },
    payment_mode: {
      type: String,
      enum: ['Bank Transfer', 'NEFT/RTGS', 'Cheque', 'Cash', 'UPI', 'Credit Card', 'Other'],
      default: 'Bank Transfer',
    },
    reference_no: {
      type: String,
      default: '',
      trim: true,
    },
    note: {
      type: String,
      default: '',
      trim: true,
    },
    received_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { _id: true, timestamps: true }
);

const invoiceSchema = new mongoose.Schema(
  {
    invoice_no: {
      type: String,
      unique: true,
      index: true,
    },
    invoiceNumber: {
      type: String,
      index: true,
    },
    invoice_date: {
      type: Date,
      default: Date.now,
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
    total_amount: {
      type: Number,
      required: true,
      min: 0,
    },
    paid_amount: {
      type: Number,
      default: 0,
      min: 0,
    },
    pending_amount: {
      type: Number,
      required: true,
      min: 0,
    },
    due_date: {
      type: Date,
      required: [true, 'Due date is required'],
      index: true,
    },
    payment_terms: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: INVOICE_STATUSES,
      default: 'Pending',
      index: true,
    },
    transactions: [transactionSchema],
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

invoiceSchema.pre('save', function (next) {
  if (!this.invoice_no) {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(1000 + Math.random() * 9000);
    this.invoice_no = `INV-${timestamp}-${random}`;
  }
  if (!this.invoiceNumber && this.invoice_no) {
    this.invoiceNumber = this.invoice_no;
  }

  // Update status based on paid vs pending
  if (this.paid_amount >= this.total_amount) {
    this.status = 'Paid';
    this.pending_amount = 0;
  } else if (this.paid_amount > 0) {
    this.status = 'Partially Paid';
    this.pending_amount = this.total_amount - this.paid_amount;
  } else {
    if (this.due_date && new Date(this.due_date) < new Date()) {
      this.status = 'Overdue';
    } else {
      this.status = 'Pending';
    }
    this.pending_amount = this.total_amount;
  }

  next();
});

module.exports = {
  Invoice: mongoose.model('Invoice', invoiceSchema),
  INVOICE_STATUSES,
};
