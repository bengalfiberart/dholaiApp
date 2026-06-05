const mongoose = require('mongoose');

const ReferralSettingsSchema = new mongoose.Schema({
  key:              { type: String, default: 'default', unique: true },
  referrerBonus:    { type: Number, default: 100 },    // BDT given to referrer
  newUserBonus:     { type: Number, default: 100 },    // BDT given to referred new user
  minOrderAmount:   { type: Number, default: 200 },    // referred user's first order minimum
  bonusParts:       { type: Number, default: 4 },      // split bonus into N parts (e.g. 100/4 = ৳25 per use)
  bonusExpiryDays:  { type: Number, default: 90 }      // days until bonus expires
}, { timestamps: true });

module.exports = mongoose.model('ReferralSettings', ReferralSettingsSchema);
