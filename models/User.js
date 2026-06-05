const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const AddressSchema = new mongoose.Schema({
  label:   { type: String, default: 'বাসা' },
  address: { type: String, required: true },
  zone:    { type: String, default: '' },
  isDefault: { type: Boolean, default: false }
}, { _id: false });

const UserSchema = new mongoose.Schema({
  userId:        { type: String, required: true, unique: true },  // = phone
  name:          { type: String, required: true },
  phone:         { type: String, required: true, unique: true },
  email:         { type: String, default: '' },
  password:      { type: String, default: '' },                    // optional (OTP-first flow)
  address:       { type: String, default: '' },                    // legacy single
  addresses:     [AddressSchema],                                  // multi
  avatar:        { type: String, default: '👤' },
  joinedDate:    { type: Date, default: Date.now },
  joinDate:      { type: String, default: '' },                    // ISO date alias for admin UI
  totalOrders:   { type: Number, default: 0 },
  totalSpent:    { type: Number, default: 0 },
  accountStatus: { type: String, default: 'active' },
  active:        { type: Boolean, default: true },                 // alias for admin
  loyaltyPoints: { type: Number, default: 0 },
  points:        { type: Number, default: 0 },                     // alias
  membershipTier:{ type: String, default: 'silver' },
  tier:          { type: String, default: 'silver' },              // alias
  refCode:       { type: String, default: '' },
  refCount:      { type: Number, default: 0 },
  refBonus:      { type: Number, default: 0 },     // total ৳ earned from referrals (cumulative)
  refBonusUsed:  { type: Number, default: 0 },     // total ৳ already redeemed in orders
  joinedRef:     { type: String, default: '' },
  socialProvider:{ type: String, default: '' },

  // ── Profile extras ──
  birthday:      { type: String, default: '' },    // YYYY-MM-DD
  avatarUrl:     { type: String, default: '' },    // base64 dataURL or hosted URL

  // ── Notification preferences ──
  notifyPrefs: {
    sms:       { type: Boolean, default: true },   // order status SMS
    whatsapp:  { type: Boolean, default: true },   // WhatsApp updates
    inApp:     { type: Boolean, default: true },   // in-app push
    offers:    { type: Boolean, default: true },   // promotional / offer alerts
    email:     { type: Boolean, default: false }   // email digest
  },

  // ── In-app notifications inbox (last 50) ──
  notifications: [{
    id:        { type: String, required: true },
    type:      { type: String, default: 'info' },  // info | order | offer | reward
    title:     { type: String, default: '' },
    message:   { type: String, default: '' },
    link:      { type: String, default: '' },
    read:      { type: Boolean, default: false },
    createdAt: { type: String, default: '' }
  }],

  // Legacy
  preferences: {
    notifications: { type: Boolean, default: true },
    emailUpdates:  { type: Boolean, default: true }
  }
}, { timestamps: true });

UserSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  if (this.password && !this.password.startsWith('$2')) {
    this.password = await bcrypt.hash(this.password, 10);
  }
});

module.exports = mongoose.model('User', UserSchema);
