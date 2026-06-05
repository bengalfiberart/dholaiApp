const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
  id:            { type: String, required: true, unique: true },
  name:          { type: String, required: true },
  phone:         { type: String, required: true },
  address:       { type: String, default: '' },
  addr:          { type: String, default: '' },           // alias

  // Pickup & delivery
  pickup:        { type: String, default: '' },           // pickup date (YYYY-MM-DD)
  delivery:      { type: String, default: '' },           // delivery date
  slot:          { type: String, default: '' },           // pickup time slot
  pickupTime:    { type: String, default: '' },           // alias

  // Delivery zone
  zone:          { type: String, default: '' },
  zoneId:        { type: String, default: '' },
  zoneCharge:    { type: Number, default: 0 },         // zone's base delivery rate
  deliveryFee:   { type: Number, default: 0 },         // actual fee added to order total
  homeDelivery:  { type: Boolean, default: false },    // customer chose home pickup/delivery

  // Geo location (from map pin)
  lat:           { type: Number, default: null },
  lng:           { type: Number, default: null },

  date:          { type: String, default: '' },           // order placed date
  cartItems:     { type: mongoose.Schema.Types.Mixed },
  qty:           { type: String, default: '' },
  note:          { type: String, default: '' },

  // Discount / coupon / tier / subscription
  coupon:        { type: String, default: '' },
  couponPct:     { type: Number, default: 0 },
  tier:          { type: String, default: '' },
  tierDiscountPct: { type: Number, default: 0 },
  subscriptionId:  { type: String, default: '' },
  subscriptionPlan:{ type: String, default: '' },
  subscriptionDiscountPct: { type: Number, default: 0 },
  freeDelivery:    { type: Boolean, default: false },
  earnedPoints:    { type: Number, default: 0 },
  refBonusApplied: { type: Number, default: 0 },     // ৳ deducted via referral bonus (e.g. 25)

  services:      [{ type: String }],
  svc:           { type: String, default: '' },
  pickupStaff:   { type: String, default: '' },
  deliveryStaff: { type: String, default: '' },
  // Pickup proof photos (base64 data URLs taken by driver)
  pickupPhotos:  [{
    img:  String,                          // data URL or hosted URL
    note: { type: String, default: '' },   // optional caption
    by:   { type: String, default: '' },   // staff name
    at:   { type: String, default: '' }    // ISO timestamp
  }],
  status:        { type: String, default: 'pending' },
  amount:        { type: Number, default: 0 },         // final total paid
  subtotal:      { type: Number, default: 0 },         // items only, before any discount/fee
  discount:      { type: Number, default: 0 },         // total discount (coupon + tier + subscription)

  // Payment
  payment:           { type: String, default: 'cod' },     // cod / bkash / nagad / rocket / card
  paymentLabel:      { type: String, default: '' },        // Bengali display label
  paymentStatus:     { type: String, default: 'unpaid' },  // unpaid / pending-verification / paid
  paymentReceivedAt: { type: String, default: '' },        // ISO timestamp when staff confirmed
  paymentReceivedBy: { type: String, default: '' },        // staff name who confirmed
  paymentTxnId:      { type: String, default: '' },        // optional txn ID (bkash/nagad/card)
  paymentNote:       { type: String, default: '' },        // staff's free-text note
  pay:               { type: String, default: '' },        // legacy alias used by admin store-orders
  statusHistory: [{
    status: String,
    time:   String,
    by:     String
  }]
}, { timestamps: true });

module.exports = mongoose.model('Order', OrderSchema);
