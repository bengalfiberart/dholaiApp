const fs = require('fs');

const files = ['dholai-admin.html', 'dholai-customer.html', 'dholai-staff.html'];

const dbScript = `
const DB = {
  data: {},
  getItem(key) { return this.data[key] || null; },
  setItem(key, val) { 
    this.data[key] = val; 
    this.sync(key, val);
  },
  removeItem(key) { delete this.data[key]; },
  clear() { this.data = {}; },
  
  // Asynchronous background sync
  sync(key, val) {
    if(!val) return;
    const API_BASE = 'http://localhost:3000/api';
    try {
      let endpoint;
      if(key==='dhl-orders') endpoint='/orders';
      else if(key==='dhl-users') endpoint='/users';
      else if(key==='dhl-reviews') endpoint='/reviews';
      else if(key==='dhl-coupons') endpoint='/coupons';
      else if(key==='dhl-offers') endpoint='/offers';
      else if(key==='dhl-store-products') endpoint='/inventorys';
      else if(key==='dhl-store-orders') endpoint='/storeorders';
      else if(key==='dhl-pricing') endpoint='/prices';

      if(endpoint) {
        const items = JSON.parse(val);
        if(Array.isArray(items)) {
           items.forEach(item => {
              const id = item.id || item.userId || item.phone;
              if(!id) return;
              fetch(\`\${API_BASE}\${endpoint}/\${id}\`)
                .then(r => r.ok ? fetch(\`\${API_BASE}\${endpoint}/\${id}\`, {method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(item)}) : fetch(\`\${API_BASE}\${endpoint}\`, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(item)}))
                .catch(e => console.log('Sync err', e));
           });
        }
      }
    }catch(e){}
  }
};
window.DB = DB;

// Load initial data synchronously from API (blocking) to populate DB.data
// Since top-level await is not always supported inside classic scripts, we wrap in IIFE
(async function initAppGlobalDB() {
  const API_BASE = 'http://localhost:3000/api';
  const fetchSafe = async (url) => {
      const res = await fetch(url);
      if(!res.ok) {
          console.warn('API error:', url, res.status);
          return [];
      }
      return res.json();
  };
  try {
     const [orders, users, reviews, coupons, offers, inventorys, storeorders, prices] = await Promise.all([
       fetchSafe(API_BASE+'/orders'),
       fetchSafe(API_BASE+'/users'),
       fetchSafe(API_BASE+'/reviews'),
       fetchSafe(API_BASE+'/coupons'),
       fetchSafe(API_BASE+'/offers'),
       fetchSafe(API_BASE+'/inventorys'),
       fetchSafe(API_BASE+'/store-orders'),
       fetchSafe(API_BASE+'/prices')
     ]);
     DB.data['dhl-orders'] = JSON.stringify(orders);
     DB.data['dhl-users'] = JSON.stringify(users);
     DB.data['dhl-reviews'] = JSON.stringify(reviews);
     DB.data['dhl-coupons'] = JSON.stringify(coupons);
     DB.data['dhl-offers'] = JSON.stringify(offers);
     DB.data['dhl-store-products'] = JSON.stringify(inventorys);
     DB.data['dhl-store-orders'] = JSON.stringify(storeorders);
     DB.data['dhl-pricing'] = JSON.stringify(prices);
     console.log("✅ Dholai Database Synced from MongoDB");
  } catch(e) {
     console.error("❌ Dholai Database Sync failed", e);
  }
})();
`;

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  if(!content.includes('const DB = {')) {
    content = content.replace('<script>', '<script>\n' + dbScript + '\n');
    fs.writeFileSync(file, content);
    console.log('Injected DB into ' + file);
  }
}
