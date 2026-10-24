const mongoose = require('mongoose');

const citySchema = new mongoose.Schema(
  {
    cityName: {
      type: String,
      required: [true, 'City name is required'],
      unique: true,
      trim: true,
    },
    cityCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    state: {
      type: String,
      trim: true,
      default: 'Gujarat',
    },
    country: {
      type: String,
      trim: true,
      default: 'India',
    },
    pincode: {
      type: String,
      trim: true,
      default: '',
    },
    tier: {
      type: String,
      enum: ['Tier-1', 'Tier-2', 'Tier-3', 'Other'],
      default: 'Tier-2',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    updatedBy: {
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

// Indexes
citySchema.index({ cityName: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });
citySchema.index({ state: 1 });
citySchema.index({ isActive: 1 });

// Pre-save normalization
citySchema.pre('save', function (next) {
  if (this.cityName) {
    this.cityName = this.cityName.trim();
  }
  if (!this.cityCode && this.cityName) {
    this.cityCode = this.cityName.substring(0, 3).toUpperCase();
  } else if (this.cityCode) {
    this.cityCode = this.cityCode.trim().toUpperCase();
  }
  if (this.state) {
    this.state = this.state.trim();
  }
  if (this.country) {
    this.country = this.country.trim();
  }
  next();
});

module.exports = mongoose.model('City', citySchema);
