const mongoose = require('mongoose');

const areaSchema = new mongoose.Schema(
  {
    area_name: {
      type: String,
      required: [true, 'Area name is required'],
      unique: true,
      trim: true,
    },
    areaName: {
      type: String,
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    state: {
      type: String,
      default: '',
      trim: true,
    },
    country: {
      type: String,
      default: 'India',
      trim: true,
    },
    pincode: {
      type: String,
      trim: true,
    },
    assigned_sales_manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    assigned_executives: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    is_active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

areaSchema.pre('save', function (next) {
  if (!this.areaName && this.area_name) {
    this.areaName = this.area_name;
  }
  next();
});

module.exports = mongoose.model('Area', areaSchema);
