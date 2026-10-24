const mongoose = require('mongoose');

const TICKET_STATUSES = ['Open', 'In Progress', 'Resolution in Progress', 'Escalated', 'Resolved', 'Closed', 'Follow-up'];

const logEntrySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    user_name: {
      type: String,
      default: '',
    },
    note: {
      type: String,
      required: [true, 'Log note is required'],
      trim: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const subTaskSchema = new mongoose.Schema(
  {
    sub_task_id: {
      type: String,
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Subtask title is required'],
      trim: true,
    },
    assigned_to: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Completed'],
      default: 'Pending',
    },
    created_at: {
      type: Date,
      default: Date.now,
    },
    completed_at: {
      type: Date,
      default: null,
    },
  },
  { _id: true }
);

const ticketSchema = new mongoose.Schema(
  {
    ticket_id: {
      type: String,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      default: 'Customer Service Request',
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Urgent'],
      default: 'Medium',
      index: true,
    },
    complaint_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: false,
      default: null,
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
      required: false,
      default: null,
      index: true,
    },
    assigned_to: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
      default: null,
    },
    assigned_users: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    raised_on: {
      type: Date,
      default: Date.now,
      index: true,
    },
    expected_resolution_date: {
      type: Date,
      default: null,
    },
    multiple_log_entries: [logEntrySchema],
    sub_tasks: [subTaskSchema],
    status: {
      type: String,
      enum: TICKET_STATUSES,
      default: 'Open',
      index: true,
    },
    closure_type: {
      type: String,
      enum: ['Feedback-based: Satisfied', 'Escalated', 'Unresolved', 'Pending', 'Resolved', 'Closed'],
      default: 'Pending',
    },
    customer_satisfied: {
      type: Boolean,
      default: null,
    },
    feedback_remarks: {
      type: String,
      default: '',
    },
    resolution_notes: {
      type: String,
      default: '',
    },
    closed_at: {
      type: Date,
      default: null,
    },
    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

ticketSchema.pre('save', function (next) {
  if (!this.ticket_id) {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(1000 + Math.random() * 9000);
    this.ticket_id = `TCK-${timestamp}-${random}`;
  }
  next();
});

module.exports = {
  Ticket: mongoose.model('Ticket', ticketSchema),
  TICKET_STATUSES,
};
