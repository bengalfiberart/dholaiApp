const mongoose = require('mongoose');

const InventorySchema = new mongoose.Schema({
  id:         { type: String, required: true, unique: true },
  nm:         { type: String, required: true },   // item name
  em:         { type: String, default: '📦' },    // emoji icon
  cnt:        { type: Number, default: 0 },        // current stock count
  minStock:   { type: Number, default: 10 },       // minimum stock threshold
  unit:       { type: String, default: 'পিস' },
  supplier:   { type: String, default: '' },
  lastUpdate: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Inventory', InventorySchema);
