# 🧪 কাস্টমার সিস্টেম টেস্টিং গাইড

## ⚡ দ্রুত শুরু করুন

### 1. সার্ভার চালু করুন
```bash
cd e:\AI Antigravity\Visual Studio\backend
npm install
node server.js
```

আপনি দেখবেন:
```
Dholai API Server running on http://localhost:3000
```

### 2. ডাশবোর্ড খুলুন
```
http://localhost:3000/../dholai-account.html
```

---

## 🧑 টেস্ট গ্রাহক অ্যাকাউন্ট

### ইতিমধ্যে থাকা গ্রাহক:

| নাম | ফোন | পাসওয়ার্ড | অবস্থা |
|------|------|----------|---------|
| করিম আহমেদ | 01711041131 | pass123 | সক্রিয় ✓ |
| ফাতিমা বেগম | 01812345678 | secure456 | সক্রিয় ✓ |

---

## 📋 টেস্ট স্ক্রিপ্ট

### ১. লগইন টেস্ট করুন

**cURL:**
```bash
curl -X POST http://localhost:3000/api/customers/login \
  -H "Content-Type: application/json" \
  -d '{"phone":"01711041131","password":"pass123"}'
```

**Response:**
```json
{
  "message": "লগইন সফল",
  "user": {
    "userId": "01711041131",
    "name": "করিম আহমেদ",
    "phone": "01711041131",
    "email": "karim@example.com",
    ...
  }
}
```

### ২. নতুন গ্রাহক রেজিস্টার করুন

```bash
curl -X POST http://localhost:3000/api/customers/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "আয়েশা পরিন",
    "phone": "01933333333",
    "email": "ayesha@example.com",
    "password": "newpass123"
  }'
```

### ৩. প্রোফাইল দেখুন

```bash
curl http://localhost:3000/api/customers/01711041131
```

### ৪. প্রোফাইল আপডেট করুন

```bash
curl -X PUT http://localhost:3000/api/customers/01711041131 \
  -H "Content-Type: application/json" \
  -d '{
    "name": "করিম আহমেদ (আপডেট)",
    "address": "গুলশান, ঢাকা",
    "preferences": {
      "notifications": true,
      "preferredPickupTime": "17:00-19:00"
    }
  }'
```

### ৫. পাসওয়ার্ড পরিবর্তন করুন

```bash
curl -X PUT http://localhost:3000/api/customers/01711041131/password \
  -H "Content-Type: application/json" \
  -d '{
    "oldPassword": "pass123",
    "newPassword": "newpass456"
  }'
```

### ৬. অর্ডার যোগ করুন

```bash
curl -X PUT http://localhost:3000/api/customers/01711041131/orders \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "STR-0005",
    "amount": 1200
  }'
```

**ফলাফল:**
- মোট অর্ডার বৃদ্ধি পায়
- মোট খরচ আপডেট হয়
- লয়ালটি পয়েন্ট যোগ হয় (১ পয়েন্ট প্রতি ১০ টাকায়)

### ৭. লয়ালটি পয়েন্ট যোগ করুন

```bash
curl -X PUT http://localhost:3000/api/customers/01711041131/loyalty \
  -H "Content-Type: application/json" \
  -d '{"points": 100}'
```

**সদস্যপদ আপডেট:**
- ০-৯৯: ব্রোঞ্জ 🥉
- ১০০-২৯৯: সিলভার 🥈
- ৩০০-৪৯৯: গোল্ড 🥇
- ৫০০+: প্ল্যাটিনাম 💎

### ৮. গ্রাহক পরিসংখ্যান দেখুন

```bash
curl http://localhost:3000/api/customers/01711041131/stats
```

**Response:**
```json
{
  "totalOrders": 16,
  "totalSpent": 3700,
  "loyaltyPoints": 370,
  "membershipTier": "gold",
  "reviewsCount": 1,
  "averageRating": 5,
  "joinedDate": "2024-01-01T00:00:00Z"
}
```

### ৯. রিভিউ তৈরি করুন

```bash
curl -X POST http://localhost:3000/api/reviews \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "STR-0005",
    "userId": "01711041131",
    "userName": "করিম আহমেদ",
    "rating": 5,
    "text": "সেবা চমৎকার ছিল! দ্রুত ডেলিভারি এবং পণ্যের মান অসাধারণ।"
  }'
```

### ১০. গ্রাহকের রিভিউ দেখুন

```bash
curl http://localhost:3000/api/customers/01711041131/reviews
```

### ১১. গ্রাহকের অর্ডার দেখুন

```bash
curl http://localhost:3000/api/customers/01711041131/orders
```

### ১२. রিভিউকে সহায়ক চিহ্নিত করুন

```bash
curl -X PUT http://localhost:3000/api/reviews/REV-1704067200000/helpful
```

### ১३. সব গ্রাহক দেখুন (অ্যাডমিন)

```bash
curl http://localhost:3000/api/customers
```

### ১४. অ্যাকাউন্ট ডিলিট করুন

```bash
curl -X DELETE http://localhost:3000/api/customers/01711041131
```

---

## 🌐 ব্রাউজার টেস্টিং

### ধাপ ১: লগইন করুন
1. `dholai-account.html` খুলুন
2. ফোন: `01711041131`
3. পাসওয়ার্ড: `pass123`
4. **লগইন করুন** ক্লিক করুন

### ধাপ ২: প্রোফাইল দেখুন
- প্রোফাইল ট্যাবে সব তথ্য দেখবেন
- পরিসংখ্যান বক্স: অর্ডার, খরচ, পয়েন্ট, সদস্যপদ

### ধাপ ৩: প্রোফাইল আপডেট করুন
1. প্রোফাইল ট্যাবে থাকুন
2. ফর্ম পূরণ করুন
3. **আপডেট করুন** ক্লিক করুন
4. সাফল্যের বার্তা দেখবেন

### ধাপ ৪: অর্ডার দেখুন
1. **আমার অর্ডার** ট্যাবে যান
2. সব অর্ডার তালিকা দেখবেন
3. যদি রিভিউ না দেওয়া হয়েছে, **রিভিউ লিখুন** বাটন থাকবে

### ধাপ ৫: রিভিউ তৈরি করুন
1. **আমার রিভিউ** ট্যাবে যান
2. **নতুন রিভিউ লিখুন** ক্লিক করুন
3. অর্ডার নির্বাচন করুন
4. তারকা রেটিং দিন (১-৫)
5. মতামত লিখুন
6. **রিভিউ জমা দিন** ক্লিক করুন

### ধাপ ৬: লয়ালটি দেখুন
1. **লয়ালটি পয়েন্ট** ট্যাবে যান
2. মোট পয়েন্ট দেখবেন
3. সদস্যপদ স্তর প্রদর্শিত হবে
4. পরবর্তী স্তরের জন্য প্রয়োজনীয় পয়েন্ট জানবেন

---

## 🐛 সাধারণ সমস্যা সমাধান

### সমস্যা: "CORS Error"
**সমাধান:** সার্ভার চলছে কিনা চেক করুন
```bash
node server.js
```

### সমস্যা: "ফোন নম্বর ইতিমধ্যে নিবন্ধিত"
**সমাধান:** ভিন্ন ফোন নম্বর ব্যবহার করুন বা নতুন গ্রাহক তৈরি করুন

### সমস্যা: "ফোন বা পাসওয়ার্ড ভুল"
**সমাধান:** সঠিক শংসাপত্র ব্যবহার করুন
- ফোন: `01711041131`
- পাসওয়ার্ড: `pass123`

### সমস্যা: ডেটা সংরক্ষিত হচ্ছে না
**সমাধান:** 
1. ফাইল পারমিশন চেক করুন
2. `users.json` এবং `reviews.json` লেখার অনুমতি আছে কিনা দেখুন
3. ডিস্ক স্পেস আছে কিনা চেক করুন

---

## 📊 পরীক্ষার চেকলিস্ট

- [ ] লগইন কাজ করে
- [ ] নতুন গ্রাহক তৈরি করা যায়
- [ ] প্রোফাইল আপডেট করা যায়
- [ ] পাসওয়ার্ড পরিবর্তন করা যায়
- [ ] অর্ডার যোগ করা যায়
- [ ] রিভিউ তৈরি করা যায়
- [ ] পয়েন্ট আপডেট হয়
- [ ] সদস্যপদ স্তর পরিবর্তন হয়
- [ ] অর্ডার তালিকা দেখা যায়
- [ ] রিভিউ তালিকা দেখা যায়
- [ ] লয়ালটি তথ্য সঠিক
- [ ] লগ আউট কাজ করে

---

## 🚀 উন্নত পরীক্ষা

### ডাটাবেস ভেরিফাই করুন
```bash
# Windows
type backend/users.json

# Linux/Mac
cat backend/users.json
```

### API প্রতিক্রিয়া সময় পরীক্ষা করুন
```bash
curl -w "@curl-format.txt" -o /dev/null -s http://localhost:3000/api/customers/01711041131
```

### লোড টেস্টিং (সহজ)
```bash
# 10 বার একই API কল করুন
for i in {1..10}; do
  curl http://localhost:3000/api/customers/01711041131
done
```

---

## 📞 ডেভেলপমেন্ট টিপস

1. **ব্রাউজার কনসোল খুলুন** (F12)
   - নেটওয়ার্ক ট্যাব: API কলগুলি দেখুন
   - কনসোল ট্যাব: ত্রুটি দেখুন

2. **লোকাল স্টোরেজ চেক করুন**
   ```javascript
   localStorage.getItem('userId')  // ব্রাউজার কনসোলে
   ```

3. **সার্ভার লগ দেখুন**
   - সার্ভার চলমান টার্মিনালে আউটপুট

---

**সফল পরীক্ষা = সবুজ আলো! ✅**
