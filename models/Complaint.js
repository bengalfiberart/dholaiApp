const mongoose = require('mongoose');

const ComplaintSchema = new mongoose.Schema({
  id:        { type: String, required: true, unique: true },     // 'COMP-<ts>'
  userId:    { type: String, default: '' },                       // phone or anonymous
  userName:  { type: String, default: 'গ্রাহক' },
  userPhone: { type: String, default: '' },
  orderId:   { type: String, default: '' },                       // optional related order
  category:  { type: String, default: 'general' },                // general | service | billing | staff | other
  subject:   { type: String, default: '' },
  message:   { type: String, required: true },
  status:    { type: String, default: 'open' },                   // open | in-progress | resolved | closed
  priority:  { type: String, default: 'normal' },                 // low | normal | high | urgent
  adminReply:   { type: String, default: '' },
  repliedBy:    { type: String, default: '' },
  repliedAt:    { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Complaint', ComplaintSchema);
