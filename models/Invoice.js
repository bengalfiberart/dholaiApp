const mongoose = require('mongoose');

const InvoiceSchema = new mongoose.Schema({
  id:          { type: String, required: true, unique: true },  // e.g. INV-1716800000000
  orderId:     { type: String, default: '' },                    // linked order ID
  name:        { type: String, required: true },                 // client name
  phone:       { type: String, default: '' },
  email:       { type: String, default: '' },
  address:     { type: String, default: '' },
  desc:        { type: String, default: '' },                    // service description
  amount:      { type: Number, default: 0 },                     // service fee
  deliveryFee: { type: Number, default: 0 },
  discount:    { type: Number, default: 0 },
  tax:         { type: Number, default: 0 },                     // tax %
  taxAmount:   { type: Number, default: 0 },
  subtotal:    { type: Number, default: 0 },
  total:       { type: Number, default: 0 },
  pay:         { type: String, default: 'ক্যাশ' },
  store:       { type: String, default: 'ধোলাই মেইন' },
  dueDate:     { type: String, default: '' },
  status:      { type: String, default: 'unpaid' }               // unpaid | paid | cancelled
}, { timestamps: true });

module.exports = mongoose.model('Invoice', InvoiceSchema);
