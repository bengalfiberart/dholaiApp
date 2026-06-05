const mongoose = require('mongoose');

const PriceSchema = new mongoose.Schema({
  category: { type: String, required: true, enum: ['wash', 'dry', 'iron', 'extra'] },
  item:     { type: String, required: true },
  price:    { type: Number, required: true },
  emoji:    { type: String, default: '' },
  desc:     { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Price', PriceSchema);
