const CACHE_NAME = 'ironlog-v3';

// Everything the app needs to work offline
const ASSETS = [
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-180.png'
];

// Install: cache all local assets, try to cache the font too
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      // Cache local files (must succeed)
      return cache.addAll(ASSETS).then(() => {
        // Try to cache Google Fonts (nice to have, not required)
        const fontUrl = 'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap';
        return fetch(fontUrl).then(r => cache.put(fontUrl, r)).catch(() => {});
      });
    }).then(() => self.skipWaiting())
  );
});

// Activate: delete old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// Fetch: serve from cache first, fall back to network, cache new responses
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  // Never cache GitHub (backup + partner data must always be live) or non-GET requests
  if (event.request.method !== 'GET' || /(^|\.)github(usercontent)?\.com$/.test(url.hostname)) return;
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        if (!response || response.status !== 200 || response.type === 'opaque') {
          return response;
        }
        const clone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        return response;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
