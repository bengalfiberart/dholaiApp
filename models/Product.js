const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
  id:       { type: String, required: true, unique: true },
  name:     { type: String, required: true },
  desc:     { type: String, default: '' },
  category: { type: String, default: 'other' },   // packaging | detergent | accessories | equipment | other
  cost:     { type: Number, default: 0 },
  price:    { type: Number, required: true },
  stock:    { type: Number, default: 0 },
  unit:     { type: String, default: 'পিস' },
  status:   { type: String, default: 'active' },  // active | inactive | out-of-stock
  image:    { type: String, default: '' }         // base64 data URL or image URL
}, { timestamps: true });

module.exports = mongoose.model('Product', ProductSchema);
