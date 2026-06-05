const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema({
  id:        { type: String, required: true, unique: true },   // 'REV-<timestamp>'
  orderId:   { type: String, default: '' },
  userId:    { type: String, default: '' },                     // phone or userId
  userName:  { type: String, default: 'গ্রাহক' },
  userPhone: { type: String, default: '' },
  rating:    { type: Number, required: true, min: 1, max: 5 },
  comment:   { type: String, default: '' },                     // primary text field
  text:      { type: String, default: '' },                     // alias (legacy)
  date:      { type: String, default: '' },                     // ISO date string
  helpful:   { type: Number, default: 0 },
  reported:  { type: Boolean, default: false },
  response:  { type: String, default: '' },                     // admin reply
  responseAt:{ type: String, default: '' },
  staffName: { type: String, default: '' },                     // who served (pickup/delivery staff)
  service:   { type: String, default: '' }                      // wash/dry/iron summary
}, { timestamps: true });

module.exports = mongoose.model('Review', ReviewSchema);
