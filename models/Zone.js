const mongoose = require('mongoose');

const ZoneSchema = new mongoose.Schema({
  id:     { type: String, required: true, unique: true },
  name:   { type: String, required: true },     // e.g. "মিরপুর জোন"
  area:   { type: String, default: '' },         // covered areas, comma-separated
  charge: { type: Number, default: 50 },         // delivery charge in BDT
  driver: { type: String, default: '' },         // assigned driver name
  status: { type: String, default: 'active' }    // active | inactive
}, { timestamps: true });

module.exports = mongoose.model('Zone', ZoneSchema);
