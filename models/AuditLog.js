const mongoose = require('mongoose');

// Generic audit trail. One document per mutating action.
// Auto-trimmed: index on createdAt + TTL (90 days default) keeps the collection bounded.
const AuditLogSchema = new mongoose.Schema({
  action:    { type: String, required: true, index: true },   // create | update | delete | login | login-fail | logout | bulk
  entity:    { type: String, required: true, index: true },   // Order | Plan | Coupon | Driver | Auth | etc.
  entityId:  { type: String, default: '' },
  actor:     { type: String, default: 'anonymous', index: true }, // username from JWT (or 'anonymous')
  actorRole: { type: String, default: '' },                       // su | op | fi | staff | customer
  summary:   { type: String, default: '' },                       // short human-readable line
  changes:   { type: mongoose.Schema.Types.Mixed, default: {} },  // before/after diff or payload snapshot
  ip:        { type: String, default: '' },
  userAgent: { type: String, default: '' }
}, { timestamps: true });

// TTL: auto-expire entries after 90 days (configurable via AUDIT_TTL_DAYS env var)
const ttlDays = Number(process.env.AUDIT_TTL_DAYS) || 90;
AuditLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: ttlDays * 86400 });

module.exports = mongoose.model('AuditLog', AuditLogSchema);
