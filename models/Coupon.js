const mongoose = require('mongoose');

const CouponSchema = new mongoose.Schema({
  code:       { type: String, required: true, unique: true },
  pct:        { type: Number, required: true },
  desc:       { type: String, default: '' },
  usage:      { type: Number, default: 0 },
  max:        { type: Number, default: null },        // null = unlimited
  active:     { type: Boolean, default: true },
  special:    { type: Boolean, default: false },      // hidden from customer site
  startAt:    { type: String, default: '' },          // ISO datetime — valid from
  expires:    { type: String, default: '' },          // ISO date — valid until

  // ── Recurring schedule (e.g., every Friday, 7am-10am daily) ──
  daysOfWeek: { type: String, default: '' },          // '0,5' = Sun & Fri. Empty = all days
  timeStart:  { type: String, default: '' },          // 'HH:MM' (e.g., '07:00'). Empty = no time restriction
  timeEnd:    { type: String, default: '' }           // 'HH:MM' (e.g., '10:00')
}, { timestamps: true });

module.exports = mongoose.model('Coupon', CouponSchema);
