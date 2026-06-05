const mongoose = require('mongoose');

const TierSchema = new mongoose.Schema({
  tier:      { type: String, required: true, unique: true, enum: ['silver', 'gold', 'platinum'] },
  name:      { type: String, default: '' },
  minPoints: { type: Number, default: 0 },
  price:     { type: Number, default: 0 },
  discount:  { type: Number, default: 0 },     // % discount
  bonus:     { type: Number, default: 0 },     // % bonus points per order
  features:  { type: String, default: '' }     // multi-line text
}, { timestamps: true });

module.exports = mongoose.model('Tier', TierSchema);
