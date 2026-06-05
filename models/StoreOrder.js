const mongoose = require('mongoose');

const StoreOrderSchema = new mongoose.Schema({
  id:            { type: String, required: true, unique: true },
  name:          { type: String, required: true },
  phone:         { type: String, required: true },
  addr:          { type: String, default: '' },
  address:       { type: String, default: '' },   // alias for customer-end
  date:          { type: String, default: '' },
  time:          { type: String, default: '' },
  pay:           { type: String, default: 'ক্যাশ' },
  note:          { type: String, default: '' },
  items: [{
    id:  String,
    n:   String,
    e:   String,
    sub: String,
    qty: Number,
    p:   Number
  }],
  subtotal:      { type: Number, default: 0 },
  deliveryFee:   { type: Number, default: 0 },
  discount:      { type: Number, default: 0 },
  total:         { type: Number, default: 0 },
  deliveryStaff: { type: String, default: '' },   // ⭐ NEW
  status:        { type: String, default: 'pending' }
}, { timestamps: true });

module.exports = mongoose.model('StoreOrder', StoreOrderSchema);
