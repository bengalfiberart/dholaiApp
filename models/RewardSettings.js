const mongoose = require('mongoose');

// Singleton settings document — only one record exists, identified by key='default'
const RewardSettingsSchema = new mongoose.Schema({
  key:              { type: String, default: 'default', unique: true },
  pointsPer100:     { type: Number, default: 10 },     // points earned per 100 BDT
  joinBonus:        { type: Number, default: 50 },
  referralBonus:    { type: Number, default: 100 },
  birthdayBonus:    { type: Number, default: 50 },
  pointExpiry:      { type: Number, default: 365 },    // days
  redemptionValue:  { type: Number, default: 100 },    // 100 points = ৳ value
  minRedemption:    { type: Number, default: 100 },
  maxMonthly:       { type: Number, default: 5000 },
  processingTime:   { type: Number, default: 24 },     // hours
  redemptionMethod: { type: String, default: 'ক্যাশব্যাক' }
}, { timestamps: true });

module.exports = mongoose.model('RewardSettings', RewardSettingsSchema);
