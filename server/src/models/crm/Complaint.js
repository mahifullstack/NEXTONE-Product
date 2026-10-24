const mongoose = require('mongoose');

const COMPLAINT_STATUSES = ['Open', 'In Progress', 'Resolution in Progress', 'Resolved', 'Closed', 'Follow-up'];
const RESOLUTION_TYPES = ['Feedback-Satisfied', 'Ticket-Raised', 'Pending', 'Resolved'];

const complaintSchema = new mongoose.Schema(
  {
    complaint_id: {
      type: String,
      unique: true,
      index: true,
    },
    order_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: false,
      default: null,
      index: true,
    },
    customer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LeadCustomer',
      required: [true, 'Customer ID is required'],
      index: true,
    },
    issue: {
      type: String,
      required: [true, 'Complaint issue title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Urgent'],
      default: 'Medium',
      index: true,
    },
    assigned_to: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    raised_date: {
      type: Date,
      default: Date.now,
      index: true,
    },
    expected_resolution_date: {
      type: Date,
      index: true,
    },
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      default: 'Open',
      index: true,
    },
    resolution_type: {
      type: String,
      enum: RESOLUTION_TYPES,
      default: 'Ticket-Raised',
      index: true,
    },
    resolution_notes: {
      type: String,
      default: '',
    },
    resolved_date: {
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

complaintSchema.pre('save', function (next) {
  if (!this.complaint_id) {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(1000 + Math.random() * 9000);
    this.complaint_id = `CMP-${timestamp}-${random}`;
  }
  next();
});

module.exports = {
  Complaint: mongoose.model('Complaint', complaintSchema),
  COMPLAINT_STATUSES,
  RESOLUTION_TYPES,
};
