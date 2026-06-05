const mongoose = require('mongoose');

// Web Push API subscription, one document per (phone, endpoint) pair.
// A user can have multiple subscriptions (phone, tablet, desktop) — same phone.
const PushSubscriptionSchema = new mongoose.Schema({
  phone:    { type: String, required: true, index: true }, // owner — customer phone
  endpoint: { type: String, required: true, unique: true },
  keys: {
    p256dh: { type: String, required: true },
    auth:   { type: String, required: true }
  },
  userAgent: { type: String, default: '' },
  lastUsed:  { type: Date,   default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('PushSubscription', PushSubscriptionSchema);
