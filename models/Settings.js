const mongoose = require('mongoose');

// Single-document-per-kind store. `kind` is one of:
//   business | delivery | services | payment | notifications | integrations
// `data` holds arbitrary JSON for that kind.
const SettingsSchema = new mongoose.Schema({
  kind: { type: String, required: true, unique: true },
  data: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true });

module.exports = mongoose.model('Settings', SettingsSchema);
