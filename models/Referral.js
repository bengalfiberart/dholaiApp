const mongoose = require('mongoose');

const ReferralSchema = new mongoose.Schema({
  id:              { type: String, required: true, unique: true },   // 'REF-<timestamp>'
  referrerName:    { type: String, required: true },
  referrerPhone:   { type: String, required: true },
  referredName:    { type: String, required: true },
  referredPhone:   { type: String, required: true },
  referralCode:    { type: String, default: '' },                     // referrer's code at time of signup
  date:            { type: String, default: '' },                     // ISO yyyy-mm-dd
  status:          { type: String, default: 'pending' },              // pending | completed | cancelled
  orderDone:       { type: Boolean, default: false },                 // first order placed by referred
  firstOrderId:    { type: String, default: '' },                     // FK to Order.id
  bonus:           { type: Number, default: 0 },                      // bonus amount once awarded
  bonusUsed:       { type: Number, default: 0 },                      // # parts used
  totalBonusParts: { type: Number, default: 4 },                      // configurable parts
  note:            { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Referral', ReferralSchema);
