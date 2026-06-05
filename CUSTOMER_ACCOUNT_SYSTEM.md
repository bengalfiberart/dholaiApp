# কাস্টমার অ্যাকাউন্ট ও রিভিউ ম্যানেজমেন্ট সিস্টেম

## 📋 সিস্টেম সংক্ষিপ্তি

এটি একটি সম্পূর্ণ কাস্টমার অ্যাকাউন্ট ম্যানেজমেন্ট এবং রিভিউ সিস্টেম যা ধোলাই লন্ড্রি সেবার জন্য তৈরি করা হয়েছে।

## 🗂️ ফাইল কাঠামো

```
backend/
  ├── users.json           # গ্রাহক অ্যাকাউন্ট ডাটাবেস
  ├── reviews.json         # গ্রাহক রিভিউ ডাটাবেস
  ├── server.js            # API সার্ভার (সব এন্ডপয়েন্ট সহ)
  └── ... (অন্যান্য ফাইল)

e:\
  ├── dholai-account.html  # গ্রাহক ড্যাশবোর্ড (নতুন)
  ├── dholai-admin.html
  ├── dholai-customer.html
  ├── dholai-staff.html
  └── dholai-system.html
```

## 🔧 ইনস্টলেশন

### 1. ডাটাবেস প্রস্তুত করুন
- `users.json` এবং `reviews.json` ফাইলগুলি ইতিমধ্যে তৈরি করা হয়েছে
- প্রতিটি ফাইলে স্যাম্পল ডাটা রয়েছে

### 2. সার্ভার চালু করুন
```bash
cd backend
npm install
node server.js
```

### 3. ব্রাউজারে খুলুন
```
http://localhost:3000/../dholai-account.html
```

## 📱 গ্রাহক ড্যাশবোর্ড বৈশিষ্ট্য

### ট্যাব ১: প্রোফাইল
- **দেখা যায়:**
  - গ্রাহকের নাম, ফোন, ইমেইল
  - মোট অর্ডার সংখ্যা
  - মোট খরচ
  - লয়ালটি পয়েন্ট
  - সদস্যপদ স্তর

- **কাজ:**
  - প্রোফাইল আপডেট করুন (নাম, ইমেইল, ঠিকানা)
  - পিকআপ সময় সেট করুন
  - নোটিফিকেশন সেটিংস পরিবর্তন করুন
  - পাসওয়ার্ড পরিবর্তন করুন

### ট্যাব ২: আমার অর্ডার
- সব অর্ডার তালিকা দেখুন
- প্রতিটি অর্ডারের বিবরণ:
  - অর্ডার আইডি
  - অর্ডারের তারিখ
  - মূল্য (টাকায়)
  - স্থিতি (ডেলিভার হয়েছে/পেন্ডিং)
  - রিভিউ বাটন (যদি রিভিউ না দেওয়া হয়)

### ট্যাব ৩: আমার রিভিউ
- লেখা সব রিভিউ দেখুন
- প্রতিটি রিভিউ দেখায়:
  - তারকা রেটিং (⭐)
  - রিভিউ টেক্সট
  - তারিখ
  - কতজন এটিকে সহায়ক বলেছেন
- নতুন রিভিউ লিখুন বাটন

### ট্যাব ৪: লয়ালটি পয়েন্ট
- মোট পয়েন্ট প্রদর্শন
- সদস্যপদ স্তর (ব্রোঞ্জ, সিলভার, গোল্ড, প্ল্যাটিনাম)
- পয়েন্ট অর্জনের নিয়ম:
  - প্রতি ১০ টাকায় ১ পয়েন্ট
  - বন্ধু রেফার করলে বোনাস পয়েন্ট

## 🔐 লগইন সিস্টেম

### নিবন্ধন
```bash
POST /api/customers/register
{
  "name": "করিম আহমেদ",
  "phone": "01711041131",
  "email": "karim@example.com",
  "password": "pass123"
}
```

### লগইন
```bash
POST /api/customers/login
{
  "phone": "01711041131",
  "password": "pass123"
}
```

## 📊 API এন্ডপয়েন্ট

### গ্রাহক ম্যানেজমেন্ট

#### ১. প্রোফাইল পেতে
```bash
GET /api/customers/:userId
```

#### ২. প্রোফাইল আপডেট করতে
```bash
PUT /api/customers/:userId
{
  "name": "নতুন নাম",
  "email": "newemail@example.com",
  "address": "নতুন ঠিকানা"
}
```

#### ৩. পাসওয়ার্ড পরিবর্তন করতে
```bash
PUT /api/customers/:userId/password
{
  "oldPassword": "পুরানো",
  "newPassword": "নতুন"
}
```

#### ৪. সব গ্রাহক দেখতে (অ্যাডমিন)
```bash
GET /api/customers
```

### অর্ডার ম্যানেজমেন্ট

#### ১. গ্রাহকের অর্ডার দেখতে
```bash
GET /api/customers/:userId/orders
```

#### ২. নতুন অর্ডার যোগ করতে
```bash
PUT /api/customers/:userId/orders
{
  "orderId": "STR-0003",
  "amount": 500
}
```

### রিভিউ ম্যানেজমেন্ট

#### ১. গ্রাহকের রিভিউ দেখতে
```bash
GET /api/customers/:userId/reviews
```

#### ২. নতুন রিভিউ তৈরি করতে
```bash
POST /api/reviews
{
  "orderId": "STR-0001",
  "userId": "01711041131",
  "userName": "করিম আহমেদ",
  "rating": 5,
  "text": "অসাধারণ সেবা"
}
```

#### ৩. রিভিউকে সহায়ক চিহ্নিত করতে
```bash
PUT /api/reviews/:reviewId/helpful
```

### পয়েন্ট ম্যানেজমেন্ট

#### ১. লয়ালটি পয়েন্ট যোগ করতে
```bash
PUT /api/customers/:userId/loyalty
{
  "points": 50
}
```

### পরিসংখ্যান

#### ১. গ্রাহক পরিসংখ্যান
```bash
GET /api/customers/:userId/stats
```

Response:
```json
{
  "totalOrders": 15,
  "totalSpent": 2500,
  "loyaltyPoints": 250,
  "membershipTier": "gold",
  "reviewsCount": 8,
  "averageRating": 4.5,
  "joinedDate": "2024-01-01T00:00:00Z"
}
```

## 👤 গ্রাহক অ্যাকাউন্ট স্ট্রাকচার

```json
{
  "userId": "01711041131",
  "name": "করিম আহমেদ",
  "phone": "01711041131",
  "email": "karim@example.com",
  "password": "pass123",
  "address": "ধানমন্ডি, ঢাকা",
  "avatar": "👨",
  "joinedDate": "2024-01-01T00:00:00Z",
  "totalOrders": 15,
  "totalSpent": 2500,
  "accountStatus": "active",
  "favoriteServices": ["wash", "iron"],
  "loyaltyPoints": 250,
  "membershipTier": "gold",
  "preferences": {
    "notifications": true,
    "emailUpdates": true,
    "preferredPickupTime": "08:00-10:00"
  },
  "orderHistory": [
    {
      "orderId": "STR-0001",
      "date": "2024-01-01T10:00:00Z",
      "amount": 500,
      "status": "delivered",
      "reviewed": true
    }
  ]
}
```

## ⭐ রিভিউ স্ট্রাকচার

```json
{
  "id": "REV-1704067200000",
  "orderId": "STR-0001",
  "userId": "01711041131",
  "userName": "করিম আহমেদ",
  "rating": 5,
  "text": "অসাধারণ সেবা এবং দ্রুত ডেলিভারি",
  "createdAt": "2024-01-01T10:00:00Z",
  "helpful": 12,
  "reported": false
}
```

## 🎯 সদস্যপদ স্তর এবং সুবিধা

| স্তর | পয়েন্ট | সুবিধা |
|------|--------|--------|
| 🥉 ব্রোঞ্জ | ০-৯৯ | মৌলিক সেবা |
| 🥈 সিলভার | ১০০-২৯৯ | ৫% ছাড় |
| 🥇 গোল্ড | ৩০০-৪৯৯ | ১০% ছাড় + অগ্রাধিকার পরিষেবা |
| 💎 প্ল্যাটিনাম | ৫০০+ | ১৫% ছাড় + প্রিমিয়াম সেবা |

## 🔌 ইন্টিগ্রেশন টিপস

### 1. ড্যাশবোর্ডে লিংক যোগ করুন
```html
<a href="dholai-account.html">আমার অ্যাকাউন্ট</a>
```

### 2. ইতিমধ্যে লগইন করা গ্রাহকদের জন্য স্বয়ংক্রিয় রিডিরেক্ট
```javascript
const userId = localStorage.getItem('userId');
if (userId) {
  // ইতিমধ্যে লগইন করা
} else {
  // লগইন মডাল দেখান
}
```

### 3. অর্ডার সম্পন্ন হলে পয়েন্ট যোগ করুন
```javascript
fetch('http://localhost:3000/api/customers/{userId}/orders', {
  method: 'PUT',
  body: JSON.stringify({
    orderId: orderData.id,
    amount: orderData.total
  })
})
```

## ⚠️ নিরাপত্তা নোট

1. **পাসওয়ার্ড**: বর্তমানে সাধারণ টেক্সট হিসাবে সংরক্ষিত। উৎপাদনের জন্য হ্যাশিং ব্যবহার করুন (bcrypt)
2. **প্রমাণীকরণ**: JWT বা সেশন ব্যবহার করুন
3. **ভ্যালিডেশন**: ইনপুট ভ্যালিডেশন এবং স্যানিটাইজেশন করুন

## 📝 উদাহরণ ব্যবহার

### নতুন গ্রাহক তৈরি করুন
```bash
curl -X POST http://localhost:3000/api/customers/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "আহসান করিম",
    "phone": "01999999999",
    "email": "ahsan@example.com",
    "password": "securepass123"
  }'
```

### অর্ডার যোগ করুন
```bash
curl -X PUT http://localhost:3000/api/customers/01999999999/orders \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "STR-0010",
    "amount": 750
  }'
```

### রিভিউ তৈরি করুন
```bash
curl -X POST http://localhost:3000/api/reviews \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "STR-0010",
    "userId": "01999999999",
    "userName": "আহসান করিম",
    "rating": 5,
    "text": "সেবা দারুণ ছিল!"
  }'
```

## 🚀 ভবিষ্যতের উন্নতি

1. **ইমেইল যাচাইকরণ**
2. **দুই-ফ্যাক্টর প্রমাণীকরণ**
3. **রিভিউ ছবি আপলোড**
4. **গ্রাহক সাপোর্ট চ্যাট**
5. **মোবাইল অ্যাপ**
6. **ডেটাবেস (MongoDB/SQL) মাইগ্রেশন**

## 📞 সমর্থন

যদি কোনো সমস্যা হয়, সার্ভার লগ চেক করুন:
```bash
node server.js
```

---

**তৈরি: এপ্রিল ২০২৬**
**সংস্করণ: ১.০**
