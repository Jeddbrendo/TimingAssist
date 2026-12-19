// Network-first service worker: always tries for the newest version, falls back to the last copy when offline.
const CACHE = 'timing-assistant-v1';
const PRECACHE = ['./manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
  );
});
const keyFor = request => {
  if (request.mode !== 'navigate') return request;
  const url = new URL(request.url); url.search = '';   // ignore ?v=... update parameters
  return url.toString();
};
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith('http')) return;
  event.respondWith(
    fetch(request, { cache: 'no-cache' }).then(response => {
      if (response && (response.ok || response.type === 'opaque')) {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(keyFor(request), copy)).catch(() => {});
      }
      return response;
    }).catch(() =>
      caches.match(keyFor(request), { ignoreSearch: true }).then(cached =>
        cached || (request.mode === 'navigate' ? caches.match('./') : null) || Response.error())
    )
  );
});
