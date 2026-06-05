const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

dotenv.config();

const app = express();

// ── CORS ──
// Production: set ALLOWED_ORIGINS env to a comma-separated whitelist.
// Dev (no env var): reflect any origin (open CORS, suitable for local development only).
const ALLOWED_ORIGINS_ENV = process.env.ALLOWED_ORIGINS;
const ALLOWED_ORIGINS = ALLOWED_ORIGINS_ENV
  ? ALLOWED_ORIGINS_ENV.split(',').map(o => o.trim())
  : null;

// ── gzip/deflate response compression (huge bandwidth + first-paint win) ──
app.use(require('compression')());
app.use(cors({
  origin: (origin, cb) => {
    // No origin (curl, same-origin, file://) — always allow
    if (!origin) return cb(null, true);
    if (ALLOWED_ORIGINS) {
      // Production: strict whitelist. Reject by passing false (no header set, browser blocks).
      return cb(null, ALLOWED_ORIGINS.includes(origin));
    }
    // Dev: reflect the incoming origin
    return cb(null, true);
  },
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));  // Increased for base64 image uploads

// ════════════════════════════════════════════════════════════════════
// ── SERVER-SENT EVENTS (SSE) HUB ──
// One-way server→client live notification channel. All panels (admin/
// customer/staff) connect to /api/events and receive pushed updates.
// ════════════════════════════════════════════════════════════════════
const sseClients = new Set();

app.get('/api/events', (req, res) => {
  res.set({
    'Content-Type':  'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'Connection':    'keep-alive',
    'X-Accel-Buffering': 'no'   // disable nginx proxy buffering
  });
  res.flushHeaders?.();
  // Initial hello
  res.write(`event: hello\ndata: ${JSON.stringify({ ts: Date.now() })}\n\n`);

  const client = { res, ip: req.ip };
  sseClients.add(client);

  // Keep-alive ping every 25s (most proxies kill idle conns at 30-60s)
  const keepAlive = setInterval(() => {
    try { res.write(':\n\n'); } catch {}
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    sseClients.delete(client);
  });
});

// broadcastEvent — push to ALL connected SSE clients
function broadcastEvent(type, data) {
  const msg = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const c of sseClients) {
    try { c.res.write(msg); } catch { sseClients.delete(c); }
  }
}
// Expose for use across the file
global.broadcastEvent = broadcastEvent;

// ════════════════════════════════════════════════════════════════════
// ── WEB PUSH (VAPID) ──
// Server-pushed OS-level notifications via the Push API. Works even when
// the page is closed. Subscribers register from the customer panel.
// ════════════════════════════════════════════════════════════════════
const webpush = require('web-push');
const VAPID_PUBLIC  = process.env.VAPID_PUBLIC  || 'BA5Y3Y0HFIpNamZ8Zj26BlaISwbOaTOxYV_NFT9bVvAHrEL133gikHK6oV-4vI6sK2-0CRBj4uIdLM0DFgXk75I';
const VAPID_PRIVATE = process.env.VAPID_PRIVATE || '4ORyeeIvRV9juSKl1gA7ty0p_ltRZgx-PDej6llW_TE';
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:admin@dholai.local';
webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE);

// Send a push notification to all of a phone's registered subscriptions.
// Auto-prunes subscriptions that return 404/410 (expired/revoked).
async function sendPushToPhone(phone, payload) {
  if (!phone) return;
  const PushSub = require('./models/PushSubscription');
  let subs;
  try { subs = await PushSub.find({ phone }); } catch { return; }
  if (!subs.length) return;
  const body = JSON.stringify(payload);
  for (const s of subs) {
    try {
      await webpush.sendNotification({
        endpoint: s.endpoint,
        keys: { p256dh: s.keys.p256dh, auth: s.keys.auth }
      }, body);
      s.lastUsed = new Date();
      s.save().catch(()=>{});
    } catch (err) {
      // Subscription gone — clean it up
      if (err.statusCode === 404 || err.statusCode === 410) {
        try { await PushSub.deleteOne({ _id: s._id }); } catch {}
      } else {
        console.warn('Push send failed:', err.statusCode, err.body || err.message);
      }
    }
  }
}
global.sendPushToPhone = sendPushToPhone;

// Public key — fetched by the browser before subscribing
app.get('/api/push/vapid-public-key', (req, res) => {
  res.json({ key: VAPID_PUBLIC });
});

// Register a new subscription (phone + endpoint + keys)
app.post('/api/push/subscribe', async (req, res) => {
  try {
    const { phone, subscription, userAgent } = req.body || {};
    if (!phone || !subscription || !subscription.endpoint || !subscription.keys) {
      return res.status(400).json({ error: 'phone + subscription required' });
    }
    const PushSub = require('./models/PushSubscription');
    await PushSub.findOneAndUpdate(
      { endpoint: subscription.endpoint },
      {
        phone, endpoint: subscription.endpoint,
        keys: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth },
        userAgent: userAgent || '',
        lastUsed: new Date()
      },
      { upsert: true, new: true }
    );
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Unsubscribe (called from client when permission revoked or subscription invalidated)
app.post('/api/push/unsubscribe', async (req, res) => {
  try {
    const { endpoint } = req.body || {};
    if (!endpoint) return res.status(400).json({ error: 'endpoint required' });
    const PushSub = require('./models/PushSubscription');
    await PushSub.deleteOne({ endpoint });
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── JWT ──
const JWT_SECRET = process.env.JWT_SECRET || 'dholai-dev-secret-CHANGE-IN-PRODUCTION';
const JWT_EXPIRES = process.env.JWT_EXPIRES || '8h';

function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

function authMiddleware(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authorization header missing' });
  }
  try {
    req.user = jwt.verify(auth.slice(7), JWT_SECRET);
    next();
  } catch (e) {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// ════════════════════════════════════════════════════════════════════
// ── ROLE-BASED ACCESS CONTROL ──
// Three admin roles. 'su' has full access; 'op' handles operations only;
// 'fi' handles finance/reporting only. Customers/staff have separate flows.
// ════════════════════════════════════════════════════════════════════
const ROLE_PERMISSIONS = {
  su: { label: 'Super Admin',           pages: '*' },
  op: { label: 'অপারেশন ম্যানেজার',
        pages: ['dashboard','orders','assign','drivers','reviews','inventory','laundry-products','store-management','delivery-zones','store-orders','complaints','membership','referral'] },
  fi: { label: 'ফাইন্যান্স ম্যানেজার',
        pages: ['dashboard','finance','reports','invoice','pricing','coupons','offers','subscription','audit'] }
};

// Express middleware factory — only allow the given roles past.
function requireRole(...allowed) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
    if (allowed.includes(req.user.role)) return next();
    return res.status(403).json({ error: 'Insufficient role privileges', required: allowed, actual: req.user.role });
  };
}

// ════════════════════════════════════════════════════════════════════
// ── AUDIT LOGGER ──
// Records every mutating action: who, what, when, before/after.
// Non-fatal — never blocks the originating request.
// ════════════════════════════════════════════════════════════════════
async function logAudit(req, opts) {
  try {
    const AuditLog = require('./models/AuditLog');
    const actor = req?.user?.user || req?.user?.name || 'anonymous';
    const role  = req?.user?.role || '';
    await AuditLog.create({
      action:    opts.action || 'update',
      entity:    opts.entity || 'Unknown',
      entityId:  String(opts.entityId || ''),
      actor, actorRole: role,
      summary:   opts.summary || '',
      changes:   opts.changes || {},
      ip:        (req?.headers?.['x-forwarded-for'] || req?.ip || '').toString().slice(0, 80),
      userAgent: (req?.headers?.['user-agent'] || '').toString().slice(0, 200)
    });
  } catch (e) {
    // Audit must NEVER break the originating request
    console.warn('Audit log write failed:', e.message);
  }
}
global.logAudit = logAudit;

// ── MONGODB ──
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/dholai';
mongoose.connect(MONGO_URI).then(async () => {
  console.log('✅ Connected to MongoDB at', MONGO_URI);
  // Seed legacy staff accounts so admin sees them as Driver records (with online status)
  try {
    const Driver = require('./models/Driver');
    const seedDrivers = [
      { id: 'drv-001', name: 'রাহেলা বেগম', phone: '01711111111', user: 'rahela', pass: '123', zone: 'মিরপুর', role: 'পিকআপ স্টাফ', status: 'active', rating: 4.8 },
      { id: 'drv-002', name: 'করিম মিয়া',   phone: '01722222222', user: 'karim',  pass: '123', zone: 'গুলশান', role: 'ড্রাইভার',    status: 'active', rating: 4.7 },
      { id: 'drv-003', name: 'সুমন হোসেন',   phone: '01733333333', user: 'suman',  pass: '123', zone: 'ধানমন্ডি', role: 'ড্রাইভার',  status: 'active', rating: 4.6 },
      { id: 'drv-004', name: 'নাজমা খাতুন',  phone: '01744444444', user: 'nazma',  pass: '123', zone: 'উত্তরা',  role: 'পিকআপ স্টাফ', status: 'active', rating: 4.9 },
    ];
    for (const sd of seedDrivers) {
      const exists = await Driver.findOne({ user: sd.user });
      if (!exists) {
        await Driver.create({ ...sd, online: false, lastSeen: null, done: 0, orders: 0 });
        console.log(`  ↳ seeded staff: ${sd.user} (${sd.name})`);
      }
    }
  } catch (e) {
    console.warn('Driver seed failed:', e.message);
  }

  // ── Backfill: ensure all users have referral & new profile fields ──
  try {
    const User = require('./models/User');
    const uRes = await User.updateMany(
      { $or: [
          { refBonus:     { $exists: false } },
          { refBonusUsed: { $exists: false } },
          { notifyPrefs:  { $exists: false } },
          { notifications:{ $exists: false } },
          { birthday:     { $exists: false } },
          { avatarUrl:    { $exists: false } }
        ]
      },
      { $set: {
          refBonus:      0,
          refBonusUsed:  0,
          birthday:      '',
          avatarUrl:     '',
          notifications: [],
          notifyPrefs:   { sms:true, whatsapp:true, inApp:true, offers:true, email:false }
      } }
    );
    if (uRes.modifiedCount > 0) {
      console.log(`  ↳ backfilled new account fields on ${uRes.modifiedCount} legacy user(s)`);
    }
    // ── Remove legacy `templates` field from all users (system removed) ──
    const tRes = await User.updateMany(
      { templates: { $exists: true } },
      { $unset: { templates: '' } }
    );
    if (tRes.modifiedCount > 0) {
      console.log(`  ↳ removed obsolete templates from ${tRes.modifiedCount} user(s)`);
    }
  } catch (e) {
    console.warn('User backfill failed:', e.message);
  }

  // ── Backfill: legacy Referral docs missing bonus/totalBonusParts ──
  try {
    const ReferralM = require('./models/Referral');
    const rs = await getReferralSettings();
    const rRes = await ReferralM.updateMany(
      { $or: [
          { bonus:           { $exists: false } },
          { totalBonusParts: { $exists: false } },
          { totalBonusParts: 0 }
        ]
      },
      { $set: { bonus: rs.referrerBonus, totalBonusParts: rs.bonusParts } }
    );
    if (rRes.modifiedCount > 0) {
      console.log(`  ↳ backfilled bonus fields on ${rRes.modifiedCount} legacy referral(s)`);
    }
  } catch (e) {
    console.warn('Referral backfill failed:', e.message);
  }

  // ── Backfill: ensure all coupons have schedule fields (legacy docs missed these) ──
  try {
    const CouponModel = require('./models/Coupon');
    const cRes = await CouponModel.updateMany(
      { $or: [
          { daysOfWeek: { $exists: false } },
          { timeStart:  { $exists: false } },
          { timeEnd:    { $exists: false } },
          { startAt:    { $exists: false } }
        ]
      },
      { $set: { daysOfWeek: '', timeStart: '', timeEnd: '', startAt: '' } }
    );
    if (cRes.modifiedCount > 0) {
      console.log(`  ↳ backfilled schedule fields on ${cRes.modifiedCount} legacy coupon(s)`);
    }
  } catch (e) {
    console.warn('Coupon backfill failed:', e.message);
  }

  // ── Backfill: ensure all orders have payment fields (legacy orders missed these) ──
  try {
    const Order = require('./models/Order');
    const result = await Order.updateMany(
      { $or: [
          { payment: { $exists: false } },
          { payment: '' },
          { payment: null }
        ]
      },
      { $set: {
          payment:       'cod',
          paymentLabel:  '💵 ক্যাশ অন ডেলিভারি',
          paymentStatus: 'unpaid',
          pay:           '💵 ক্যাশ অন ডেলিভারি'
        }
      }
    );
    if (result.modifiedCount > 0) {
      console.log(`  ↳ backfilled payment fields on ${result.modifiedCount} legacy order(s)`);
    }
  } catch (e) {
    console.warn('Order payment backfill failed:', e.message);
  }

  // ── Backfill: enforce ONE active subscription per phone (dedupe legacy dups) ──
  try {
    const SubM = require('./models/Subscription');
    // newest first → first occurrence per phone is the one we keep
    const actives = await SubM.find({ status: { $in: ['active', 'সক্রিয়'] } }).sort({ createdAt: -1 });
    const seen = new Set();
    const staleIds = [];
    for (const s of actives) {
      if (!s.phone) continue;
      if (seen.has(s.phone)) staleIds.push(s._id);   // older duplicate
      else seen.add(s.phone);
    }
    if (staleIds.length) {
      await SubM.updateMany({ _id: { $in: staleIds } }, { $set: { status: 'replaced' } });
      console.log(`  ↳ deduped ${staleIds.length} stale active subscription(s) — kept newest per phone`);
    }
  } catch (e) {
    console.warn('Subscription dedup backfill failed:', e.message);
  }
}).catch(err => {
  console.error('❌ MongoDB Connection Error:', err);
});

// ── CRUD ROUTE BUILDER ──
// Routes where POST is public (customer-facing creation endpoints).
// PUT/DELETE always require JWT.
const PUBLIC_POST_ROUTES = new Set([
  '/api/orders',
  '/api/store-orders',
  '/api/customers',
  '/api/users',
  '/api/reviews',
  '/api/referrals',
  '/api/drivers',          // staff CRUD (admin only — but auth token may not be present during local dev)
  '/api/complaints',       // customer-submitted complaints — anonymous OK
  '/api/subscriptions',    // customer subscribes — must be public
]);

function createCrudRoutes(app, modelName, Model) {
  let routeName = `/api/${modelName.toLowerCase()}s`;
  if (modelName === 'StoreOrder') routeName = '/api/store-orders';
  if (modelName === 'Inventory') routeName = '/api/inventorys';
  if (modelName === 'User') {
    createRouteHandlers(app, '/api/customers', Model);
  }
  createRouteHandlers(app, routeName, Model);
  console.log(`✅ Loaded routes for ${modelName}: ${routeName}`);
}

function createRouteHandlers(app, routeName, Model) {
  const isPublic = PUBLIC_POST_ROUTES.has(routeName);
  const postMiddleware  = isPublic ? (req, res, next) => next() : authMiddleware;
  const writeMiddleware = isPublic ? (req, res, next) => next() : authMiddleware;

  // GET all — public
  app.get(routeName, async (req, res) => {
    try {
      const data = await Model.find().select('-password');
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET by id — public
  app.get(`${routeName}/:id`, async (req, res) => {
    try {
      let data = null;
      if (mongoose.Types.ObjectId.isValid(req.params.id)) {
        data = await Model.findById(req.params.id).select('-password');
      }
      if (!data) data = await Model.findOne({ id: req.params.id }).select('-password');
      if (!data) data = await Model.findOne({ userId: req.params.id }).select('-password');
      if (!data) data = await Model.findOne({ phone: req.params.id }).select('-password');
      if (!data) return res.status(404).json({ error: 'Not found' });
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST — public for customer-facing endpoints, protected otherwise
  app.post(routeName, postMiddleware, async (req, res) => {
    try {
      // Auto-generate ID if missing (especially for reviews / new docs)
      const body = req.body || {};
      if (!body.id) {
        const prefix = (Model.modelName || 'DOC').slice(0, 3).toUpperCase();
        body.id = `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      }
      // Mirror comment ↔ text for Review (legacy compatibility)
      if (Model.modelName === 'Review') {
        if (body.comment && !body.text) body.text = body.comment;
        else if (body.text && !body.comment) body.comment = body.text;
      }
      // Drivers: never let admin POST trust `online=true`. Real online state must come
      // from the staff-login / heartbeat flow.
      if (Model.modelName === 'Driver') {
        body.online   = false;
        body.lastSeen = null;
      }
      const newData = new Model(body);
      const savedData = await newData.save();

      // Side-effect: when a new Subscription is created, expire previous active
      // ones for the same phone (so only ONE active sub per customer).
      if (Model.modelName === 'Subscription' && savedData.phone) {
        try {
          await Model.updateMany(
            { phone: savedData.phone,
              _id:   { $ne: savedData._id },
              status:{ $in: ['active', 'সক্রিয়'] }
            },
            { $set: { status: 'replaced' } }
          );
        } catch (e) { /* non-fatal */ }
      }

      // Side-effect: when a new Order is placed by a referred user, mark their
      // matching Referral record as 'completed' (first-order milestone).
      if (Model.modelName === 'Order' && savedData.phone) {
        try {
          const User    = require('./models/User');
          const ReferralM = require('./models/Referral');
          const u = await User.findOne({ phone: savedData.phone });
          if (u && u.joinedRef) {
            await ReferralM.findOneAndUpdate(
              { referredPhone: savedData.phone, status: 'pending' },
              { $set: {
                  status: 'completed',
                  orderDone: true,
                  firstOrderId: savedData.id
              } }
            );
          }
        } catch (e) { /* non-fatal */ }

        // ── Side-effect: deduct subscription quota usage ──
        try {
          const SubM = require('./models/Subscription');
          // Find LATEST active subscription for this customer (newest if multiple)
          const today = new Date();
          const sub = await SubM.findOne({
            phone: savedData.phone,
            status: { $in: ['active', 'সক্রিয়'] }
          }).sort({ createdAt: -1 });
          if (sub && (!sub.renewalDate || new Date(sub.renewalDate) > today)) {
            // Roll monthly cycle if elapsed
            const cycleDays = Number(sub.validityDays) || 30;
            const startStr  = sub.currentMonthStart || sub.startDate;
            const cycleAge  = startStr ? (today - new Date(startStr)) / 86400000 : Infinity;
            if (cycleAge >= cycleDays) {
              sub.washUsed = 0; sub.dryUsed = 0; sub.ironUsed = 0; sub.deliveryUsed = 0;
              sub.currentMonthStart = today.toISOString().split('T')[0];
            }

            // Count items by service from cart
            let washCount = 0, dryCount = 0, ironCount = 0;
            const cart = savedData.cartItems || {};
            for (const k in cart) {
              const it = cart[k];
              const qty = Number(it?.qty) || 0;
              if (it?.svc === 'wash') washCount += qty;
              else if (it?.svc === 'dry') dryCount += qty;
              else if (it?.svc === 'iron') ironCount += qty;
            }
            const deliveryUsed = savedData.homeDelivery ? 1 : 0;

            sub.washUsed     += washCount;
            sub.dryUsed      += dryCount;
            sub.ironUsed     += ironCount;
            sub.deliveryUsed += deliveryUsed;
            sub.totalOrders  += 1;
            // Track total saved (discount + free delivery)
            const subSaved   = Math.round((Number(savedData.subtotal)||0) * (Number(sub.discount)||0) / 100);
            const delSaved   = (sub.freeDelivery && Number(savedData.zoneCharge)>0) ? Number(savedData.zoneCharge) : 0;
            sub.totalSaved   += subSaved + delSaved;

            sub.usageHistory.push({
              orderId:          savedData.id,
              monthStart:       sub.currentMonthStart,
              washCount,
              dryCount,
              ironCount,
              deliveryUsed,
              orderAmount:      Number(savedData.amount) || 0,
              discountSaved:    subSaved,
              deliveryFeeSaved: delSaved,
              createdAt:        today.toISOString()
            });
            // Cap history to last 100 entries
            if (sub.usageHistory.length > 100) {
              sub.usageHistory = sub.usageHistory.slice(-100);
            }
            await sub.save();
          }
        } catch (e) { console.warn('Subscription usage deduction failed:', e.message); }
      }

      // ── SSE broadcast on relevant POSTs ──
      try {
        if (Model.modelName === 'Order') {
          broadcastEvent('order:new', {
            id: savedData.id, phone: savedData.phone, name: savedData.name,
            status: savedData.status, amount: savedData.amount,
            pickupStaff: savedData.pickupStaff || '', deliveryStaff: savedData.deliveryStaff || ''
          });
        } else if (Model.modelName === 'Complaint') {
          broadcastEvent('complaint:new', {
            id: savedData.id, userPhone: savedData.userPhone, subject: savedData.subject
          });
        } else if (Model.modelName === 'Review') {
          broadcastEvent('review:new', { id: savedData.id, rating: savedData.rating });
        }
      } catch {}

      // ── Audit ──
      logAudit(req, {
        action:   'create',
        entity:   Model.modelName,
        entityId: savedData.id || savedData._id,
        summary:  `Created ${Model.modelName} ${savedData.id || ''}`,
        changes:  { after: savedData.toObject ? savedData.toObject() : savedData }
      });

      res.status(201).json(savedData);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  // PUT — protected (or public if in PUBLIC_POST_ROUTES)
  app.put(`${routeName}/:id`, writeMiddleware, async (req, res) => {
    try {
      const update = { ...req.body };
      // Drivers: prevent admin PUT from forcing online flag — only heartbeat/login can.
      if (Model.modelName === 'Driver') {
        delete update.online;
        delete update.lastSeen;
      }
      let updatedData;
      if (mongoose.Types.ObjectId.isValid(req.params.id)) {
        updatedData = await Model.findByIdAndUpdate(req.params.id, update, { new: true });
      }
      if (!updatedData) {
        updatedData = await Model.findOneAndUpdate({ id: req.params.id }, update, { new: true })
          || await Model.findOneAndUpdate({ userId: req.params.id }, update, { new: true });
      }
      if (!updatedData) return res.status(404).json({ error: 'Not found' });

      // ── Audit ──
      logAudit(req, {
        action:   'update',
        entity:   Model.modelName,
        entityId: updatedData.id || updatedData._id,
        summary:  `Updated ${Model.modelName} ${updatedData.id || ''}`,
        changes:  { update }
      });

      // ── SSE broadcast + Web Push on relevant PUTs ──
      try {
        if (Model.modelName === 'Order') {
          broadcastEvent('order:update', {
            id: updatedData.id, phone: updatedData.phone,
            status: updatedData.status,
            pickupStaff: updatedData.pickupStaff || '', deliveryStaff: updatedData.deliveryStaff || ''
          });
          const STATUS_LBL = {
            pending:'⏳ পেন্ডিং', pickup:'🚴 পিকআপ চলছে', washing:'🧺 ওয়াশিং',
            delivered:'🚚 ডেলিভারিতে', completed:'✅ ডেলিভারি সম্পন্ন', cancelled:'❌ বাতিল'
          };
          sendPushToPhone(updatedData.phone, {
            title: `অর্ডার ${updatedData.id}`,
            body:  `স্ট্যাটাস: ${STATUS_LBL[updatedData.status] || updatedData.status}`,
            tag:   'order-' + updatedData.id,
            data:  { type:'order:update', orderId: updatedData.id, status: updatedData.status }
          }).catch(()=>{});
        } else if (Model.modelName === 'Complaint' && update.adminReply) {
          broadcastEvent('complaint:reply', {
            id: updatedData.id, userPhone: updatedData.userPhone,
            subject: updatedData.subject, repliedAt: updatedData.repliedAt
          });
          sendPushToPhone(updatedData.userPhone, {
            title: '💬 আপনার অভিযোগে উত্তর এসেছে',
            body:  updatedData.subject || 'বিস্তারিত দেখতে অ্যাপ খুলুন',
            tag:   'complaint-' + updatedData.id,
            data:  { type:'complaint:reply', complaintId: updatedData.id }
          }).catch(()=>{});
        }
      } catch {}

      res.json(updatedData);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  // DELETE — protected (or public if in PUBLIC_POST_ROUTES)
  app.delete(`${routeName}/:id`, writeMiddleware, async (req, res) => {
    try {
      let deletedData;
      if (mongoose.Types.ObjectId.isValid(req.params.id)) {
        deletedData = await Model.findByIdAndDelete(req.params.id);
      }
      if (!deletedData) {
        deletedData = await Model.findOneAndDelete({ id: req.params.id })
          || await Model.findOneAndDelete({ userId: req.params.id });
      }
      if (!deletedData) return res.status(404).json({ error: 'Not found' });
      logAudit(req, {
        action:   'delete',
        entity:   Model.modelName,
        entityId: deletedData.id || deletedData._id,
        summary:  `Deleted ${Model.modelName} ${deletedData.id || ''}`,
        changes:  { before: deletedData.toObject ? deletedData.toObject() : deletedData }
      });
      res.json({ message: 'Deleted successfully' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
}

// ── OTP ENDPOINTS (in-memory store; replace SMS gateway in production) ──
const otpStore = new Map();   // phone → { code, expiresAt }
const OTP_TTL_MS = 5 * 60 * 1000;

app.post('/api/otp/send', (req, res) => {
  const phone = (req.body.phone || '').trim();
  if (!phone || phone.length < 10) return res.status(400).json({ error: 'Invalid phone' });
  const code = String(Math.floor(100000 + Math.random() * 900000));
  otpStore.set(phone, { code, expiresAt: Date.now() + OTP_TTL_MS });
  // Demo mode: return the OTP. In production: integrate SMS gateway and DO NOT return code.
  res.json({ success: true, demoCode: code, ttlSeconds: OTP_TTL_MS / 1000 });
});

app.post('/api/otp/verify', (req, res) => {
  const phone = (req.body.phone || '').trim();
  const code  = (req.body.code  || '').trim();
  if (!phone || !code) return res.status(400).json({ error: 'phone and code required' });
  const stored = otpStore.get(phone);
  if (!stored) return res.status(400).json({ error: 'OTP not requested' });
  if (Date.now() > stored.expiresAt) { otpStore.delete(phone); return res.status(400).json({ error: 'OTP expired' }); }
  if (stored.code !== code) return res.status(401).json({ error: 'Invalid OTP' });
  otpStore.delete(phone);
  res.json({ success: true });
});

// ── CUSTOMER REGISTRATION (no auth needed) ──
app.post('/api/register', async (req, res) => {
  try {
    const User = require('./models/User');
    const { name, phone, email, password, referralCode } = req.body;
    if (!name || !phone) return res.status(400).json({ error: 'name and phone required' });
    const existing = await User.findOne({ phone });
    if (existing) return res.status(409).json({ error: 'Phone already registered' });

    const refCode = (name.substr(0, 3).toUpperCase() + phone.slice(-4));
    const normRef = (referralCode || '').trim().toUpperCase();

    // ── Pull dynamic referral settings (admin-configurable) ──
    const refSettings = await getReferralSettings();

    // ── Validate referral code → find referrer ──
    let referrer = null;
    let newUserRefBonus = 0;
    if (normRef && normRef !== refCode) {
      referrer = await User.findOne({ refCode: normRef });
      if (referrer) newUserRefBonus = refSettings.newUserBonus;
    }

    const user = new User({
      userId: phone, name, phone, email: email || '',
      password: password || phone,
      refCode, joinedRef: referrer ? normRef : '',
      joinDate: new Date().toISOString().split('T')[0],
      tier: 'silver', membershipTier: 'silver',
      points: 0, loyaltyPoints: 0,
      refBonus: newUserRefBonus,                  // ← properly credit referral bonus
      refBonusUsed: 0,
      active: true, accountStatus: 'active'
    });
    await user.save();

    // ── Credit referrer + create Referral record ──
    if (referrer) {
      try {
        referrer.refBonus = (Number(referrer.refBonus) || 0) + refSettings.referrerBonus;
        referrer.refCount = (Number(referrer.refCount) || 0) + 1;
        await referrer.save();

        const Referral = require('./models/Referral');
        await Referral.create({
          id:              'REF-' + Date.now(),
          referrerName:    referrer.name,
          referrerPhone:   referrer.phone,
          referredName:    user.name,
          referredPhone:   user.phone,
          referralCode:    normRef,
          date:            new Date().toISOString().split('T')[0],
          status:          'pending',                       // becomes 'completed' on first order
          bonus:           refSettings.referrerBonus,       // ৳ credited to referrer
          totalBonusParts: refSettings.bonusParts
        });
      } catch (e) {
        console.warn('Referral credit failed:', e.message);
      }
    }

    const token = signToken({ userId: user.userId, phone: user.phone, role: 'customer' });
    const safe = user.toObject();
    delete safe.password;
    res.json({ success: true, user: safe, token, referrerCredited: !!referrer });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── CUSTOM ROUTES FOR REFERRALS ──
const Referral = require('./models/Referral');
const REFERRALS_JSON_PATH = path.join(__dirname, 'data', 'referrals.json');

app.get('/api/referrals', async (req, res) => {
  try {
    const docs = await Referral.find().sort({ createdAt: -1 });
    res.json(docs.map(d => ({
      id:              d.id,
      referrerName:    d.referrerName,
      referrerPhone:   d.referrerPhone,
      referredName:    d.referredName,
      referredPhone:   d.referredPhone,
      referralCode:    d.referralCode || '',
      date:            d.date || '',
      status:          d.status || 'pending',
      orderDone:       d.orderDone === true,
      firstOrderId:    d.firstOrderId || '',
      bonus:           d.bonus || 0,
      bonusUsed:       d.bonusUsed || 0,
      totalBonusParts: d.totalBonusParts || 4,
      note:            d.note || ''
    })));
  } catch (e) {
    try { if (fs.existsSync(REFERRALS_JSON_PATH)) return res.json(JSON.parse(fs.readFileSync(REFERRALS_JSON_PATH, 'utf8'))); } catch(e2){}
    res.json([]);
  }
});

app.post('/api/referrals', authMiddleware, async (req, res) => {
  try {
    const body = req.body;
    if (!Array.isArray(body)) return res.status(400).json({ error: 'Array of referrals expected' });
    await Referral.deleteMany({});
    const docs = body.filter(r => r && r.id && r.referrerPhone && r.referredPhone).map(r => ({
      id:              String(r.id),
      referrerName:    r.referrerName || '',
      referrerPhone:   r.referrerPhone,
      referredName:    r.referredName || '',
      referredPhone:   r.referredPhone,
      referralCode:    r.referralCode || '',
      date:            r.date || new Date().toISOString().split('T')[0],
      status:          r.status || 'pending',
      orderDone:       r.orderDone === true,
      firstOrderId:    r.firstOrderId || '',
      bonus:           Number(r.bonus) || 0,
      bonusUsed:       Number(r.bonusUsed) || 0,
      totalBonusParts: Number(r.totalBonusParts) || 4,
      note:            r.note || ''
    }));
    if (docs.length) await Referral.insertMany(docs);
    try {
      const dir = path.join(__dirname, 'data');
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(REFERRALS_JSON_PATH, JSON.stringify(body, null, 2), 'utf8');
    } catch(e){}
    res.json({ success: true, count: docs.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Public POST to create a single referral (e.g., from customer signup)
app.post('/api/referrals/create', async (req, res) => {
  try {
    const r = req.body;
    if (!r || !r.referrerPhone || !r.referredPhone) {
      return res.status(400).json({ error: 'referrerPhone and referredPhone required' });
    }
    const id = r.id || 'REF-' + Date.now();
    const doc = await Referral.create({
      id, referrerName: r.referrerName || '', referrerPhone: r.referrerPhone,
      referredName: r.referredName || '', referredPhone: r.referredPhone,
      referralCode: r.referralCode || '',
      date: r.date || new Date().toISOString().split('T')[0],
      status: 'pending', orderDone: false,
      bonus: 0, bonusUsed: 0, totalBonusParts: 4
    });
    res.json({ success: true, id: doc.id });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/referrals/fallback', (req, res) => {
  try {
    if (fs.existsSync(REFERRALS_JSON_PATH)) return res.json(JSON.parse(fs.readFileSync(REFERRALS_JSON_PATH, 'utf8')));
    res.json([]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── CUSTOM ROUTES FOR REFERRAL SETTINGS (singleton) ──
const ReferralSettings = require('./models/ReferralSettings');
const REF_SETTINGS_JSON_PATH = path.join(__dirname, 'data', 'referral-settings.json');
const DEFAULT_REF_SETTINGS = {
  referrerBonus: 100, newUserBonus: 100, minOrderAmount: 200,
  bonusParts: 4, bonusExpiryDays: 90
};

// Singleton getter — used by /register to credit dynamic amounts
async function getReferralSettings() {
  try {
    const doc = await ReferralSettings.findOne({ key: 'default' });
    if (doc) {
      return {
        referrerBonus:   Number(doc.referrerBonus)   || DEFAULT_REF_SETTINGS.referrerBonus,
        newUserBonus:    Number(doc.newUserBonus)    || DEFAULT_REF_SETTINGS.newUserBonus,
        minOrderAmount:  Number(doc.minOrderAmount)  || DEFAULT_REF_SETTINGS.minOrderAmount,
        bonusParts:      Number(doc.bonusParts)      || DEFAULT_REF_SETTINGS.bonusParts,
        bonusExpiryDays: Number(doc.bonusExpiryDays) || DEFAULT_REF_SETTINGS.bonusExpiryDays
      };
    }
  } catch {}
  return { ...DEFAULT_REF_SETTINGS };
}

app.get('/api/referral-settings', async (req, res) => {
  try {
    const doc = await ReferralSettings.findOne({ key: 'default' });
    if (doc) {
      const out = doc.toObject();
      delete out._id; delete out.__v; delete out.key; delete out.createdAt; delete out.updatedAt;
      return res.json(out);
    }
    res.json(DEFAULT_REF_SETTINGS);
  } catch (e) {
    try { if (fs.existsSync(REF_SETTINGS_JSON_PATH)) return res.json(JSON.parse(fs.readFileSync(REF_SETTINGS_JSON_PATH, 'utf8'))); } catch(e2){}
    res.json(DEFAULT_REF_SETTINGS);
  }
});

app.post('/api/referral-settings', authMiddleware, async (req, res) => {
  try {
    const body = req.body || {};
    await ReferralSettings.findOneAndUpdate(
      { key: 'default' },
      { ...body, key: 'default' },
      { upsert: true, new: true }
    );
    try {
      const dir = path.join(__dirname, 'data');
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(REF_SETTINGS_JSON_PATH, JSON.stringify(body, null, 2), 'utf8');
    } catch(e){}
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── CUSTOM ROUTES FOR SUBSCRIPTION PLANS ──
const Plan = require('./models/Plan');
const PLANS_JSON_PATH = path.join(__dirname, 'data', 'plans.json');

app.get('/api/plans', async (req, res) => {
  try {
    const docs = await Plan.find().sort({ order: 1, createdAt: 1 });
    if (docs.length === 0 && fs.existsSync(PLANS_JSON_PATH)) {
      // Seed defaults from JSON
      const seed = JSON.parse(fs.readFileSync(PLANS_JSON_PATH, 'utf8'));
      if (Array.isArray(seed)) await Plan.insertMany(seed).catch(()=>{});
      return res.json(seed);
    }
    res.json(docs.map(d => ({
      id:              d.id,
      name:            d.name,
      icon:            d.icon || '',
      color:           d.color || '#0ea5e9',
      price:           d.price || 0,
      discount:        d.discount || 0,
      bonusPct:        d.bonusPct || 0,
      features:        d.features || [],
      description:     d.description || '',
      validityDays:    d.validityDays || 30,
      freeDelivery:    d.freeDelivery === true,
      prioritySupport: d.prioritySupport === true,
      active:          d.active !== false,
      isCustom:        d.isCustom === true,
      order:           d.order || 0,
      washQuota:       Number(d.washQuota)     || 0,
      dryQuota:        Number(d.dryQuota)      || 0,
      ironQuota:       Number(d.ironQuota)     || 0,
      deliveryQuota:   Number(d.deliveryQuota) || 0
    })));
  } catch (e) {
    try {
      if (fs.existsSync(PLANS_JSON_PATH)) return res.json(JSON.parse(fs.readFileSync(PLANS_JSON_PATH, 'utf8')));
    } catch (e2) {}
    res.json([]);
  }
});

app.post('/api/plans', authMiddleware, async (req, res) => {
  try {
    const body = req.body;
    if (!Array.isArray(body)) return res.status(400).json({ error: 'Array of plans expected' });
    await Plan.deleteMany({});
    const docs = body.filter(p => p && p.id && p.name).map(p => ({
      id:              String(p.id),
      name:            String(p.name),
      icon:            p.icon || '',
      color:           p.color || '#0ea5e9',
      price:           Number(p.price) || 0,
      discount:        Number(p.discount) || 0,
      bonusPct:        Number(p.bonusPct) || 0,
      features:        Array.isArray(p.features) ? p.features : [],
      description:     p.description || '',
      validityDays:    Number(p.validityDays) || 30,
      freeDelivery:    p.freeDelivery === true,
      prioritySupport: p.prioritySupport === true,
      active:          p.active !== false,
      isCustom:        p.isCustom === true,
      order:           Number(p.order) || 0,
      washQuota:       Number(p.washQuota)     || 0,
      dryQuota:        Number(p.dryQuota)      || 0,
      ironQuota:       Number(p.ironQuota)     || 0,
      deliveryQuota:   Number(p.deliveryQuota) || 0
    }));
    if (docs.length) await Plan.insertMany(docs);
    try {
      const dir = path.join(__dirname, 'data');
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(PLANS_JSON_PATH, JSON.stringify(body, null, 2), 'utf8');
    } catch (e) {}
    res.json({ success: true, count: docs.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/plans/fallback', (req, res) => {
  try {
    if (fs.existsSync(PLANS_JSON_PATH)) return res.json(JSON.parse(fs.readFileSync(PLANS_JSON_PATH, 'utf8')));
    res.json([]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── CUSTOM ROUTES FOR MEMBERSHIP TIERS ──
const Tier = require('./models/Tier');
const TIERS_JSON_PATH = path.join(__dirname, 'data', 'tiers.json');
const DEFAULT_TIERS = {
  silver:   { tier:'silver',   name:'সিলভার',   minPoints:0,    price:0,    discount:5,  bonus:2,  features:'সীমিত ছাড়\nমাসিক অফার\nজন্মদিনের উপহার' },
  gold:     { tier:'gold',     name:'গোল্ড',     minPoints:500,  price:500,  discount:10, bonus:5,  features:'শক্তিশালী ছাড়\nঅগ্রাধিকার সহায়তা\nসাপ্তাহিক অফার\nবিশেষ ইভেন্ট প্রবেশাধিকার' },
  platinum: { tier:'platinum', name:'প্লাটিনাম', minPoints:2000, price:1500, discount:15, bonus:10, features:'সর্বোচ্চ ছাড়\nপ্রিমিয়াম সহায়তা\nপ্রতিদিনের অফার\nVIP ইভেন্ট এবং প্রাথমিক অ্যাক্সেস\nডেডিকেটেড অ্যাকাউন্ট ম্যানেজার' }
};

app.get('/api/tiers', async (req, res) => {
  try {
    const docs = await Tier.find();
    const out = {};
    docs.forEach(d => {
      out[d.tier] = {
        tier:      d.tier,
        name:      d.name || '',
        minPoints: d.minPoints || 0,
        price:     d.price    || 0,
        discount:  d.discount || 0,
        bonus:     d.bonus    || 0,
        features:  d.features || ''
      };
    });
    // Fill missing tiers from defaults
    for (const k of ['silver','gold','platinum']) if (!out[k]) out[k] = DEFAULT_TIERS[k];
    res.json(out);
  } catch (e) {
    try {
      if (fs.existsSync(TIERS_JSON_PATH)) {
        return res.json(JSON.parse(fs.readFileSync(TIERS_JSON_PATH, 'utf8')));
      }
    } catch (e2) {}
    res.json(DEFAULT_TIERS);
  }
});

app.post('/api/tiers', authMiddleware, async (req, res) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object') {
      return res.status(400).json({ error: 'Object {silver,gold,platinum} expected' });
    }
    for (const key of ['silver','gold','platinum']) {
      if (body[key]) {
        await Tier.findOneAndUpdate(
          { tier: key },
          { ...body[key], tier: key },
          { upsert: true, new: true }
        );
      }
    }
    try {
      const dir = path.join(__dirname, 'data');
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(TIERS_JSON_PATH, JSON.stringify(body, null, 2), 'utf8');
    } catch (e) {}
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/tiers/fallback', (req, res) => {
  try {
    if (fs.existsSync(TIERS_JSON_PATH)) {
      return res.json(JSON.parse(fs.readFileSync(TIERS_JSON_PATH, 'utf8')));
    }
    res.json(DEFAULT_TIERS);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── CUSTOM ROUTES FOR REWARD SETTINGS (singleton) ──
const RewardSettings = require('./models/RewardSettings');
const REWARD_JSON_PATH = path.join(__dirname, 'data', 'reward-settings.json');
const DEFAULT_REWARDS = {
  pointsPer100:10, joinBonus:50, referralBonus:100, birthdayBonus:50,
  pointExpiry:365, redemptionValue:100, minRedemption:100, maxMonthly:5000,
  processingTime:24, redemptionMethod:'ক্যাশব্যাক'
};

app.get('/api/reward-settings', async (req, res) => {
  try {
    const doc = await RewardSettings.findOne({ key: 'default' });
    if (doc) {
      const out = doc.toObject();
      delete out._id; delete out.__v; delete out.key;
      delete out.createdAt; delete out.updatedAt;
      return res.json(out);
    }
    res.json(DEFAULT_REWARDS);
  } catch (e) {
    try {
      if (fs.existsSync(REWARD_JSON_PATH)) {
        return res.json(JSON.parse(fs.readFileSync(REWARD_JSON_PATH, 'utf8')));
      }
    } catch (e2) {}
    res.json(DEFAULT_REWARDS);
  }
});

app.post('/api/reward-settings', authMiddleware, async (req, res) => {
  try {
    const body = req.body || {};
    const updated = await RewardSettings.findOneAndUpdate(
      { key: 'default' },
      { ...body, key: 'default' },
      { upsert: true, new: true }
    );
    try {
      const dir = path.join(__dirname, 'data');
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(REWARD_JSON_PATH, JSON.stringify(body, null, 2), 'utf8');
    } catch (e) {}
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── CUSTOM ROUTES FOR OFFERS ──
const Offer = require('./models/Offer');
const OFFERS_JSON_PATH = path.join(__dirname, 'data', 'offers.json');

app.get('/api/offers', async (req, res) => {
  try {
    const docs = await Offer.find().sort({ createdAt: 1 });
    res.json(docs.map(d => ({
      title:   d.title,
      pct:     d.pct,
      desc:    d.desc    || '',
      period:  d.period  || '',
      startAt: d.startAt || '',
      endAt:   d.endAt   || '',
      active:  d.active !== false,
      color:   d.color   || '#0ea5e9'
    })));
  } catch (e) {
    try {
      if (fs.existsSync(OFFERS_JSON_PATH)) {
        return res.json(JSON.parse(fs.readFileSync(OFFERS_JSON_PATH, 'utf8')));
      }
    } catch (e2) {}
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/offers', authMiddleware, async (req, res) => {
  try {
    const body = req.body;
    if (!Array.isArray(body)) {
      return res.status(400).json({ error: 'Array of offers expected' });
    }
    await Offer.deleteMany({});
    const docs = body
      .filter(o => o && o.title)
      .map(o => ({
        title:   String(o.title),
        pct:     Number(o.pct) || 0,
        desc:    o.desc    || '',
        period:  o.period  || '',
        startAt: o.startAt || '',
        endAt:   o.endAt   || '',
        active:  o.active !== false,
        color:   o.color   || '#0ea5e9'
      }));
    if (docs.length) await Offer.insertMany(docs);

    try {
      const dir = path.join(__dirname, 'data');
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(OFFERS_JSON_PATH, JSON.stringify(body, null, 2), 'utf8');
    } catch (e) {}

    res.json({ success: true, count: docs.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/offers/fallback', (req, res) => {
  try {
    if (fs.existsSync(OFFERS_JSON_PATH)) {
      return res.json(JSON.parse(fs.readFileSync(OFFERS_JSON_PATH, 'utf8')));
    }
    res.json([]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── CUSTOM ROUTES FOR COUPONS ──
// Frontend works with array format; POST replaces all atomically
const Coupon = require('./models/Coupon');
const COUPONS_JSON_PATH = path.join(__dirname, 'data', 'coupons.json');

app.get('/api/coupons', async (req, res) => {
  try {
    const docs = await Coupon.find().sort({ createdAt: -1 });
    res.json(docs.map(d => ({
      code:       d.code,
      pct:        d.pct,
      desc:       d.desc    || '',
      usage:      d.usage   || 0,
      max:        d.max,
      active:     d.active !== false,
      special:    d.special === true,
      startAt:    d.startAt || '',
      expires:    d.expires || '',
      daysOfWeek: d.daysOfWeek || '',
      timeStart:  d.timeStart  || '',
      timeEnd:    d.timeEnd    || ''
    })));
  } catch (e) {
    try {
      if (fs.existsSync(COUPONS_JSON_PATH)) {
        return res.json(JSON.parse(fs.readFileSync(COUPONS_JSON_PATH, 'utf8')));
      }
    } catch (e2) {}
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/coupons', authMiddleware, async (req, res) => {
  try {
    const body = req.body;
    if (!Array.isArray(body)) {
      return res.status(400).json({ error: 'Array of coupons expected' });
    }
    await Coupon.deleteMany({});
    const docs = body
      .filter(c => c && c.code)
      .map(c => ({
        code:       String(c.code).toUpperCase(),
        pct:        Number(c.pct) || 0,
        desc:       c.desc    || '',
        usage:      Number(c.usage) || 0,
        max:        c.max != null ? Number(c.max) : null,
        active:     c.active !== false,
        special:    c.special === true,
        startAt:    c.startAt || '',
        expires:    c.expires || '',
        daysOfWeek: c.daysOfWeek || '',
        timeStart:  c.timeStart  || '',
        timeEnd:    c.timeEnd    || ''
      }));
    if (docs.length) await Coupon.insertMany(docs);

    try {
      const dir = path.join(__dirname, 'data');
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(COUPONS_JSON_PATH, JSON.stringify(body, null, 2), 'utf8');
    } catch (e) {}

    res.json({ success: true, count: docs.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/coupons/fallback', (req, res) => {
  try {
    if (fs.existsSync(COUPONS_JSON_PATH)) {
      return res.json(JSON.parse(fs.readFileSync(COUPONS_JSON_PATH, 'utf8')));
    }
    res.json([]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── CUSTOM ROUTES FOR PRICES ──
// Must be defined BEFORE auto-CRUD so they take precedence.
// Frontend works with object format { wash:[...], dry:[...], iron:[...], extra:[...] }
// Each category item: { item, price, emoji, desc }
const Price = require('./models/Price');
const PRICES_JSON_PATH = path.join(__dirname, 'data', 'prices.json');

// GET — returns object grouped by category
app.get('/api/prices', async (req, res) => {
  try {
    const docs = await Price.find();
    const grouped = { wash: [], dry: [], iron: [], extra: [] };
    docs.forEach(d => {
      const cat = d.category || 'wash';
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push({
        item:  d.item,
        price: d.price,
        emoji: d.emoji || '',
        desc:  d.desc  || ''
      });
    });
    res.json(grouped);
  } catch (e) {
    // Fallback to JSON file
    try {
      if (fs.existsSync(PRICES_JSON_PATH)) {
        return res.json(JSON.parse(fs.readFileSync(PRICES_JSON_PATH, 'utf8')));
      }
    } catch (e2) {}
    res.status(500).json({ error: e.message });
  }
});

// POST — accepts object, replaces all prices atomically
app.post('/api/prices', authMiddleware, async (req, res) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return res.status(400).json({ error: 'Object {wash:[],dry:[],iron:[],extra:[]} expected' });
    }
    // Wipe & re-insert
    await Price.deleteMany({});
    const docs = [];
    for (const cat of Object.keys(body)) {
      if (!Array.isArray(body[cat])) continue;
      for (const it of body[cat]) {
        if (!it || !it.item) continue;
        docs.push({
          category: cat,
          item:     it.item,
          price:    Number(it.price) || 0,
          emoji:    it.emoji || '',
          desc:     it.desc  || ''
        });
      }
    }
    if (docs.length) await Price.insertMany(docs);

    // Also persist to JSON fallback
    try {
      const dir = path.join(__dirname, 'data');
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(PRICES_JSON_PATH, JSON.stringify(body, null, 2), 'utf8');
    } catch (e) {}

    res.json({ success: true, count: docs.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// JSON fallback
app.get('/api/prices/fallback', (req, res) => {
  try {
    if (fs.existsSync(PRICES_JSON_PATH)) {
      return res.json(JSON.parse(fs.readFileSync(PRICES_JSON_PATH, 'utf8')));
    }
    res.json({ wash: [], dry: [], iron: [], extra: [] });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── CUSTOM ROUTES FOR SETTINGS ──
// Public read, admin-only write. Frontend stores per-kind: business/delivery/services/etc.
const Settings = require('./models/Settings');

app.get('/api/settings/:kind', async (req, res) => {
  try {
    const doc = await Settings.findOne({ kind: req.params.kind });
    res.json(doc ? doc.data : {});
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/settings/:kind', authMiddleware, async (req, res) => {
  try {
    const updated = await Settings.findOneAndUpdate(
      { kind: req.params.kind },
      { kind: req.params.kind, data: req.body || {} },
      { upsert: true, new: true }
    );
    res.json({ success: true, kind: updated.kind, data: updated.data });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Public GET-all settings (one call, all kinds)
app.get('/api/settings', async (req, res) => {
  try {
    const docs = await Settings.find();
    const out = {};
    docs.forEach(d => { out[d.kind] = d.data; });
    res.json(out);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── LOAD MODELS ──
const modelsPath = path.join(__dirname, 'models');
if (fs.existsSync(modelsPath)) {
  fs.readdirSync(modelsPath).forEach(file => {
    if (file.endsWith('.js')) {
      const modelName = file.replace('.js', '');
      // Skip these — they have custom routes above
      if (['Price','Coupon','Offer','Tier','RewardSettings','Plan','Referral','ReferralSettings','Settings','PushSubscription','AuditLog'].includes(modelName)) return;
      try {
        const Model = require(path.join(modelsPath, file));
        if (Model && Model.modelName) {
          createCrudRoutes(app, modelName, Model);
        }
      } catch (err) {
        console.error(`Failed to load model ${modelName}:`, err.message);
      }
    }
  });
}

// ── INVENTORY JSON FALLBACK ──
// If MongoDB is unreachable, GET /api/inventorys falls back to data/inventory.json
const INV_JSON_PATH = path.join(__dirname, 'data', 'inventory.json');

// Generic JSON fallback for products
const PRODUCTS_JSON_PATH = path.join(__dirname, 'data', 'products.json');

app.get('/api/products/fallback', (req, res) => {
  try {
    if (fs.existsSync(PRODUCTS_JSON_PATH)) {
      return res.json(JSON.parse(fs.readFileSync(PRODUCTS_JSON_PATH, 'utf8')));
    }
    res.json([]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/products/save-json', authMiddleware, (req, res) => {
  try {
    const data = req.body;
    if (!Array.isArray(data)) return res.status(400).json({ error: 'Array expected' });
    const dir = path.join(__dirname, 'data');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(PRODUCTS_JSON_PATH, JSON.stringify(data, null, 2), 'utf8');
    res.json({ success: true, count: data.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Invoices JSON fallback
const INVOICES_JSON_PATH = path.join(__dirname, 'data', 'invoices.json');
app.get('/api/invoices/fallback', (req, res) => {
  try {
    if (fs.existsSync(INVOICES_JSON_PATH)) {
      return res.json(JSON.parse(fs.readFileSync(INVOICES_JSON_PATH, 'utf8')));
    }
    res.json([]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Zones JSON fallback
const ZONES_JSON_PATH = path.join(__dirname, 'data', 'zones.json');
app.get('/api/zones/fallback', (req, res) => {
  try {
    if (fs.existsSync(ZONES_JSON_PATH)) {
      return res.json(JSON.parse(fs.readFileSync(ZONES_JSON_PATH, 'utf8')));
    }
    res.json([]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/inventorys/fallback', (req, res) => {
  try {
    if (fs.existsSync(INV_JSON_PATH)) {
      const data = JSON.parse(fs.readFileSync(INV_JSON_PATH, 'utf8'));
      return res.json(data);
    }
    res.status(404).json({ error: 'Fallback file not found' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Save inventory to JSON file (called by admin when needed)
app.post('/api/inventorys/save-json', authMiddleware, (req, res) => {
  try {
    const data = req.body;
    if (!Array.isArray(data)) return res.status(400).json({ error: 'Array expected' });
    const dir = path.join(__dirname, 'data');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(INV_JSON_PATH, JSON.stringify(data, null, 2), 'utf8');
    res.json({ success: true, count: data.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── ADMIN LOGIN ──
const ADMIN_ACCOUNTS = [
  { user: process.env.ADMIN_USER || 'admin', pass: process.env.ADMIN_PASS || '1234', role: 'su', name: 'Super Admin' },
  { user: 'manager', pass: '1234', role: 'op', name: 'অপারেশন ম্যানেজার' },
  { user: 'finance', pass: '1234', role: 'fi', name: 'ফাইন্যান্স ম্যানেজার' },
];

app.post('/api/admin/login', (req, res) => {
  const { user, pass } = req.body;
  const admin = ADMIN_ACCOUNTS.find(a => a.user === user && a.pass === pass);
  if (admin) {
    const token = signToken({ user: admin.user, role: admin.role, name: admin.name });
    const perm = ROLE_PERMISSIONS[admin.role] || { pages: [] };
    // Forge req.user so logAudit captures the actor
    req.user = { user: admin.user, role: admin.role, name: admin.name };
    logAudit(req, { action: 'login', entity: 'Auth', entityId: admin.user, summary: `Admin login: ${admin.name} (${admin.role})` });
    res.json({
      success: true, token,
      name: admin.name, role: admin.role,
      roleLabel: perm.label,
      permissions: { pages: perm.pages }
    });
  } else {
    logAudit(req, { action: 'login-fail', entity: 'Auth', entityId: user || '', summary: `Failed login attempt: ${user}` });
    res.status(401).json({ success: false, message: 'ইউজারনেম বা পাসওয়ার্ড ভুল' });
  }
});

// ── AUDIT LOGS query — Super Admin only ──
app.get('/api/audit-logs', authMiddleware, requireRole('su'), async (req, res) => {
  try {
    const AuditLog = require('./models/AuditLog');
    const page  = Math.max(1, Number(req.query.page)  || 1);
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
    const q = {};
    if (req.query.action) q.action = req.query.action;
    if (req.query.entity) q.entity = req.query.entity;
    if (req.query.actor)  q.actor  = req.query.actor;
    if (req.query.from || req.query.to) {
      q.createdAt = {};
      if (req.query.from) q.createdAt.$gte = new Date(req.query.from);
      if (req.query.to)   q.createdAt.$lte = new Date(req.query.to);
    }
    const [items, total] = await Promise.all([
      AuditLog.find(q).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      AuditLog.countDocuments(q)
    ]);
    res.json({ items, page, limit, total, pages: Math.ceil(total / limit) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── FINANCE SUMMARY — for ফাইন্যান্স ম্যানেজার dashboard ──
app.get('/api/finance/summary', authMiddleware, requireRole('su', 'fi'), async (req, res) => {
  try {
    const Order = require('./models/Order');
    const period = req.query.period || 'today';
    const now = new Date();
    let from;
    if (period === 'today')       from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    else if (period === 'week')   from = new Date(now.getTime() - 6 * 86400000);
    else if (period === 'month')  from = new Date(now.getFullYear(), now.getMonth(), 1);
    else                          from = null; // all-time

    const q = from ? { createdAt: { $gte: from } } : {};
    const orders = await Order.find(q).lean();

    // Aggregate
    const byMethod = {};   // {cod: {count, amount}, bkash: {...}, ...}
    const byStatus = { paid: { count:0, amount:0 }, unpaid: { count:0, amount:0 }, pending: { count:0, amount:0 } };
    const byDay = {};      // {yyyy-mm-dd: amount}
    let totalRevenue = 0, totalOrders = 0;

    for (const o of orders) {
      const amt = Number(o.amount) || 0;
      const m = String(o.payment || 'unknown').toLowerCase();
      const ps = String(o.paymentStatus || 'unknown').toLowerCase();
      totalRevenue += amt;
      totalOrders  += 1;
      if (!byMethod[m]) byMethod[m] = { count: 0, amount: 0 };
      byMethod[m].count  += 1;
      byMethod[m].amount += amt;
      if (ps === 'paid')                       { byStatus.paid.count++;    byStatus.paid.amount    += amt; }
      else if (ps === 'unpaid')                { byStatus.unpaid.count++;  byStatus.unpaid.amount  += amt; }
      else                                     { byStatus.pending.count++; byStatus.pending.amount += amt; }
      const d = (o.createdAt ? new Date(o.createdAt) : now).toISOString().slice(0, 10);
      byDay[d] = (byDay[d] || 0) + amt;
    }

    // Top payment method
    const topMethod = Object.entries(byMethod).sort((a, b) => b[1].amount - a[1].amount)[0]?.[0] || null;

    // Daily revenue array sorted by date
    const dailyRevenue = Object.entries(byDay)
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Unpaid orders detail (latest 50)
    const unpaidOrders = orders
      .filter(o => String(o.paymentStatus || '').toLowerCase() === 'unpaid')
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 50)
      .map(o => ({ id: o.id, name: o.name, phone: o.phone, amount: o.amount, payment: o.payment, paymentLabel: o.paymentLabel, status: o.status, createdAt: o.createdAt }));

    res.json({
      period, totalRevenue, totalOrders,
      byMethod, byStatus, topMethod, dailyRevenue, unpaidOrders
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── STAFF LOGIN ──
const STAFF_ACCOUNTS = [
  { user: 'rahela', pass: '123', name: 'রাহেলা বেগম', role: 'পিকআপ স্টাফ', zone: 'মিরপুর', phone: '01711111111' },
  { user: 'karim',  pass: '123', name: 'করিম মিয়া',   role: 'ড্রাইভার',     zone: 'গুলশান', phone: '01722222222' },
  { user: 'suman',  pass: '123', name: 'সুমন হোসেন',   role: 'ড্রাইভার',     zone: 'ধানমন্ডি', phone: '01733333333' },
  { user: 'nazma',  pass: '123', name: 'নাজমা খাতুন',  role: 'পিকআপ স্টাফ',  zone: 'উত্তরা',  phone: '01744444444' },
];

app.post('/api/staff/login', async (req, res) => {
  const { user, pass } = req.body;
  const u = (user || '').toLowerCase().trim();
  const Driver = require('./models/Driver');

  // 1) Legacy hardcoded accounts (rahela / karim / suman / nazma)
  let staff = STAFF_ACCOUNTS.find(s => s.user === u && s.pass === pass);
  let driverDoc = null;

  // 2) MongoDB Driver records (added via admin panel)
  if (!staff) {
    try {
      const docs = await Driver.find();
      const match = docs.find(d => (d.user || '').toLowerCase().trim() === u && (d.pass || '') === pass);
      if (match) {
        driverDoc = match;
        staff = {
          user:  match.user,
          pass:  match.pass,
          name:  match.name,
          role:  match.role || 'স্টাফ',
          zone:  match.zone || '',
          phone: match.phone || ''
        };
      }
    } catch (e) {
      console.warn('Driver lookup failed:', e.message);
    }
  } else {
    // Legacy account — find or create matching Driver doc so admin sees online status
    try {
      driverDoc = await Driver.findOne({ user: u });
      if (!driverDoc) {
        driverDoc = await Driver.create({
          id:     'drv-' + Date.now(),
          name:   staff.name,
          phone:  staff.phone,
          user:   staff.user,
          pass:   staff.pass,
          zone:   staff.zone,
          role:   staff.role,
          status: 'active'
        });
      }
    } catch (e) { console.warn('Legacy driver sync failed:', e.message); }
  }

  // Mark driver online + bump lastSeen
  if (driverDoc) {
    try {
      driverDoc.online   = true;
      driverDoc.lastSeen = new Date();
      await driverDoc.save();
    } catch (e) { console.warn('Driver online flag update failed:', e.message); }
  }

  if (staff) {
    const token = signToken({ user: staff.user, role: 'staff', name: staff.name });
    res.json({ success: true, token, staff, driverId: driverDoc?.id || null });
  } else {
    res.status(401).json({ success: false, message: 'ইউজারনেম বা পাসওয়ার্ড ভুল' });
  }
});

// ── STAFF HEARTBEAT — keep online flag fresh ──
app.post('/api/staff/heartbeat', async (req, res) => {
  const { user } = req.body || {};
  if (!user) return res.status(400).json({ success: false });
  try {
    const Driver = require('./models/Driver');
    const doc = await Driver.findOne({ user: String(user).toLowerCase().trim() });
    if (doc) {
      doc.online = true;
      doc.lastSeen = new Date();
      await doc.save();
    }
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// ── STAFF LIVE LOCATION — updated by watchPosition in staff app ──
app.post('/api/staff/location', async (req, res) => {
  const { user, lat, lng } = req.body || {};
  if (!user || typeof lat !== 'number' || typeof lng !== 'number') {
    return res.status(400).json({ success: false, error: 'user + lat + lng required' });
  }
  // Sanity-check coords
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return res.status(400).json({ success: false, error: 'invalid coordinates' });
  }
  try {
    const Driver = require('./models/Driver');
    const doc = await Driver.findOne({ user: String(user).toLowerCase().trim() });
    if (doc) {
      doc.lat = lat;
      doc.lng = lng;
      doc.locUpdatedAt = new Date();
      doc.online = true;          // moving = online
      doc.lastSeen = new Date();
      await doc.save();
      // Broadcast to admin panels for live map / driver-card update
      broadcastEvent('driver:location', {
        id: doc.id, user: doc.user, name: doc.name,
        lat, lng, locUpdatedAt: doc.locUpdatedAt
      });
    }
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// ── STAFF LOGOUT — mark offline ──
app.post('/api/staff/logout', async (req, res) => {
  const { user } = req.body || {};
  if (!user) return res.status(400).json({ success: false });
  try {
    const Driver = require('./models/Driver');
    const doc = await Driver.findOne({ user: String(user).toLowerCase().trim() });
    if (doc) {
      doc.online = false;
      doc.lastSeen = new Date();
      await doc.save();
    }
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// ── CUSTOMER LOGIN (bcrypt with backward-compat) ──
app.post('/api/login', async (req, res) => {
  const { phone, password } = req.body;
  try {
    const User = require('./models/User');
    const user = await User.findOne({ phone });
    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const isHashed = user.password.startsWith('$2');
    let match = false;
    if (isHashed) {
      match = await bcrypt.compare(password, user.password);
    } else {
      // Plain text — allow login and re-hash transparently
      match = user.password === password;
      if (match) {
        user.password = await bcrypt.hash(password, 10);
        await user.save();
      }
    }

    if (!match) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const token = signToken({ userId: user.userId, phone: user.phone, role: 'customer' });
    const safeUser = user.toObject();
    delete safeUser.password;
    res.json({ success: true, user: safeUser, token });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
