// dholai-customer service worker
// Handles incoming Web Push notifications and notification clicks.
// Scope: project root → controls /dholai-customer.html

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Incoming push from server
self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (e) {
    payload = { title: 'ধোলাই', body: event.data ? event.data.text() : '' };
  }
  const title = payload.title || 'ধোলাই লন্ড্রি';
  const options = {
    body: payload.body || '',
    icon: '/logo.png',
    badge: '/logo.png',
    tag:   payload.tag || 'dholai',
    renotify: true,
    data:  payload.data || {},
    vibrate: [120, 60, 120]
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

// Click → focus existing tab or open customer page
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  // Build target URL with hint for the page (so it can scroll/open the right thing)
  const params = new URLSearchParams();
  if (data.type)    params.set('open', data.type);
  if (data.orderId) params.set('orderId', data.orderId);
  if (data.complaintId) params.set('complaintId', data.complaintId);
  const targetUrl = '/dholai-customer.html' + (params.toString() ? '?' + params.toString() : '');

  event.waitUntil((async () => {
    const allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of allClients) {
      if (c.url.includes('dholai-customer.html')) {
        try { c.postMessage({ type: 'notification-click', data }); } catch {}
        return c.focus();
      }
    }
    return self.clients.openWindow(targetUrl);
  })());
});
