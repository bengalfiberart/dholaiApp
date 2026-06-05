const mongoose = require('mongoose');

const DriverSchema = new mongoose.Schema({
  id:     { type: String, required: true, unique: true },
  name:   { type: String, required: true },
  phone:  { type: String, required: true },
  user:   { type: String, default: '' },     // staff app username
  pass:   { type: String, default: '' },     // staff app password (plain for legacy compatibility)
  zone:   { type: String, default: '' },
  role:   { type: String, default: 'ড্রাইভার' },
  status: { type: String, default: 'active' },
  online:   { type: Boolean, default: false },
  lastSeen: { type: Date,    default: null },   // heartbeat timestamp
  rating:   { type: Number,  default: 4.8 },
  done:     { type: Number,  default: 0 },      // completed orders
  orders:   { type: Number,  default: 0 },      // total orders
  // ── Live GPS location (updated via /api/staff/location while on duty) ──
  lat:           { type: Number, default: null },
  lng:           { type: Number, default: null },
  locUpdatedAt:  { type: Date,   default: null }
}, { timestamps: true });

module.exports = mongoose.model('Driver', DriverSchema);
