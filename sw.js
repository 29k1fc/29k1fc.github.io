// Service worker 29K1FC: luôn lấy bản mới qua mạng (để app trên màn hình chính không bị kẹt bản cũ),
// mất mạng thì dùng bản đã lưu. Không đụng tới Apps Script (POST) và Google Sheet (khác tên miền).
const VERSION = '29k1-v1';

self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Thông báo đẩy (Apps Script gửi, xem nhacThongBao trong Code.gs): hiện cả khi không mở app.
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(m.title || '29K1FC', {
    body: m.body || 'Có thông báo mới, mở app để xem.', tag: m.tag || '29k1', icon: 'img/icons/icon-192.png', data: { url: /^#[a-z-]+$/.test(m.url) ? m.url : '' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = e.notification.data?.url || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async l => {
    if (!l.length) return self.clients.openWindow('./' + url);
    l[0].postMessage({ go: url }); return l[0].focus();
  }));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req).then(r => r || caches.match('./'))));
});
