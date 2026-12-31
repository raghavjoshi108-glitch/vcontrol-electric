const CACHE_NAME = 'vcontrol-electric-v3.2';
const CORE = ['/', '/index.html', '/manifest.webmanifest', '/privacy.html', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/logo-header.png', '/js/order-pdf.js', '/js/month-close.js', '/js/voice-commands.js', '/js/json-sync-pipeline.js', '/js/india-places.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  if (e.request.url.includes('supabase.co')) return;
  const isDoc = e.request.mode === 'navigate' || e.request.url.endsWith('/') || e.request.url.endsWith('.html');
  if (isDoc) {
    e.respondWith(
      fetch(e.request, { cache: 'no-store' }).then((res) => {
        if (res && res.status === 200) {
          const cp = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, cp));
        }
        return res;
      }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('/index.html')))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then((cached) => {
      const net = fetch(e.request).then((res) => {
        if (res && res.status === 200) {
          const cp = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, cp));
        }
        return res;
      }).catch(() => cached);
      return cached || net;
    })
  );
});
