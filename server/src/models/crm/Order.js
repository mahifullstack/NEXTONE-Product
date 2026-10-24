const mongoose = require('mongoose');

const ORDER_STATUSES = [
  'Draft',
  'DRAFT',
  'Confirmed',
  'CONFIRMED',
  'In Production',
  'IN_PRODUCTION',
  'Dispatched',
  'DISPATCHED',
  'Delivered',
  'DELIVERED',
  'Completed',
  'COMPLETED',
  'Cancelled',
  'CANCELLED',
];

const PRODUCTION_STATUSES = [
  'Pending',
  'In Production',
  'Quality Check',
  'Ready for Dispatch',
  'Dispatched',
];

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: String,
      required: [true, 'Path `product` is required.'],
      trim: true,
      default: function () {
        return (
          this.productOrService ||
          this.productName ||
          this.product_name ||
          this.name ||
          this.item ||
          this.item_name ||
          this.title ||
          this.description ||
          'Powder Coating'
        );
      },
    },
    productOrService: { type: String, trim: true },
    productName: { type: String, trim: true },
    product_name: { type: String, trim: true },
    item: { type: String, trim: true },
    name: { type: String, trim: true },
    description: { type: String, trim: true },
    quantity: { type: Number, required: true, min: 0.0001, default: 1 },
    rate: { type: Number, required: true, min: 0, default: 0 },
    amount: { type: Number, required: true, min: 0, default: 0 },
    uom: { type: String, default: 'PCS', trim: true },
    unit: { type: String, default: 'PCS', trim: true },
    customerColourCode: { type: String, default: '', trim: true },
    niltoneColourCode: { type: String, default: '', trim: true },
    colourCode: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    order_id: {
      type: String,
      unique: true,
      index: true,
    },
    orderNumber: {
      type: String,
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
    companyName: {
      type: String,
      default: '',
      trim: true,
    },
    customerName: {
      type: String,
      default: '',
      trim: true,
    },
    company: {
      type: String,
      default: '',
      trim: true,
    },
    customer: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    converted_from_quotation_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quotation',
      default: null,
      index: true,
    },
    converted_from_sample_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SampleRequest',
      default: null,
      index: true,
    },
    products: [orderItemSchema],
    total_quantity: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },
    amount: {
      type: Number,
      required: [true, 'Order total amount is required'],
      min: 0,
      default: 0,
    },
    responsible_employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Responsible employee is required'],
      index: true,
    },
    order_date: {
      type: Date,
      default: Date.now,
      index: true,
    },
    expected_delivery_date: {
      type: Date,
      required: [true, 'Expected delivery date is mandatory on Order'],
      index: true,
    },
    payment_terms: {
      type: String,
      required: [true, 'Payment terms are mandatory on Order'],
      trim: true,
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'Draft',
      index: true,
    },
    production_status: {
      type: String,
      enum: PRODUCTION_STATUSES,
      default: 'Pending',
      index: true,
    },
    confirmed_at: {
      type: Date,
      default: null,
    },
    isSpecsConfirmed: {
      type: Boolean,
      default: false,
      index: true,
    },
    technicalParams: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    qcParams: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    customerPoNumber: {
      type: String,
      default: '',
      trim: true,
    },
    customerPoDate: {
      type: Date,
      default: null,
    },
    customerRequirements: {
      type: String,
      default: '',
      trim: true,
    },
    specialInstructions: {
      type: String,
      default: '',
      trim: true,
    },
    priority: {
      type: String,
      default: 'Normal',
    },
    materialCategory: {
      type: String,
      default: 'WITH_PRETREATMENT',
    },
    advanceRequired: {
      type: Boolean,
      default: false,
    },
    advancePercentage: {
      type: Number,
      default: 0,
    },
    advancePaid: {
      type: Number,
      default: 0,
    },
    dispatch_date: {
      type: Date,
      default: null,
    },
    invoice_generated: {
      type: Boolean,
      default: false,
    },
    erp_synced: {
      type: Boolean,
      default: false,
    },
    erp_sync_timestamp: {
      type: Date,
      default: null,
    },
    erp_reference_id: {
      type: String,
      default: null,
    },
    notes: {
      type: String,
      default: '',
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

orderSchema.pre('validate', function (next) {
  if (Array.isArray(this.products) && this.products.length > 0) {
    this.products.forEach((p) => {
      if (!p.product || String(p.product).trim().length === 0) {
        p.product =
          p.productOrService ||
          p.productName ||
          p.product_name ||
          p.name ||
          p.item ||
          p.item_name ||
          p.title ||
          p.description ||
          'Powder Coating';
      }
      if (p.quantity === undefined || p.quantity === null || isNaN(p.quantity) || p.quantity <= 0) {
        p.quantity = 1;
      }
      if (p.rate === undefined || p.rate === null || isNaN(p.rate)) {
        p.rate = 0;
      }
      if (p.amount === undefined || p.amount === null || isNaN(p.amount)) {
        p.amount = Number(p.quantity) * Number(p.rate);
      }
    });

    if (!this.total_quantity || isNaN(this.total_quantity)) {
      this.total_quantity = this.products.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
    }
  }

  if (!this.order_id) {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(1000 + Math.random() * 9000);
    this.order_id = `ORD-${timestamp}-${random}`;
  }
  if (!this.orderNumber && this.order_id) {
    this.orderNumber = this.order_id;
  }
  next();
});

orderSchema.pre('save', function (next) {
  if (!this.order_id) {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(1000 + Math.random() * 9000);
    this.order_id = `ORD-${timestamp}-${random}`;
  }
  if (!this.orderNumber && this.order_id) {
    this.orderNumber = this.order_id;
  }
  next();
});

module.exports = {
  Order: mongoose.model('Order', orderSchema),
  ORDER_STATUSES,
  PRODUCTION_STATUSES,
};