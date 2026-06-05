const mongoose = require('mongoose');

const SubscriptionSchema = new mongoose.Schema({
  id:           { type: String, required: true, unique: true },
  userId:       { type: String, default: '' },         // mapping to user phone/id
  name:         { type: String, required: true },
  phone:        { type: String, required: true },
  email:        { type: String, default: '' },
  address:      { type: String, default: '' },

  planId:       { type: String, required: true },      // FK to Plan.id
  planName:     { type: String, default: '' },         // snapshot
  price:        { type: Number, default: 0 },          // snapshot
  discount:     { type: Number, default: 0 },          // snapshot %
  bonusPct:     { type: Number, default: 0 },
  freeDelivery: { type: Boolean, default: false },

  startDate:    { type: String, default: '' },         // ISO yyyy-mm-dd
  renewalDate:  { type: String, default: '' },         // next renewal
  validityDays: { type: Number, default: 30 },

  paymentMethod:{ type: String, default: 'ক্যাশ' },
  autoRenewal:  { type: Boolean, default: false },

  status:       { type: String, default: 'active' },   // active | renewal-due | cancelled | expired
  note:         { type: String, default: '' },

  totalOrders:  { type: Number, default: 0 },          // orders placed under this subscription
  totalSaved:   { type: Number, default: 0 },          // amount saved via discounts

  // ── Monthly quota allowance (snapshot from plan at signup) ──
  washQuota:        { type: Number, default: 0 },
  dryQuota:         { type: Number, default: 0 },
  ironQuota:        { type: Number, default: 0 },
  deliveryQuota:    { type: Number, default: 0 },

  // ── Current-month usage counters (auto-reset every cycle) ──
  washUsed:         { type: Number, default: 0 },
  dryUsed:          { type: Number, default: 0 },
  ironUsed:         { type: Number, default: 0 },
  deliveryUsed:     { type: Number, default: 0 },
  currentMonthStart:{ type: String, default: '' },     // ISO YYYY-MM-DD; reset every validityDays cycle

  // ── Usage log (each order's deduction) ──
  usageHistory: [{
    orderId:          { type: String, default: '' },
    monthStart:       { type: String, default: '' },
    washCount:        { type: Number, default: 0 },
    dryCount:         { type: Number, default: 0 },
    ironCount:        { type: Number, default: 0 },
    deliveryUsed:     { type: Number, default: 0 },
    orderAmount:      { type: Number, default: 0 },
    discountSaved:    { type: Number, default: 0 },
    deliveryFeeSaved: { type: Number, default: 0 },
    createdAt:        { type: String, default: '' }
  }]
}, { timestamps: true });

module.exports = mongoose.model('Subscription', SubscriptionSchema);
