const mongoose = require('mongoose');

const PackageSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  icon: { type: String, default: '' },
  price: { type: Number, required: true },
  color: { type: String, default: '' },
  features: [{ type: String }],
  discount: { type: Number, default: 0 },
  description: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Package', PackageSchema);
