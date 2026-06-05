# 🔗 ইন্টিগ্রেশন গাইড

## দ্রুত লিংক

### 1. নেভিগেশন মেনুতে যোগ করুন

যেকোনো HTML পৃষ্ঠায় আপনার নেভিগেশন মেনুতে এটি যোগ করুন:

```html
<nav>
  <a href="dholai-customer.html">গ্রাহক</a>
  <a href="dholai-account.html">আমার অ্যাকাউন্ট</a>  <!-- নতুন -->
  <a href="dholai-admin.html">অ্যাডমিন</a>
</nav>
```

### 2. গ্রাহক পৃষ্ঠায় লিংক যোগ করুন

`dholai-customer.html` এর শেষে যোগ করুন:

```html
<div style="margin-top: 40px; padding: 20px; background: #e0f2fe; border-radius: 12px; text-align: center;">
  <p style="margin-bottom: 12px;">আপনার অ্যাকাউন্ট ম্যানেজ করুন এবং রিভিউ পড়ুন</p>
  <a href="dholai-account.html" style="
    display: inline-block;
    padding: 12px 24px;
    background: #0369a1;
    color: white;
    border-radius: 6px;
    text-decoration: none;
    font-weight: 600;
  ">আমার অ্যাকাউন্ট</a>
</div>
```

### 3. অর্ডার সম্পন্ন হলে রিডিরেক্ট করুন

যখন অর্ডার সফলভাবে তৈরি হয়, এই কোড চালান:

```javascript
// অর্ডার সম্পন্ন হওয়ার পরে
const userId = localStorage.getItem('userId');

// পয়েন্ট যোগ করুন এবং অ্যাকাউন্টে রিডিরেক্ট করুন
fetch('http://localhost:3000/api/customers/' + userId + '/orders', {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    orderId: orderData.id,
    amount: orderData.total
  })
}).then(res => res.json())
  .then(data => {
    alert('অর্ডার সফল! পয়েন্ট যোগ করা হয়েছে।');
    window.location.href = 'dholai-account.html#orders-tab';
  });
```

### 4. প্রতিটি অর্ডারে রিভিউ বাটন যোগ করুন

আপনার অর্ডার ডিসপ্লে কোডে এটি যোগ করুন:

```html
<button onclick="openReviewModal('ORDER_ID_HERE')">রিভিউ লিখুন</button>

<script>
function openReviewModal(orderId) {
  // ইউজার আইডি চেক করুন
  const userId = localStorage.getItem('userId');
  if (!userId) {
    alert('প্রথমে লগইন করুন');
    return;
  }
  
  // অ্যাকাউন্ট পৃষ্ঠায় রিভিউ ট্যাব খুলুন
  window.location.href = 'dholai-account.html?review=' + orderId;
}
</script>
```

---

## JavaScript API ব্যবহার করুন

### একা-সেবা (Standalone) হিসাবে ব্যবহার করুন

আপনার পৃষ্ঠায় এই ফাংশনগুলি যোগ করুন:

```javascript
const CUSTOMERS_API = 'http://localhost:3000/api';

// লগইন ফাংশন
async function customerLogin(phone, password) {
  const res = await fetch(`${CUSTOMERS_API}/customers/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, password })
  });
  return res.json();
}

// প্রোফাইল পান
async function getProfile(userId) {
  const res = await fetch(`${CUSTOMERS_API}/customers/${userId}`);
  return res.json();
}

// রিভিউ তৈরি করুন
async function createReview(orderId, userId, userName, rating, text) {
  const res = await fetch(`${CUSTOMERS_API}/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId, userId, userName, rating, text
    })
  });
  return res.json();
}

// ব্যবহার করুন
const user = await customerLogin('01711041131', 'pass123');
localStorage.setItem('userId', user.user.userId);
```

---

## HTML উপাদান সংহত করুন

### মিনি প্রোফাইল উইজেট

কোনো পৃষ্ঠায় এই কোড যোগ করুন:

```html
<div id="userProfile" style="
  display: none;
  padding: 12px;
  background: #e0f2fe;
  border-radius: 8px;
  margin-bottom: 16px;
">
  <div style="display: flex; justify-content: space-between; align-items: center;">
    <div>
      <p style="font-weight: 600; margin: 0;">সুস্বাগতম, <span id="userNameDisplay"></span></p>
      <p style="color: #64748b; margin: 0; font-size: 12px;">
        পয়েন্ট: <strong id="userPointsDisplay">0</strong>
      </p>
    </div>
    <div style="display: flex; gap: 8px;">
      <a href="dholai-account.html" style="
        padding: 8px 16px;
        background: #0369a1;
        color: white;
        border-radius: 4px;
        text-decoration: none;
        font-size: 12px;
      ">অ্যাকাউন্ট</a>
      <button onclick="logoutUser()" style="
        padding: 8px 16px;
        background: #dc2626;
        color: white;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        font-size: 12px;
      ">লগ আউট</button>
    </div>
  </div>
</div>

<script>
const userId = localStorage.getItem('userId');

if (userId) {
  // প্রোফাইল লোড করুন
  fetch(`http://localhost:3000/api/customers/${userId}`)
    .then(r => r.json())
    .then(user => {
      document.getElementById('userProfile').style.display = 'block';
      document.getElementById('userNameDisplay').textContent = user.name;
      document.getElementById('userPointsDisplay').textContent = user.loyaltyPoints;
    });
}

function logoutUser() {
  localStorage.removeItem('userId');
  location.reload();
}
</script>
```

---

## ড্যাশবোর্ড সিঙ্ক করুন

### dholai-admin.html এ সব গ্রাহক দেখান

```html
<div id="customersTable"></div>

<script>
async function loadAllCustomers() {
  const res = await fetch('http://localhost:3000/api/customers');
  const customers = await res.json();
  
  let html = '<table border="1" style="width: 100%; border-collapse: collapse;">';
  html += '<tr><th>নাম</th><th>ফোন</th><th>অর্ডার</th><th>খরচ</th><th>পয়েন্ট</th><th>সদস্যপদ</th></tr>';
  
  customers.forEach(customer => {
    html += `<tr>
      <td>${customer.name}</td>
      <td>${customer.phone}</td>
      <td>${customer.totalOrders}</td>
      <td>${customer.totalSpent} ৳</td>
      <td>${customer.loyaltyPoints}</td>
      <td>${customer.membershipTier}</td>
    </tr>`;
  });
  
  html += '</table>';
  document.getElementById('customersTable').innerHTML = html;
}

loadAllCustomers();
</script>
```

---

## ইমেইল বিজ্ঞপ্তি পাঠান

যখন নতুন রিভিউ তৈরি হয়, ইমেইল পাঠান:

```javascript
// server.js এ যোগ করুন (nodemailer ব্যবহার করে)
const nodemailer = require('nodemailer');

app.post('/api/reviews', (req, res) => {
  // ... রিভিউ তৈরির কোড ...
  
  // ইমেইল পাঠান (ঐচ্ছিক)
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: 'your-email@gmail.com',
      pass: 'your-password'
    }
  });

  const mailOptions = {
    from: 'your-email@gmail.com',
    to: 'admin@dholai.com',
    subject: `নতুন রিভিউ: ${newReview.orderId}`,
    text: `গ্রাহক: ${newReview.userName}\nরেটিং: ${newReview.rating}⭐\nমন্তব্য: ${newReview.text}`
  };

  transporter.sendMail(mailOptions, (err, info) => {
    if (err) console.error(err);
    else console.log('Email sent');
  });
});
```

---

## শর্তাধীন রিডিরেক্ট

### নতুন ব্যবহারকারীকে সরাসরি রিভিউতে নিয়ে যান

```javascript
// যখন গ্রাহক প্রথম অর্ডার সম্পন্ন করে
const isFirstOrder = userData.totalOrders === 1;

if (isFirstOrder && userData.totalOrders > 0) {
  // প্রথম অর্ডারের পরে
  setTimeout(() => {
    alert('আপনার অভিজ্ঞতা সম্পর্কে একটি রিভিউ দিন!');
    window.location.href = 'dholai-account.html?tab=reviews';
  }, 2000);
}
```

---

## রিয়েল-টাইম আপডেট

### পোল করুন (প্রতি ৩০ সেকেন্ডে আপডেট চেক করুন)

```javascript
setInterval(async () => {
  const userId = localStorage.getItem('userId');
  if (!userId) return;
  
  const user = await fetch(`http://localhost:3000/api/customers/${userId}`)
    .then(r => r.json());
  
  // UI আপডেট করুন
  document.getElementById('userPointsDisplay').textContent = user.loyaltyPoints;
  
  // নতুন পয়েন্ট পেলে জানান
  if (user.loyaltyPoints > lastKnownPoints) {
    alert(`🎉 ${user.loyaltyPoints - lastKnownPoints} নতুন পয়েন্ট!`);
    lastKnownPoints = user.loyaltyPoints;
  }
}, 30000);

let lastKnownPoints = 0;
```

---

## ডেটা সিঙ্ক করুন

### অফলাইনে সংরক্ষণ করুন

```javascript
// অর্ডার তৈরির পরে স্থানীয় সংরক্ষণ
const order = {
  id: 'STR-' + Date.now(),
  amount: 1200,
  date: new Date().toISOString(),
  synced: false
};

let offlineOrders = JSON.parse(localStorage.getItem('offlineOrders') || '[]');
offlineOrders.push(order);
localStorage.setItem('offlineOrders', JSON.stringify(offlineOrders));

// যখন অনলাইন হোন, সিঙ্ক করুন
async function syncOfflineOrders() {
  const orders = JSON.parse(localStorage.getItem('offlineOrders') || '[]');
  
  for (const order of orders) {
    if (!order.synced) {
      await fetch('http://localhost:3000/api/customers/' + userId + '/orders', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order)
      });
      order.synced = true;
    }
  }
  
  localStorage.setItem('offlineOrders', JSON.stringify(orders));
}
```

---

## সিকিউরিটি টিপস

### 1. API কী ব্যবহার করুন

```javascript
const API_KEY = 'your-secret-api-key';

fetch('http://localhost:3000/api/customers', {
  headers: {
    'Authorization': 'Bearer ' + API_KEY,
    'Content-Type': 'application/json'
  }
})
```

### 2. HTTPS ব্যবহার করুন (উৎপাদনে)

```javascript
const API_URL = window.location.protocol === 'https:' 
  ? 'https://api.dholai.com' 
  : 'http://localhost:3000';
```

### 3. সংবেদনশীল ডেটা এনক্রিপ্ট করুন

```javascript
// পাসওয়ার্ড ক্লায়েন্ট-সাইডে কখনো লগ করবেন না
console.log(userData); // পাসওয়ার্ড ছাড়াই
```

---

## কর্মক্ষমতা অপ্টিমাইজেশন

### ক্যাশ করুন

```javascript
const userCache = {};

async function getProfileCached(userId) {
  if (userCache[userId]) {
    return userCache[userId];
  }
  
  const user = await fetch(`http://localhost:3000/api/customers/${userId}`)
    .then(r => r.json());
  
  userCache[userId] = user;
  return user;
}
```

### Lazy লোড করুন

```javascript
// শুধুমাত্র যখন প্রয়োজন লোড করুন
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      loadCustomerStats();
      observer.unobserve(entry.target);
    }
  });
});

observer.observe(document.getElementById('statsSection'));
```

---

## সমর্থন স্ক্রিপ্ট

### ডাটা রিসেট করুন (শুধু টেস্টিংয়ের জন্য)

```bash
# users.json রিসেট করুন
echo '[]' > backend/users.json

# reviews.json রিসেট করুন
echo '[]' > backend/reviews.json

# সার্ভার পুনরায় চালু করুন
node backend/server.js
```

---

**এখন সম্পূর্ণ সংহত সিস্টেম! 🚀**
