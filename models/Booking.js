const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  // Flight Information
  flightNumber: {
    type: String,
    required: true,
    trim: true
  },
  fromCountry: {
    type: String,
    required: true,
    trim: true
  },
  toCountry: {
    type: String,
    required: true,
    trim: true
  },
  departureDate: {
    type: String,
    required: true
  },
  arrivalDate: {
    type: String,
    required: true
  },

  // Passenger Information
  name: {
    type: String,
    required: true,
    trim: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  passport: {
    type: String,
    required: true,
    trim: true
  },

  // Booking Details
  seat: {
    type: String,
    required: true
  },
  ticketClass: {
    type: String,
    required: true,
    enum: ['economy', 'business', 'first']
  },

  // Extras
  luggage: {
    type: Number,
    default: 0
  },
  meal: {
    type: String,
    enum: ['', 'veg', 'nonveg', 'vegan'],
    default: ''
  },
  insurance: {
    type: Boolean,
    default: false
  },

  // Pricing
  price: {
    type: Number,
    required: true
  },

  // Timestamps
  bookingDate: {
    type: String,
    default: () => new Date().toISOString().split('T')[0]
  }
}, {
  timestamps: true // This adds createdAt and updatedAt automatically
});

// Add indexes for better search performance
bookingSchema.index({ flightNumber: 1 });
bookingSchema.index({ email: 1 });
bookingSchema.index({ name: 1 });
bookingSchema.index({ bookingDate: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
