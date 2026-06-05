const mongoose = require('mongoose');

const PlanSchema = new mongoose.Schema({
  id:           { type: String, required: true, unique: true },  // 'basic'|'standard'|'premium'|'custom-<timestamp>'
  name:         { type: String, required: true },                 // display name
  icon:         { type: String, default: '🥇' },
  color:        { type: String, default: '#0ea5e9' },
  price:        { type: Number, required: true },                 // monthly price
  discount:     { type: Number, default: 0 },                     // % off on every order
  bonusPct:     { type: Number, default: 0 },                     // % bonus points
  features:     [{ type: String }],
  description:  { type: String, default: '' },
  validityDays: { type: Number, default: 30 },                    // subscription validity
  freeDelivery: { type: Boolean, default: false },
  prioritySupport: { type: Boolean, default: false },
  active:       { type: Boolean, default: true },
  isCustom:     { type: Boolean, default: false },                // false for builtin (basic/standard/premium)
  order:        { type: Number, default: 0 },                     // display sort order

  // ── Monthly service quotas (0 = unlimited / not included) ──
  washQuota:     { type: Number, default: 0 },     // wash pieces/month
  dryQuota:      { type: Number, default: 0 },     // dry-clean pieces/month
  ironQuota:     { type: Number, default: 0 },     // iron pieces/month
  deliveryQuota: { type: Number, default: 0 }      // free deliveries/month
}, { timestamps: true });

module.exports = mongoose.model('Plan', PlanSchema);
