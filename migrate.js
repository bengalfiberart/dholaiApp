require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

// Import models
const User = require('./models/User');
const Review = require('./models/Review');
const Subscription = require('./models/Subscription');
const Package = require('./models/Package');
const Referral = require('./models/Referral');
const Offer = require('./models/Offer');
const Coupon = require('./models/Coupon');
const Price = require('./models/Price');

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/dholai')
.then(() => console.log('Connected to MongoDB for migration'))
.catch(err => {
  console.error('Failed to connect to MongoDB', err);
  process.exit(1);
});

async function migrateData() {
  try {
    // 1. Migrate Users
    const usersFile = path.join(__dirname, 'users.json');
    if (fs.existsSync(usersFile)) {
      const usersData = JSON.parse(fs.readFileSync(usersFile, 'utf8'));
      await User.deleteMany({});
      await User.insertMany(usersData);
      console.log(`Migrated ${usersData.length} users.`);
    }

    // 2. Migrate Reviews
    const reviewsFile = path.join(__dirname, 'reviews.json');
    if (fs.existsSync(reviewsFile)) {
      const reviewsData = JSON.parse(fs.readFileSync(reviewsFile, 'utf8'));
      await Review.deleteMany({});
      await Review.insertMany(reviewsData);
      console.log(`Migrated ${reviewsData.length} reviews.`);
    }

    // 3. Migrate Subscriptions & Packages
    const subsFile = path.join(__dirname, 'subscriptions.json');
    if (fs.existsSync(subsFile)) {
      const subsData = JSON.parse(fs.readFileSync(subsFile, 'utf8'));
      
      if (subsData.packages && subsData.packages.length > 0) {
        await Package.deleteMany({});
        await Package.insertMany(subsData.packages);
        console.log(`Migrated ${subsData.packages.length} packages.`);
      }

      if (subsData.subscriptions && subsData.subscriptions.length > 0) {
        await Subscription.deleteMany({});
        await Subscription.insertMany(subsData.subscriptions);
        console.log(`Migrated ${subsData.subscriptions.length} subscriptions.`);
      }
    }

    // 4. Migrate Referrals
    const refFile = path.join(__dirname, 'referrals.json');
    if (fs.existsSync(refFile)) {
      const refData = JSON.parse(fs.readFileSync(refFile, 'utf8'));
      await Referral.deleteMany({});
      await Referral.insertMany(refData);
      console.log(`Migrated ${refData.length} referrals.`);
    }

    // 5. Migrate Offers
    const offersFile = path.join(__dirname, 'offers.json');
    if (fs.existsSync(offersFile)) {
      const offersData = JSON.parse(fs.readFileSync(offersFile, 'utf8'));
      await Offer.deleteMany({});
      await Offer.insertMany(offersData);
      console.log(`Migrated ${offersData.length} offers.`);
    }

    // 6. Migrate Coupons
    const couponsFile = path.join(__dirname, 'coupons.json');
    if (fs.existsSync(couponsFile)) {
      const couponsData = JSON.parse(fs.readFileSync(couponsFile, 'utf8'));
      await Coupon.deleteMany({});
      await Coupon.insertMany(couponsData);
      console.log(`Migrated ${couponsData.length} coupons.`);
    }

    // 7. Migrate Prices
    const pricesFile = path.join(__dirname, 'prices.json');
    if (fs.existsSync(pricesFile)) {
      const pricesData = JSON.parse(fs.readFileSync(pricesFile, 'utf8'));
      await Price.deleteMany({});
      
      const priceDocs = [];
      for (const category in pricesData) {
        pricesData[category].forEach(item => {
          priceDocs.push({
            category,
            item: item.item,
            price: item.price,
            emoji: item.emoji
          });
        });
      }
      
      await Price.insertMany(priceDocs);
      console.log(`Migrated ${priceDocs.length} prices.`);
    }

    console.log('✅ All data migrated successfully!');
    process.exit(0);

  } catch (err) {
    console.error('❌ Migration failed:', err);
    process.exit(1);
  }
}

migrateData();
