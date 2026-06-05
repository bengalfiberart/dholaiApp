const mongoose = require('mongoose');

const OfferSchema = new mongoose.Schema({
  title:   { type: String, required: true },
  pct:     { type: Number, required: true },
  desc:    { type: String, default: '' },
  period:  { type: String, default: '' },
  startAt: { type: String, default: '' },   // ISO datetime string
  endAt:   { type: String, default: '' },
  active:  { type: Boolean, default: true },
  color:   { type: String, default: '#0ea5e9' }
}, { timestamps: true });

module.exports = mongoose.model('Offer', OfferSchema);
