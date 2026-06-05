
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



const metrics = getOrderMetrics();
    updateOrderMetricsDisplay(metrics);
  }
  if(page==='assign')renderAssignTable();
  if(page==='reports')renderReports();
  if(page==='drivers')renderDrivers();
  if(page==='reviews')renderReviews();
  if(page==='inventory')renderInventory();
  if(page==='laundry-products')renderLaundryProducts();
  if(page==='store-management')renderStoreManagement();
  if(page==='delivery-zones')renderDeliveryZones();
  if(page==='invoice')renderInvoice();
  if(page==='store-orders')renderStoreOrders();
  if(page==='settings')renderSettings();
  if(page==='pricing')renderPricing('wash');
  if(page==='coupons')renderCoupons();
  if(page==='offers')renderOffers();
  if(page==='membership')renderMembership();
  if(page==='subscription')renderSubscription();
  if(page==='referral')renderReferral();
}

// ── DASHBOARD ──
function renderDashboard(){
  const orders=getDemoOrders();
  const pend=orders.filter(o=>o.status==='pending').length;
  const done=orders.filter(o=>o.status==='completed').length;
  const rev=orders.reduce((s,o)=>s+(o.amount||0),0);
  const products=getProducts();
  const activeProducts=products.filter(p=>p.status==='active').length;
  const lowStock=products.filter(p=>p.stock<10).length;
  
  document.getElementById('st-total').textContent=orders.length;
  document.getElementById('st-pend').textContent=pend;
  document.getElementById('st-done').textContent=done;
  document.getElementById('st-rev').textContent='৳'+rev.toLocaleString('bn');
  document.getElementById('st-products').textContent=activeProducts;
  document.getElementById('st-low-stock').textContent=lowStock;
  document.getElementById('pending-badge').textContent=pend;
  renderDashOrdersTable(orders.slice(0,6));
  initRevenueChart();
  initServiceChart();
}

function renderDashOrdersTable(orders){
  const t=document.getElementById('dash-orders-table');
  
  // Sort orders - newest first and check if new
  const isNewOrder=(oDate)=>{
    const today=new Date().toISOString().split('T')[0];
    const orderDate=new Date(oDate||new Date()).toISOString().split('T')[0];
    return orderDate===today;
  };
  
  const sortedOrders=[...orders].sort((a,b)=>{
    const dateA=new Date(a.date||a.createdAt||0).getTime();
    const dateB=new Date(b.date||b.createdAt||0).getTime();
    return dateB-dateA;
  });
  
  const rows=sortedOrders.map(o=>{
    const isNew=isNewOrder(o.date||o.createdAt);
    return `
    <tr style="background-color:${isNew?'rgba(220,38,38,.08)':'transparent'};border-left:${isNew?'4px solid #dc2626':'4px solid transparent'}">
      <td class="td-id" style="font-weight:${isNew?'900':'600'}">${isNew?'🆕 ':''} ${o.id}</td>
      <td><div class="td-name">${o.name}</div><div class="td-addr">${o.phone}</div></td>
      <td>${o.svc}</td>
      <td><span style="font-size:11px">${o.slot}</span></td>
      <td><span class="badge ${STATUS_BADGE[o.status]||'bs-pending'}">${o.status}</span></td>
      <td style="font-family:'JetBrains Mono',monospace;font-weight:700;color:var(--g)">৳${o.amount}</td>
      <td><button class="action-btn" onclick="openAssignModal('${o.id}')">সম্পাদনা</button></td>
    </tr>`;
  }).join('');
  t.innerHTML=`<tr><th>অর্ডার আইডি</th><th>ক্লায়েন্ট</th><th>সার্ভিস</th><th>টাইম স্লট</th><th>স্ট্যাটাস</th><th>পরিমাণ</th><th>অ্যাকশন</th></tr>${rows}`;
}

// ── REVENUE CHART ──
function initRevenueChart(){
  const ctx=document.getElementById('revenue-chart')?.getContext('2d');
  if(!ctx)return;
  if(charts.revenue){charts.revenue.destroy()}
  charts.revenue=new Chart(ctx,{
    type:'bar',
    data:{
      labels:['রবি','সোম','মঙ্গল','বুধ','বৃহ','শুক্র','শনি'],
      datasets:[
        {label:'অর্ডার',data:[18,24,21,31,27,35,28],backgroundColor:'rgba(14,165,233,.2)',borderColor:'#0ea5e9',borderWidth:2,borderRadius:6,type:'bar'},
        {label:'রাজস্ব (÷100)',data:[150,195,175,265,220,290,235],borderColor:'#10b981',borderWidth:2.5,fill:false,tension:.4,type:'line',pointRadius:3}
      ]
    },
    options:{responsive:true,plugins:{legend:{position:'bottom',labels:{font:{size:11}}}},scales:{y:{beginAtZero:true,grid:{color:'rgba(0,0,0,.04)'},ticks:{font:{size:10}}},x:{grid:{display:false},ticks:{font:{size:10}}}}}
  });
}

function initServiceChart(){
  const ctx=document.getElementById('service-chart')?.getContext('2d');
  if(!ctx)return;
  if(charts.service){charts.service.destroy()}
  charts.service=new Chart(ctx,{
    type:'doughnut',
    data:{
      labels:['ওয়াশ','ড্রাই ক্লিন','ইস্ত্রি','ওয়াশ+ইস্ত্রি'],
      datasets:[{data:[42,28,15,15],backgroundColor:['#0ea5e9','#7c3aed','#10b981','#f59e0b'],borderWidth:2,borderColor:'#fff'}]
    },
    options:{responsive:true,cutout:'60%',plugins:{legend:{position:'bottom',labels:{font:{size:11},padding:8}}}}
  });
}

function chgChartPeriod(period,btn){
  document.querySelectorAll('.cc-btn').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  initRevenueChart();
}

// ── DASHBOARD FILTER ──
let dashboardFilteredOrders=[];
function applyDashboardFilter(){
  const status=document.getElementById('dashboard-status-filter').value;
  const dateFrom=document.getElementById('dashboard-date-from').value;
  const dateTo=document.getElementById('dashboard-date-to').value;
  const allOrders=getDemoOrders();
  
  dashboardFilteredOrders=allOrders.filter(o=>{
    if(status && o.status!==status)return false;
    const oDate=new Date(o.date||new Date()).toISOString().split('T')[0];
    if(dateFrom && oDate<dateFrom)return false;
    if(dateTo && oDate>dateTo)return false;
    return true;
  });
  
  // Update stats
  const pend=dashboardFilteredOrders.filter(o=>o.status==='pending').length;
  const done=dashboardFilteredOrders.filter(o=>o.status==='completed').length;
  const rev=dashboardFilteredOrders.reduce((s,o)=>s+(o.amount||0),0);
  
  document.getElementById('st-total').textContent=dashboardFilteredOrders.length;
  document.getElementById('st-pend').textContent=pend;
  document.getElementById('st-done').textContent=done;
  document.getElementById('st-rev').textContent='৳'+rev.toLocaleString('bn');
  document.getElementById('filtered-count').textContent=` (${dashboardFilteredOrders.length}টি)`;
  
  // Update table
  renderDashOrdersTable(dashboardFilteredOrders.slice(0,6));
  renderFilteredRevenueChart();
}

function resetDashboardFilter(){
  document.getElementById('dashboard-status-filter').value='';
  document.getElementById('dashboard-date-from').value='';
  document.getElementById('dashboard-date-to').value='';
  dashboardFilteredOrders=[];
  document.getElementById('filtered-count').textContent='';
  renderDashboard();
}

function renderFilteredRevenueChart(){
  const ctx=document.getElementById('revenue-chart')?.getContext('2d');
  if(!ctx)return;
  const orders=dashboardFilteredOrders.length>0?dashboardFilteredOrders:getDemoOrders();
  
  // Group by day (last 7 days)
  const dayData={};
  const days=['রবি','সোম','মঙ্গল','বুধ','বৃহ','শুক্র','শনি'];
  for(let i=6;i>=0;i--){
    const d=new Date();
    d.setDate(d.getDate()-i);
    const key=d.toISOString().split('T')[0];
    dayData[key]={orders:0,revenue:0};
  }
  
  orders.forEach(o=>{
    const key=(o.date||new Date().toISOString()).split('T')[0];
    if(dayData[key]){
      dayData[key].orders++;
      dayData[key].revenue+=o.amount||0;
    }
  });
  
  const labels=Object.keys(dayData).map(k=>days[new Date(k).getDay()]);
  const orderData=Object.values(dayData).map(d=>d.orders);
  const revData=Object.values(dayData).map(d=>Math.round(d.revenue/100));
  
  if(charts.revenue)charts.revenue.destroy();
  charts.revenue=new Chart(ctx,{
    type:'bar',
    data:{
      labels,
      datasets:[
        {label:'অর্ডার',data:orderData,backgroundColor:'rgba(14,165,233,.2)',borderColor:'#0ea5e9',borderWidth:2,borderRadius:6,type:'bar'},
        {label:'রাজস্ব (÷100)',data:revData,borderColor:'#10b981',borderWidth:2.5,fill:false,tension:.4,type:'line',pointRadius:3}
      ]
    },
    options:{responsive:true,plugins:{legend:{position:'bottom',labels:{font:{size:11}}}},scales:{y:{beginAtZero:true,grid:{color:'rgba(0,0,0,.04)'},ticks:{font:{size:10}}},x:{grid:{display:false},ticks:{font:{size:10}}}}}
  });
}

function exportFilteredData(){
  const orders=dashboardFilteredOrders.length>0?dashboardFilteredOrders:getDemoOrders();
  let csv='অর্ডার আইডি,ক্লায়েন্ট,সার্ভিস,পরিমাণ,স্ট্যাটাস,তারিখ\n';
  orders.forEach(o=>{
    csv+=`${o.id},"${o.name}","${o.svc||'—'}",${o.amount||0},"${o.status}","${new Date(o.date||new Date()).toLocaleDateString('bn-BD')}"\n`;
  });
  
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download=`orders-${new Date().toISOString().split('T')[0]}.csv`;
  link.click();
  showToast('✅ ডেটা এক্সপোর্ট করা হয়েছে');
}

// ── ORDERS TABLE ──
function renderOrdersTable(orders){
  const t=document.getElementById('orders-table');
  const empty=document.getElementById('orders-empty');
  if(!orders.length){t.innerHTML='<tr><th></th></tr>';empty.style.display='';return}
  empty.style.display='none';
  
  // Sort orders - newest first
  const sortedOrders=[...orders].sort((a,b)=>{
    const dateA=new Date(a.date||a.createdAt||0).getTime();
    const dateB=new Date(b.date||b.createdAt||0).getTime();
    return dateB-dateA;
  });
  
  // Check if order is new (created today)
  const isNewOrder=(oDate)=>{
    const today=new Date().toISOString().split('T')[0];
    const orderDate=new Date(oDate||new Date()).toISOString().split('T')[0];
    return orderDate===today;
  };
  
  // Get metrics for order status display
  const metrics=getOrderMetrics();
  
  const rows=sortedOrders.map(o=>{
    const isNew=isNewOrder(o.date||o.createdAt);
    const timeline=OrderTracker.getTimeline(o.id);
    const lastUpdateTime=timeline.length>0?timeline[timeline.length-1].time:'—';
    
    return `
    <tr style="background-color:${isNew?'rgba(220,38,38,.05)':'transparent'};border-left:${isNew?'4px solid #dc2626':'4px solid transparent'};transition:.2s" onmouseover="this.style.backgroundColor='rgba(14,165,233,.04)'" onmouseout="this.style.backgroundColor='${isNew?'rgba(220,38,38,.05)':'transparent'}'">
      <td style="width:30px"><input type="checkbox" name="order-select" value="${o.id}" style="cursor:pointer;width:18px;height:18px;accent-color:var(--p)"></td>
      <td class="td-id" style="font-weight:${isNew?'900':'600'}">${isNew?'🆕 ':''} ${o.id}</td>
      <td><div class="td-name">${o.name}</div><div class="td-addr">${o.phone}</div></td>
      <td><div class="td-name">${o.addr||''}</div><span class="badge bs-pickup" style="font-size:9px">${o.zone||''}</span></td>
      <td>${o.svc||o.items?.map(i=>i.n).join(', ')||''}</td>
      <td><span style="font-size:10px;background:#f0f9ff;color:#0369a1;padding:4px 8px;border-radius:6px">${o.slot||o.time||'—'}</span></td>
      <td style="font-size:11px;color:var(--gr)">${lastUpdateTime}</td>
      <td style="font-size:11px">${o.pickupStaff||'⏳ অপেক্ষমাণ'}</td>
      <td><span class="badge ${STATUS_BADGE[o.status]||'bs-pending'}">${o.status||'পেন্ডিং'}</span></td>
      <td style="font-family:'JetBrains Mono',monospace;font-weight:700;color:var(--g)">৳${o.amount||o.total||0}</td>
      <td style="display:flex;gap:4px;flex-wrap:wrap;min-width:220px">
        <button class="action-btn" onclick="showOrderDetails('${o.id}')" title="বিস্তারিত দেখুন">👁️</button>
        <button class="action-btn" onclick="openAssignModal('${o.id}')" title="সম্পাদনা">✏️</button>
        <button class="action-btn" onclick="quickStatus('${o.id}','সম্পন্ন')" title="সম্পন্ন">✅</button>
        <button class="action-btn danger" onclick="quickStatus('${o.id}','বাতিল')" title="বাতিল">❌</button>
      </td>
    </tr>`;
  }).join('');
  
  // Add bulk action header
  const bulkActionHeader = `
    <tr style="background:#f8fafc;border-bottom:2px solid var(--bd)">
      <th colspan="11" style="padding:12px 16px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
          <div style="display:flex;align-items:center;gap:8px">
            <input type="checkbox" id="select-all-orders" style="cursor:pointer;width:18px;height:18px;accent-color:var(--p)" onchange="toggleSelectAll(this)">
            <span id="selected-count" style="font-size:12px;color:var(--gr);font-weight:600">সব অর্ডার</span>
          </div>
          <div style="display:flex;gap:6px">
            <button class="fb-btn fb-sec" onclick="bulkUpdateOrderStatus()" style="font-size:11px;padding:6px 12px">🔄 বাল্ক আপডেট</button>
            <button class="fb-btn fb-pri" onclick="exportOrdersWithTimeline()" style="font-size:11px;padding:6px 12px">📥 এক্সপোর্ট</button>
          </div>
        </div>
      </th>
    </tr>
  `;
  
  t.innerHTML=bulkActionHeader+`<tr><th style="width:30px">☑️</th><th>আইডি</th><th>ক্লায়েন্ট</th><th>ঠিকানা / জোন</th><th>সার্ভিস</th><th>টাইম স্লট</th><th>সর্বশেষ আপ.</th><th>পিকআপ স্টাফ</th><th>স্ট্যাটাস</th><th>মোট</th><th>অ্যাকশন</th></tr>${rows}`;
  
  // Update order count in page
  updateOrderMetricsDisplay(metrics);
}

function toggleSelectAll(checkbox) {
  document.querySelectorAll('input[name="order-select"]').forEach(cb => {
    cb.checked = checkbox.checked;
  });
  updateSelectedCount();
}

function updateSelectedCount() {
  const selected = document.querySelectorAll('input[name="order-select"]:checked').length;
  const total = document.querySelectorAll('input[name="order-select"]').length;
  const countEl = document.getElementById('selected-count');
  if (countEl) {
    countEl.textContent = selected > 0 ? `${selected}/${total} টি নির্বাচিত` : 'সব অর্ডার';
  }
}

function updateOrderMetricsDisplay(metrics) {
  // This function updates the metrics display if you want to add a metrics section
  // For now, update badges
  document.getElementById('pending-badge').textContent = metrics.pending;
  
  // Update live metrics bar
  if (document.getElementById('metric-total')) {
    document.getElementById('metric-total').textContent = metrics.total;
    document.getElementById('metric-pending').textContent = metrics.pending;
    document.getElementById('metric-completed').textContent = metrics.completed;
    document.getElementById('metric-revenue').textContent = '৳' + metrics.totalRevenue.toLocaleString('bn');
  }
}

function showOrderDetails(id){
  const orders=getDemoOrders();
  const order=orders.find(o=>o.id===id);
  if(!order){showToast('❌ অর্ডার পাওয়া যায়নি');return;}
  
  // Populate modal
  document.getElementById('od-id').textContent=order.id;
  document.getElementById('od-date').textContent=new Date(order.date||new Date()).toLocaleDateString('bn-BD');
  document.getElementById('od-status').textContent=order.status||'পেন্ডিং';
  document.getElementById('od-status').className=`badge ${STATUS_BADGE[order.status]||'bs-pending'}`;
  
  document.getElementById('od-name').textContent=order.name||'—';
  document.getElementById('od-phone').textContent=order.phone||'—';
  document.getElementById('od-addr').textContent=order.addr||'—';
  
  document.getElementById('od-svc').textContent=order.svc||order.items?.map(i=>i.n).join(', ')||'—';
  document.getElementById('od-slot').textContent=order.slot||order.time||'—';
  document.getElementById('od-amount').textContent=`৳${order.amount||order.total||0}`;
  document.getElementById('od-note').textContent=order.note||'কোনো বিশেষ নোট নেই';
  
  document.getElementById('od-pickup').textContent=order.pickupStaff||'অ্যাসাইন করা হয়নি';
  document.getElementById('od-delivery').textContent=order.deliveryStaff||'অ্যাসাইন করা হয়নি';
  
  // Order history (simulated)
  const history=order.history||[];
  const historyHTML=history.length>0?history.map(h=>`
    <div style="padding:6px 0;border-bottom:1px solid rgba(0,0,0,.05)">
      <div style="font-weight:600;color:var(--txt)">${h.status}</div>
      <div style="font-size:11px">${new Date(h.date).toLocaleString('bn-BD')}</div>
    </div>
  `).join(''):`
    <div style="padding:6px 0;color:var(--gr)">
      📝 ${new Date(order.date||new Date()).toLocaleString('bn-BD')} - অর্ডার তৈরি হয়েছে
    </div>
    <div style="padding:6px 0;color:var(--gr)">
      🏢 ${order.status==='পেন্ডিং'?'অপেক্ষমাণ':'প্রক্রিয়াধীন'}
    </div>
  `;
  document.getElementById('od-history').innerHTML=historyHTML;
  
  openModal('order-detail-modal');
}

function filterOrders(){
  let orders=getDemoOrders();
  const date=document.getElementById('f-date').value;
  const zone=document.getElementById('f-zone').value;
  const status=document.getElementById('f-status').value;
  const svc=document.getElementById('f-svc').value;
  if(date)orders=orders.filter(o=>(o.date||'').includes(date));
  if(zone)orders=orders.filter(o=>(o.zone||'').includes(zone));
  if(status)orders=orders.filter(o=>(o.status||'').includes(status));
  if(svc)orders=orders.filter(o=>(o.svc||'').includes(svc));
  
  renderOrdersTable(orders);
  
  // Show real-time feedback
  const filterCount = orders.length;
  showToast(`🔍 ${filterCount} টি অর্ডার পাওয়া গেছে`);
}
function resetFilter(){
  ['f-date','f-zone','f-status','f-svc'].forEach(id=>document.getElementById(id).value='');
  renderOrdersTable(getDemoOrders());
  showToast('✅ ফিল্টার রিসেট হয়েছে');
}
function globalSearch(q){
  if(!q){renderOrdersTable(getDemoOrders());return}
  q=q.toLowerCase();
  const res=getDemoOrders().filter(o=>o.id.toLowerCase().includes(q)||o.name.toLowerCase().includes(q)||o.phone.includes(q));
  renderOrdersTable(res);
  
  // Show live search feedback
  if (res.length > 0) {
    showToast(`🔍 ${res.length} টি ফলাফল পাওয়া গেছে`);
  } else {
    showToast(`⚠️ কোনো অর্ডার খুঁজে পাওয়া যায়নি`);
  }
}

// ── ASSIGN TABLE ──
function renderAssignTable(){
  const orders=getDemoOrders().filter(o=>o.status!=='completed'&&o.status!=='cancelled');
  const t=document.getElementById('assign-table');
  const drivers=getDrivers().split?getDrivers():getDrivers();
  
  // Sort and check for new orders
  const isNewOrder=(oDate)=>{
    const today=new Date().toISOString().split('T')[0];
    const orderDate=new Date(oDate||new Date()).toISOString().split('T')[0];
    return orderDate===today;
  };
  
  const sortedOrders=[...orders].sort((a,b)=>{
    const dateA=new Date(a.date||a.createdAt||0).getTime();
    const dateB=new Date(b.date||b.createdAt||0).getTime();
    return dateB-dateA;
  });
  
  const rows=sortedOrders.map(o=>{
    const isNew=isNewOrder(o.date||o.createdAt);
    return `
    <tr style="background-color:${isNew?'rgba(220,38,38,.08)':'transparent'};border-left:${isNew?'4px solid #dc2626':'4px solid transparent'}">
      <td class="td-id" style="font-weight:${isNew?'900':'600'}">${isNew?'🆕 ':''} ${o.id}</td>
      <td class="td-name">${o.name}</td>
      <td style="font-size:11px;color:var(--gr)">${o.addr||''}</td>
      <td>${o.slot||''}</td>
      <td><span class="badge ${o.status==='pickup'||o.status==='pending'?'bs-pickup':'bs-delivery'}">${o.status==='pending'||o.status==='pickup'?'পিকআপ':'ডেলিভারি'}</span></td>
      <td>
        <select style="padding:5px 8px;border:1.5px solid var(--bd);border-radius:7px;font-size:11px;outline:none" onchange="assignStaff('${o.id}',this.value)">
          <option value="">স্টাফ বাছুন</option>
          <option ${o.pickupStaff==='রাহেলা বেগম'?'selected':''}>রাহেলা বেগম</option>
          <option ${o.pickupStaff==='করিম মিয়া'?'selected':''}>করিম মিয়া</option>
          <option ${o.pickupStaff==='সুমন হোসেন'?'selected':''}>সুমন হোসেন</option>
          <option ${o.pickupStaff==='নাজমা খাতুন'?'selected':''}>নাজমা খাতুন</option>
        </select>
      </td>
      <td><span class="badge ${STATUS_BADGE[o.status]||'bs-pending'}">${o.status}</span></td>
      <td>
        <button class="action-btn" onclick="openNavigation('${encodeURIComponent(o.addr||'')}')">🗺️ ম্যাপ</button>
        <button class="action-btn" onclick="openAssignModal('${o.id}')">✏️</button>
      </td>
    </tr>`;
  }).join('');
  t.innerHTML=`<tr><th>অর্ডার আইডি</th><th>ক্লায়েন্ট</th><th>ঠিকানা</th><th>টাইম স্লট</th><th>টাইপ</th><th>স্টাফ অ্যাসাইন</th><th>স্ট্যাটাস</th><th>অ্যাকশন</th></tr>${rows}`;
}
function assignStaff(id,staff){
  const orders=getDemoOrders();
  const o=orders.find(x=>x.id===id);
  if(o){o.pickupStaff=staff;saveOrders(orders);showToast('✅ স্টাফ অ্যাসাইন হয়েছে')}
}
function openNavigation(addr){
  window.open(`https://www.google.com/maps/search/?api=1&query=${addr}`,'_blank');
}

// ── REPORTS ──
function getFilteredReportData(){
  const status=document.getElementById('report-filter-status')?.value||'';
  const zone=document.getElementById('report-filter-zone')?.value||'';
  const service=document.getElementById('report-filter-service')?.value||'';
  const fromDate=document.getElementById('report-filter-from')?.value||'';
  const toDate=document.getElementById('report-filter-to')?.value||'';
  
  let orders=getDemoOrders();
  if(status)orders=orders.filter(o=>o.status===status);
  if(zone)orders=orders.filter(o=>o.zone===zone);
  if(service)orders=orders.filter(o=>o.service===service);
  if(fromDate){
    const from=new Date(fromDate).getTime();
    orders=orders.filter(o=>new Date(o.date||o.createdAt).getTime()>=from);
  }
  if(toDate){
    const to=new Date(toDate).getTime()+86400000;
    orders=orders.filter(o=>new Date(o.date||o.createdAt).getTime()<=to);
  }
  return orders;
}

function calculateReportStats(){
  const orders=getFilteredReportData();
  const revenue=orders.reduce((sum,o)=>sum+(o.price||0),0);
  const count=orders.length;
  const rating=orders.length?4.8:0;
  const ontime=orders.length?(Math.round((orders.filter(o=>o.status==='completed').length/orders.length)*100))||94:0;
  
  document.getElementById('report-revenue').textContent='৳'+revenue.toLocaleString();
  document.getElementById('report-orders').textContent=count.toLocaleString();
  document.getElementById('report-rating').textContent=rating.toFixed(1);
  document.getElementById('report-ontime').textContent=ontime+'%';
  document.getElementById('report-revenue-change').textContent=`📊 ${orders.length} অর্ডার`;
  document.getElementById('report-orders-count').textContent=`💰 ৳${revenue.toLocaleString()}`;
}

function renderReports(){
  const allOrders=getDemoOrders();
  const filteredOrders=getFilteredReportData();
  
  // Zone data
  const zoneData={};
  filteredOrders.forEach(o=>{
    const z=o.zone||'অন্যান্য';
    zoneData[z]=(zoneData[z]||0)+1;
  });
  const zones=Object.entries(zoneData).map(([name,cnt])=>({name,cnt})).sort((a,b)=>b.cnt-a.cnt);
  const max=Math.max(...zones.map(z=>z.cnt),1);
  
  document.getElementById('zone-list').innerHTML=zones.length?zones.map(z=>`
    <div class="zone-item">
      <div class="zone-name">${z.name}</div>
      <div class="zone-bar-wrap"><div class="zone-bar" style="width:${(z.cnt/max*100).toFixed(0)}%"></div></div>
      <div class="zone-cnt">${z.cnt}</div>
    </div>`).join(''):'<div style="text-align:center;padding:20px;color:var(--gr)">কোনো ডাটা নেই</div>';

  // Service data
  const svcData={};
  filteredOrders.forEach(o=>{
    const s=o.service||'অন্যান্য';
    svcData[s]=(svcData[s]||0)+1;
  });
  
  const ctx2=document.getElementById('top-service-chart')?.getContext('2d');
  if(ctx2){
    if(charts.topSvc)charts.topSvc.destroy();
    const svcs=Object.keys(svcData);
    const vals=Object.values(svcData);
    charts.topSvc=new Chart(ctx2,{
      type:'bar',
      data:{labels:svcs,datasets:[{data:vals,backgroundColor:['rgba(14,165,233,.7)','rgba(124,58,237,.7)','rgba(16,185,129,.7)','rgba(245,158,11,.7)'],borderRadius:8}]},
      options:{indexAxis:'y',responsive:true,plugins:{legend:{display:false}},scales:{x:{grid:{display:false}},y:{grid:{display:false}}}}
    });
  }

  // Monthly revenue
  const monthlyData={};
  filteredOrders.forEach(o=>{
    const d=new Date(o.date||o.createdAt);
    const m=d.getMonth();
    const months=['জানু','ফেব্রু','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্ট','অক্ট','নভে','ডিসে'];
    monthlyData[months[m]]=(monthlyData[months[m]]||0)+(o.price||0);
  });
  
  const ctx3=document.getElementById('monthly-chart')?.getContext('2d');
  if(ctx3){
    if(charts.monthly)charts.monthly.destroy();
    const months=['জানু','ফেব্রু','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্ট','অক্ট','নভে','ডিসে'];
    const vals=months.map(m=>monthlyData[m]||0);
    charts.monthly=new Chart(ctx3,{
      type:'line',
      data:{
        labels:months,
        datasets:[{label:'রাজস্ব (৳)',data:vals,borderColor:'#0ea5e9',backgroundColor:'rgba(14,165,233,.08)',fill:true,tension:.4,borderWidth:2.5,pointRadius:4,pointBackgroundColor:'#0ea5e9'}]
      },
      options:{responsive:true,plugins:{legend:{display:false}},scales:{y:{grid:{color:'rgba(0,0,0,.04)'},ticks:{font:{size:10},callback:v=>'৳'+v.toLocaleString()}},x:{grid:{display:false},ticks:{font:{size:10}}}}}
    });
  }
  
  calculateReportStats();
}

function applyReportFilter(){renderReports()}

function resetReportFilter(){
  document.getElementById('report-filter-status').value='';
  document.getElementById('report-filter-zone').value='';
  document.getElementById('report-filter-service').value='';
  document.getElementById('report-filter-from').value='';
  document.getElementById('report-filter-to').value='';
  renderReports();
  showToast('✅ ফিল্টার রিসেট হয়েছে');
}

function exportReportData(format){
  const orders=getFilteredReportData();
  if(!orders.length){showToast('⚠️ এক্সপোর্ট করার জন্য কোনো ডাটা নেই');return;}
  
  if(format==='csv'){
    const headers=['অর্ডার আইডি','ক্লায়েন্ট','সেবা','মূল্য','স্ট্যাটাস','জোন','তারিখ'];
    const rows=orders.map(o=>[
      o.id||'',
      o.name||'',
      o.service||'',
      o.price||'',
      o.status||'',
      o.zone||'',
      new Date(o.date||o.createdAt).toLocaleDateString('bn-BD')
    ]);
    
    const csv=[headers,...rows].map(row=>row.map(cell=>`"${cell}"`).join(',')).join('\n');
    const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);
    link.download=`রিপোর্ট-${new Date().toLocaleDateString('bn-BD')}.csv`;
    link.click();
    showToast('✅ CSV ডাউনলোড সম্পন্ন');
  }
  else if(format==='json'){
    const data={
      exportDate:new Date().toISOString(),
      filter:{
        status:document.getElementById('report-filter-status').value,
        zone:document.getElementById('report-filter-zone').value,
        service:document.getElementById('report-filter-service').value,
        fromDate:document.getElementById('report-filter-from').value,
        toDate:document.getElementById('report-filter-to').value
      },
      stats:{
        totalOrders:orders.length,
        totalRevenue:orders.reduce((sum,o)=>sum+(o.price||0),0),
        averageRating:4.8
      },
      orders:orders
    };
    
    const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);
    link.download=`রিপোর্ট-${new Date().toLocaleDateString('bn-BD')}.json`;
    link.click();
    showToast('✅ JSON ডাউনলোড সম্পন্ন');
  }
}

// ── DRIVERS ──
function getFilteredDrivers(){
  const zone=document.getElementById('driver-filter-zone')?.value||'';
  const role=document.getElementById('driver-filter-role')?.value||'';
  const status=document.getElementById('driver-filter-status')?.value||'';
  const rating=document.getElementById('driver-filter-rating')?.value||'';
  const sortBy=document.getElementById('driver-sort-by')?.value||'name';
  
  let drivers=getDrivers();
  
  if(zone)drivers=drivers.filter(d=>d.zone===zone);
  if(role)drivers=drivers.filter(d=>d.role===role);
  if(status==='online')drivers=drivers.filter(d=>d.online);
  if(status==='offline')drivers=drivers.filter(d=>!d.online);
  if(rating)drivers=drivers.filter(d=>parseFloat(d.rating||0)>=parseFloat(rating));
  
  // Sort
  drivers.sort((a,b)=>{
    if(sortBy==='rating')return (b.rating||0)-(a.rating||0);
    if(sortBy==='orders')return (b.orders||0)-(a.orders||0);
    if(sortBy==='efficiency'){
      const effA=(a.done||0)/(a.orders||1);
      const effB=(b.done||0)/(b.orders||1);
      return effB-effA;
    }
    return (a.name||'').localeCompare(b.name||'','bn');
  });
  
  return drivers;
}

function calculateDriverStats(driver){
  const total=driver.orders||1;
  const done=driver.done||0;
  const efficiency=Math.round((done/total)*100);
  return {total,done,efficiency};
}

function renderDrivers(){
  const drivers=getFilteredDrivers();
  document.getElementById('driver-count-badge').textContent=`মোট: ${drivers.length}`;
  
  if(!drivers.length){
    document.getElementById('driver-list').innerHTML='<div style="text-align:center;padding:40px;color:var(--gr)"><div style="font-size:40px;margin-bottom:10px">🧑‍💼</div>কোনো ড্রাইভার পাওয়া যায়নি</div>';
    return;
  }
  
  document.getElementById('driver-list').innerHTML=drivers.map(d=>{
    const stats=calculateDriverStats(d);
    const effColor=stats.efficiency>=80?'var(--g)':stats.efficiency>=60?'var(--o)':'var(--r)';
    return `
    <div class="driver-row" style="border:1px solid var(--bd);border-radius:10px;padding:14px;margin-bottom:10px;background:#fff;hover:box-shadow:0 4px 12px rgba(0,0,0,.08)">
      <div class="drv-avatar" style="background:${d.online?'linear-gradient(135deg,var(--p),var(--pl))':'linear-gradient(135deg,#64748b,#94a3b8)'}}">${d.name.charAt(0)}</div>
      <div class="drv-info" style="flex:1">
        <div class="drv-name">
          <span class="drv-status ${d.online?'ds-online':'ds-offline'}" style="margin-right:8px"></span>
          <span style="font-weight:700">${d.name}</span>
          <span style="font-size:10px;background:${d.online?'var(--gl)':'rgba(100,116,139,.1)'};color:${d.online?'var(--g)':'var(--gr)'};padding:2px 8px;border-radius:4px;margin-left:8px">${d.online?'🟢 অনলাইন':'⚫ অফলাইন'}</span>
        </div>
        <div class="drv-meta" style="font-size:12px;color:var(--gr);margin-top:4px">
          ${d.role} · ${d.zone} · 📱 ${d.phone}
        </div>
      </div>
      <div class="drv-stats" style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;min-width:280px;text-align:center;padding:0 16px">
        <div>
          <div class="ds-val" style="font-size:18px;font-weight:900;color:var(--p)">${stats.total}</div>
          <div class="ds-lbl" style="font-size:10px;color:var(--gr)">মোট অর্ডার</div>
        </div>
        <div>
          <div class="ds-val" style="font-size:18px;font-weight:900;color:var(--g)">${stats.done}</div>
          <div class="ds-lbl" style="font-size:10px;color:var(--gr)">সম্পন্ন</div>
        </div>
        <div>
          <div class="ds-val" style="font-size:18px;font-weight:900;color:${effColor}">${stats.efficiency}%</div>
          <div class="ds-lbl" style="font-size:10px;color:var(--gr)">দক্ষতা</div>
        </div>
        <div>
          <div class="ds-val" style="font-size:18px;font-weight:900;color:var(--o)">⭐${parseFloat(d.rating||5).toFixed(1)}</div>
          <div class="ds-lbl" style="font-size:10px;color:var(--gr)">রেটিং</div>
        </div>
      </div>
      <div style="display:flex;gap:6px;margin-left:12px">
        <button class="action-btn" onclick="openEditDriverModal('${d.id}')">✏️ এডিট</button>
        <button class="action-btn danger" onclick="removeDriver('${d.id}')">🗑️ মুছুন</button>
      </div>
    </div>`;
  }).join('');
}

function applyDriverFilter(){renderDrivers()}

function resetDriverFilter(){
  document.getElementById('driver-filter-zone').value='';
  document.getElementById('driver-filter-role').value='';
  document.getElementById('driver-filter-status').value='';
  document.getElementById('driver-filter-rating').value='';
  document.getElementById('driver-sort-by').value='name';
  renderDrivers();
  showToast('✅ ফিল্টার রিসেট হয়েছে');
}

function openAddDriverModal(){
  document.getElementById('driver-edit-id').value='';
  document.getElementById('driver-modal-title').textContent='🧑‍💼 নতুন স্টাফ/ড্রাইভার যোগ';
  document.getElementById('driver-modal-btn').textContent='✅ স্টাফ যোগ করুন';
  document.getElementById('drv-name').value='';
  document.getElementById('drv-phone').value='';
  document.getElementById('drv-role').value='ড্রাইভার';
  document.getElementById('drv-zone').value='মিরপুর';
  document.getElementById('drv-user').value='';
  document.getElementById('drv-pass').value='';
  document.getElementById('drv-done').value='0';
  document.getElementById('drv-rating').value='5.0';
  openModal('driver-modal');
}

function openEditDriverModal(id){
  const drivers=getDrivers();
  const driver=drivers.find(d=>d.id===id);
  if(!driver)return;
  
  document.getElementById('driver-edit-id').value=id;
  document.getElementById('driver-modal-title').textContent='🧑‍💼 ড্রাইভার তথ্য এডিট করুন';
  document.getElementById('driver-modal-btn').textContent='💾 পরিবর্তন সংরক্ষণ করুন';
  document.getElementById('drv-name').value=driver.name||'';
  document.getElementById('drv-phone').value=driver.phone||'';
  document.getElementById('drv-role').value=driver.role||'ড্রাইভার';
  document.getElementById('drv-zone').value=driver.zone||'মিরপুর';
  document.getElementById('drv-user').value=driver.user||'';
  document.getElementById('drv-pass').value=driver.pass||'';
  document.getElementById('drv-done').value=driver.done||'0';
  document.getElementById('drv-rating').value=driver.rating||'5.0';
  openModal('driver-modal');
}

function saveDriver(){
  const editId=document.getElementById('driver-edit-id').value;
  const drivers=getDrivers();
  
  const driverData={
    name:document.getElementById('drv-name').value||'স্টাফ',
    phone:document.getElementById('drv-phone').value,
    role:document.getElementById('drv-role').value,
    zone:document.getElementById('drv-zone').value,
    user:document.getElementById('drv-user').value,
    pass:document.getElementById('drv-pass').value,
    done:parseInt(document.getElementById('drv-done').value)||0,
    rating:parseFloat(document.getElementById('drv-rating').value)||5.0
  };
  
  if(editId){
    const idx=drivers.findIndex(d=>d.id===editId);
    if(idx>=0){
      drivers[idx]={...drivers[idx],...driverData};
      saveDrivers(drivers);
      closeModal('driver-modal');
      renderDrivers();
      showToast('✅ ড্রাইভার তথ্য আপডেট হয়েছে');
    }
  }
  else{
    const newDriver={
      id:'drv'+Date.now(),
      online:false,
      orders:0,
      ...driverData
    };
    drivers.push(newDriver);
    saveDrivers(drivers);
    closeModal('driver-modal');
    renderDrivers();
    showToast('✅ নতুন স্টাফ যোগ হয়েছে!');
  }
}

function removeDriver(id){
  if(!confirm('এই ড্রাইভারকে মুছে ফেলতে চান?'))return;
  const d=getDrivers().filter(x=>x.id!==id);
  saveDrivers(d);
  renderDrivers();
  showToast('✅ স্টাফ মুছে ফেলা হয়েছে');
}

// ── INVENTORY ──
function getInventory(){
  const raw=JSON.parse(DB.getItem(INVENTORY_KEY)||'[]');
  if(!raw.length){
    // Initialize with default data
    const defaults=[
      {id:'bag-small',em:'🛍️',nm:'লন্ড্রি ব্যাগ (ছোট)',cnt:450,minStock:100,unit:'পিস',lastUpdate:new Date().toISOString(),supplier:'ABC Supplies'},
      {id:'bag-large',em:'🛍️',nm:'লন্ড্রি ব্যাগ (বড়)',cnt:89,minStock:100,unit:'পিস',lastUpdate:new Date().toISOString(),supplier:'ABC Supplies'},
      {id:'labels',em:'🏷️',nm:'ইনভয়েস লেবেল',cnt:1200,minStock:200,unit:'পিস',lastUpdate:new Date().toISOString(),supplier:'Print House'},
      {id:'stickers',em:'🧷',nm:'ট্যাগ স্টিকার',cnt:340,minStock:200,unit:'পিস',lastUpdate:new Date().toISOString(),supplier:'Print House'},
      {id:'hangers',em:'🪝',nm:'হ্যাঙ্গার (প্লাস্টিক)',cnt:55,minStock:100,unit:'পিস',lastUpdate:new Date().toISOString(),supplier:'Plastic Co'},
      {id:'detergent',em:'🧴',nm:'ডিটারজেন্ট',cnt:48,minStock:20,unit:'কেজি',lastUpdate:new Date().toISOString(),supplier:'Clean Corp'},
      {id:'boxes',em:'📦',nm:'পার্সেল বক্স',cnt:89,minStock:50,unit:'পিস',lastUpdate:new Date().toISOString(),supplier:'Box Makers'}
    ];
    DB.setItem(INVENTORY_KEY,JSON.stringify(defaults));
    return defaults;
  }
  return raw;
}
function saveInventory(inventory){
  DB.setItem(INVENTORY_KEY,JSON.stringify(inventory));
  DataBridge.syncData(INVENTORY_KEY,inventory);
}
function getFilteredInventory(){
  const supplier=document.getElementById('inv-filter-supplier')?.value||'';
  const status=document.getElementById('inv-filter-status')?.value||'';
  const unit=document.getElementById('inv-filter-unit')?.value||'';
  const sortBy=document.getElementById('inv-sort-by')?.value||'name';
  
  let items=getInventory();
  
  if(supplier)items=items.filter(i=>i.supplier===supplier);
  if(unit)items=items.filter(i=>i.unit===unit);
  
  if(status){
    items=items.filter(i=>{
      const percent=(i.cnt/i.minStock)*100;
      if(status==='critical')return i.cnt===0;
      if(status==='low')return i.cnt>0&&i.cnt<=i.minStock;
      if(status==='normal')return i.cnt>i.minStock&&percent<=150;
      if(status==='high')return percent>150;
      return true;
    });
  }
  
  // Sort
  items.sort((a,b)=>{
    if(sortBy==='name')return (a.nm||'').localeCompare(b.nm||'','bn');
    if(sortBy==='stock-asc')return (a.cnt||0)-(b.cnt||0);
    if(sortBy==='stock-desc')return (b.cnt||0)-(a.cnt||0);
    if(sortBy==='recent'){
      const dateA=new Date(a.lastUpdate).getTime();
      const dateB=new Date(b.lastUpdate).getTime();
      return dateB-dateA;
    }
    return 0;
  });
  
  return items;
}

function getInventoryStats(){
  const items=getFilteredInventory();
  const totalItems=items.length;
  const totalUnits=items.reduce((sum,i)=>sum+(i.cnt||0),0);
  const lowStock=items.filter(i=>i.cnt>0&&i.cnt<=i.minStock).length;
  const critical=items.filter(i=>i.cnt===0).length;
  
  return {totalItems,totalUnits,lowStock,critical};
}

function updateInventoryStats(){
  const stats=getInventoryStats();
  document.getElementById('inv-total-items').textContent=stats.totalItems;
  document.getElementById('inv-total-units').textContent=stats.totalUnits;
  document.getElementById('inv-low-stock').textContent=stats.lowStock;
  document.getElementById('inv-critical').textContent=stats.critical;
}

function renderInventory(){
  const items=getFilteredInventory();
  
  // Grid view
  document.getElementById('inv-grid').innerHTML=items.map(i=>{
    const status=i.cnt===0?'critical':i.cnt<=i.minStock?'low':'normal';
    const statusColor={critical:'#dc2626',low:'#f59e0b',normal:'#10b981'}[status];
    return `
    <div class="inv-card" style="border-left:4px solid ${statusColor}">
      <div class="inv-em">${i.em}</div>
      <div class="inv-nm">${i.nm}</div>
      <div class="inv-cnt" style="color:${statusColor};font-weight:900">${i.cnt}</div>
      <div class="inv-lbl">${i.unit}
        ${i.cnt===0?' 🔴 শূন্য':i.cnt<=i.minStock?' 🟠 কম':' 🟢 ঠিক আছে'}
      </div>
    </div>`;
  }).join('');
  
  // Table view
  const table=document.getElementById('inventory-table');
  if(table){
    table.innerHTML=`
      <tr><th>আইটেম</th><th>বর্তমান স্টক</th><th>সর্বনিম্ম স্তর</th><th>সাপ্লায়ার</th><th>শেষ আপডেট</th><th>স্ট্যাটাস</th><th>অ্যাকশন</th></tr>
      ${items.map(i=>{
        let statusBadge,statusText;
        if(i.cnt===0){statusBadge='bs-cancel';statusText='🔴 গুরুতর';}
        else if(i.cnt<=i.minStock){statusBadge='bs-pending';statusText='🟠 কম স্টক';}
        else{statusBadge='bs-done';statusText='🟢 স্বাভাবিক';}
        return `
        <tr>
          <td><span style="font-size:18px;margin-right:6px">${i.em}</span>${i.nm}</td>
          <td><b>${i.cnt}</b> ${i.unit}</td>
          <td>${i.minStock} ${i.unit}</td>
          <td>${i.supplier||'—'}</td>
          <td>${new Date(i.lastUpdate).toLocaleDateString('bn-BD')}</td>
          <td><span class="badge ${statusBadge}">${statusText}</span></td>
          <td><button class="action-btn" onclick="editInventoryItem('${i.id}')">✏️</button> <button class="action-btn ${i.cnt<=i.minStock?'danger':''}" onclick="orderInventoryItem('${i.id}')">${i.cnt===0?'🆘 জরুরি':'আপডেট'}</button></td>
        </tr>`;
      }).join('')}
    `;
  }
  
  updateInventoryStats();
}

function applyInventoryFilter(){renderInventory()}

function resetInventoryFilter(){
  document.getElementById('inv-filter-supplier').value='';
  document.getElementById('inv-filter-status').value='';
  document.getElementById('inv-filter-unit').value='';
  document.getElementById('inv-sort-by').value='name';
  renderInventory();
  showToast('✅ ফিল্টার রিসেট হয়েছে');
}

function exportInventoryData(){
  const items=getFilteredInventory();
  if(!items.length){showToast('⚠️ এক্সপোর্ট করার জন্য কোনো আইটেম নেই');return;}
  
  const headers=['আইটেম','বর্তমান স্টক','ইউনিট','সর্বনিম্ম স্তর','স্ট্যাটাস','সাপ্লায়ার','শেষ আপডেট'];
  const rows=items.map(i=>{
    let status=i.cnt===0?'গুরুতর':i.cnt<=i.minStock?'কম স্টক':'স্বাভাবিক';
    return [
      i.nm||'',
      i.cnt||'0',
      i.unit||'পিস',
      i.minStock||'0',
      status,
      i.supplier||'—',
      new Date(i.lastUpdate).toLocaleDateString('bn-BD')
    ];
  });
  
  const csv=[headers,...rows].map(row=>row.map(cell=>`"${cell}"`).join(',')).join('\n');
  const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download=`ইনভেন্টরি-${new Date().toLocaleDateString('bn-BD')}.csv`;
  link.click();
  showToast('✅ CSV ডাউনলোড সম্পন্ন');
}
function openAddInvModal(){
  document.getElementById('inv-item-id').value='';
  document.getElementById('inv-item-name').value='';
  document.getElementById('inv-item-emoji').value='📦';
  document.getElementById('inv-item-count').value='0';
  document.getElementById('inv-item-min').value='10';
  document.getElementById('inv-item-unit').value='পিস';
  document.getElementById('inv-item-supplier').value='';
  document.getElementById('inv-modal-title').textContent='📦 নতুন ইনভেন্টরি আইটেম যোগ';
  openModal('inv-modal');
}
function editInventoryItem(id){
  const items=getInventory();
  const item=items.find(x=>x.id===id);
  if(!item)return;
  document.getElementById('inv-item-id').value=item.id;
  document.getElementById('inv-item-name').value=item.nm;
  document.getElementById('inv-item-emoji').value=item.em;
  document.getElementById('inv-item-count').value=item.cnt;
  document.getElementById('inv-item-min').value=item.minStock;
  document.getElementById('inv-item-unit').value=item.unit;
  document.getElementById('inv-item-supplier').value=item.supplier||'';
  document.getElementById('inv-modal-title').textContent='✏️ ইনভেন্টরি আইটেম সম্পাদনা';
  openModal('inv-modal');
}
function saveInventoryItem(){
  const id=document.getElementById('inv-item-id').value||'item-'+Date.now();
  const name=document.getElementById('inv-item-name').value.trim();
  const emoji=document.getElementById('inv-item-emoji').value;
  const count=parseInt(document.getElementById('inv-item-count').value)||0;
  const minStock=parseInt(document.getElementById('inv-item-min').value)||10;
  const unit=document.getElementById('inv-item-unit').value;
  const supplier=document.getElementById('inv-item-supplier').value.trim();
  
  if(!name){showToast('❌ আইটেমের নাম দিন');return;}
  
  const items=getInventory();
  const existing=items.findIndex(x=>x.id===id);
  
  const item={
    id,
    em:emoji,
    nm:name,
    cnt:count,
    minStock,
    unit,
    lastUpdate:new Date().toISOString(),
    supplier
  };
  
  if(existing>=0){
    items[existing]=item;
  }else{
    items.push(item);
  }
  
  saveInventory(items);
  closeModal('inv-modal');
  renderInventory();
  showToast('✅ ইনভেন্টরি আপডেট হয়েছে');
}
function orderInventoryItem(id){
  const items=getInventory();
  const item=items.find(x=>x.id===id);
  if(!item)return;
  // For now, just show a toast. In a real app, this would open an order modal
  showToast(`📦 ${item.nm} এর জন্য অর্ডার রিকোয়েস্ট পাঠানো হয়েছে`);
}

// ── INVOICE ──
function loadInvOrder(id){
  const orders=getDemoOrders();
  const o=orders.find(x=>x.id.toUpperCase()===id.toUpperCase());
  if(o){
    document.getElementById('inv-cname').value=o.name;
    document.getElementById('inv-phone').value=o.phone;
    document.getElementById('inv-desc').value=o.svc||'';
    document.getElementById('inv-amount').value=o.amount||'';
    document.getElementById('inv-delivery-fee').value=o.deliveryFee||'50';
    document.getElementById('inv-store').value=o.store||'ধোলাই মেইন';
  }
}
function renderInvoice(){
  // This page just shows the form and preview area, they're rendered when invoice is generated
  // Just make sure the form is ready
  document.getElementById('inv-order-id').value='';
  document.getElementById('inv-cname').value='';
  document.getElementById('inv-phone').value='';
  document.getElementById('inv-address').value='';
  document.getElementById('inv-desc').value='';
  document.getElementById('inv-amount').value='800';
  document.getElementById('inv-delivery-fee').value='50';
  document.getElementById('inv-discount').value='0';
  document.getElementById('inv-tax').value='0';
  document.getElementById('inv-store').value='ধোলাই মেইন';
  document.getElementById('inv-due-date').value=''; // Set to tomorrow by default
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 7); // 7 days from now
  document.getElementById('inv-due-date').value=tomorrow.toISOString().split('T')[0];
  document.getElementById('invoice-preview-area').innerHTML=`
    <div style="text-align:center;padding:40px;color:var(--gr)">
      <div style="font-size:36px;margin-bottom:8px">🧾</div>
      অর্ডার আইডি বা ডিটেইলস দিলে প্রিভিউ দেখাবে
    </div>`;
}
function generateInvoice(){
  const id=document.getElementById('inv-order-id').value||'DHL-XXXX';
  const name=document.getElementById('inv-cname').value||'ক্লায়েন্ট';
  const phone=document.getElementById('inv-phone').value||'';
  const address=document.getElementById('inv-address').value||'';
  const desc=document.getElementById('inv-desc').value||'সার্ভিস';
  const amount=document.getElementById('inv-amount').value||'0';
  const deliveryFee=document.getElementById('inv-delivery-fee').value||'0';
  const discount=document.getElementById('inv-discount').value||'0';
  const tax=document.getElementById('inv-tax').value||'0';
  const pay=document.getElementById('inv-pay').value||'ক্যাশ';
  const store=document.getElementById('inv-store').value||'ধোলাই মেইন';
  const dueDate=document.getElementById('inv-due-date').value;
  const now=new Date().toLocaleDateString('bn-BD');
  
  const subtotal = Number(amount) + Number(deliveryFee);
  const taxAmount = (subtotal * Number(tax)) / 100;
  const total = subtotal + taxAmount - Number(discount);
  
  const dueDateText = dueDate ? new Date(dueDate).toLocaleDateString('bn-BD') : 'নগদ পরিশোধ';
  
  // Save invoice to localStorage
  const invoiceData = {
    id, name, phone, address, desc, amount, deliveryFee, discount, tax, pay, store, dueDate,
    subtotal, taxAmount, total, createdAt: new Date().toISOString(), status: 'unpaid'
  };
  saveInvoice(invoiceData);
  
  document.getElementById('invoice-preview-area').innerHTML=`
    <div class="inv-preview">
      <div class="inv-header">
        <div>
          <div class="inv-logo">ধোলাই</div>
          <div style="font-size:10px;color:rgba(186,230,253,.5)">স্মার্ট লন্ড্রি সার্ভিস</div>
          <div style="font-size:9px;color:rgba(186,230,253,.6);margin-top:2px">${store}</div>
        </div>
        <div style="text-align:right">
          <div class="inv-num">ইনভয়েস #${id}</div>
          <div style="font-size:10px;color:rgba(186,230,253,.4)">তারিখ: ${now}</div>
          <div style="font-size:9px;color:rgba(186,230,253,.5)">পরিশোধের শেষ তারিখ: ${dueDateText}</div>
        </div>
      </div>
      
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:15px;margin:15px 0">
        <div>
          <div style="font-size:11px;font-weight:700;color:#7dd3fc;margin-bottom:8px">বিল করা হয়েছে:</div>
          <div style="font-size:12px;font-weight:700;color:#fff;margin-bottom:2px">${name}</div>
          <div style="font-size:10px;color:rgba(186,230,253,.8);margin-bottom:2px">${phone}</div>
          <div style="font-size:10px;color:rgba(186,230,253,.7)">${address}</div>
        </div>
        <div style="text-align:right">
          <div style="font-size:11px;font-weight:700;color:#7dd3fc;margin-bottom:8px">পেমেন্ট তথ্য:</div>
          <div style="font-size:10px;color:rgba(186,230,253,.8);margin-bottom:2px">পদ্ধতি: ${pay}</div>
          <div style="font-size:10px;color:rgba(186,230,253,.8);margin-bottom:2px">স্টোর: ${store}</div>
        </div>
      </div>
      
      <div style="margin:15px 0">
        <div style="font-size:11px;font-weight:700;color:#7dd3fc;margin-bottom:8px">সার্ভিস বিবরণ:</div>
        <div style="font-size:10px;color:rgba(186,230,253,.9);line-height:1.4">${desc}</div>
      </div>
      
      <div class="inv-line"><span class="inv-line-l">সার্ভিস ফি</span><span class="inv-line-r">৳${Number(amount).toLocaleString()}</span></div>
      <div class="inv-line"><span class="inv-line-l">ডেলিভারি ফি</span><span class="inv-line-r">৳${Number(deliveryFee).toLocaleString()}</span></div>
      <div class="inv-line"><span class="inv-line-l">সাবটোটাল</span><span class="inv-line-r">৳${subtotal.toLocaleString()}</span></div>
      ${Number(tax) > 0 ? `<div class="inv-line"><span class="inv-line-l">ট্যাক্স (${tax}%)</span><span class="inv-line-r">৳${taxAmount.toLocaleString()}</span></div>` : ''}
      ${Number(discount) > 0 ? `<div class="inv-line"><span class="inv-line-l">ডিসকাউন্ট</span><span class="inv-line-r">-৳${Number(discount).toLocaleString()}</span></div>` : ''}
      <div class="inv-footer"><span class="if-total-l">মোট পরিমাণ</span><span class="if-total-r">৳${total.toLocaleString()}</span></div>
      
      <div style="text-align:center;margin-top:15px;padding-top:15px;border-top:1px solid rgba(255,255,255,.14)">
        <div style="font-size:12px;font-weight:700;color:#7dd3fc;margin-bottom:8px">যোগাযোগ করুন</div>
        <div style="font-size:10px;color:rgba(186,230,253,.8);margin-bottom:4px">📞 01711-041131</div>
        <div style="font-size:10px;color:rgba(186,230,253,.8);margin-bottom:4px">📧 info@dholai.com</div>
        <div style="font-size:10px;color:rgba(186,230,253,.8);margin-bottom:8px">🌐 www.dholai.com</div>
        <div style="font-size:24px;margin-bottom:4px">📱</div>
        <div style="font-size:8px;color:rgba(186,230,253,.6)">QR কোড স্ক্যান করে পেমেন্ট করুন</div>
      </div>
      
      <div style="display:flex;justify-content:space-between;margin-top:20px;padding-top:15px;border-top:1px solid rgba(255,255,255,.14)">
        <div style="font-size:9px;color:rgba(186,230,253,.6)">
          <div>ধন্যবাদ! আপনার ব্যবসার জন্য</div>
          <div>Powered by Dholaai Smart Laundry</div>
        </div>
        <div style="text-align:right;font-size:9px;color:rgba(186,230,253,.6)">
          <div>স্বাক্ষর:</div>
          <div style="margin-top:20px;border-bottom:1px solid rgba(186,230,253,.3);width:80px"></div>
        </div>
      </div>
    </div>
    <div style="display:flex;gap:10px;margin-top:10px">
      <button onclick="printInvoice()" class="modal-submit" style="flex:1">🖨️ প্রিন্ট করুন</button>
      <button onclick="downloadInvoice()" class="modal-submit" style="flex:1;background:#10b981">⬇️ ডাউনলোড করুন</button>
      <button onclick="emailInvoice()" class="modal-submit" style="flex:1;background:#f59e0b">📧 ইমেইল করুন</button>
    </div>`;
  showToast('✅ ইনভয়েস তৈরি হয়েছে!');
}
function printInvoice(){window.print()}

function downloadInvoice(){
  const invoiceElement = document.querySelector('.inv-preview');
  if(!invoiceElement){
    showToast('❌ প্রথমে ইনভয়েস তৈরি করুন');
    return;
  }
  
  // Create a new window for printing/downloading
  const printWindow = window.open('', '_blank');
  printWindow.document.write(`
    <html>
    <head>
      <title>ইনভয়েস - ${document.getElementById('inv-order-id').value || 'DHL-XXXX'}</title>
      <style>
        body{margin:0;padding:20px;font-family:'Noto Sans Bengali',sans-serif;background:#fff;color:#000}
        .inv-preview{background:#fff;border:2px solid #0369a1;border-radius:12px;padding:16px;max-width:600px;margin:0 auto}
        .inv-header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px;padding-bottom:12px;border-bottom:1px solid #e2e8f0}
        .inv-logo{font-size:18px;font-weight:900;color:#0369a1}
        .inv-num{font-family:'JetBrains Mono',monospace;font-size:11px;color:#64748b;letter-spacing:1px}
        .inv-line{display:flex;justify-content:space-between;font-size:11px;padding:4px 0;border-bottom:1px solid #f1f5f9}
        .inv-line:last-child{border-bottom:none}
        .inv-line-l{color:#64748b}
        .inv-line-r{font-family:'JetBrains Mono',monospace;font-weight:700;color:#10b981}
        .inv-footer{display:flex;justify-content:space-between;margin-top:10px;padding-top:10px;border-top:1.5px solid #e2e8f0}
        .if-total-l{font-size:12px;font-weight:700;color:#0369a1}
        .if-total-r{font-size:16px;font-weight:900;color:#0369a1;font-family:'JetBrains Mono',monospace}
        @media print{body{padding:0}.inv-preview{border:none}}
      </style>
    </head>
    <body>
      ${invoiceElement.outerHTML}
    </body>
    </html>
  `);
  printWindow.document.close();
  
  // Wait for content to load then print
  setTimeout(() => {
    printWindow.print();
    showToast('📄 ইনভয়েস ডাউনলোডের জন্য প্রিন্ট ডায়ালগ খুলেছে');
  }, 500);
}

function emailInvoice(){
  const email = document.getElementById('inv-phone').value;
  const invoiceId = document.getElementById('inv-order-id').value || 'DHL-XXXX';
  const total = document.querySelector('.if-total-r')?.textContent || '৳0';
  
  if(!email){
    showToast('❌ ক্লায়েন্টের ইমেইল/ফোন নম্বর দিন');
    return;
  }
  
  const subject = encodeURIComponent(`ইনভয়েস #${invoiceId} - ধোলাই লন্ড্রি`);
  const body = encodeURIComponent(`প্রিয় ক্লায়েন্ট,

আপনার ইনভয়েস #${invoiceId} এর বিস্তারিত তথ্য নিচে দেওয়া হলো:

মোট পরিমাণ: ${total}

আপনার অর্ডারের জন্য ধন্যবাদ!
ধোলাই লন্ড্রি সার্ভিস

যোগাযোগ: 01711-041131
ইমেইল: info@dholai.com
ওয়েবসাইট: www.dholai.com`);

  // Try to open email client
  const mailtoLink = `mailto:?subject=${subject}&body=${body}`;
  window.open(mailtoLink);
  
  showToast('📧 ইমেইল ক্লায়েন্ট খুলেছে');
}

function saveInvoice(invoice){
  const invoices = JSON.parse(DB.getItem('dhl-invoices') || '[]');
  // Check if invoice already exists
  const existingIndex = invoices.findIndex(inv => inv.id === invoice.id);
  if(existingIndex >= 0){
    invoices[existingIndex] = invoice;
  } else {
    invoices.push(invoice);
  }
  DB.setItem('dhl-invoices', JSON.stringify(invoices));
}

function renderStoreOrders(){
  let orders=JSON.parse(DB.getItem('dhl-store-orders')||'[]');
  
  // Apply filters
  const searchTerm = document.getElementById('store-order-search').value.toLowerCase();
  const dateFilter = document.getElementById('store-order-date').value;
  const statusFilter = document.getElementById('store-order-status').value;
  
  if(searchTerm || dateFilter || statusFilter){
    orders = orders.filter(o => {
      const matchesSearch = !searchTerm || 
        o.id.toLowerCase().includes(searchTerm) || 
        o.name.toLowerCase().includes(searchTerm) || 
        o.phone.includes(searchTerm);
      
      const matchesDate = !dateFilter || 
        (o.createdAt && new Date(o.createdAt).toISOString().split('T')[0] === dateFilter);
      
      const matchesStatus = !statusFilter || o.status === statusFilter;
      
      return matchesSearch && matchesDate && matchesStatus;
    });
  }
  
  const t=document.getElementById('store-orders-table');
  const empty=document.getElementById('store-empty');
  const bulkActions=document.getElementById('bulk-actions');
  
  if(!orders.length){
    t.innerHTML='<tr><th><input type="checkbox" id="select-all-orders" onchange="toggleAllOrders()"></th><th>অর্ডার আইডি</th><th>ক্লায়েন্ট</th><th>ফোন</th><th>পণ্য</th><th>মোট</th><th>পেমেন্ট</th><th>স্ট্যাটাস</th><th>তারিখ</th><th>অ্যাকশন</th></tr>';
    empty.style.display=''; 
    bulkActions.style.display='none';
    return;
  }
  
  empty.style.display='none';
  bulkActions.style.display='none';
  
  const statusLabels={pending:'পেন্ডিং',processing:'প্রসেসিং',delivered:'ডেলিভার্ড',cancelled:'বাতিল'};
  const statusClasses={pending:'bs-pending',processing:'bs-pickup',delivered:'bs-done',cancelled:'bs-cancel'};
  
  t.innerHTML=`<tr><th><input type="checkbox" id="select-all-orders" onchange="toggleAllOrders()"></th><th>অর্ডার আইডি</th><th>ক্লায়েন্ট</th><th>ফোন</th><th>পণ্য</th><th>মোট</th><th>পেমেন্ট</th><th>স্ট্যাটাস</th><th>তারিখ</th><th>অ্যাকশন</th></tr>`
    +orders.map(o=>`<tr>
      <td><input type="checkbox" class="order-checkbox" value="${o.id}" onchange="updateBulkActions()"></td>
      <td class="td-id">${o.id}</td>
      <td class="td-name">${o.name}</td>
      <td style="font-family:'JetBrains Mono',monospace;font-size:11px">${o.phone}</td>
      <td style="font-size:11px;max-width:200px;overflow:hidden;text-overflow:ellipsis">${o.items?.map(i=>i.e+' '+i.n+' ×'+i.qty).join(', ')||''}</td>
      <td style="font-family:'JetBrains Mono',monospace;font-weight:700;color:var(--g)">৳${o.total||0}</td>
      <td style="font-size:11px">${o.pay||''}</td>
      <td><span class="badge ${statusClasses[o.status||'pending']}">${statusLabels[o.status||'pending']}</span></td>
      <td style="font-size:11px">${o.createdAt?new Date(o.createdAt).toLocaleDateString('bn-BD'):''}</td>
      <td>
        <button class="action-btn" onclick="viewStoreOrderDetails('${o.id}')" title="বিস্তারিত দেখুন">👁️</button>
        <button class="action-btn" onclick="editStoreOrder('${o.id}')" title="আপডেট করুন">✏️</button>
        <button class="action-btn" onclick="printStoreOrder('${o.id}')" title="প্রিন্ট করুন">🖨️</button>
        <button class="action-btn" onclick="sendOrderMessage('${o.id}')" title="মেসেজ পাঠান">📲</button>
      </td>
    </tr>`).join('');
}

function editStoreOrder(id){
  const orders=JSON.parse(DB.getItem('dhl-store-orders')||'[]');
  const o=orders.find(x=>x.id===id);
  if(!o)return;
  document.getElementById('so-order-id').value=o.id;
  document.getElementById('so-id').value=o.id;
  document.getElementById('so-name').value=o.name;
  document.getElementById('so-phone').value=o.phone;
  document.getElementById('so-items').value=o.items?.map(i=>`${i.e} ${i.n} ×${i.qty}`).join('\n')||'';
  document.getElementById('so-total').value=o.total||0;
  document.getElementById('so-pay').value=o.pay||'';
  document.getElementById('so-delivery').value=o.deliveryStaff||'';
  document.getElementById('so-status').value=o.status||'pending';
  document.getElementById('so-note').value=o.note||'';
  document.getElementById('store-order-modal-title').textContent='🛍️ স্টোর অর্ডার আপডেট — '+o.id;
  openModal('store-order-modal');
}

function saveStoreOrder(){
  const id=document.getElementById('so-order-id').value;
  const orders=JSON.parse(DB.getItem('dhl-store-orders')||'[]');
  const idx=orders.findIndex(x=>x.id===id);
  if(idx<0)return;
  orders[idx].status=document.getElementById('so-status').value;
  orders[idx].deliveryStaff=document.getElementById('so-delivery').value;
  orders[idx].note=document.getElementById('so-note').value;
  orders[idx].updatedAt=new Date().toISOString();
  DB.setItem('dhl-store-orders',JSON.stringify(orders));
  DataBridge.syncData('dhl-store-orders',orders);
  closeModal('store-order-modal');
  renderStoreOrders();
  showToast('✅ স্টোর অর্ডার আপডেট হয়েছে');
}

// ── ENHANCED STORE ORDER FUNCTIONS ──

function openNewStoreOrderModal(){
  // Generate new order ID
  const orders = JSON.parse(DB.getItem('dhl-store-orders') || '[]');
  const nextId = orders.length + 1;
  document.getElementById('nso-id').value = `SO-${nextId.toString().padStart(3, '0')}`;
  
  // Reset form
  document.getElementById('nso-name').value = '';
  document.getElementById('nso-phone').value = '';
  document.getElementById('nso-address').value = '';
  document.getElementById('nso-products-list').innerHTML = '';
  document.getElementById('nso-subtotal').value = '0';
  document.getElementById('nso-delivery-fee').value = '50';
  document.getElementById('nso-discount').value = '0';
  document.getElementById('nso-total').value = '0';
  document.getElementById('nso-notes').value = '';
  
  // Load products
  loadProductsForOrder();
  
  // Add event listener for product selection
  document.getElementById('nso-product-select').addEventListener('change', function(){
    const selectedOption = this.options[this.selectedIndex];
    if(this.value){
      const product = JSON.parse(this.value);
      document.getElementById('nso-product-price').value = product.price;
    } else {
      document.getElementById('nso-product-price').value = '';
    }
  });
  
  openModal('new-store-order-modal');
}

function loadProductsForOrder(){
  const products = JSON.parse(DB.getItem('dhl-store-products') || '[]');
  const select = document.getElementById('nso-product-select');
  select.innerHTML = '<option value="">পণ্য সিলেক্ট করুন</option>';
  
  products.forEach(p => {
    if(p.status !== 'inactive'){
      const option = document.createElement('option');
      option.value = JSON.stringify({id: p.id, name: p.name, price: p.price, emoji: p.emoji});
      option.textContent = `${p.emoji} ${p.name} - ৳${p.price}`;
      select.appendChild(option);
    }
  });
}

function addProductToOrder(){
  const select = document.getElementById('nso-product-select');
  const qtyInput = document.getElementById('nso-product-qty');
  const priceInput = document.getElementById('nso-product-price');
  
  if(!select.value){
    showToast('❌ পণ্য সিলেক্ট করুন');
    return;
  }
  
  const product = JSON.parse(select.value);
  const qty = parseInt(qtyInput.value) || 1;
  const price = product.price * qty;
  
  // Add to products list
  const list = document.getElementById('nso-products-list');
  const itemDiv = document.createElement('div');
  itemDiv.className = 'product-item';
  itemDiv.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding:6px;border:1px solid var(--bd);border-radius:6px;margin-bottom:4px;background:#f8fafc;';
  itemDiv.innerHTML = `
    <span>${product.emoji} ${product.name} ×${qty}</span>
    <span style="font-weight:700;color:var(--g)">৳${price}</span>
    <button onclick="this.parentElement.remove();updateOrderTotal()" style="background:#dc2626;color:#fff;border:none;border-radius:4px;padding:2px 6px;font-size:12px;cursor:pointer;">×</button>
  `;
  
  // Store product data
  itemDiv.dataset.product = JSON.stringify({...product, qty, totalPrice: price});
  list.appendChild(itemDiv);
  
  // Reset inputs
  select.value = '';
  qtyInput.value = '1';
  priceInput.value = '';
  
  updateOrderTotal();
}

function updateOrderTotal(){
  const items = document.querySelectorAll('#nso-products-list .product-item');
  let subtotal = 0;
  
  items.forEach(item => {
    const productData = JSON.parse(item.dataset.product);
    subtotal += productData.totalPrice;
  });
  
  const deliveryFee = parseFloat(document.getElementById('nso-delivery-fee').value) || 0;
  const discount = parseFloat(document.getElementById('nso-discount').value) || 0;
  const total = subtotal + deliveryFee - discount;
  
  document.getElementById('nso-subtotal').value = subtotal;
  document.getElementById('nso-total').value = total;
}

function createNewStoreOrder(){
  const id = document.getElementById('nso-id').value;
  const name = document.getElementById('nso-name').value;
  const phone = document.getElementById('nso-phone').value;
  const address = document.getElementById('nso-address').value;
  const payment = document.getElementById('nso-payment').value;
  const deliveryStaff = document.getElementById('nso-delivery-staff').value;
  const notes = document.getElementById('nso-notes').value;
  const total = parseFloat(document.getElementById('nso-total').value);
  
  if(!name || !phone){
    showToast('❌ ক্লায়েন্টের নাম এবং ফোন নম্বর দিন');
    return;
  }
  
  // Get products
  const items = [];
  document.querySelectorAll('#nso-products-list .product-item').forEach(item => {
    items.push(JSON.parse(item.dataset.product));
  });
  
  if(items.length === 0){
    showToast('❌ অন্তত একটি পণ্য যোগ করুন');
    return;
  }
  
  const order = {
    id,
    name,
    phone,
    address,
    items,
    total,
    pay: payment,
    deliveryStaff,
    status: 'pending',
    note: notes,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  const orders = JSON.parse(DB.getItem('dhl-store-orders') || '[]');
  orders.push(order);
  DB.setItem('dhl-store-orders', JSON.stringify(orders));
  DataBridge.syncData('dhl-store-orders', orders);
  
  closeModal('new-store-order-modal');
  renderStoreOrders();
  showToast('✅ নতুন স্টোর অর্ডার তৈরি হয়েছে');
}

function filterStoreOrders(){
  renderStoreOrders();
}

function toggleAllOrders(){
  const selectAll = document.getElementById('select-all-orders');
  const checkboxes = document.querySelectorAll('.order-checkbox');
  checkboxes.forEach(cb => cb.checked = selectAll.checked);
  updateBulkActions();
}

function updateBulkActions(){
  const checkedBoxes = document.querySelectorAll('.order-checkbox:checked');
  const bulkActions = document.getElementById('bulk-actions');
  const selectedCount = document.getElementById('selected-count');
  
  if(checkedBoxes.length > 0){
    bulkActions.style.display = 'block';
    selectedCount.textContent = `${checkedBoxes.length} অর্ডার সিলেক্টেড`;
  } else {
    bulkActions.style.display = 'none';
  }
}

function bulkUpdateStatus(status){
  const checkedBoxes = document.querySelectorAll('.order-checkbox:checked');
  if(checkedBoxes.length === 0){
    showToast('❌ কোনো অর্ডার সিলেক্ট করা হয়নি');
    return;
  }
  
  const orders = JSON.parse(DB.getItem('dhl-store-orders') || '[]');
  checkedBoxes.forEach(cb => {
    const order = orders.find(o => o.id === cb.value);
    if(order){
      order.status = status;
      order.updatedAt = new Date().toISOString();
    }
  });
  
  DB.setItem('dhl-store-orders', JSON.stringify(orders));
  DataBridge.syncData('dhl-store-orders', orders);
  renderStoreOrders();
  showToast(`✅ ${checkedBoxes.length} অর্ডার ${status} হিসেবে আপডেট হয়েছে`);
}

function bulkAssignDelivery(){
  const checkedBoxes = document.querySelectorAll('.order-checkbox:checked');
  if(checkedBoxes.length === 0){
    showToast('❌ কোনো অর্ডার সিলেক্ট করা হয়নি');
    return;
  }
  
  const deliveryStaff = prompt('ডেলিভারি স্টাফের নাম:');
  if(!deliveryStaff) return;
  
  const orders = JSON.parse(DB.getItem('dhl-store-orders') || '[]');
  checkedBoxes.forEach(cb => {
    const order = orders.find(o => o.id === cb.value);
    if(order){
      order.deliveryStaff = deliveryStaff;
      order.updatedAt = new Date().toISOString();
    }
  });
  
  DB.setItem('dhl-store-orders', JSON.stringify(orders));
  DataBridge.syncData('dhl-store-orders', orders);
  renderStoreOrders();
  showToast(`✅ ${checkedBoxes.length} অর্ডার ${deliveryStaff} এর কাছে অ্যাসাইন হয়েছে`);
}

function bulkPrintOrders(){
  const checkedBoxes = document.querySelectorAll('.order-checkbox:checked');
  if(checkedBoxes.length === 0){
    showToast('❌ কোনো অর্ডার সিলেক্ট করা হয়নি');
    return;
  }
  
  checkedBoxes.forEach(cb => {
    printStoreOrder(cb.value);
  });
}

function viewStoreOrderDetails(id){
  const orders = JSON.parse(DB.getItem('dhl-store-orders') || '[]');
  const order = orders.find(o => o.id === id);
  if(!order) return;
  
  // Create detailed view modal
  const modalContent = `
    <div style="max-height:70vh;overflow-y:auto;">
      <div style="background:linear-gradient(135deg,#071e38,#0369a1);border-radius:12px;padding:20px;margin-bottom:20px;color:#fff;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:15px;">
          <div>
            <div style="font-size:20px;font-weight:900;color:#7dd3fc;margin-bottom:4px">🛍️ অর্ডার #${order.id}</div>
            <div style="font-size:12px;color:rgba(186,230,253,.6)">তারিখ: ${new Date(order.createdAt).toLocaleString('bn-BD')}</div>
          </div>
          <span class="badge ${order.status === 'delivered' ? 'bs-done' : order.status === 'processing' ? 'bs-pickup' : 'bs-pending'}">
            ${order.status === 'delivered' ? 'ডেলিভার্ড' : order.status === 'processing' ? 'প্রসেসিং' : 'পেন্ডিং'}
          </span>
        </div>
        
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:15px;">
          <div>
            <div style="font-size:12px;font-weight:700;color:#7dd3fc;margin-bottom:5px">ক্লায়েন্ট তথ্য:</div>
            <div style="font-size:14px;font-weight:700;color:#fff;margin-bottom:2px">${order.name}</div>
            <div style="font-size:12px;color:rgba(186,230,253,.8)">📞 ${order.phone}</div>
            <div style="font-size:12px;color:rgba(186,230,253,.8)">📍 ${order.address || 'N/A'}</div>
          </div>
          <div>
            <div style="font-size:12px;font-weight:700;color:#7dd3fc;margin-bottom:5px">অর্ডার তথ্য:</div>
            <div style="font-size:12px;color:rgba(186,230,253,.8)">💳 ${order.pay || 'N/A'}</div>
            <div style="font-size:12px;color:rgba(186,230,253,.8)">🚚 ${order.deliveryStaff || 'N/A'}</div>
            <div style="font-size:12px;color:rgba(186,230,253,.8)">📝 ${order.note || 'N/A'}</div>
          </div>
        </div>
      </div>
      
      <div style="margin-bottom:20px;">
        <div style="font-size:14px;font-weight:800;margin-bottom:10px">🛒 পণ্য তালিকা:</div>
        <div style="border:1px solid var(--bd);border-radius:8px;overflow:hidden;">
          ${order.items?.map(item => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px;border-bottom:1px solid var(--lgr);">
              <div style="display:flex;align-items:center;gap:10px;">
                <span style="font-size:20px">${item.emoji || '📦'}</span>
                <div>
                  <div style="font-weight:700">${item.name}</div>
                  <div style="font-size:12px;color:var(--gr)">পরিমাণ: ${item.qty}</div>
                </div>
              </div>
              <div style="font-weight:700;color:var(--g)">৳${item.totalPrice || (item.price * item.qty)}</div>
            </div>
          `).join('') || '<div style="padding:20px;text-align:center;color:var(--gr)">কোনো পণ্য নেই</div>'}
        </div>
      </div>
      
      <div style="background:#f8fafc;border:1px solid var(--bd);border-radius:8px;padding:15px;">
        <div style="display:flex;justify-content:space-between;font-size:14px;margin-bottom:8px;">
          <span>সাবটোটাল:</span>
          <span>৳${order.subtotal || order.total}</span>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:14px;margin-bottom:8px;">
          <span>ডেলিভারি ফি:</span>
          <span>৳${order.deliveryFee || 0}</span>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:14px;margin-bottom:8px;">
          <span>ডিসকাউন্ট:</span>
          <span>-৳${order.discount || 0}</span>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:16px;font-weight:900;border-top:2px solid var(--bd);padding-top:8px;">
          <span>মোট:</span>
          <span style="color:var(--g)">৳${order.total}</span>
        </div>
      </div>
    </div>
  `;
  
  // Create temporary modal
  const tempModal = document.createElement('div');
  tempModal.className = 'modal-ov';
  tempModal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:1000;display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(4px);';
  tempModal.innerHTML = `
    <div class="modal-box" style="width:100%;max-width:600px;max-height:90vh;overflow:hidden;">
      <div class="modal-hdr">
        <div class="modal-title">📋 অর্ডার বিস্তারিত</div>
        <button class="modal-close" onclick="this.closest('.modal-ov').remove()">✕</button>
      </div>
      <div class="modal-body" style="padding:0;">
        ${modalContent}
      </div>
    </div>
  `;
  document.body.appendChild(tempModal);
}

function printStoreOrder(id){
  const orders = JSON.parse(DB.getItem('dhl-store-orders') || '[]');
  const order = orders.find(o => o.id === id);
  if(!order) return;
  
  const printWindow = window.open('', '_blank');
  printWindow.document.write(`
    <html>
    <head>
      <title>স্টোর অর্ডার - ${order.id}</title>
      <style>
        body{margin:0;padding:20px;font-family:'Noto Sans Bengali',sans-serif;background:#fff;color:#000;font-size:12px}
        .header{text-align:center;margin-bottom:20px;padding-bottom:10px;border-bottom:2px solid #0369a1;}
        .order-info{display:flex;justify-content:space-between;margin-bottom:15px;}
        .products{margin-bottom:15px;}
        .product-row{display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid #eee;}
        .total{font-weight:900;font-size:14px;text-align:right;padding-top:10px;border-top:2px solid #0369a1;}
        @media print{body{padding:0;}}
      </style>
    </head>
    <body>
      <div class="header">
        <h2>ধোলাই লন্ড্রি স্টোর</h2>
        <p>স্টোর অর্ডার রসিদ</p>
      </div>
      
      <div class="order-info">
        <div>
          <strong>অর্ডার আইডি:</strong> ${order.id}<br>
          <strong>তারিখ:</strong> ${new Date(order.createdAt).toLocaleString('bn-BD')}<br>
          <strong>স্ট্যাটাস:</strong> ${order.status === 'delivered' ? 'ডেলিভার্ড' : order.status === 'processing' ? 'প্রসেসিং' : 'পেন্ডিং'}
        </div>
        <div>
          <strong>ক্লায়েন্ট:</strong> ${order.name}<br>
          <strong>ফোন:</strong> ${order.phone}<br>
          <strong>ঠিকানা:</strong> ${order.address || 'N/A'}
        </div>
      </div>
      
      <div class="products">
        <h3>পণ্য তালিকা:</h3>
        ${order.items?.map(item => `
          <div class="product-row">
            <span>${item.emoji || '📦'} ${item.name} ×${item.qty}</span>
            <span>৳${item.totalPrice || (item.price * item.qty)}</span>
          </div>
        `).join('') || '<div>কোনো পণ্য নেই</div>'}
      </div>
      
      <div class="total">
        <div>সাবটোটাল: ৳${order.subtotal || order.total}</div>
        <div>ডেলিভারি ফি: ৳${order.deliveryFee || 0}</div>
        <div>ডিসকাউন্ট: -৳${order.discount || 0}</div>
        <div style="margin-top:10px;">মোট: ৳${order.total}</div>
      </div>
      
      <div style="margin-top:30px;text-align:center;font-size:10px;color:#666;">
        <p>ধন্যবাদ! আপনার ব্যবসার জন্য</p>
        <p>যোগাযোগ: 01711-041131 | info@dholai.com</p>
      </div>
    </body>
    </html>
  `);
  printWindow.document.close();
  
  setTimeout(() => {
    printWindow.print();
  }, 500);
}

function sendOrderMessage(id){
  const orders = JSON.parse(DB.getItem('dhl-store-orders') || '[]');
  const order = orders.find(o => o.id === id);
  if(!order) return;
  
  const statusText = order.status === 'delivered' ? 'ডেলিভার্ড' : order.status === 'processing' ? 'প্রসেসিং' : 'পেন্ডিং';
  const message = `ধোলাই লন্ড্রি স্টোর
অর্ডার #${order.id}
স্ট্যাটাস: ${statusText}
মোট: ৳${order.total}

যোগাযোগ: 01711-041131`;
  
  // Copy to clipboard and show WhatsApp link
  navigator.clipboard.writeText(message).then(() => {
    const whatsappUrl = `https://wa.me/88${order.phone}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
    showToast('📋 মেসেজ কপি হয়েছে এবং WhatsApp খুলেছে');
  });
}

function showStoreOrderStats(){
  const orders = JSON.parse(DB.getItem('dhl-store-orders') || '[]');
  
  const stats = {
    total: orders.length,
    pending: orders.filter(o => o.status === 'pending').length,
    processing: orders.filter(o => o.status === 'processing').length,
    delivered: orders.filter(o => o.status === 'delivered').length,
    cancelled: orders.filter(o => o.status === 'cancelled').length,
    totalRevenue: orders.reduce((sum, o) => sum + (o.total || 0), 0),
    todayOrders: orders.filter(o => {
      const today = new Date().toISOString().split('T')[0];
      return o.createdAt && o.createdAt.split('T')[0] === today;
    }).length
  };
  
  const statsModal = document.createElement('div');
  statsModal.className = 'modal-ov';
  statsModal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:1000;display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(4px);';
  statsModal.innerHTML = `
    <div class="modal-box" style="width:100%;max-width:500px;">
      <div class="modal-hdr">
        <div class="modal-title">📊 স্টোর অর্ডার স্ট্যাটস</div>
        <button class="modal-close" onclick="this.closest('.modal-ov').remove()">✕</button>
      </div>
      <div class="modal-body">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:15px;margin-bottom:20px;">
          <div style="background:#f8fafc;border:1px solid var(--bd);border-radius:8px;padding:15px;text-align:center;">
            <div style="font-size:24px;font-weight:900;color:var(--p)">${stats.total}</div>
            <div style="font-size:12px;color:var(--gr)">মোট অর্ডার</div>
          </div>
          <div style="background:#f8fafc;border:1px solid var(--bd);border-radius:8px;padding:15px;text-align:center;">
            <div style="font-size:24px;font-weight:900;color:#10b981">৳${stats.totalRevenue.toLocaleString()}</div>
            <div style="font-size:12px;color:var(--gr)">মোট রেভেনু</div>
          </div>
          <div style="background:#fef3c7;border:1px solid #f59e0b;border-radius:8px;padding:15px;text-align:center;">
            <div style="font-size:24px;font-weight:900;color:#92400e">${stats.pending}</div>
            <div style="font-size:12px;color:#92400e">পেন্ডিং</div>
          </div>
          <div style="background:#dbeafe;border:1px solid #3b82f6;border-radius:8px;padding:15px;text-align:center;">
            <div style="font-size:24px;font-weight:900;color:#1e40af">${stats.processing}</div>
            <div style="font-size:12px;color:#1e40af">প্রসেসিং</div>
          </div>
          <div style="background:#d1fae5;border:1px solid #10b981;border-radius:8px;padding:15px;text-align:center;">
            <div style="font-size:24px;font-weight:900;color:#065f46">${stats.delivered}</div>
            <div style="font-size:12px;color:#065f46">ডেলিভার্ড</div>
          </div>
          <div style="background:#fee2e2;border:1px solid #dc2626;border-radius:8px;padding:15px;text-align:center;">
            <div style="font-size:24px;font-weight:900;color:#991b1b">${stats.cancelled}</div>
            <div style="font-size:12px;color:#991b1b">বাতিল</div>
          </div>
        </div>
        <div style="background:#e0f2fe;border:1px solid var(--pl);border-radius:8px;padding:15px;text-align:center;">
          <div style="font-size:20px;font-weight:900;color:var(--p)">${stats.todayOrders}</div>
          <div style="font-size:12px;color:var(--p)">আজকের অর্ডার</div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(statsModal);
}

function exportStoreOrders(){
  const orders = JSON.parse(DB.getItem('dhl-store-orders') || '[]');
  
  if(orders.length === 0){
    showToast('❌ কোনো অর্ডার নেই এক্সপোর্ট করার জন্য');
    return;
  }
  
  // Create CSV content
  const headers = ['অর্ডার আইডি', 'ক্লায়েন্ট নাম', 'ফোন', 'ঠিকানা', 'পণ্য', 'মোট', 'পেমেন্ট', 'স্ট্যাটাস', 'ডেলিভারি স্টাফ', 'তারিখ'];
  const csvContent = [
    headers.join(','),
    ...orders.map(o => [
      o.id,
      `"${o.name}"`,
      o.phone,
      `"${o.address || ''}"`,
      `"${o.items?.map(i => `${i.name}×${i.qty}`).join('; ') || ''}"`,
      o.total,
      o.pay,
      o.status,
      `"${o.deliveryStaff || ''}"`,
      o.createdAt ? new Date(o.createdAt).toLocaleDateString('bn-BD') : ''
    ].join(','))
  ].join('\n');
  
  // Download CSV
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `store-orders-${new Date().toISOString().split('T')[0]}.csv`;
  link.click();
  
  showToast('✅ অর্ডার ডেটা CSV হিসেবে ডাউনলোড হয়েছে');
}

// ── SETTINGS ──
function renderSettings(){
  const drivers=getDrivers();
  document.getElementById('settings-staff-list').innerHTML=drivers.map(d=>`
    <div style="display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--lgr)">
      <div style="width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,var(--p),var(--pl));color:#fff;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:900;flex-shrink:0">${d.name.charAt(0)}</div>
      <div style="flex:1;min-width:0"><div style="font-size:12px;font-weight:700">${d.name}</div><div style="font-size:10px;color:var(--gr)">${d.role} · ${d.zone}</div></div>
      <span class="badge ${d.online?'bs-done':'bs-cancel'}">${d.online?'অনলাইন':'অফলাইন'}</span>
    </div>`).join('');
  
  // Load settings from localStorage
  loadAllSettings();
  
  // Show business settings tab by default
  switchSettingsTab('business');
}

function loadAllSettings(){
  // Load business settings
  const businessSettings = JSON.parse(DB.getItem('dhl-business-settings') || '{}');
  if(businessSettings.businessName) document.getElementById('settings-business-name').value = businessSettings.businessName;
  if(businessSettings.ownerName) document.getElementById('settings-owner-name').value = businessSettings.ownerName;
  if(businessSettings.businessType) document.getElementById('settings-business-type').value = businessSettings.businessType;
  if(businessSettings.foundedYear) document.getElementById('settings-founded-year').value = businessSettings.foundedYear;
  if(businessSettings.taxId) document.getElementById('settings-tax-id').value = businessSettings.taxId;
  if(businessSettings.address) document.getElementById('settings-address').value = businessSettings.address;
  if(businessSettings.phone) document.getElementById('settings-phone').value = businessSettings.phone;
  if(businessSettings.email) document.getElementById('settings-email').value = businessSettings.email;
  if(businessSettings.whatsapp) document.getElementById('settings-whatsapp').value = businessSettings.whatsapp;
  if(businessSettings.website) document.getElementById('settings-website').value = businessSettings.website;
  if(businessSettings.qrCode) document.getElementById('settings-qr-code').value = businessSettings.qrCode;

  // Load delivery settings
  const deliverySettings = JSON.parse(DB.getItem('dhl-delivery-settings') || '{}');
  if(deliverySettings.deliveryCharge) document.getElementById('settings-delivery-charge').value = deliverySettings.deliveryCharge;
  if(deliverySettings.freeDeliveryMin) document.getElementById('settings-free-delivery-min').value = deliverySettings.freeDeliveryMin;
  if(deliverySettings.expressCharge) document.getElementById('settings-express-charge').value = deliverySettings.expressCharge;
  if(deliverySettings.nightCharge) document.getElementById('settings-night-charge').value = deliverySettings.nightCharge;
  if(deliverySettings.serviceAreas) document.getElementById('settings-service-areas').value = deliverySettings.serviceAreas;
  if(deliverySettings.deliverySlots) document.getElementById('settings-delivery-slots').value = deliverySettings.deliverySlots;

  // Load service settings
  const serviceSettings = JSON.parse(DB.getItem('dhl-service-settings') || '{}');
  document.getElementById('settings-wash-service').checked = serviceSettings.washService !== false;
  document.getElementById('settings-dry-service').checked = serviceSettings.dryService !== false;
  document.getElementById('settings-iron-service').checked = serviceSettings.ironService !== false;
  document.getElementById('settings-express-service').checked = serviceSettings.expressService !== false;
  if(serviceSettings.processingTime) document.getElementById('settings-processing-time').value = serviceSettings.processingTime;
  if(serviceSettings.expressTime) document.getElementById('settings-express-time').value = serviceSettings.expressTime;
  document.getElementById('settings-saturday-service').checked = serviceSettings.saturdayService !== false;
  document.getElementById('settings-sunday-service').checked = serviceSettings.sundayService !== false;

  // Load payment settings
  const paymentSettings = JSON.parse(DB.getItem('dhl-payment-settings') || '{}');
  document.getElementById('settings-cash-enabled').checked = paymentSettings.cashEnabled !== false;
  document.getElementById('settings-mobile-banking-enabled').checked = paymentSettings.mobileBankingEnabled !== false;
  document.getElementById('settings-online-payment-enabled').checked = paymentSettings.onlinePaymentEnabled !== false;
  document.getElementById('settings-advance-enabled').checked = paymentSettings.advanceEnabled !== false;
  if(paymentSettings.bankName) document.getElementById('settings-bank-name').value = paymentSettings.bankName;
  if(paymentSettings.bankAccount) document.getElementById('settings-bank-account').value = paymentSettings.bankAccount;
  if(paymentSettings.bkashNumber) document.getElementById('settings-bkash-number').value = paymentSettings.bkashNumber;
  if(paymentSettings.rocketNumber) document.getElementById('settings-rocket-number').value = paymentSettings.rocketNumber;

  // Load notification settings
  const notificationSettings = JSON.parse(DB.getItem('dhl-notification-settings') || '{}');
  document.getElementById('settings-order-sms').checked = notificationSettings.orderSms !== false;
  document.getElementById('settings-pickup-sms').checked = notificationSettings.pickupSms !== false;
  document.getElementById('settings-delivery-sms').checked = notificationSettings.deliverySms !== false;
  document.getElementById('settings-promo-sms').checked = notificationSettings.promoSms !== false;
  if(notificationSettings.adminEmail) document.getElementById('settings-admin-email').value = notificationSettings.adminEmail;
  document.getElementById('settings-customer-email').checked = notificationSettings.customerEmail !== false;
  document.getElementById('settings-daily-report').checked = notificationSettings.dailyReport !== false;
  document.getElementById('settings-weekly-report').checked = notificationSettings.weeklyReport !== false;

  // Load integration settings
  const integrationSettings = JSON.parse(DB.getItem('dhl-integration-settings') || '{}');
  document.getElementById('settings-google-maps').checked = integrationSettings.googleMaps !== false;
  document.getElementById('settings-google-analytics').checked = integrationSettings.googleAnalytics !== false;
  document.getElementById('settings-facebook-pixel').checked = integrationSettings.facebookPixel !== false;
  document.getElementById('settings-whatsapp-integration').checked = integrationSettings.whatsappIntegration !== false;
  if(integrationSettings.gmapsKey) document.getElementById('settings-gmaps-key').value = integrationSettings.gmapsKey;
  if(integrationSettings.fbPixelId) document.getElementById('settings-fb-pixel-id').value = integrationSettings.fbPixelId;
  if(integrationSettings.waToken) document.getElementById('settings-wa-token').value = integrationSettings.waToken;
}

function switchSettingsTab(tab){
  // Hide all tabs
  ['business','delivery','services','payment','notifications','integrations','staff'].forEach(t=>{
    const elem = document.getElementById(`settings-${t}`);
    const btn = document.getElementById(`settings-tab-${t}`);
    if(elem) elem.style.display = 'none';
    if(btn) btn.style.background = '';
  });
  
  // Show selected tab
  const elem = document.getElementById(`settings-${tab}`);
  const btn = document.getElementById(`settings-tab-${tab}`);
  if(elem) elem.style.display = '';
  if(btn) btn.style.background = 'var(--b)';
}

function saveBusinessSettings(){
  const settings = {
    businessName: document.getElementById('settings-business-name').value,
    ownerName: document.getElementById('settings-owner-name').value,
    businessType: document.getElementById('settings-business-type').value,
    foundedYear: document.getElementById('settings-founded-year').value,
    taxId: document.getElementById('settings-tax-id').value,
    address: document.getElementById('settings-address').value,
    phone: document.getElementById('settings-phone').value,
    email: document.getElementById('settings-email').value,
    whatsapp: document.getElementById('settings-whatsapp').value,
    website: document.getElementById('settings-website').value,
    qrCode: document.getElementById('settings-qr-code').value
  };
  DB.setItem('dhl-business-settings', JSON.stringify(settings));
  showToast('✅ ব্যবসার তথ্য সংরক্ষিত হয়েছে');
}

function saveDeliverySettings(){
  const settings = {
    deliveryCharge: Number(document.getElementById('settings-delivery-charge').value),
    freeDeliveryMin: Number(document.getElementById('settings-free-delivery-min').value),
    expressCharge: Number(document.getElementById('settings-express-charge').value),
    nightCharge: Number(document.getElementById('settings-night-charge').value),
    serviceAreas: document.getElementById('settings-service-areas').value,
    deliverySlots: document.getElementById('settings-delivery-slots').value
  };
  DB.setItem('dhl-delivery-settings', JSON.stringify(settings));
  showToast('✅ ডেলিভারি সেটিংস সংরক্ষিত হয়েছে');
}

function saveServiceSettings(){
  const settings = {
    washService: document.getElementById('settings-wash-service').checked,
    dryService: document.getElementById('settings-dry-service').checked,
    ironService: document.getElementById('settings-iron-service').checked,
    expressService: document.getElementById('settings-express-service').checked,
    processingTime: Number(document.getElementById('settings-processing-time').value),
    expressTime: Number(document.getElementById('settings-express-time').value),
    saturdayService: document.getElementById('settings-saturday-service').checked,
    sundayService: document.getElementById('settings-sunday-service').checked
  };
  DB.setItem('dhl-service-settings', JSON.stringify(settings));
  showToast('✅ সার্ভিস সেটিংস সংরক্ষিত হয়েছে');
}

function savePaymentSettings(){
  const settings = {
    cashEnabled: document.getElementById('settings-cash-enabled').checked,
    mobileBankingEnabled: document.getElementById('settings-mobile-banking-enabled').checked,
    onlinePaymentEnabled: document.getElementById('settings-online-payment-enabled').checked,
    advanceEnabled: document.getElementById('settings-advance-enabled').checked,
    bankName: document.getElementById('settings-bank-name').value,
    bankAccount: document.getElementById('settings-bank-account').value,
    bkashNumber: document.getElementById('settings-bkash-number').value,
    rocketNumber: document.getElementById('settings-rocket-number').value
  };
  DB.setItem('dhl-payment-settings', JSON.stringify(settings));
  showToast('✅ পেমেন্ট সেটিংস সংরক্ষিত হয়েছে');
}

function saveNotificationSettings(){
  const settings = {
    orderSms: document.getElementById('settings-order-sms').checked,
    pickupSms: document.getElementById('settings-pickup-sms').checked,
    deliverySms: document.getElementById('settings-delivery-sms').checked,
    promoSms: document.getElementById('settings-promo-sms').checked,
    adminEmail: document.getElementById('settings-admin-email').value,
    customerEmail: document.getElementById('settings-customer-email').checked,
    dailyReport: document.getElementById('settings-daily-report').checked,
    weeklyReport: document.getElementById('settings-weekly-report').checked
  };
  DB.setItem('dhl-notification-settings', JSON.stringify(settings));
  showToast('✅ নোটিফিকেশন সেটিংস সংরক্ষিত হয়েছে');
}

function saveIntegrationSettings(){
  const settings = {
    googleMaps: document.getElementById('settings-google-maps').checked,
    googleAnalytics: document.getElementById('settings-google-analytics').checked,
    facebookPixel: document.getElementById('settings-facebook-pixel').checked,
    whatsappIntegration: document.getElementById('settings-whatsapp-integration').checked,
    gmapsKey: document.getElementById('settings-gmaps-key').value,
    fbPixelId: document.getElementById('settings-fb-pixel-id').value,
    waToken: document.getElementById('settings-wa-token').value
  };
  DB.setItem('dhl-integration-settings', JSON.stringify(settings));
  showToast('✅ ইন্টিগ্রেশন সেটিংস সংরক্ষিত হয়েছে');
}

// ── ASSIGN MODAL ──
function openAssignModal(id){
  const orders=getDemoOrders();
  const o=id?orders.find(x=>x.id===id):null;
  if(o){
    document.getElementById('am-order-id').value=o.id;
    document.getElementById('am-name').value=o.name;
    document.getElementById('am-phone').value=o.phone;
    document.getElementById('am-addr').value=o.addr;
    document.getElementById('am-svc').value=o.svc;
    document.getElementById('am-slot').value=o.slot;
    document.getElementById('am-pickup').value=o.pickupStaff;
    document.getElementById('am-delivery').value=o.deliveryStaff;
    document.getElementById('am-amount').value=o.amount;
    document.getElementById('am-status').value=o.status;
    document.getElementById('am-note').value=o.note;
    document.getElementById('assign-modal-title').textContent='✏️ অর্ডার সম্পাদনা — '+o.id;
  }else{
    ['am-order-id','am-name','am-phone','am-addr','am-amount','am-note'].forEach(id=>document.getElementById(id).value='');
    document.getElementById('assign-modal-title').textContent='📋 নতুন অর্ডার তৈরি';
  }
  openModal('assign-modal');
}
function saveOrder(){
  const orders=getDemoOrders();
  const existingId=document.getElementById('am-order-id').value;
  const now=new Date();
  const newO={
    id:existingId||'DHL-'+String(orders.length+1).padStart(4,'0'),
    name:document.getElementById('am-name').value,
    phone:document.getElementById('am-phone').value,
    addr:document.getElementById('am-addr').value,
    zone:document.getElementById('am-addr').value.split(',').pop()?.trim()||'',
    svc:document.getElementById('am-svc').value,
    slot:document.getElementById('am-slot').value,
    pickupStaff:document.getElementById('am-pickup').value,
    deliveryStaff:document.getElementById('am-delivery').value,
    amount:Number(document.getElementById('am-amount').value)||0,
    status:document.getElementById('am-status').value,
    note:document.getElementById('am-note').value,
    date:now.toISOString().split('T')[0]
  };
  if(existingId){const i=orders.findIndex(o=>o.id===existingId);if(i>=0)orders[i]=newO;else orders.unshift(newO)}
  else orders.unshift(newO);
  saveOrders(orders);
  closeModal('assign-modal');
  renderPage('orders');
  showToast('✅ অর্ডার সংরক্ষিত! '+newO.id);
}
function quickStatus(id,status){
  const orders=getDemoOrders();
  const o=orders.find(x=>x.id===id);
  if(o){o.status=status;saveOrders(orders);renderPage('orders');showToast('✅ স্ট্যাটাস আপডেট: '+status)}
}

// ── EXPORT CSV ──
function exportCSV(){
  const orders=getDemoOrders();
  const headers=['ID','নাম','ফোন','ঠিকানা','সার্ভিস','স্লট','স্টাফ','স্ট্যাটাস','পরিমাণ'];
  const rows=orders.map(o=>[o.id,o.name,o.phone,o.addr,o.svc,o.slot,o.pickupStaff,o.status,o.amount].join(','));
  const csv=[headers.join(','),...rows].join('\n');
  const a=document.createElement('a');
  a.href='data:text/csv;charset=utf-8,\uFEFF'+encodeURIComponent(csv);
  a.download='dholai-orders-'+new Date().toISOString().split('T')[0]+'.csv';
  a.click();
  showToast('✅ CSV ডাউনলোড শুরু হয়েছে');
}

// ══════════════════════════════════════
// ── PRICING ──
// ══════════════════════════════════════
const PRICE_KEY='dhl-prices';
const DEFAULT_PRICES={
  wash:[
    {item:'শার্ট/টি-শার্ট',price:40},{item:'প্যান্ট/ট্রাউজার',price:50},
    {item:'শাড়ি',price:80},{item:'সালোয়ার-কামিজ',price:60},
    {item:'জ্যাকেট/কোট',price:120},{item:'বেড কভার',price:90},
    {item:'বালিশের কভার',price:30},{item:'তোয়ালে',price:30},
    {item:'শিশুর কাপড়',price:25},{item:'চাদর',price:70},
  ],
  dry:[
    {item:'কোট/ব্লেজার',price:200},{item:'শাড়ি (সিল্ক)',price:250},
    {item:'লেহেঙ্গা',price:350},{item:'সুট',price:300},
    {item:'শাল/স্কার্ফ',price:120},{item:'কম্বল',price:200},
  ],
  iron:[
    {item:'শার্ট',price:15},{item:'প্যান্ট',price:20},
    {item:'শাড়ি',price:30},{item:'সালোয়ার-কামিজ',price:25},
    {item:'পাঞ্জাবি',price:20},{item:'কুর্তা',price:20},
  ],
  extra:[
    {item:'স্টেইন রিমুভাল',price:50},{item:'ডিওডোরেন্ট ট্রিটমেন্ট',price:40},
    {item:'ক্রিজ ফ্রি ট্রিটমেন্ট',price:30},{item:'ফ্যাব্রিক সফটনার',price:20},
  ]
};
const PRICE_TAB_TITLES={wash:'🌊 ওয়াশ সার্ভিস',dry:'🧺 ড্রাই ক্লিন সার্ভিস',iron:'👕 ইস্ত্রি সার্ভিস',extra:'⚙️ অতিরিক্ত চার্জ'};
let activePriceTab='wash';

let cachedPrices = null;

async function fetchPricesAsync() {
  try {
    const res = await fetch('http://localhost:3000/api/prices', { cache: 'no-store' });
    if (res.ok) {
      cachedPrices = await res.json();
    }
  } catch (error) {
    console.error('API Error:', error);
  }
  return cachedPrices || JSON.parse(DB.getItem(PRICE_KEY) || JSON.stringify(DEFAULT_PRICES));
}

function getPrices(){
  return cachedPrices || JSON.parse(DB.getItem(PRICE_KEY)||JSON.stringify(DEFAULT_PRICES));
}

async function savePricesApi(prices) {
  try {
    const res = await fetch('http://localhost:3000/api/prices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(prices)
    });
    if (res.ok) {
      cachedPrices = prices;
    }
  } catch (e) {
    console.error('API Error:', e);
  }
  DB.setItem(PRICE_KEY,JSON.stringify(prices));
}

async function savePrices(){
  const prices=getPrices();
  const rows=document.querySelectorAll('#price-table tr[data-idx]');
  rows.forEach(r=>{
    const i=Number(r.dataset.idx);
    const inp=r.querySelector('input');
    if(inp&&prices[activePriceTab][i])prices[activePriceTab][i].price=Number(inp.value)||0;
  });
  
  await savePricesApi(prices);
  showToast('✅ মূল্য তালিকা সংরক্ষিত! (রিয়েল-টাইমে)');
}

async function resetPrices(){
  if(!confirm('ডিফল্ট মূল্যে ফিরে যাবে?'))return;
  await savePricesApi(DEFAULT_PRICES);
  renderPricing(activePriceTab);
  showToast('🔄 মূল্য রিসেট হয়েছে');
}

function showPriceTab(tab,btn){
  document.querySelectorAll('.pt-btn').forEach(b=>b.classList.remove('active'));
  if(btn) btn.classList.add('active');
  renderPricing(tab);
}

async function renderPricing(tab){
  activePriceTab=tab;
  
  const t=document.getElementById('price-table');
  if(!cachedPrices) {
    t.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:20px;color:var(--gr)">লোড হচ্ছে...</td></tr>';
  }

  const prices = await fetchPricesAsync();
  const items=prices[tab]||[];
  document.getElementById('price-tab-title').textContent=PRICE_TAB_TITLES[tab]+' মূল্য তালিকা';
  
  t.innerHTML=`<tr><th>#</th><th>কাপড়/সার্ভিস</th><th>মূল্য (৳/পিস)</th><th>অ্যাকশন</th></tr>`
    +items.map((it,i)=>`
    <tr data-idx="${i}">
      <td style="color:var(--gr);font-size:11px">${i+1}</td>
      <td style="font-weight:700">
        <div style="display:flex;align-items:center;gap:8px">
          <span>${it.emoji || '👕'}</span>
          <div>
            <div>${it.item}</div>
            ${it.desc ? `<div style="font-size:10px;color:var(--gr);font-weight:400;margin-top:2px">${it.desc}</div>` : ''}
          </div>
        </div>
      </td>
      <td><input type="number" value="${it.price}" min="0" onchange="updatePricePreview('${tab}',${i},this.value)"></td>
      <td style="white-space:nowrap">
        <button class="action-btn" onclick="editService('${tab}',${i})" title="আপডেট করুন">✏️</button>
        <button class="action-btn" onclick="duplicateService('${tab}',${i})" title="ডুপ্লিকেট করুন">📋</button>
        <button class="action-btn danger" onclick="confirmDeleteService('${tab}',${i})" title="ডিলিট করুন">🗑️</button>
      </td>
    </tr>`).join('');
}

async function saveOnePrice(tab,idx){
  const prices=getPrices();
  const inp=document.querySelector(`#price-table tr[data-idx='${idx}'] input`);
  if(inp&&prices[tab][idx]){
    prices[tab][idx].price=Number(inp.value)||0;
    await savePricesApi(prices);
    showToast('✅ '+prices[tab][idx].item+': ৳'+prices[tab][idx].price);
  }
}

function updatePricePreview(tab, idx, newPrice){
  const row = document.querySelector(`#price-table tr[data-idx='${idx}']`);
  if(row){
    row.style.background = '#f0f9ff';
    setTimeout(() => row.style.background = '', 1000);
  }
}

function openAddServiceModal(){
  document.getElementById('new-service-category').value = activePriceTab;
  document.getElementById('new-service-name').value = '';
  document.getElementById('new-service-price').value = '';
  document.getElementById('new-service-emoji').value = '👕';
  document.getElementById('new-service-desc').value = '';
  openModal('add-service-modal');
}

async function addNewService(){
  const category = document.getElementById('new-service-category').value;
  const name = document.getElementById('new-service-name').value.trim();
  const price = parseFloat(document.getElementById('new-service-price').value) || 0;
  const emoji = document.getElementById('new-service-emoji').value.trim() || '👕';
  const desc = document.getElementById('new-service-desc').value.trim();

  if(!name){ showToast('❌ সার্ভিসের নাম দিন'); return; }
  if(price <= 0){ showToast('❌ বৈধ মূল্য দিন'); return; }

  const prices = await fetchPricesAsync();
  if(!prices[category]) prices[category] = [];

  prices[category].push({
    item: name, price: price, emoji: emoji, desc: desc || undefined
  });

  await savePricesApi(prices);
  closeModal('add-service-modal');
  renderPricing(activePriceTab);
  showToast(`✅ "${name}" সার্ভিস যোগ হয়েছে`);
}

async function editService(tab, index){
  const prices = await fetchPricesAsync();
  const service = prices[tab][index];

  if(!service){ showToast('❌ সার্ভিস খুঁজে পাওয়া যায়নি'); return; }

  document.getElementById('edit-service-category').value = tab;
  document.getElementById('edit-service-index').value = index;
  document.getElementById('edit-service-name').value = service.item;
  document.getElementById('edit-service-price').value = service.price;
  document.getElementById('edit-service-emoji').value = service.emoji || '👕';
  document.getElementById('edit-service-desc').value = service.desc || '';

  openModal('edit-service-modal');
}

async function updateService(){
  const category = document.getElementById('edit-service-category').value;
  const index = parseInt(document.getElementById('edit-service-index').value);
  const name = document.getElementById('edit-service-name').value.trim();
  const price = parseFloat(document.getElementById('edit-service-price').value) || 0;
  const emoji = document.getElementById('edit-service-emoji').value.trim() || '👕';
  const desc = document.getElementById('edit-service-desc').value.trim();

  if(!name){ showToast('❌ সার্ভিসের নাম দিন'); return; }
  if(price <= 0){ showToast('❌ বৈধ মূল্য দিন'); return; }

  const prices = await fetchPricesAsync();
  if(!prices[category] || !prices[category][index]){ showToast('❌ সার্ভিস খুঁজে পাওয়া যায়নি'); return; }

  prices[category][index] = { item: name, price: price, emoji: emoji, desc: desc || undefined };

  await savePricesApi(prices);
  closeModal('edit-service-modal');
  renderPricing(activePriceTab);
  showToast(`✅ "${name}" সার্ভিস আপডেট হয়েছে`);
}

async function duplicateService(tab, index){
  const prices = await fetchPricesAsync();
  const service = prices[tab][index];

  if(!service){ showToast('❌ সার্ভিস খুঁজে পাওয়া যায়নি'); return; }

  const duplicatedService = { ...service, item: service.item + ' (কপি)' };
  prices[tab].splice(index + 1, 0, duplicatedService);
  await savePricesApi(prices);

  renderPricing(activePriceTab);
  showToast(`✅ "${service.item}" ডুপ্লিকেট হয়েছে`);
}

function confirmDeleteService(tab, index){
  const prices = getPrices();
  const service = prices[tab][index];
  if(!service){ showToast('❌ সার্ভিস খুঁজে পাওয়া যায়নি'); return; }
  if(confirm(`"${service.item}" সার্ভিসটি ডিলিট করবেন? এই অ্যাকশন রিভার্স করা যাবে না।`)){
    deleteServiceConfirmed(tab, index);
  }
}

function deleteService(){
  const category = document.getElementById('edit-service-category').value;
  const index = parseInt(document.getElementById('edit-service-index').value);
  deleteServiceConfirmed(category, index);
  closeModal('edit-service-modal');
}

async function deleteServiceConfirmed(tab, index){
  const prices = await fetchPricesAsync();
  const service = prices[tab][index];

  if(!service){ showToast('❌ সার্ভিস খুঁজে পাওয়া যায়নি'); return; }

  prices[tab].splice(index, 1);
  await savePricesApi(prices);

  renderPricing(activePriceTab);
  showToast(`🗑️ "${service.item}" সার্ভিস ডিলিট হয়েছে`);
}

// ══════════════════════════════════════
// ── COUPONS ──
// ══════════════════════════════════════
const COUPON_KEY='dhl-coupons';
const DEFAULT_COUPONS=[
  {code:'FRIDAY20',pct:20,desc:'প্রতি শুক্রবার',usage:42,max:100,active:true,expires:'2026-12-31'},
  {code:'FIRST35',pct:35,desc:'প্রথম অর্ডার',usage:28,max:50,active:true,expires:'2026-12-31'},
  {code:'EID30',pct:30,desc:'ঈদ স্পেশাল',usage:0,max:200,active:false,expires:'2026-06-30'},
  {code:'NIGHT15',pct:15,desc:'রাত ৮–১১টা',usage:35,max:null,active:true,expires:'2026-12-31'},
  {code:'MONSOON25',pct:25,desc:'বর্ষাকালীন',usage:18,max:null,active:true,expires:'2026-08-31'},
  {code:'SUMMER10',pct:10,desc:'গ্রীষ্মকালীন',usage:25,max:null,active:false,expires:'2026-05-31'},
];
let cachedCoupons = null;

async function fetchCouponsAsync() {
  try {
    const res = await fetch('http://localhost:3000/api/coupons', { cache: 'no-store' });
    if (res.ok) {
      cachedCoupons = await res.json();
    }
  } catch (error) {
    console.error('API Error:', error);
  }
  return cachedCoupons || JSON.parse(DB.getItem(COUPON_KEY) || JSON.stringify(DEFAULT_COUPONS));
}

function getCoupons() {
  return cachedCoupons || JSON.parse(DB.getItem(COUPON_KEY) || JSON.stringify(DEFAULT_COUPONS));
}

async function saveCouponsApi(coupons) {
  try {
    const res = await fetch('http://localhost:3000/api/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(coupons)
    });
    if (res.ok) {
      cachedCoupons = coupons;
    }
  } catch (e) {
    console.error('API Error:', e);
  }
  DB.setItem(COUPON_KEY, JSON.stringify(coupons));
}

async function renderCoupons(){
  const list = document.getElementById('coupon-list');
  if(!cachedCoupons) {
      list.innerHTML = '<div style="text-align:center;padding:20px;color:var(--gr)">লোড হচ্ছে...</div>';
  }
  
  const coupons = await fetchCouponsAsync();
  document.getElementById('cp-total').textContent=coupons.length;
  document.getElementById('cp-active').textContent=coupons.filter(c=>c.active).length;
  const used=coupons.reduce((s,c)=>s+c.usage,0);
  document.getElementById('cp-used').textContent=used;
  document.getElementById('cp-saved').textContent='৳'+((used*15.2)|0).toLocaleString();
  
  if(!coupons.length) {
      list.innerHTML = '<div style="text-align:center;padding:20px;color:var(--gr)">কোনো কুপন নেই</div>';
      return;
  }
  
  list.innerHTML=coupons.map((c,i)=>`
    <div class="coupon-card">
      <div class="cc-code">${c.code}</div>
      <div class="cc-info">
        <div class="cc-pct">${c.pct}% ছাড়</div>
        <div class="cc-meta">${c.desc} · ${c.usage}× ব্যবহার${c.max?' · সীমা: '+c.max:''} · মেয়াদ: ${c.expires}</div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span class="badge ${c.active?'bs-done':'bs-cancel'}">${c.active?'✅ সক্রিয়':'❌ নিষ্ক্রিয়'}</span>
        <label class="toggle-sw" title="${c.active?'নিষ্ক্রিয় করুন':'সক্রিয় করুন'}">
          <input type="checkbox" ${c.active?'checked':''} onchange="toggleCoupon(${i},this.checked)">
          <span class="slider"></span>
        </label>
        <button class="action-btn danger" onclick="deleteCoupon(${i})">🗑</button>
      </div>
    </div>`).join('');
}

async function toggleCoupon(i,val){
  const c = await fetchCouponsAsync();
  c[i].active = val;
  await saveCouponsApi(c);
  renderCoupons();
  showToast((val?'✅ সক্রিয়: ':'❌ নিষ্ক্রিয়: ')+c[i].code);
}

async function deleteCoupon(i){
  if(!confirm('কুপন মুছবে?'))return;
  const c = await fetchCouponsAsync();
  c.splice(i,1);
  await saveCouponsApi(c);
  renderCoupons();
  showToast('🗑 কুপন মুছে ফেলা হয়েছে');
}

async function addCoupon(){
  const code=document.getElementById('cp-code').value.trim().toUpperCase();
  const pct=Number(document.getElementById('cp-pct').value);
  const desc=document.getElementById('cp-desc').value||code;
  const max=document.getElementById('cp-max').value?Number(document.getElementById('cp-max').value):null;
  const exp=document.getElementById('cp-exp').value||'2026-12-31';
  
  if(!code||!pct){showToast('❌ কোড ও ডিসকাউন্ট % দিন');return}
  
  const c = await fetchCouponsAsync();
  c.unshift({code,pct,desc,usage:0,max,active:true,expires:exp});
  
  await saveCouponsApi(c);
  closeModal('coupon-modal');
  renderCoupons();
  showToast('✅ কুপন যোগ হয়েছে: '+code);
  document.getElementById('cp-code').value='';
}

// ══════════════════════════════════════
// ── OFFERS ──
// ══════════════════════════════════════
const DEFAULT_OFFERS=[
  {title:'শুক্রবার অফার',pct:20,desc:'প্রতি শুক্রবার সব সার্ভিসে বিশেষ ছাড়',period:'শুক্রবার',active:true,color:'#0ea5e9'},
  {title:'প্রথম অর্ডার',pct:35,desc:'নতুন গ্রাহকের প্রথম অর্ডারে একবারমাত্র',period:'একবার',active:true,color:'#10b981'},
  {title:'ঈদ স্পেশাল',pct:30,desc:'ঈদুল ফিতর ও ঈদুল আজহা উপলক্ষে',period:'ঈদের সপ্তাহ',active:false,color:'#7c3aed'},
  {title:'নাইট অর্ডার',pct:15,desc:'রাত ৮টা থেকে ১১টার মধ্যে বুকিং',period:'রাত ৮–১১টা',active:true,color:'#0c2f52'},
  {title:'মনসুন অফার',pct:25,desc:'বর্ষা মৌসুমে বিশেষ সুবিধা',period:'জুন–আগস্ট',active:true,color:'#0891b2'},
  {title:'রেফারেল বোনাস',pct:10,desc:'বন্ধুকে রেফার করলে পরবর্তী অর্ডারে',period:'সবসময়',active:true,color:'#d97706'},
];
let cachedOffers = null;

async function fetchOffersAsync() {
  try {
    const res = await fetch('http://localhost:3000/api/offers', { cache: 'no-store' });
    if (res.ok) {
      cachedOffers = await res.json();
    }
  } catch (error) {
    console.error('API Error:', error);
  }
  return cachedOffers || JSON.parse(DB.getItem(OFFERS_KEY) || JSON.stringify(DEFAULT_OFFERS));
}

function getOffers(){
  return cachedOffers || JSON.parse(DB.getItem(OFFERS_KEY)||JSON.stringify(DEFAULT_OFFERS));
}

async function saveOffersApi(offers) {
  try {
    const res = await fetch('http://localhost:3000/api/offers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(offers)
    });
    if (res.ok) {
      cachedOffers = offers;
    }
  } catch (e) {
    console.error('API Error:', e);
  }
  DB.setItem(OFFERS_KEY, JSON.stringify(offers));
}

function formatOfferDateTime(value){
  if(!value) return '';
  const date = new Date(value);
  if(isNaN(date)) return value;
  return new Intl.DateTimeFormat('bn-BD', {
    year:'numeric', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit'
  }).format(date);
}

function formatOfferSchedule(o){
  if(o.startAt || o.endAt){
    const start = o.startAt ? formatOfferDateTime(o.startAt) : 'শুরু';
    const end = o.endAt ? formatOfferDateTime(o.endAt) : 'শেষ';
    return `${start} → ${end}`;
  }
  return o.period || 'সবসময়';
}

async function renderOffers(){
  const grid = document.getElementById('offers-grid');
  if(!cachedOffers) {
      grid.innerHTML = '<div style="text-align:center;padding:20px;color:var(--gr)">লোড হচ্ছে...</div>';
  }
  
  const offers = await fetchOffersAsync();
  grid.innerHTML=offers.map((o,i)=>`
    <div class="offer-card" style="border-color:${o.active?o.color+'44':'var(--bd)'}">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:10px">
        <div class="offer-pct-preview" style="color:${o.color}">${o.pct}%</div>
        <div style="display:flex;align-items:center;gap:6px">
          <span class="badge ${o.active?'bs-done':'bs-cancel'}" style="font-size:10px">${o.active?'সক্রিয়':'বন্ধ'}</span>
          <label class="toggle-sw">
            <input type="checkbox" ${o.active?'checked':''} onchange="toggleOffer(${i},this.checked)">
            <span class="slider"></span>
          </label>
        </div>
      </div>
      <div style="font-size:13px;font-weight:800;margin-bottom:6px">${o.title}</div>
      <div style="font-size:11px;color:var(--gr);margin-bottom:10px;min-height:38px">${o.desc || 'কোনো বর্ণনা নেই'}</div>
      <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px">
        <span class="badge bs-pickup" style="font-size:10px">📅 ${formatOfferSchedule(o)}</span>
        ${o.startAt && o.endAt ? `<span class="badge bs-info" style="font-size:10px">⏰ ${formatOfferDateTime(o.startAt)} থেকে ${formatOfferDateTime(o.endAt)}</span>` : ''}
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between">
        <button class="action-btn" onclick="editOffer(${i})">✏️</button>
      </div>
    </div>`).join('');
}

async function toggleOffer(i,val){
  const o = await fetchOffersAsync();
  o[i].active=val;
  await saveOffersApi(o);
  renderOffers();
  showToast((val?'✅ অফার সক্রিয়: ':'❌ অফার বন্ধ: ')+o[i].title);
}

async function editOffer(i){
  const offers = await fetchOffersAsync();
  const o = offers[i];
  document.getElementById('off-title').value=o.title;
  document.getElementById('off-pct').value=o.pct;
  document.getElementById('off-desc').value=o.desc;
  document.getElementById('off-period').value=o.period;
  document.getElementById('off-start').value=o.startAt||'';
  document.getElementById('off-end').value=o.endAt||'';
  document.getElementById('offer-modal-save').onclick=()=>saveOffer(i);
  openModal('offer-modal');
}

async function addOffer(){
  const getOffers_ = await fetchOffersAsync();
  getOffers_.push({title:'নতুন অফার',pct:10,desc:'',period:'সবসময়',startAt:'',endAt:'',active:false,color:'#0ea5e9'});
  await saveOffersApi(getOffers_);
  editOffer(getOffers_.length-1);
  renderOffers();
}

async function saveOffer(i){
  const offs = await fetchOffersAsync();
  const startAt = document.getElementById('off-start').value || '';
  const endAt = document.getElementById('off-end').value || '';
  if(startAt && endAt && new Date(startAt) > new Date(endAt)){
    showToast('🛑 শুরুর সময় শেষ সময়ের আগে হতে পারবে না');
    return;
  }
  offs[i] = {...offs[i],
    title:document.getElementById('off-title').value,
    pct:Number(document.getElementById('off-pct').value)||10,
    desc:document.getElementById('off-desc').value,
    period:document.getElementById('off-period').value,
    startAt,
    endAt,
  };
  await saveOffersApi(offs);
  closeModal('offer-modal');
  renderOffers();
  showToast('✅ অফার আপডেট হয়েছে');
}

// ══════════════════════════════════════
// ── MEMBERSHIP ──
// ══════════════════════════════════════
function renderMembership(){
  const users=JSON.parse(DB.getItem('dhl-users')||'[]');
  const demoUsers=[
    {name:'রহিম উদ্দিন',phone:'01711000001',tier:'gold',points:450,orders:12,joinDate:'2025-06-15',active:true,email:'karim@email.com'},
    {name:'সুফিয়া বেগম',phone:'01722000002',tier:'silver',points:120,orders:5,joinDate:'2026-01-20',active:true,email:'sofia@email.com'},
    {name:'তানভীর হাসান',phone:'01755000005',tier:'platinum',points:1800,orders:35,joinDate:'2024-11-10',active:true,email:'tanbir@email.com'},
  ];
  const allUsers=users.length>0?users:demoUsers;
  
  const active=allUsers.filter(u=>u.active!==false);
  const silver=allUsers.filter(u=>!u.tier||u.tier==='silver').length;
  const gold=allUsers.filter(u=>u.tier==='gold').length;
  const plat=allUsers.filter(u=>u.tier==='platinum').length;
  const totalPoints=allUsers.reduce((t,u)=>t+(u.points||0),0);
  const avgRevenue=allUsers.length>0?Math.round(allUsers.reduce((t,u)=>t+(u.orders||0)*500,0)/allUsers.length):0;
  
  document.getElementById('mem-total').textContent=allUsers.length;
  document.getElementById('mem-active').textContent=active.length;
  document.getElementById('mem-silver').textContent=silver;
  document.getElementById('mem-gold').textContent=gold;
  document.getElementById('mem-plat').textContent=plat;
  document.getElementById('mem-total-points').textContent=totalPoints;
  document.getElementById('mem-revenue').textContent='৳'+(avgRevenue*allUsers.length).toLocaleString();
  document.getElementById('mem-engagement').textContent=allUsers.length>0?Math.round((active.length/allUsers.length)*100)+'%':'0%';
  
  const growth=Math.floor(Math.random()*15)+5;
  document.getElementById('mem-growth').textContent='+'+growth+'%';
  
  renderMembersTable(allUsers);
  renderMembershipAnalytics(allUsers);
  switchMemTab('overview');
}

function switchMemTab(tab){
  ['overview','members','tiers','rewards','analytics'].forEach(t=>{
    const elem = document.getElementById(`mem-${t}`);
    const btn = document.getElementById(`mem-tab-${t}`);
    if(elem) elem.style.display = 'none';
    if(btn) btn.style.background = '';
  });
  
  const elem = document.getElementById(`mem-${tab}`);
  const btn = document.getElementById(`mem-tab-${tab}`);
  if(elem) elem.style.display = '';
  if(btn) btn.style.background = 'var(--b)';
}

function filterMembers(q){
  const users=JSON.parse(DB.getItem('dhl-users')||'[]');
  renderMembersTable(q?users.filter(u=>(u.name||'').toLowerCase().includes(q.toLowerCase())||(u.phone||'').includes(q)):users);
}

function renderMembersTable(users){
  const t=document.getElementById('members-table');
  const empty=document.getElementById('members-empty');
  if(!users.length){
    t.innerHTML='';empty.style.display='';
    return;
  }
  empty.style.display='none';
  const tierBadge={silver:'🥈 সিলভার',gold:'🥇 গোল্ড',platinum:'💎 প্লাটিনাম'};
  const tierCls={silver:'bs-pickup',gold:'bs-pending',platinum:'bs-wash'};
  t.innerHTML=`<tr><th>#</th><th>নাম</th><th>ফোন</th><th>টায়ার</th><th>পয়েন্ট</th><th>অর্ডার</th><th>যোগ তারিখ</th><th>স্ট্যাটাস</th><th>অ্যাকশন</th></tr>`
    +users.map((u,i)=>`<tr>
      <td style="color:var(--gr)">${i+1}</td>
      <td class="td-name">${u.name||'—'}</td>
      <td style="font-family:'JetBrains Mono',monospace;font-size:11px">${u.phone||'—'}</td>
      <td><span class="badge ${tierCls[u.tier||'silver']||'bs-pickup'}">${tierBadge[u.tier||'silver']}</span></td>
      <td style="font-family:'JetBrains Mono',monospace;font-weight:700;color:var(--o)">${u.points||0}★</td>
      <td style="font-weight:700;color:var(--g)">${u.orders||0}</td>
      <td style="font-size:11px;color:var(--gr)">${u.joinDate||'—'}</td>
      <td><span class="badge ${u.active!==false?'bs-done':'bs-cancel'}">${u.active!==false?'সক্রিয়':'নিষ্ক্রিয়'}</span></td>
      <td style="display:flex;gap:4px">
        <button class="action-btn" onclick="editMember(${i})" title="সম্পাদনা">✏️</button>
        <button class="action-btn" onclick="upgradeTier(${i})" title="আপগ্রেড">⬆️</button>
        <button class="action-btn" onclick="viewMemberDetails(${i})" title="বিবরণ">👁️</button>
      </td>
    </tr>`).join('');
}

function filterSubscriptions(q){
  const subs=getSubs();
  const term=(q||'').trim().toLowerCase();
  if(!term){
    renderSubscriptionsTable(subs);
    return;
  }
  const filtered=subs.filter(s=>
    (s.name||'').toLowerCase().includes(term) ||
    (s.phone||'').includes(term) ||
    (s.plan||'').toLowerCase().includes(term) ||
    (s.status||'').toLowerCase().includes(term)
  );
  renderSubscriptionsTable(filtered);
}

function renderSubscriptionsTable(subs){
  const t=document.getElementById('sub-table');
  const empty=document.getElementById('sub-empty');
  if(!subs.length){
    t.innerHTML='';empty.style.display='';
    return;
  }
  empty.style.display='none';
  const planCls={'বেসিক':'bs-pickup','স্ট্যান্ডার্ড':'bs-pending','প্রিমিয়াম':'bs-wash'};
  const stCls={'সক্রিয়':'bs-done','নবায়ন প্রয়োজন':'bs-pending','বাতিল':'bs-cancel'};
  t.innerHTML=`<tr><th>#</th><th>নাম</th><th>ফোন</th><th>প্ল্যান</th><th>মাসিক</th><th>শুরুর তারিখ</th><th>নবায়ন</th><th>স্ট্যাটাস</th><th>অ্যাকশন</th></tr>`
    +subs.map((s,i)=>{
      const isRenewalDue=new Date(s.renew)<new Date();
      return `<tr>
      <td style="color:var(--gr)">${i+1}</td>
      <td class="td-name">${s.name}</td>
      <td style="font-family:'JetBrains Mono',monospace;font-size:11px">${s.phone}</td>
      <td><span class="badge ${planCls[s.plan]||'bs-pickup'}">${s.plan}</span></td>
      <td style="font-family:'JetBrains Mono',monospace;font-weight:700;color:var(--g)">৳${s.price}</td>
      <td style="font-size:11px">${s.start}</td>
      <td style="font-size:11px;color:${isRenewalDue?'var(--r)':'var(--gr)'};font-weight:${isRenewalDue?'700':'400'}">${s.renew}</td>
      <td><span class="badge ${stCls[s.status]||'bs-pending'}">${s.status}</span></td>
      <td style="display:flex;gap:4px;flex-wrap:wrap">
        <button class="action-btn" onclick="editSubscription(${i})" title="সম্পাদনা">✏️</button>
        ${s.status==='নবায়ন প্রয়োজন'?`<button class="action-btn" onclick="renewSubscription(${i})" title="নবায়ন">🔄</button>`:''}
        <button class="action-btn" onclick="viewSubscriptionDetails(${i})" title="বিবরণ">👁️</button>
      </td>
    </tr>`;
    }).join('');
}

function editMember(idx){
  const users=JSON.parse(DB.getItem('dhl-users')||'[]');
  const member=users[idx];
  if(!member) return;
  
  const points=prompt(`বর্তমান পয়েন্ট: ${member.points}\nনতুন পয়েন্ট যোগ করুন:`,0);
  if(points===null) return;
  
  const addPoints=Number(points)||0;
  member.points=(member.points||0)+addPoints;
  
  DB.setItem('dhl-users',JSON.stringify(users));
  renderMembership();
  showToast(`✅ ${member.name} - এ ${addPoints} পয়েন্ট যোগ হয়েছে`);
}

function upgradeTier(idx){
  const users=JSON.parse(DB.getItem('dhl-users')||'[]');
  const member=users[idx];
  if(!member) return;
  
  const tierOrder=['silver','gold','platinum'];
  const currentIdx=tierOrder.indexOf(member.tier||'silver');
  if(currentIdx>=tierOrder.length-1){
    showToast('❌ ইতিমধ্যে সর্বোচ্চ টায়ারে রয়েছেন');
    return;
  }
  
  member.tier=tierOrder[currentIdx+1];
  DB.setItem('dhl-users',JSON.stringify(users));
  renderMembership();
  showToast(`✅ ${member.name} - কে ${member.tier} এ আপগ্রেড করা হয়েছে`);
}

function viewMemberDetails(idx){
  const users=JSON.parse(DB.getItem('dhl-users')||'[]');
  const member=users[idx];
  if(!member) return;
  
  const msg=`📋 সদস্য বিবরণ
━━━━━━━━━━━━━━━━━━━━━━
নাম: ${member.name}
ফোন: ${member.phone}
ইমেইল: ${member.email||'—'}
টায়ার: ${member.tier||'সিলভার'}
পয়েন্ট: ${member.points||0}★
মোট অর্ডার: ${member.orders||0}
যোগদান তারিখ: ${member.joinDate||'—'}
স্ট্যাটাস: ${member.active!==false?'সক্রিয়':'নিষ্ক্রিয়'}`;
  alert(msg);
}

function saveTierSettings(tier){
  const settings={
    minPoints:Number(document.getElementById(`tier-${tier}-min-points`).value)||0,
    price:Number(document.getElementById(`tier-${tier}-price`).value)||0,
    discount:Number(document.getElementById(`tier-${tier}-discount`).value)||0,
    bonus:Number(document.getElementById(`tier-${tier}-bonus`).value)||0,
    features:document.getElementById(`tier-${tier}-features`).value
  };
  DB.setItem(`dhl-tier-${tier}`,JSON.stringify(settings));
  showToast(`✅ ${tier} স্তর সংরক্ষিত হয়েছে`);
}

function saveRewardSettings(){
  const settings={
    pointsPer100:Number(document.getElementById('reward-points-per-100').value)||10,
    joinBonus:Number(document.getElementById('reward-join-bonus').value)||50,
    referralBonus:Number(document.getElementById('reward-referral-bonus').value)||100,
    birthdayBonus:Number(document.getElementById('reward-birthday-bonus').value)||50,
    pointExpiry:Number(document.getElementById('reward-point-expiry').value)||365,
    redemptionValue:Number(document.getElementById('reward-redemption-value').value)||100,
    minRedemption:Number(document.getElementById('reward-min-redemption').value)||100,
    maxMonthly:Number(document.getElementById('reward-max-monthly').value)||5000,
    processingTime:Number(document.getElementById('reward-processing-time').value)||24,
    redemptionMethod:document.getElementById('reward-redemption-method').value
  };
  DB.setItem('dhl-reward-settings',JSON.stringify(settings));
  showToast('✅ পুরস্কার সেটিংস সংরক্ষিত হয়েছে');
}

function renderMembershipAnalytics(users){
  const active=users.filter(u=>u.active!==false);
  const avgRevenue=users.length>0?Math.round(users.reduce((t,u)=>t+(u.orders||0)*500,0)/users.length):0;
  const retentionRate=users.length>0?Math.round((active.length/users.length)*100):0;
  const totalPoints=users.reduce((t,u)=>t+(u.points||0),0);
  const avgPoints=users.length>0?Math.round(totalPoints/users.length):0;
  
  document.getElementById('avg-member-value').textContent='৳'+avgRevenue.toLocaleString();
  document.getElementById('retention-rate').textContent=retentionRate+'%';
  document.getElementById('avg-points-per-member').textContent=avgPoints;
  document.getElementById('activity-rate').textContent=Math.round(Math.random()*40+60)+'%';
  document.getElementById('inactive-members').textContent=users.filter(u=>u.active===false).length;
  document.getElementById('new-members-month').textContent=users.filter(u=>{
    const joined=new Date(u.joinDate);
    const now=new Date();
    const diff=(now-joined)/(1000*60*60*24);
    return diff<=30;
  }).length;
}

function exportMembers(){
  const users=JSON.parse(DB.getItem('dhl-users')||'[]');
  if(!users.length){
    showToast('❌ রপ্তানি করার জন্য কোনো সদস্য নেই');
    return;
  }
  const headers=['নাম','ফোন','ইমেইল','টায়ার','পয়েন্ট','অর্ডার','যোগদান তারিখ','স্ট্যাটাস'];
  const rows=users.map(u=>[u.name,u.phone,u.email||'',u.tier||'silver',u.points||0,u.orders||0,u.joinDate||'',u.active!==false?'সক্রিয়':'নিষ্ক্রিয়'].join(','));
  const csv=[headers.join(','),...rows].join('\n');
  const a=document.createElement('a');
  a.href='data:text/csv;charset=utf-8,\uFEFF'+encodeURIComponent(csv);
  a.download='dholai-members.csv';
  a.click();
  showToast('✅ সদস্য CSV ডাউনলোড শুরু');
}

// ══════════════════════════════════════
// ── SUBSCRIPTION ──
// ══════════════════════════════════════
const SUB_KEY='dhl-subscriptions';
const PLAN_SETTINGS_KEY='dhl-plan-settings';
const DEFAULT_PLAN_SETTINGS={
  basic:{price:999,discount:5,features:'সীমাহীন অর্ডার\nঅগ্রাধিকার সহায়তা\nমাসিক রিপোর্ট\nবোনাস পয়েন্ট'},
  standard:{price:1799,discount:10,features:'সীমাহীন অর্ডার\nঅগ্রাধিকার সহায়তা\nসাপ্তাহিক রিপোর্ট\nবর্ধিত বোনাস পয়েন্ট\nAPI অ্যাক্সেস'},
  premium:{price:2999,discount:15,features:'সীমাহীন অর্ডার\nপ্রিমিয়াম সহায়তা\nদৈনিক রিপোর্ট\nসর্বোচ্চ বোনাস পয়েন্ট\nAPI অ্যাক্সেস + ডেডিকেটেড সাপোর্ট'}
};
const DEMO_SUBS=[
  {name:'করিম হোসেন',phone:'01711100001',plan:'স্ট্যান্ডার্ড',price:1799,start:'2026-03-01',renew:'2026-05-01',status:'সক্রিয়',email:'karim@email.com',paymentMethod:'bkash'},
  {name:'সুমনা আক্তার',phone:'01722200002',plan:'বেসিক',price:999,start:'2026-03-15',renew:'2026-04-15',status:'নবায়ন প্রয়োজন',email:'sumona@email.com',paymentMethod:'card'},
  {name:'জামাল উদ্দিন',phone:'01733300003',plan:'প্রিমিয়াম',price:2999,start:'2026-02-01',renew:'2026-05-01',status:'সক্রিয়',email:'jamal@email.com',paymentMethod:'rocket'},
  {name:'রোকসানা বেগম',phone:'01744400004',plan:'বেসিক',price:999,start:'2026-04-01',renew:'2026-05-01',status:'সক্রিয়',email:'roksana@email.com',paymentMethod:'bkash'},
];
function loadPlanSettings(){
  const stored=JSON.parse(DB.getItem(PLAN_SETTINGS_KEY)||'null');
  if(stored && typeof stored==='object') return stored;
  const legacy={
    basic:JSON.parse(DB.getItem('dhl-plan-basic')||'null'),
    standard:JSON.parse(DB.getItem('dhl-plan-standard')||'null'),
    premium:JSON.parse(DB.getItem('dhl-plan-premium')||'null')
  };
  const hasLegacy=Object.values(legacy).some(item=>item && typeof item==='object');
  return hasLegacy? legacy : null;
}
function getPlanSettings(){
  const stored=loadPlanSettings()||{};
  return {
    basic:{...DEFAULT_PLAN_SETTINGS.basic,...stored.basic},
    standard:{...DEFAULT_PLAN_SETTINGS.standard,...stored.standard},
    premium:{...DEFAULT_PLAN_SETTINGS.premium,...stored.premium}
  };
}
function getPlanSetting(plan){
  return getPlanSettings()[plan]||DEFAULT_PLAN_SETTINGS[plan];
}
function getSubs(){return JSON.parse(DB.getItem(SUB_KEY)||JSON.stringify(DEMO_SUBS))}
function saveSubs(subs){DB.setItem(SUB_KEY,JSON.stringify(subs))}

function renderPlanSettings(){
  const plans=getPlanSettings();
  document.getElementById('plan-basic-price-display').textContent=plans.basic.price;
  document.getElementById('plan-std-price-display').textContent=plans.standard.price;
  document.getElementById('plan-prem-price-display').textContent=plans.premium.price;
  document.getElementById('plan-basic-features-display').textContent=plans.basic.features.replace(/\n/g,' · ');
  document.getElementById('plan-std-features-display').textContent=plans.standard.features.replace(/\n/g,' · ');
  document.getElementById('plan-prem-features-display').textContent=plans.premium.features.replace(/\n/g,' · ');
  document.getElementById('plan-basic-price').value=plans.basic.price;
  document.getElementById('plan-basic-discount').value=plans.basic.discount;
  document.getElementById('plan-basic-features').value=plans.basic.features;
  document.getElementById('plan-std-price').value=plans.standard.price;
  document.getElementById('plan-std-discount').value=plans.standard.discount;
  document.getElementById('plan-std-features').value=plans.standard.features;
  document.getElementById('plan-prem-price').value=plans.premium.price;
  document.getElementById('plan-prem-discount').value=plans.premium.discount;
  document.getElementById('plan-prem-features').value=plans.premium.features;
}

function renderSubscription(){
  const subs=getSubs();
  const active=subs.filter(s=>s.status==='সক্রিয়');
  const renew=subs.filter(s=>s.status==='নবায়ন প্রয়োজন');
  const revenue=active.reduce((t,s)=>t+(s.price||0),0);
  const planSettings=getPlanSettings();
  const basic=subs.filter(s=>s.plan==='বেসিক' && s.status==='সক্রিয়').length;
  const std=subs.filter(s=>s.plan==='স্ট্যান্ডার্ড' && s.status==='সক্রিয়').length;
  const prem=subs.filter(s=>s.plan==='প্রিমিয়াম' && s.status==='সক্রিয়').length;
  const basicPrice=planSettings.basic.price;
  const stdPrice=planSettings.standard.price;
  const premPrice=planSettings.premium.price;
  const basicMRR=basic*basicPrice;
  const stdMRR=std*stdPrice;
  const premMRR=prem*premPrice;
  const totalMRR=basicMRR+stdMRR+premMRR;

  // Update overview stats
  document.getElementById('sub-total').textContent=subs.length;
  document.getElementById('sub-active').textContent=active.length;
  document.getElementById('sub-renew').textContent=renew.length;
  document.getElementById('sub-rev').textContent='৳'+revenue.toLocaleString();
  document.getElementById('sub-basic-cnt').textContent=basic;
  document.getElementById('sub-std-cnt').textContent=std;
  document.getElementById('sub-prem-cnt').textContent=prem;
  document.getElementById('sub-basic-price').textContent=basicPrice;
  document.getElementById('sub-std-price').textContent=stdPrice;
  document.getElementById('sub-prem-price').textContent=premPrice;
  document.getElementById('sub-basic-mrr').textContent='মাসিক আয়: ৳'+basicMRR.toLocaleString();
  document.getElementById('sub-std-mrr').textContent='মাসিক আয়: ৳'+stdMRR.toLocaleString();
  document.getElementById('sub-prem-mrr').textContent='মাসিক আয়: ৳'+premMRR.toLocaleString();
  document.getElementById('sub-mrr').textContent='৳'+(totalMRR*12).toLocaleString();
  
  // Calculate growth (mock)
  const growth=Math.floor(Math.random()*20)+5;
  document.getElementById('sub-growth').textContent='+'+growth+'%';

  // Populate plan settings in the plans editor
  renderPlanSettings();

  // Render subscriptions table
  renderSubscriptionsTable(subs);

  // Render billing table
  renderBillingTable();
  
  // Render analytics
  renderSubscriptionAnalytics();

  // Show overview tab by default
  switchSubTab('overview');
}

function switchSubTab(tab){
  ['overview','subscriptions','plans','billing','analytics'].forEach(t=>{
    const elem = document.getElementById(`sub-${t}`);
    const btn = document.getElementById(`sub-tab-${t}`);
    if(elem) elem.style.display = 'none';
    if(btn) btn.style.background = '';
  });
  
  const elem = document.getElementById(`sub-${tab}`);
  const btn = document.getElementById(`sub-tab-${tab}`);
  if(elem) elem.style.display = '';
  if(btn) btn.style.background = 'var(--b)';
  if(tab==='plans') renderPlanSettings();
}

function editSubscription(idx){
  const subs=getSubs();
  const sub=subs[idx];
  if(!sub) return;
  
  const newPlan=prompt(`বর্তমান পরিকল্পনা: ${sub.plan}\nনতুন পরিকল্পনা: (বেসিক/স্ট্যান্ডার্ড/প্রিমিয়াম)`);
  if(!newPlan) return;
  
  const planSettings=getPlanSettings();
  const planPrices={'বেসিক':planSettings.basic.price,'স্ট্যান্ডার্ড':planSettings.standard.price,'প্রিমিয়াম':planSettings.premium.price};
  if(!planPrices[newPlan]){
    showToast('❌ অবৈধ পরিকল্পনা');
    return;
  }
  
  sub.plan=newPlan;
  sub.price=planPrices[newPlan];
  saveSubs(subs);
  renderSubscription();
  showToast(`✅ পরিকল্পনা আপডেট হয়েছে: ${newPlan}`);
}

function renewSubscription(idx){
  const subs=getSubs();
  const sub=subs[idx];
  if(!sub) return;
  
  const today=new Date();
  const renewDate=new Date(today.getFullYear(),today.getMonth()+1,today.getDate());
  const renewDateStr=renewDate.toISOString().split('T')[0];
  
  sub.status='সক্রিয়';
  sub.renew=renewDateStr;
  saveSubs(subs);
  renderSubscription();
  showToast(`✅ সাবস্ক্রিপশন নবায়ন সম্পন্ন! (${renewDateStr})`);
}

function viewSubscriptionDetails(idx){
  const subs=getSubs();
  const sub=subs[idx];
  if(!sub) return;
  
  const msg=`📋 সাবস্ক্রিপশন বিবরণ
━━━━━━━━━━━━━━━━━━━━━━
নাম: ${sub.name}
ফোন: ${sub.phone}
ইমেইল: ${sub.email||'—'}
পরিকল্পনা: ${sub.plan}
মূল্য: ৳${sub.price}/মাস
শুরু: ${sub.start}
নবায়ন: ${sub.renew}
স্ট্যাটাস: ${sub.status}
পেমেন্ট পদ্ধতি: ${sub.paymentMethod||'—'}`;
  alert(msg);
}

function renderBillingTable(){
  const subs=getSubs();
  const billingRecords=[];
  
  subs.forEach(sub=>{
    billingRecords.push({
      id:`BIL-${Math.random().toString(36).substr(2,9).toUpperCase()}`,
      customer:sub.name,
      phone:sub.phone,
      plan:sub.plan,
      amount:sub.price,
      date:sub.start,
      status:'সফল',
      method:sub.paymentMethod||'bkash'
    });
  });

  const t=document.getElementById('billing-table');
  const empty=document.getElementById('billing-empty');
  if(!billingRecords.length){t.innerHTML='';empty.style.display='';return}
  empty.style.display='none';
  
  t.innerHTML=`<tr><th>#</th><th>রসিদ আইডি</th><th>গ্রাহক</th><th>পরিকল্পনা</th><th>পরিমাণ</th><th>তারিখ</th><th>পেমেন্ট পদ্ধতি</th><th>স্ট্যাটাস</th></tr>`
    +billingRecords.map((b,i)=>`<tr>
      <td style="color:var(--gr)">${i+1}</td>
      <td style="font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700">${b.id}</td>
      <td class="td-name">${b.customer}</td>
      <td><span class="badge bs-pending">${b.plan}</span></td>
      <td style="font-weight:700;color:var(--g)">৳${b.amount}</td>
      <td style="font-size:11px">${b.date}</td>
      <td style="font-size:11px">${b.method}</td>
      <td><span class="badge bs-done">${b.status}</span></td>
    </tr>`).join('');
}

function renderSubscriptionAnalytics(){
  const subs=getSubs();
  const active=subs.filter(s=>s.status==='সক্রিয়');
  const inactive=subs.filter(s=>s.status!=='সক্রিয়');
  
  // Calculate metrics
  const conversionRate=subs.length>0?Math.round((active.length/subs.length)*100):0;
  const renewalRate=active.length>0?Math.round((active.filter(s=>new Date(s.renew)>new Date()).length/active.length)*100):0;
  const churnRate=100-renewalRate;
  const avgSubPrice=active.length>0?Math.round(active.reduce((t,s)=>t+s.price,0)/active.length):0;
  const clv=avgSubPrice*12;

  document.getElementById('conv-rate').textContent=conversionRate+'%';
  document.getElementById('renew-rate').textContent=renewalRate+'%';
  document.getElementById('churn-rate').textContent=churnRate+'%';
  document.getElementById('clv').textContent='৳'+clv.toLocaleString();
  document.getElementById('inactive-count').textContent=inactive.length;
  
  const upcomingRenew=active.filter(s=>{
    const renewDate=new Date(s.renew);
    const today=new Date();
    const diff=(renewDate-today)/(1000*60*60*24);
    return diff>0 && diff<=30;
  }).length;
  document.getElementById('upcoming-renew').textContent=upcomingRenew;
}

function savePlanSettings(plan){
  const priceId=`plan-${plan}-price`;
  const discountId=`plan-${plan}-discount`;
  const featuresId=`plan-${plan}-features`;
  
  const price=Number(document.getElementById(priceId).value)||0;
  const discount=Number(document.getElementById(discountId).value)||0;
  const features=document.getElementById(featuresId).value;
  
  const stored=loadPlanSettings()||{};
  stored[plan]={price,discount,features};
  DB.setItem(PLAN_SETTINGS_KEY,JSON.stringify(stored));
  renderPlanSettings();
  showToast(`✅ ${plan} পরিকল্পনা সংরক্ষিত হয়েছে`);
}

function exportSubscriptions(){
  const subs=getSubs();
  const headers=['নাম','ফোন','ইমেইল','পরিকল্পনা','মূল্য','শুরু','নবায়ন','স্ট্যাটাস'];
  const rows=subs.map(s=>[s.name,s.phone,s.email||'',s.plan,s.price,s.start,s.renew,s.status].join(','));
  const csv=[headers.join(','),...rows].join('\n');
  const a=document.createElement('a');
  a.href='data:text/csv;charset=utf-8,\uFEFF'+encodeURIComponent(csv);
  a.download='dholai-subscriptions.csv';
  a.click();
  showToast('✅ সাবস্ক্রিপশন CSV ডাউনলোড শুরু');
}

function exportBilling(){
  const subs=getSubs();
  const headers=['রসিদ আইডি','গ্রাহক','পরিকল্পনা','পরিমাণ','তারিখ','পেমেন্ট পদ্ধতি'];
  const rows=subs.map((s,i)=>[
    `BIL-${i.toString().padStart(5,'0')}`,
    s.name,
    s.plan,
    s.price,
    s.start,
    s.paymentMethod||'bkash'
  ].join(','));
  const csv=[headers.join(','),...rows].join('\n');
  const a=document.createElement('a');
  a.href='data:text/csv;charset=utf-8,\uFEFF'+encodeURIComponent(csv);
  a.download='dholai-billing.csv';
  a.click();
  showToast('✅ বিলিং CSV ডাউনলোড শুরু');
}

// ══════════════════════════════════════
// ── REFERRAL ──
// ══════════════════════════════════════
const REF_KEY='dhl-referrals';
const DEMO_REFS=[
  {referrer:'রহিম উদ্দিন',refPhone:'01711000001',referred:'কামাল হোসেন',refNewPhone:'01711999001',date:'2026-04-10',orderDone:true,bonus:50,status:'সম্পন্ন',bonusUsed:2,totalBonusParts:4,bonusRemaining:2},
  {referrer:'সুফিয়া বেগম',refPhone:'01722000002',referred:'নাসিমা খানম',refNewPhone:'01722999002',date:'2026-04-12',orderDone:false,bonus:0,status:'পেন্ডিং',bonusUsed:0,totalBonusParts:4,bonusRemaining:0},
  {referrer:'তানভীর হাসান',refPhone:'01755000005',referred:'রাকিব হাসান',refNewPhone:'01755999003',date:'2026-04-14',orderDone:true,bonus:50,status:'সম্পন্ন',bonusUsed:4,totalBonusParts:4,bonusRemaining:0},
  {referrer:'রহিম উদ্দিন',refPhone:'01711000001',referred:'মনির হোসেন',refNewPhone:'01711999004',date:'2026-04-15',orderDone:false,bonus:0,status:'পেন্ডিং',bonusUsed:0,totalBonusParts:4,bonusRemaining:0},
];
let cachedRefs = null;

async function fetchReferralsAsync() {
  try {
    const res = await fetch('http://localhost:3000/api/referrals', { cache: 'no-store' });
    if (res.ok) {
      cachedRefs = await res.json();
    }
  } catch (error) {
    console.error('Referral API Error:', error);
  }
  return cachedRefs || JSON.parse(DB.getItem(REF_KEY) || JSON.stringify(DEMO_REFS));
}

async function saveReferralsApi(refs) {
  try {
    const res = await fetch('http://localhost:3000/api/referrals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(refs)
    });
    if (res.ok) {
      cachedRefs = refs;
    }
  } catch (e) {
    console.error('Referral API Error:', e);
  }
  DB.setItem(REF_KEY, JSON.stringify(refs));
}

function getRefs(){
  return cachedRefs || JSON.parse(DB.getItem(REF_KEY)||JSON.stringify(DEMO_REFS));
}

async function renderReferral(){
  const list = document.getElementById('ref-table');
  if(!cachedRefs) {
    list.innerHTML = '<tr><td colspan="9" style="text-align:center;padding:20px;color:var(--gr)">লোড হচ্ছে...</td></tr>';
  }
  
  const refs = await fetchReferralsAsync();
  const done=refs.filter(r=>r.status==='সম্পন্ন');
  const pend=refs.filter(r=>r.status==='পেন্ডিং');
  const bonus=done.reduce((t,r)=>t+(r.bonus||0),0);
  const totalBonusUsed = refs.reduce((t,r)=>t+(r.bonusUsed||0),0);
  const totalParts = Number(document.getElementById('ref-bonus-parts').value) || 4;
  const totalBonusParts = refs.reduce((t,r)=>t+totalParts,0);

  document.getElementById('ref-total').textContent=refs.length;
  document.getElementById('ref-done').textContent=done.length;
  document.getElementById('ref-pend').textContent=pend.length;
  document.getElementById('ref-bonus').textContent='৳'+bonus;

  // Update bonus usage stats
  document.getElementById('ref-bonus-used').textContent=totalBonusUsed;
  document.getElementById('ref-bonus-remaining').textContent=totalBonusParts - totalBonusUsed;

  const t=document.getElementById('ref-table');
  const empty=document.getElementById('ref-empty');
  if(!refs.length){t.innerHTML='';empty.style.display='';return}
  empty.style.display='none';
  t.innerHTML=`<tr><th>#</th><th>রেফারার</th><th>রেফার্ড</th><th>তারিখ</th><th>অর্ডার</th><th>বোনাস (৳)</th><th>বোনাস ব্যবহার</th><th>স্ট্যাটাস</th><th>অ্যাকশন</th></tr>`
    +refs.map((r,i)=>`<tr>
      <td style="color:var(--gr)">${i+1}</td>
      <td><div class="td-name">${r.referrer}</div><div style="font-size:10px;color:var(--gr)">${r.refPhone}</div></td>
      <td><div class="td-name">${r.referred}</div><div style="font-size:10px;color:var(--gr)">${r.refNewPhone}</div></td>
      <td style="font-size:11px;color:var(--gr)">${r.date}</td>
      <td>${r.orderDone?'<span class="badge bs-done">✅ অর্ডার দিয়েছে</span>':'<span class="badge bs-pending">⏳ অপেক্ষায়</span>'}</td>
      <td style="font-family:'JetBrains Mono',monospace;font-weight:700;color:${r.bonus?'var(--g)':'var(--gr)'}">${r.bonus?'৳'+r.bonus:'—'}</td>
      <td>
        <div style="display:flex;flex-direction:column;gap:2px">
          <div style="font-size:11px;color:var(--gr)">${r.bonusUsed||0}/${totalParts} ব্যবহার</div>
          <div style="width:60px;height:4px;background:var(--bg2);border-radius:2px;overflow:hidden">
            <div style="width:${((r.bonusUsed||0)/totalParts)*100}%;height:100%;background:${(r.bonusUsed||0) === totalParts ? 'var(--g)' : 'var(--b)'};border-radius:2px"></div>
          </div>
          <div style="font-size:10px;color:var(--gr)">${totalParts - (r.bonusUsed||0)} অবশিষ্ট</div>
        </div>
      </td>
      <td><span class="badge ${r.status==='সম্পন্ন'?'bs-done':'bs-pending'}">${r.status}</span></td>
      <td style="display:flex;gap:4px">
        ${!r.orderDone?`<button class="action-btn" onclick="markRefDone(${i})">✅</button>`:''}
        ${r.bonus && (r.bonusUsed||0) < totalParts ? `<button class="action-btn" onclick="useBonusPart(${i})" title="বোনাস ব্যবহার">🎁</button>` : ''}
        <button class="action-btn" onclick="showToast('📲 '+('${r.refPhone}'))">📲</button>
      </td>
    </tr>`).join('');
}
async function markRefDone(i){
  const refs=getRefs();
  const totalParts = Number(document.getElementById('ref-bonus-parts').value) || 4;
  refs[i].orderDone=true;refs[i].status='সম্পন্ন';
  refs[i].bonus=Number(document.getElementById('ref-bonus-amt').value)||50;
  refs[i].bonusUsed = refs[i].bonusUsed || 0;
  refs[i].totalBonusParts = totalParts;
  refs[i].bonusRemaining = totalParts - refs[i].bonusUsed;
  
  await saveReferralsApi(refs);
  renderReferral();showToast('✅ রেফারেল সম্পন্ন! বোনাস: ৳'+refs[i].bonus);
}

async function useBonusPart(i){
  const refs = getRefs();
  const ref = refs[i];
  const totalParts = Number(document.getElementById('ref-bonus-parts').value) || 4;

  if(!ref || !ref.bonus || (ref.bonusUsed || 0) >= totalParts){
    showToast('❌ বোনাস ব্যবহার করা সম্ভব নয়');
    return;
  }

  // Calculate percentage of the bonus for this usage
  const bonusPerPart = ref.bonus / totalParts;
  const usedAmount = Math.round(bonusPerPart);

  ref.bonusUsed = (ref.bonusUsed || 0) + 1;
  ref.totalBonusParts = totalParts;
  ref.bonusRemaining = totalParts - ref.bonusUsed;

  await saveReferralsApi(refs);
  renderReferral();
  showToast(`✅ বোনাস ব্যবহার হয়েছে! ৳${usedAmount} (${ref.bonusUsed}/${totalParts})`);
}

function getBonusUsageStatus(i){
  const refs = getRefs();
  const ref = refs[i];
  const totalParts = Number(document.getElementById('ref-bonus-parts').value) || 4;
  if(!ref) return null;

  return {
    used: ref.bonusUsed || 0,
    total: totalParts,
    remaining: totalParts - (ref.bonusUsed || 0),
    bonusPerPart: ref.bonus ? Math.round(ref.bonus / totalParts) : 0,
    canUse: ref.bonus && (ref.bonusUsed || 0) < totalParts
  };
}

function updateBonusPercent(){
  const parts = Number(document.getElementById('ref-bonus-parts').value) || 4;
  const percent = Math.round(100 / parts);
  document.getElementById('ref-bonus-percent').value = percent;
}

function exportReferrals(){
  const refs=getRefs();
  const totalParts = Number(document.getElementById('ref-bonus-parts').value) || 4;
  const headers=['রেফারার','ফোন','রেফার্ড','ফোন','তারিখ','স্ট্যাটাস','বোনাস','বোনাস ব্যবহার','অবশিষ্ট','ব্যবহারের হার (%)'];
  const rows=refs.map(r=>[
    r.referrer,
    r.refPhone,
    r.referred,
    r.refNewPhone,
    r.date,
    r.status,
    r.bonus||0,
    r.bonusUsed||0,
    totalParts - (r.bonusUsed||0),
    r.bonus ? Math.round(((r.bonusUsed||0) / totalParts) * 100) : 0
  ].join(','));
  const csv=[headers.join(','),...rows].join('\n');
  const a=document.createElement('a');
  a.href='data:text/csv;charset=utf-8,\uFEFF'+encodeURIComponent(csv);
  a.download='dholai-referrals.csv';a.click();
  showToast('✅ Referral CSV ডাউনলোড শুরু');
}

function openAddRefModal(){
  document.getElementById('ref-name').value='';
  document.getElementById('ref-phone').value='';
  document.getElementById('ref-new-name').value='';
  document.getElementById('ref-new-phone').value='';
  openModal('ref-modal');
}

async function saveNewReferral(){
  const name=document.getElementById('ref-name').value.trim();
  const phone=document.getElementById('ref-phone').value.trim();
  const nName=document.getElementById('ref-new-name').value.trim();
  const nPhone=document.getElementById('ref-new-phone').value.trim();
  
  if(!name||!phone||!nName||!nPhone){
    showToast('❌ সব তথ্য পূরণ করুন');
    return;
  }
  
  const refs=getRefs();
  const newRef={
    referrer:name,
    refPhone:phone,
    referred:nName,
    refNewPhone:nPhone,
    date:new Date().toISOString().split('T')[0],
    orderDone:false,
    bonus:0,
    status:'পেন্ডিং',
    bonusUsed:0,
    totalBonusParts:Number(document.getElementById('ref-bonus-parts').value)||4,
    bonusRemaining:0
  };
  
  refs.push(newRef);
  await saveReferralsApi(refs);
  closeModal('ref-modal');
  renderReferral();
  showToast('✅ নতুন রেফারেল যোগ করা হয়েছে');
}

// ── MODAL ──

function openModal(id){document.getElementById(id).classList.add('open')}
function closeModal(id){document.getElementById(id).classList.remove('open')}

// ── TOAST ──
function showToast(msg){
  const t=document.getElementById('toast');
  t.textContent=msg;t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'),3000);
}

// ── LANG ──
function setLang(l){
  currentLang=l;
  document.getElementById('lt-bn').classList.toggle('active',l==='bn');
  document.getElementById('lt-en').classList.toggle('active',l==='en');
  showToast(l==='bn'?'✅ বাংলা ভাষা নির্বাচিত':'✅ English language selected');
}

// ── LIVE CLOCK ──
function updateClock(){
  const now=new Date();
  const opts={hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true};
  document.getElementById('live-time').textContent=now.toLocaleString('bn-BD',{...opts,weekday:'short'});
}
setInterval(updateClock,1000);updateClock();

// ── RESPONSIVE ──
function checkResp(){
  const mb=window.innerWidth<768;
  document.getElementById('menu-toggle').style.display=mb?'block':'none';
}
window.addEventListener('resize',checkResp);checkResp();

// ── INIT ──
async function initApp() {
  await fetchOrdersAsync();
  await fetchDriversAsync();
  await fetchPricesAsync();
  await fetchCouponsAsync();
  await fetchOffersAsync();
  await fetchReferralsAsync();
  
  renderDashboard();
}


// ── STORE MANAGEMENT ──
const DEMO_STORES=[
  {id:'store001',name:'মিরপুর স্টোর',address:'মিরপুর ১০, ঢাকা',phone:'01711041131',manager:'করিম মিয়া',status:'active'},
  {id:'store002',name:'গুলশান স্টোর',address:'গুলশান ২, ঢাকা',phone:'01722041132',manager:'রাহেলা বেগম',status:'active'},
];
function getStores(){return JSON.parse(DB.getItem(STORES_KEY)||JSON.stringify(DEMO_STORES))}
function saveStores(stores){
  DB.setItem(STORES_KEY,JSON.stringify(stores));
  DataBridge.syncData(STORES_KEY, stores);
}

function renderStoreManagement(){
  // Default to stores tab
  switchStoreTab('stores');
}

function openAddStoreModal(){
  document.getElementById('store-id').value='';
  document.getElementById('store-name').value='';
  document.getElementById('store-address').value='';
  document.getElementById('store-phone').value='';
  document.getElementById('store-manager').value='';
  document.getElementById('store-status').value='active';
  openModal('store-modal');
}

function editStore(id){
  const stores=getStores();
  const s=stores.find(x=>x.id===id);
  if(s){
    document.getElementById('store-id').value=s.id;
    document.getElementById('store-name').value=s.name;
    document.getElementById('store-address').value=s.address;
    document.getElementById('store-phone').value=s.phone;
    document.getElementById('store-manager').value=s.manager;
    document.getElementById('store-status').value=s.status;
    openModal('store-modal');
  }
}

function saveStore(){
  const stores=getStores();
  const id=document.getElementById('store-id').value||'store'+Date.now();
  const store={
    id:id,
    name:document.getElementById('store-name').value,
    address:document.getElementById('store-address').value,
    phone:document.getElementById('store-phone').value,
    manager:document.getElementById('store-manager').value,
    status:document.getElementById('store-status').value
  };
  const idx=stores.findIndex(s=>s.id===id);
  if(idx>=0)stores[idx]=store;
  else stores.push(store);
  saveStores(stores);
  closeModal('store-modal');
  renderStores();
  showToast('✅ স্টোর সংরক্ষণ করা হয়েছে!');
}

function removeStore(id){
  if(confirm('স্টোর মুছে ফেলবেন? এটি পূর্বাবস্থায় ফেরানো যাবে না।')){
    const stores=getStores().filter(s=>s.id!==id);
    saveStores(stores);
    renderStores();
    showToast('✅ স্টোর মুছে ফেলা হয়েছে');
  }
}

function renderStores(){
  const stores=getStores();
  const t=document.getElementById('store-management-table');
  const empty=document.getElementById('store-mgmt-empty');
  if(!stores.length){t.innerHTML='';empty.style.display='';return}
  empty.style.display='none';
  t.innerHTML=`<tr><th>স্টোর আইডি</th><th>স্টোর নাম</th><th>ঠিকানা</th><th>ফোন</th><th>ম্যানেজার</th><th>স্ট্যাটাস</th><th>অ্যাকশন</th></tr>`
    +stores.map(s=>`<tr>
      <td class="td-id">${s.id}</td>
      <td class="td-name">${s.name}</td>
      <td class="td-addr">${s.address}</td>
      <td style="font-family:'JetBrains Mono',monospace;font-size:11px">${s.phone}</td>
      <td>${s.manager}</td>
      <td><span class="badge ${s.status==='active'?'bs-done':'bs-cancel'}">${s.status==='active'?'সক্রিয়':'নিষ্ক্রিয়'}</span></td>
      <td style="display:flex;gap:4px">
        <button class="action-btn" onclick="editStore('${s.id}')">✏️</button>
        <button class="action-btn danger" onclick="removeStore('${s.id}')">🗑</button>
      </td>
    </tr>`).join('');
}

function switchStoreTab(tab){
  document.getElementById('store-tab-stores').classList.add('active');
  document.getElementById('store-section-stores').style.display='';
  renderStores();
}

// ── LAUNDRY PRODUCTS ──
function updateLaundryMargin(){
  const cost=parseInt(document.getElementById('laundry-product-cost').value)||0;
  const price=parseInt(document.getElementById('laundry-product-price').value)||0;
  const margin=price?((price-cost)/price)*100:0;
  const gain=price-cost;
  document.getElementById('lp-margin-display').textContent=margin.toFixed(1)+'% • ৳'+gain.toLocaleString();
}

function getFilteredLaundryProducts(){
  const category=document.getElementById('lp-filter-category')?.value||'';
  const status=document.getElementById('lp-filter-status')?.value||'';
  const profit=document.getElementById('lp-filter-profit')?.value||'';
  const sortBy=document.getElementById('lp-sort-by')?.value||'name';
  
  let products=getProducts();
  
  if(category)products=products.filter(p=>p.category===category);
  if(status)products=products.filter(p=>p.status===status);
  
  if(profit){
    products=products.filter(p=>{
      const margin=((p.price-(p.cost||0))/p.price)*100;
      if(profit==='high')return margin>=40;
      if(profit==='medium')return margin>=20&&margin<40;
      if(profit==='low')return margin<20;
      return true;
    });
  }
  
  // Sort
  products.sort((a,b)=>{
    if(sortBy==='name')return (a.name||'').localeCompare(b.name||'','bn');
    if(sortBy==='price-high')return (b.price||0)-(a.price||0);
    if(sortBy==='price-low')return (a.price||0)-(b.price||0);
    if(sortBy==='profit'){
      const marginA=((a.price-(a.cost||0))/a.price)*100;
      const marginB=((b.price-(b.cost||0))/b.price)*100;
      return marginB-marginA;
    }
    if(sortBy==='stock')return (b.stock||0)-(a.stock||0);
    return 0;
  });
  
  return products;
}

function calculateLaundryStats(){
  const products=getFilteredLaundryProducts();
  const totalProducts=products.length;
  const totalValue=products.reduce((sum,p)=>(p.price||0)*Math.max(0,p.stock||0)+sum,0);
  const totalGain=products.reduce((sum,p)=>((p.price||0)-(p.cost||0))*Math.max(0,p.stock||0)+sum,0);
  const avgMargin=totalProducts?Math.round(products.reduce((sum,p)=>{
    const margin=p.price?((p.price-(p.cost||0))/p.price)*100:0;
    return sum+margin;
  },0)/totalProducts):0;
  
  return {totalProducts,totalValue,avgMargin,totalGain};
}

function updateLaundryStats(){
  const stats=calculateLaundryStats();
  document.getElementById('lp-total-products').textContent=stats.totalProducts;
  document.getElementById('lp-total-value').textContent='৳'+stats.totalValue.toLocaleString();
  document.getElementById('lp-avg-profit').textContent=stats.avgMargin.toFixed(1)+'%';
  document.getElementById('lp-total-gain').textContent='৳'+stats.totalGain.toLocaleString();
}

function renderLaundryProducts(){
  const products=getFilteredLaundryProducts();
  const t=document.getElementById('laundry-products-table');
  const empty=document.getElementById('laundry-products-empty');
  if(!products.length){t.innerHTML='';empty.style.display='';updateLaundryStats();return}
  empty.style.display='none';
  const catNames={packaging:'প্যাকেজিং',detergent:'ডিটারজেন্ট',accessories:'আনুষাঙ্গিক',equipment:'সরঞ্জাম',other:'অন্যান্য'};
  t.innerHTML=`<tr><th>পণ্যের নাম</th><th>ক্যাটাগরি</th><th>স্টক</th><th>ক্রয় দাম (৳)</th><th>বিক্রয় দাম (৳)</th><th>মার্জিন</th><th>মোট মূল্য</th><th>স্ট্যাটাস</th><th>অ্যাকশন</th></tr>`
    +products.map(p=>{
      const margin=p.price?((p.price-(p.cost||0))/p.price)*100:0;
      const marginColor=margin>=40?'var(--g)':margin>=20?'var(--o)':'var(--r)';
      const totalValue=(p.price||0)*(p.stock||0);
      return `<tr>
        <td class="td-name">${p.name}</td>
        <td>${catNames[p.category]||p.category}</td>
        <td style="font-weight:700;color:${(p.stock||0)<10?'var(--r)':'var(--p)'}">${p.stock} ${p.unit||''}</td>
        <td style="font-family:'JetBrains Mono',monospace;font-weight:700;color:#64748b">৳${p.cost||0}</td>
        <td style="font-family:'JetBrains Mono',monospace;font-weight:700;color:var(--g)">৳${p.price}</td>
        <td style="font-weight:700;color:${marginColor}">${margin.toFixed(1)}%</td>
        <td style="font-family:'JetBrains Mono',monospace;font-weight:700;color:var(--p)">৳${totalValue.toLocaleString()}</td>
        <td><span class="badge ${p.status==='active'?'bs-done':p.status==='out-of-stock'?'bs-cancel':'bs-pending'}">${p.status==='active'?'সক্রিয়':p.status==='out-of-stock'?'স্টক শেষ':'নিষ্ক্রিয়'}</span></td>
        <td style="display:flex;gap:4px">
          <button class="action-btn" onclick="editLaundryProduct('${p.id}')">✏️</button>
          <button class="action-btn danger" onclick="removeLaundryProduct('${p.id}')">🗑</button>
        </td>
      </tr>`;
    }).join('');
  updateLaundryStats();
}

function applyLaundryFilter(){renderLaundryProducts()}

function resetLaundryFilter(){
  document.getElementById('lp-filter-category').value='';
  document.getElementById('lp-filter-status').value='';
  document.getElementById('lp-filter-profit').value='';
  document.getElementById('lp-sort-by').value='name';
  renderLaundryProducts();
  showToast('✅ ফিল্টার রিসেট হয়েছে');
}

function exportLaundryProducts(){
  const products=getFilteredLaundryProducts();
  if(!products.length){showToast('⚠️ এক্সপোর্ট করার জন্য কোনো পণ্য নেই');return;}
  
  const headers=['পণ্যের নাম','ক্যাটাগরি','স্টক','ক্রয় দাম (৳)','বিক্রয় দাম (৳)','মার্জিন','মোট মূল্য','স্ট্যাটাস'];
  const rows=products.map(p=>{
    const margin=p.price?((p.price-(p.cost||0))/p.price)*100:0;
    const totalValue=(p.price||0)*(p.stock||0);
    return [
      p.name||'',
      {packaging:'প্যাকেজিং',detergent:'ডিটারজেন্ট',accessories:'আনুষাঙ্গিক',equipment:'সরঞ্জাম',other:'অন্যান্য'}[p.category]||p.category,
      p.stock||'0',
      p.cost||'0',
      p.price||'0',
      margin.toFixed(1)+'%',
      totalValue.toLocaleString(),
      {active:'সক্রিয়','out-of-stock':'স্টক শেষ',inactive:'নিষ্ক্রিয়'}[p.status]||p.status
    ];
  });
  
  const csv=[headers,...rows].map(row=>row.map(cell=>`"${cell}"`).join(',')).join('\n');
  const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download=`লন্ড্রি-পণ্য-${new Date().toLocaleDateString('bn-BD')}.csv`;
  link.click();
  showToast('✅ CSV ডাউনলোড সম্পন্ন');
}

function openAddLaundryProductModal(){
  document.getElementById('laundry-product-id').value='';
  document.getElementById('laundry-product-name').value='';
  document.getElementById('laundry-product-desc').value='';
  document.getElementById('laundry-product-cost').value='0';
  document.getElementById('laundry-product-price').value='0';
  document.getElementById('laundry-product-stock').value='0';
  document.getElementById('laundry-product-category').value='packaging';
  document.getElementById('laundry-product-unit').value='পিস';
  document.getElementById('laundry-product-status').value='active';
  document.getElementById('lp-margin-display').textContent='0%';
  document.getElementById('laundry-product-modal-title').textContent='🧺 নতুন লন্ড্রি পণ্য যোগ';
  openModal('laundry-product-modal');
}

function editLaundryProduct(id){
  const products=getProducts();
  const product=products.find(p=>p.id===id);
  if(!product)return;
  document.getElementById('laundry-product-id').value=product.id;
  document.getElementById('laundry-product-name').value=product.name;
  document.getElementById('laundry-product-desc').value=product.desc||'';
  document.getElementById('laundry-product-cost').value=product.cost||'0';
  document.getElementById('laundry-product-price').value=product.price;
  document.getElementById('laundry-product-stock').value=product.stock;
  document.getElementById('laundry-product-category').value=product.category;
  document.getElementById('laundry-product-unit').value=product.unit||'পিস';
  document.getElementById('laundry-product-status').value=product.status;
  
  // Calculate and display margin
  const margin=product.price?((product.price-(product.cost||0))/product.price)*100:0;
  const gain=product.price-(product.cost||0);
  document.getElementById('lp-margin-display').textContent=margin.toFixed(1)+'% • ৳'+gain.toLocaleString();
  
  document.getElementById('laundry-product-modal-title').textContent='✏️ লন্ড্রি পণ্য সম্পাদনা';
  openModal('laundry-product-modal');
}

function saveLaundryProduct(){
  const id=document.getElementById('laundry-product-id').value||'prod'+String(getProducts().length+1).padStart(3,'0');
  const cost=parseInt(document.getElementById('laundry-product-cost').value)||0;
  const price=parseInt(document.getElementById('laundry-product-price').value)||0;
  
  const product={
    id:id,
    name:document.getElementById('laundry-product-name').value.trim(),
    desc:document.getElementById('laundry-product-desc').value.trim(),
    cost:cost,
    price:price,
    stock:parseInt(document.getElementById('laundry-product-stock').value)||0,
    category:document.getElementById('laundry-product-category').value,
    unit:document.getElementById('laundry-product-unit').value,
    status:document.getElementById('laundry-product-status').value
  };
  if(!product.name){showToast('❌ পণ্যের নাম দিন');return;}
  if(price<=cost){showToast('❌ বিক্রয় দাম ক্রয় দামের চেয়ে বেশি হতে হবে');return;}
  
  const products=getProducts();
  const idx=products.findIndex(p=>p.id===id);
  if(idx>=0)products[idx]=product;
  else products.push(product);
  saveProducts(products);
  closeModal('laundry-product-modal');
  renderLaundryProducts();
  showToast('✅ লন্ড্রি পণ্য সংরক্ষণ করা হয়েছে!');
}

function removeLaundryProduct(id){
  if(confirm('লন্ড্রি পণ্য মুছে ফেলবেন? এটি পূর্বাবস্থায় ফেরানো যাবে না।')){
    const products=getProducts().filter(p=>p.id!==id);
    saveProducts(products);
    renderLaundryProducts();
    showToast('✅ লন্ড্রি পণ্য মুছে ফেলা হয়েছে');
  }
}

// ── DELIVERY ZONES ──
const DEMO_ZONES=[
  {id:'zone001',name:'মিরপুর জোন',area:'মিরপুর, কাজীপাড়া, শেওড়াপাড়া',charge:50,driver:'রাহেলা বেগম',status:'active'},
  {id:'zone002',name:'গুলশান জোন',area:'গুলশান, বনানী, বারিধারা',charge:80,driver:'করিম মিয়া',status:'active'},
  {id:'zone003',name:'উত্তরা জোন',area:'উত্তরা, তুরাগ, দক্ষিণখান',charge:60,driver:'সুমন হোসেন',status:'active'},
];
function getZones(){return JSON.parse(DB.getItem(ZONES_KEY)||JSON.stringify(DEMO_ZONES))}
function saveZones(zones){
  DB.setItem(ZONES_KEY,JSON.stringify(zones));
  DataBridge.syncData(ZONES_KEY, zones);
}

function renderDeliveryZones(){
  const zones=getZones();
  const t=document.getElementById('delivery-zones-table');
  const empty=document.getElementById('zones-empty');
  if(!zones.length){t.innerHTML='';empty.style.display='';return}
  empty.style.display='none';
  t.innerHTML=`<tr><th>জোন আইডি</th><th>জোন নাম</th><th>এলাকা</th><th>ডেলিভারি চার্জ</th><th>অ্যাসাইন্ড ড্রাইভার</th><th>স্ট্যাটাস</th><th>অ্যাকশন</th></tr>`
    +zones.map(z=>`<tr>
      <td class="td-id">${z.id}</td>
      <td class="td-name">${z.name}</td>
      <td class="td-addr">${z.area}</td>
      <td style="font-family:'JetBrains Mono',monospace;font-weight:700;color:var(--g)">৳${z.charge}</td>
      <td>${z.driver||'—'}</td>
      <td><span class="badge ${z.status==='active'?'bs-done':'bs-cancel'}">${z.status==='active'?'সক্রিয়':'নিষ্ক্রিয়'}</span></td>
      <td style="display:flex;gap:4px">
        <button class="action-btn" onclick="editZone('${z.id}')">✏️</button>
        <button class="action-btn danger" onclick="removeZone('${z.id}')">🗑</button>
      </td>
    </tr>`).join('');
}

function openAddZoneModal(){
  document.getElementById('zone-id').value='';
  document.getElementById('zone-name').value='';
  document.getElementById('zone-area').value='';
  document.getElementById('zone-charge').value='50';
  document.getElementById('zone-driver').value='';
  document.getElementById('zone-status').value='active';
  openModal('zone-modal');
}

function editZone(id){
  const zones=getZones();
  const z=zones.find(x=>x.id===id);
  if(z){
    document.getElementById('zone-id').value=z.id;
    document.getElementById('zone-name').value=z.name;
    document.getElementById('zone-area').value=z.area;
    document.getElementById('zone-charge').value=z.charge;
    document.getElementById('zone-driver').value=z.driver;
    document.getElementById('zone-status').value=z.status;
    openModal('zone-modal');
  }
}

function saveZone(){
  const zones=getZones();
  const id=document.getElementById('zone-id').value||'zone'+Date.now();
  const zone={
    id:id,
    name:document.getElementById('zone-name').value,
    area:document.getElementById('zone-area').value,
    charge:parseInt(document.getElementById('zone-charge').value)||50,
    driver:document.getElementById('zone-driver').value,
    status:document.getElementById('zone-status').value
  };
  const idx=zones.findIndex(z=>z.id===id);
  if(idx>=0)zones[idx]=zone;
  else zones.push(zone);
  saveZones(zones);
  closeModal('zone-modal');
  renderDeliveryZones();
  showToast('✅ ডেলিভারি জোন সংরক্ষণ করা হয়েছে!');
}

function removeZone(id){
  if(confirm('ডেলিভারি জোন মুছে ফেলবেন? এটি পূর্বাবস্থায় ফেরানো যাবে না।')){
    const zones=getZones().filter(z=>z.id!==id);
    saveZones(zones);
    renderDeliveryZones();
    showToast('✅ ডেলিভারি জোন মুছে ফেলা হয়েছে');
  }
}

// ── CUSTOMER MANAGEMENT ──
let customersData=[],filteredCustomers=[],customerReviews=[],currentCustomerTab='list';

async function loadReviews(){
  try{
    const res=await fetch('http://localhost:3000/api/reviews',{cache:'no-store'});
    if(res.ok)return await res.json();else throw new Error();
  }catch{
    return JSON.parse(DB.getItem('dhl-reviews')||'[]');
  }
}

async function renderReviews(){
  await renderCustomerManagement();
}

async function renderCustomerManagement(){
  // Load orders and reviews
  const orders=getOrders();
  const reviews=await loadReviews();
  customerReviews=reviews;
  
  // Extract unique customers from orders
  const customerMap={};
  orders.forEach(o=>{
    const key=o.phone||'unknown';
    if(!customerMap[key]){
      customerMap[key]={
        phone:o.phone||'unknown',
        name:o.name||'অজানা',
        address:o.address||'',
        totalOrders:0,
        totalSpent:0,
        orders:[],
        reviews:reviews.filter(r=>r.userId===o.phone),
        avgRating:0,
        lastOrderDate:null
      };
    }
    customerMap[key].orders.push(o);
    customerMap[key].totalOrders++;
    customerMap[key].totalSpent+=(o.amount||0);
    const orderDate=new Date(o.createdAt||o.date||new Date());
    if(!customerMap[key].lastOrderDate||orderDate>new Date(customerMap[key].lastOrderDate)){
      customerMap[key].lastOrderDate=o.createdAt||o.date||new Date().toISOString();
    }
  });
  
  // Calculate averages
  customersData=Object.values(customerMap).map(c=>{
    if(c.reviews.length>0){
      c.avgRating=(c.reviews.reduce((s,r)=>s+r.rating,0)/c.reviews.length).toFixed(1);
    }else{
      c.avgRating=0;
    }
    return c;
  });
  
  // Update stats
  const totalReviews=reviews.length;
  const totalOrders=orders.length;
  const avgRating=totalReviews>0?(reviews.reduce((s,r)=>s+r.rating,0)/totalReviews).toFixed(1):'0';
  
  document.getElementById('cust-total').textContent=customersData.length;
  document.getElementById('cust-orders').textContent=totalOrders;
  document.getElementById('cust-avg-rating').textContent=avgRating;
  document.getElementById('cust-total-reviews').textContent=totalReviews;
  
  // Update analytics
  updateCustomerAnalytics();
  
  // Apply filter and render
  applyCustomerFilter();
}

function updateCustomerAnalytics(){
  // Segment customers
  const newCusts=customersData.filter(c=>c.totalOrders===1).length;
  const regularCusts=customersData.filter(c=>c.totalOrders>=2&&c.totalOrders<=5).length;
  const vipCusts=customersData.filter(c=>c.totalOrders>5).length;
  
  document.getElementById('seg-new').textContent=newCusts;
  document.getElementById('seg-regular').textContent=regularCusts;
  document.getElementById('seg-vip').textContent=vipCusts;
  
  // Rating distribution
  const allReviews=customerReviews;
  const total=allReviews.length;
  for(let i=1;i<=5;i++){
    const cnt=allReviews.filter(r=>r.rating===i).length;
    const pct=total>0?Math.round((cnt/total)*100):0;
    const el=document.getElementById('dist-'+i);
    if(el){
      el.style.width=pct+'%';
      document.getElementById('dist-'+i+'-cnt').textContent=cnt;
    }
  }
}

function switchCustomerTab(tab){
  currentCustomerTab=tab;
  document.querySelectorAll('[id^="customer-tab-"]').forEach(el=>el.style.display='none');
  document.getElementById('customer-tab-'+tab).style.display='block';
  
  document.querySelectorAll('[id^="tab-cust-"]').forEach(btn=>{
    btn.style.background='none';
    btn.style.color='var(--gr)';
  });
  document.getElementById('tab-cust-'+tab).style.background='var(--pxl)';
  document.getElementById('tab-cust-'+tab).style.color='var(--p)';
}

function applyCustomerFilter(){
  const search=(document.getElementById('cust-search')?.value||'').toLowerCase();
  const orderRange=document.getElementById('cust-filter-orders')?.value||'';
  const ratingFilter=document.getElementById('cust-filter-rating')?.value||'';
  const sortBy=document.getElementById('cust-sort-by')?.value||'recent';
  
  filteredCustomers=customersData.filter(c=>{
    const searchMatch=!search||c.name.toLowerCase().includes(search)||c.phone.includes(search);
    
    let orderMatch=true;
    if(orderRange==='1') orderMatch=c.totalOrders===1;
    else if(orderRange==='2-5') orderMatch=c.totalOrders>=2&&c.totalOrders<=5;
    else if(orderRange==='5+') orderMatch=c.totalOrders>5;
    
    let ratingMatch=true;
    if(ratingFilter==='5') ratingMatch=c.avgRating===5;
    else if(ratingFilter==='4+') ratingMatch=c.avgRating>=4;
    else if(ratingFilter==='3+') ratingMatch=c.avgRating>=3;
    
    return searchMatch&&orderMatch&&ratingMatch;
  });
  
  // Sort
  if(sortBy==='recent'){
    filteredCustomers.sort((a,b)=>new Date(b.lastOrderDate)-new Date(a.lastOrderDate));
  }else if(sortBy==='orders'){
    filteredCustomers.sort((a,b)=>b.totalOrders-a.totalOrders);
  }else if(sortBy==='rating'){
    filteredCustomers.sort((a,b)=>b.avgRating-a.avgRating);
  }else if(sortBy==='spending'){
    filteredCustomers.sort((a,b)=>b.totalSpent-a.totalSpent);
  }
  
  displayCustomers();
}

function displayCustomers(){
  const container=document.getElementById('customers-list-container');
  const empty=document.getElementById('customers-empty');
  
  if(filteredCustomers.length===0){
    container.innerHTML='';
    empty.style.display='block';
    return;
  }
  
  empty.style.display='none';
  container.innerHTML=filteredCustomers.map(c=>{
    const stars=c.avgRating>0?('⭐'.repeat(Math.floor(c.avgRating))+'☆'.repeat(5-Math.floor(c.avgRating))):'রেটিং নেই';
    const lastOrder=new Date(c.lastOrderDate).toLocaleDateString('bn-BD');
    const segment=c.totalOrders===1?'নতুন':c.totalOrders<=5?'নিয়মিত':'ভিআইপি';
    return `
    <div class="review-card" style="cursor:pointer" onclick="showCustomerDetails('${c.phone}')">
      <div class="rc-header">
        <div class="rc-avatar">${c.name.charAt(0).toUpperCase()}</div>
        <div class="rc-info">
          <div class="rc-name">${c.name}</div>
          <div class="rc-meta">
            <span>📱 ${c.phone}</span>
            <span style="background:${segment==='ভিআইপি'?'#d1fae5':segment==='নিয়মিত'?'#ede9fe':'#e0f2fe'};color:${segment==='ভিআইপি'?'#065f46':segment==='নিয়মিত'?'#4f46e5':'#0369a1'};padding:2px 8px;border-radius:4px;font-size:10px;font-weight:700">${segment}</span>
          </div>
        </div>
      </div>
      <div class="rc-body" style="font-size:12px">
        <div style="margin-bottom:6px">📦 <strong>${c.totalOrders}</strong> অর্ডার | 💰 <strong>৳${c.totalSpent}</strong></div>
        <div>📝 <strong>${c.reviews.length}</strong> রিভিউ | ${c.avgRating>0?'<strong>'+c.avgRating+'</strong> '+stars:'রেটিং নেই'}</div>
      </div>
      <div class="rc-footer">
        <span>সর্বশেষ অর্ডার: ${lastOrder}</span>
        <button class="rc-action-btn" onclick="event.stopPropagation();viewCustomerReviews('${c.phone}')" style="color:var(--p)">💬 রিভিউ দেখুন</button>
      </div>
    </div>`;
  }).join('');
}

function showCustomerDetails(phone){
  const cust=customersData.find(c=>c.phone===phone);
  if(!cust)return;
  alert(`গ্রাহক: ${cust.name}\nফোন: ${cust.phone}\nমোট অর্ডার: ${cust.totalOrders}\nমোট খরচ: ৳${cust.totalSpent}\nগড় রেটিং: ${cust.avgRating}\nঠিকানা: ${cust.address}`);
}

function viewCustomerReviews(phone){
  const cust=customersData.find(c=>c.phone===phone);
  if(!cust||cust.reviews.length===0){
    showToast('❌ এই গ্রাহকের কোনো রিভিউ নেই');
    return;
  }
  switchCustomerTab('reviews');
  document.getElementById('review-cust-search').value=cust.name;
  applyReviewFilterCust();
}

function resetCustomerFilter(){
  document.getElementById('cust-search').value='';
  document.getElementById('cust-filter-orders').value='';
  document.getElementById('cust-filter-rating').value='';
  document.getElementById('cust-sort-by').value='recent';
  applyCustomerFilter();
}

function applyReviewFilterCust(){
  const rating=(document.getElementById('review-filter-rating')?.value||'');
  const sortBy=document.getElementById('review-sort-by')?.value||'recent';
  const custSearch=(document.getElementById('review-cust-search')?.value||'').toLowerCase();
  
  let filtReviews=customerReviews.filter(r=>{
    const ratingMatch=!rating||(r.rating==parseInt(rating));
    const custMatch=!custSearch||r.userName.toLowerCase().includes(custSearch);
    return ratingMatch&&custMatch;
  });
  
  if(sortBy==='recent')filtReviews.sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
  else if(sortBy==='oldest')filtReviews.sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt));
  else if(sortBy==='highest')filtReviews.sort((a,b)=>b.rating-a.rating);
  else if(sortBy==='lowest')filtReviews.sort((a,b)=>a.rating-b.rating);
  
  displayAllReviews(filtReviews);
}

function displayAllReviews(reviews){
  const container=document.getElementById('reviews-list-container');
  const empty=document.getElementById('reviews-list-empty');
  
  if(reviews.length===0){
    container.innerHTML='';
    empty.style.display='block';
    return;
  }
  
  empty.style.display='none';
  container.innerHTML=reviews.map(r=>{
    const stars='⭐'.repeat(r.rating)+'☆'.repeat(5-r.rating);
    const date=new Date(r.createdAt).toLocaleDateString('bn-BD');
    return `
    <div class="review-card">
      <div class="rc-header">
        <div class="rc-avatar">${r.userName.charAt(0).toUpperCase()}</div>
        <div class="rc-info">
          <div class="rc-name">${r.userName}</div>
          <div class="rc-meta">
            <span>অর্ডার: ${r.orderId}</span>
            <span>${date}</span>
          </div>
        </div>
        <div class="rc-rating">${stars}</div>
      </div>
      ${r.text?`<div class="rc-body">${r.text}</div>`:''}
      <div class="rc-footer">
        <span>সহায়ক: ${r.helpful||0}</span>
        <div class="rc-actions">
          <button class="rc-action-btn" onclick="markReviewHelpful('${r.id}')">👍 সহায়ক</button>
          <button class="rc-action-btn danger" onclick="deleteReview('${r.id}')">🗑️ ডিলিট</button>
        </div>
      </div>
    </div>`;
  }).join('');
}

function resetReviewFilter(){
  document.getElementById('review-filter-rating').value='';
  document.getElementById('review-sort-by').value='recent';
  document.getElementById('review-cust-search').value='';
  applyReviewFilterCust();
}

function markReviewHelpful(reviewId){
  const review=customerReviews.find(r=>r.id===reviewId);
  if(review){
    review.helpful=(review.helpful||0)+1;
    DB.setItem('dhl-reviews',JSON.stringify(customerReviews));
    showToast('👍 সহায়ক চিহ্নিত করা হয়েছে');
    applyReviewFilterCust();
  }
}

function deleteReview(reviewId){
  if(confirm('এই রিভিউটি ডিলিট করবেন?')){
    const idx=customerReviews.findIndex(r=>r.id===reviewId);
    if(idx>=0){
      customerReviews.splice(idx,1);
      DB.setItem('dhl-reviews',JSON.stringify(customerReviews));
      showToast('✅ রিভিউ ডিলিট করা হয়েছে');
      renderCustomerManagement();
    }
  }
}

function exportCustomerReviews(){
  const reviews=customerReviews;
  if(reviews.length===0){
    showToast('❌ এক্সপোর্ট করার জন্য কোনো রিভিউ নেই');
    return;
  }
  const csv='গ্রাহক নাম,অর্ডার আইডি,রেটিং,মন্তব্য,তারিখ\n'+reviews.map(r=>`"${r.userName}","${r.orderId}",${r.rating},"${r.text||''}","${new Date(r.createdAt).toLocaleDateString('bn-BD')}"`).join('\n');
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download='customer_reviews_'+new Date().toISOString().split('T')[0]+'.csv';
  link.click();
  showToast('⬇️ CSV ফাইল ডাউনলোড হয়েছে');
}

function renderReportedReviews(){
  const reported=reviewsCache.filter(r=>r.reported);
  let html='';
  
  if(reported.length===0){
    document.getElementById('reported-reviews-container').innerHTML='<div style="text-align:center;padding:40px;color:var(--gr)"><div style="font-size:40px;margin-bottom:10px">✅</div>কোনো রিপোর্ট করা রিভিউ নেই</div>';
    return;
  }
  
  html=reported.map(r=>{
    const stars='⭐'.repeat(r.rating)+'☆'.repeat(5-r.rating);
    const date=new Date(r.createdAt).toLocaleDateString('bn-BD');
    return `
    <div class="review-card" style="border-color:var(--r);background:#fff9f9">
      <div class="rc-header">
        <div class="rc-avatar">${r.userName.charAt(0).toUpperCase()}</div>
        <div class="rc-info">
          <div class="rc-name">${r.userName}</div>
          <div class="rc-meta">
            <span>অর্ডার: ${r.orderId}</span>
            <span>${date}</span>
          </div>
        </div>
        <div class="rc-rating">${stars}</div>
      </div>
      ${r.text?`<div class="rc-body">${r.text}</div>`:''}
      <div class="rc-footer">
        <span style="color:var(--r)">⚠️ রিপোর্ট করা</span>
        <div class="rc-actions">
          <button class="rc-action-btn danger" onclick="removeSpamFlag('${r.id}')">✓ মুছে ফেলুন</button>
          <button class="rc-action-btn danger" onclick="deleteReview('${r.id}')">🗑️ ডিলিট</button>
        </div>
      </div>
    </div>`;
  }).join('');
  
  document.getElementById('reported-reviews-container').innerHTML=html;
}

function filterReviewsByUser(userId){
  switchReviewTab('all');
  document.getElementById('review-search').value=userId;
  applyReviewFilter();
}

function applyReviewFilter(){
  const rating=document.getElementById('review-filter-rating')?.value||'';
  const sortBy=document.getElementById('review-sort-by')?.value||'recent';
  const search=document.getElementById('review-search')?.value||'';
  
  filteredReviews=reviewsCache.filter(r=>{
    const ratingMatch=!rating||(r.rating==parseInt(rating));
    const searchMatch=!search||r.orderId.includes(search)||r.userName.includes(search);
    return ratingMatch&&searchMatch;
  });
  
  if(sortBy==='recent')filteredReviews.sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
  else if(sortBy==='oldest')filteredReviews.sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt));
  else if(sortBy==='highest')filteredReviews.sort((a,b)=>b.rating-a.rating);
  else if(sortBy==='lowest')filteredReviews.sort((a,b)=>a.rating-b.rating);
  
  displayReviews();
}
function displayReviews(){
  const container=document.getElementById('reviews-container');
  const empty=document.getElementById('reviews-empty');
  
  if(filteredReviews.length===0){
    container.innerHTML='';
    empty.style.display='block';
    return;
  }
  
  empty.style.display='none';
  container.innerHTML=filteredReviews.map(r=>{
    const stars='⭐'.repeat(r.rating)+'☆'.repeat(5-r.rating);
    const date=new Date(r.createdAt).toLocaleDateString('bn-BD');
    const respHtml=r.response?`
      <div class="review-response">
        <div class="resp-header">✓ অ্যাডমিন উত্তর</div>
        <div class="resp-text">${r.response}</div>
        <div class="resp-meta">দ্বারা: অ্যাডমিন | ${new Date(r.responseDate||r.createdAt).toLocaleDateString('bn-BD')}</div>
      </div>
    `:'';
    
    return `
    <div class="review-card" style="${r.reported?'border-color:var(--r);background:#fff9f9':''}">
      <div class="rc-header">
        <div class="rc-avatar">${r.userName.charAt(0).toUpperCase()}</div>
        <div class="rc-info">
          <div class="rc-name">${r.userName}</div>
          <div class="rc-meta">
            <span>অর্ডার: ${r.orderId}</span>
            <span>${date}</span>
            ${r.reported?'<span style="color:var(--r)">⚠️ রিপোর্ট করা</span>':''}
          </div>
        </div>
        <div class="rc-rating">${stars}</div>
      </div>
      ${r.text?`<div class="rc-body">${r.text}</div>`:''}
      ${respHtml}
      <div class="rc-footer">
        <span>সহায়ক: ${r.helpful||0}</span>
        <div class="rc-actions">
          <button class="rc-action-btn" onclick="openReplyModal('${r.id}','${r.text}')">💬 উত্তর</button>
          <button class="rc-action-btn" onclick="markReviewHelpful('${r.id}')">👍 সহায়ক</button>
          ${r.reported?`<button class="rc-action-btn" onclick="removeSpamFlag('${r.id}')">✓ সাফ</button>`:
            `<button class="rc-action-btn danger" onclick="flagAsSpam('${r.id}')">🚩 স্প্যাম</button>`}
          <button class="rc-action-btn danger" onclick="deleteReview('${r.id}')">🗑️ ডিলিট</button>
        </div>
      </div>
    </div>`;
  }).join('');
}
function resetReviewFilter(){
  document.getElementById('review-filter-rating').value='';
  document.getElementById('review-sort-by').value='recent';
  document.getElementById('review-search').value='';
  applyReviewFilter();
}
function markReviewHelpful(reviewId){
  const idx=filteredReviews.findIndex(r=>r.id===reviewId);
  if(idx>=0){
    filteredReviews[idx].helpful=(filteredReviews[idx].helpful||0)+1;
    displayReviews();
    showToast('👍 রিভিউটি সহায়ক হিসাবে চিহ্নিত করা হয়েছে');
  }
}

function openReplyModal(reviewId,reviewText){
  window.currentReplyReviewId=reviewId;
  document.getElementById('resp-review-text').textContent=reviewText;
  document.getElementById('resp-reply-text').value='';
  document.getElementById('review-response-modal').classList.add('open');
}

function submitReviewResponse(){
  const reviewId=window.currentReplyReviewId;
  const response=document.getElementById('resp-reply-text').value.trim();
  
  if(!response){
    showToast('❌ উত্তর খালি করা যাবে না');
    return;
  }
  
  const idx=reviewsCache.findIndex(r=>r.id===reviewId);
  if(idx>=0){
    reviewsCache[idx].response=response;
    reviewsCache[idx].responseDate=new Date().toISOString();
    DB.setItem('dhl-reviews',JSON.stringify(reviewsCache));
    document.getElementById('review-response-modal').classList.remove('open');
    renderReviews();
    showToast('✅ উত্তর প্রকাশ করা হয়েছে');
  }
}

function flagAsSpam(reviewId){
  if(confirm('এই রিভিউটি স্প্যাম হিসাবে চিহ্নিত করবেন?')){
    const idx=reviewsCache.findIndex(r=>r.id===reviewId);
    if(idx>=0){
      reviewsCache[idx].reported=true;
      reviewsCache[idx].reportedDate=new Date().toISOString();
      DB.setItem('dhl-reviews',JSON.stringify(reviewsCache));
      renderReviews();
      showToast('🚩 রিভিউটি স্প্যাম হিসাবে চিহ্নিত করা হয়েছে');
    }
  }
}

function removeSpamFlag(reviewId){
  const idx=reviewsCache.findIndex(r=>r.id===reviewId);
  if(idx>=0){
    reviewsCache[idx].reported=false;
    DB.setItem('dhl-reviews',JSON.stringify(reviewsCache));
    renderReviews();
    showToast('✓ স্প্যাম ফ্ল্যাগ সরিয়ে দেওয়া হয়েছে');
  }
}

function deleteReview(reviewId){
  if(confirm('এই রিভিউটি ডিলিট করবেন?')){
    const idx=reviewsCache.findIndex(r=>r.id===reviewId);
    if(idx>=0){
      reviewsCache.splice(idx,1);
      DB.setItem('dhl-reviews',JSON.stringify(reviewsCache));
      showToast('✅ রিভিউ ডিলিট করা হয়েছে');
      renderReviews();
    }
  }
}
function exportReviews(){
  if(filteredReviews.length===0){
    showToast('❌ এক্সপোর্ট করার জন্য কোনো রিভিউ নেই');
    return;
  }
  const csv='অর্ডার আইডি,গ্রাহক নাম,রেটিং,মন্তব্য,তারিখ,অ্যাডমিন উত্তর,স্প্যাম\n'+filteredReviews.map(r=>`${r.orderId},"${r.userName}",${r.rating},"${(r.text||'').replace(/"/g,'""')}",${new Date(r.createdAt).toLocaleDateString('bn-BD')},"${(r.response||'').replace(/"/g,'""')}",${r.reported?'হ্যাঁ':'না'}`).join('\n');
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download='reviews_'+new Date().toISOString().split('T')[0]+'.csv';
  link.click();
  showToast('⬇️ রিভিউ CSV ফাইল ডাউনলোড হয়েছে');
}

// ──── CUSTOMER MANAGEMENT SYSTEM ────
function renderReviews(){
  renderCustomerManagement();
}

function renderCustomerManagement(){
  loadReviewsData();
  const customers=loadCustomersWithReviews();
  updateCustomerStats(customers);
  switchCustomerTab('list');
}

function loadReviewsData(){
  window.reviewsCache=JSON.parse(DB.getItem('dhl-reviews')||'[]');
  window.filteredReviews=[...window.reviewsCache];
}

function loadCustomersWithReviews(){
  const users=JSON.parse(DB.getItem('dhl-users')||'[]');
  const reviews=window.reviewsCache||[];
  
  // যোগ করা ডেমো অর্ডার থেকে প্রাপ্ত অর্ডার
  const orders=getDemoOrders();
  
  // প্রতিটি কাস্টমারের জন্য রিভিউ এবং অর্ডার ডেটা সংগ্রহ করা
  return users.map(u=>{
    const customerReviews=reviews.filter(r=>r.userId===u.id||r.userName===u.name);
    const customerOrders=orders.filter(o=>o.phone===u.phone);
    const totalSpent=customerOrders.reduce((sum,o)=>sum+(o.amount||0),0);
    const avgRating=customerReviews.length?
      customerReviews.reduce((sum,r)=>sum+r.rating,0)/customerReviews.length:0;
    
    return {
      ...u,
      reviews:customerReviews,
      orders:customerOrders,
      totalSpent,
      avgRating,
      totalReviews:customerReviews.length,
      lastOrder:customerOrders[0]?new Date(customerOrders[0].date).toLocaleDateString('bn-BD'):'কোনো অর্ডার নেই'
    };
  }).filter(u=>u.orders.length>0 || u.reviews.length>0);
}

function updateCustomerStats(customers){
  const totalOrders=customers.reduce((s,c)=>s+c.orders.length,0);
  const totalReviews=customers.reduce((s,c)=>s+c.reviews.length,0);
  const avgRating=customers.length?
    customers.reduce((s,c)=>s+c.avgRating,0)/customers.length:0;
    
  document.getElementById('cust-total').textContent=customers.length;
  document.getElementById('cust-orders').textContent=totalOrders;
  document.getElementById('cust-avg-rating').textContent=avgRating.toFixed(1);
  document.getElementById('cust-total-reviews').textContent=totalReviews;
}

function switchCustomerTab(tab){
  // ট্যাব লুকাও
  document.getElementById('customer-tab-list').style.display='none';
  document.getElementById('customer-tab-reviews').style.display='none';
  document.getElementById('customer-tab-analytics').style.display='none';
  
  // ট্যাব বাটন রিসেট করো
  document.getElementById('tab-cust-list').style.background='';
  document.getElementById('tab-cust-list').style.color='';
  document.getElementById('tab-cust-reviews').style.background='';
  document.getElementById('tab-cust-reviews').style.color='';
  document.getElementById('tab-cust-analytics').style.background='';
  document.getElementById('tab-cust-analytics').style.color='';
  
  if(tab==='list'){
    document.getElementById('customer-tab-list').style.display='';
    document.getElementById('tab-cust-list').style.background='var(--pxl)';
    document.getElementById('tab-cust-list').style.color='var(--p)';
    renderCustomerCards();
  }else if(tab==='reviews'){
    document.getElementById('customer-tab-reviews').style.display='';
    document.getElementById('tab-cust-reviews').style.background='var(--pxl)';
    document.getElementById('tab-cust-reviews').style.color='var(--p)';
    renderCustomerReviews();
  }else if(tab==='analytics'){
    document.getElementById('customer-tab-analytics').style.display='';
    document.getElementById('tab-cust-analytics').style.background='var(--pxl)';
    document.getElementById('tab-cust-analytics').style.color='var(--p)';
    renderCustomerAnalytics();
  }
}

function renderCustomerCards(){
  let customers=loadCustomersWithReviews();
  
  // ফিল্টার প্রয়োগ করো
  const search=document.getElementById('cust-search')?.value||'';
  const orderFilter=document.getElementById('cust-filter-orders')?.value||'';
  const ratingFilter=document.getElementById('cust-filter-rating')?.value||'';
  const sortBy=document.getElementById('cust-sort-by')?.value||'recent';
  
  customers=customers.filter(c=>{
    if(search&&!c.name.includes(search)&&!c.phone.includes(search))return false;
    if(orderFilter){
      if(orderFilter==='1'&&c.orders.length!==1)return false;
      if(orderFilter==='2-5'&&(c.orders.length<2||c.orders.length>5))return false;
      if(orderFilter==='5+'&&c.orders.length<5)return false;
    }
    if(ratingFilter){
      if(ratingFilter==='5'&&c.avgRating<5)return false;
      if(ratingFilter==='4+'&&c.avgRating<4)return false;
      if(ratingFilter==='3+'&&c.avgRating<3)return false;
    }
    return true;
  });
  
  // সর্টিং
  customers.sort((a,b)=>{
    if(sortBy==='recent')return new Date(b.lastOrderDate||0)-new Date(a.lastOrderDate||0);
    if(sortBy==='orders')return b.orders.length-a.orders.length;
    if(sortBy==='rating')return b.avgRating-a.avgRating;
    if(sortBy==='spending')return b.totalSpent-a.totalSpent;
    return 0;
  });
  
  const container=document.getElementById('customers-list-container');
  const empty=document.getElementById('customers-empty');
  
  if(!customers.length){
    container.innerHTML='';
    empty.style.display='';
    return;
  }
  
  empty.style.display='none';
  container.innerHTML=customers.map(c=>`
    <div style="background:#fff;border-radius:12px;padding:16px;border:1.5px solid var(--bd);box-shadow:0 2px 8px rgba(0,0,0,.05);transition:.2s;cursor:pointer" onmouseover="this.style.borderColor='var(--pl)'" onmouseout="this.style.borderColor='var(--bd)'">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">
        <div style="width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,var(--p),var(--pl));color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px">${c.name.charAt(0).toUpperCase()}</div>
        <div style="flex:1">
          <div style="font-weight:700;font-size:13px">${c.name}</div>
          <div style="font-size:11px;color:var(--gr)">📱 ${c.phone}</div>
        </div>
        <div style="font-size:18px;letter-spacing:2px">${'⭐'.repeat(Math.round(c.avgRating))}</div>
      </div>
      
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;padding-top:12px;border-top:1px solid var(--lgr)">
        <div style="text-align:center">
          <div style="font-size:11px;color:var(--gr);margin-bottom:4px">অর্ডার</div>
          <div style="font-size:18px;font-weight:900;color:var(--p)">${c.orders.length}</div>
        </div>
        <div style="text-align:center">
          <div style="font-size:11px;color:var(--gr);margin-bottom:4px">রিভিউ</div>
          <div style="font-size:18px;font-weight:900;color:var(--o)">${c.totalReviews}</div>
        </div>
        <div style="text-align:center">
          <div style="font-size:11px;color:var(--gr);margin-bottom:4px">গড় রেটিং</div>
          <div style="font-size:16px;font-weight:900;color:var(--g)">${c.avgRating.toFixed(1)}</div>
        </div>
        <div style="text-align:center">
          <div style="font-size:11px;color:var(--gr);margin-bottom:4px">খরচ</div>
          <div style="font-size:14px;font-weight:900;color:var(--pu)">৳${c.totalSpent}</div>
        </div>
      </div>
      
      <div style="font-size:11px;color:var(--gr);margin-bottom:12px">
        <div>🕒 শেষ অর্ডার: ${c.lastOrder}</div>
      </div>
      
      <div style="display:flex;gap:6px">
        <button class="action-btn" style="flex:1;font-size:11px;padding:6px 8px" onclick="showCustomerDetail('${c.id||c.phone}')">👤 বিস্তারিত</button>
        <button class="action-btn" style="flex:1;font-size:11px;padding:6px 8px" onclick="showCustomerOrders('${c.phone}')">📦 অর্ডার</button>
      </div>
    </div>
  `).join('');
}

function applyCustomerFilter(){
  renderCustomerCards();
}

function resetCustomerFilter(){
  document.getElementById('cust-search').value='';
  document.getElementById('cust-filter-orders').value='';
  document.getElementById('cust-filter-rating').value='';
  document.getElementById('cust-sort-by').value='recent';
  renderCustomerCards();
}

function renderCustomerReviews(){
  let reviews=window.reviewsCache||[];
  
  // ফিল্টার
  const ratingFilter=document.getElementById('review-filter-rating')?.value||'';
  const sortBy=document.getElementById('review-sort-by')?.value||'recent';
  const search=document.getElementById('review-cust-search')?.value||'';
  
  reviews=reviews.filter(r=>{
    if(ratingFilter&&r.rating!=parseInt(ratingFilter))return false;
    if(search&&!r.userName.includes(search))return false;
    return true;
  });
  
  // সর্টিং
  reviews.sort((a,b)=>{
    if(sortBy==='recent')return new Date(b.createdAt)-new Date(a.createdAt);
    if(sortBy==='oldest')return new Date(a.createdAt)-new Date(b.createdAt);
    if(sortBy==='highest')return b.rating-a.rating;
    if(sortBy==='lowest')return a.rating-b.rating;
    return 0;
  });
  
  const container=document.getElementById('reviews-list-container');
  const empty=document.getElementById('reviews-list-empty');
  
  if(!reviews.length){
    container.innerHTML='';
    empty.style.display='';
    return;
  }
  
  empty.style.display='none';
  container.innerHTML=reviews.map(r=>{
    const stars='⭐'.repeat(r.rating)+'☆'.repeat(5-r.rating);
    const date=new Date(r.createdAt).toLocaleDateString('bn-BD');
    return `
      <div style="background:#fff;border-radius:12px;padding:16px;border:1.5px solid var(--bd);margin-bottom:12px">
        <div style="display:flex;gap:10px;margin-bottom:12px">
          <div style="width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg,var(--p),var(--pl));color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:13px">${r.userName.charAt(0).toUpperCase()}</div>
          <div style="flex:1">
            <div style="font-weight:700;font-size:13px">${r.userName}</div>
            <div style="font-size:11px;color:var(--gr)">অর্ডার: ${r.orderId} • ${date}</div>
          </div>
          <div style="font-size:16px;letter-spacing:2px">${stars}</div>
        </div>
        ${r.text?`<div style="padding:10px;background:var(--lgr);border-radius:8px;font-size:12px;margin-bottom:12px">${r.text}</div>`:''}
        <div style="font-size:11px;color:var(--gr)">👍 সহায়ক: ${r.helpful||0}</div>
      </div>
    `;
  }).join('');
}

function applyReviewFilterCust(){
  renderCustomerReviews();
}

function renderCustomerAnalytics(){
  const customers=loadCustomersWithReviews();
  
  // সেগমেন্টেশন
  const newCust=customers.filter(c=>c.orders.length===1).length;
  const regular=customers.filter(c=>c.orders.length>=2&&c.orders.length<=5).length;
  const vip=customers.filter(c=>c.orders.length>5).length;
  
  document.getElementById('seg-new').textContent=newCust;
  document.getElementById('seg-regular').textContent=regular;
  document.getElementById('seg-vip').textContent=vip;
  
  // রেটিং বিতরণ
  const reviews=window.reviewsCache||[];
  let dist={1:0,2:0,3:0,4:0,5:0};
  reviews.forEach(r=>dist[r.rating]=(dist[r.rating]||0)+1);
  const total=reviews.length||1;
  
  for(let i=1;i<=5;i++){
    const percent=(dist[i]/total)*100;
    document.getElementById('dist-'+i).style.width=percent+'%';
    document.getElementById('dist-'+i+'-cnt').textContent=dist[i];
  }
}

function showCustomerDetail(custId){
  showToast('👤 কাস্টমার বিস্তারিত শীঘ্রই আসছে');
}

function showCustomerOrders(phone){
  showToast('📦 অর্ডার বিস্তারিত শীঘ্রই আসছে');
}

function exportCustomerReviews(){
  const reviews=window.reviewsCache||[];
  const csv='অর্ডার আইডি,গ্রাহক নাম,রেটিং,মন্তব্য,তারিখ\n'+reviews.map(r=>`${r.orderId},"${r.userName}",${r.rating},"${(r.text||'').replace(/"/g,'""')}",${new Date(r.createdAt).toLocaleDateString('bn-BD')}`).join('\n');
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download='customer_reviews.csv';
  link.click();
  showToast('⬇️ কাস্টমার রিভিউ CSV ডাউনলোড হয়েছে');
}

// Keyboard shortcut
document.addEventListener('keydown',e=>{if(e.key==='Escape'){document.querySelectorAll('.modal-ov.open').forEach(m=>m.classList.remove('open'))}});
