const CACHE_NAME = 'finzoni-cache-v71';
const urlsToCache = [
  './',
  './index.html',
  './style.css?v=361',
  './assets/finzoni.svg',
  './assets/finzoni-180.png',
  './assets/finzoni-192.png',
  './assets/finzoni-512.png',
  './finzoni-app.css?v=24',
  './finzoni-theme-picker.css?v=1',
  './finzoni-auth.css?v=1',
  './finzoni-premium-themes.css?v=1',
  './finzoni-theme-picker.js?v=2',
  './finzoni-nav-gesture.js?v=2',
  './finzoni-liquid-glass.css?v=2',
  './finzoni-liquid-glass.mjs?v=12',
  './finzoni-glass-live/controls.css?v=10',
  './finzoni-glass-live/controls.js?v=10',
  './assets/vendor/liquid-glass/engine.mjs?v=eb79ea7',
  './finzoni-alerts.js?v=1',
  './finzoni-reply.js?v=1',
  './app.js?v=397',
  './finzoni-home.js?v=2',
  './finzoni-statement.js?v=4',
  './zoni-context.js?v=356',
  './finzoni-plan.js?v=1',
  './finzoni-insights.js?v=1',
  './finzoni-experience.js?v=1',
  './finzoni-profile.js?v=1',
  './finzoni-banking.js?v=1',
  './finzoni-workspace.js?v=2',
  './finzoni-plan.css?v=1',
  './finzoni-insights.css?v=1',
  './finzoni-experience.css?v=1',
  './finzoni-profile.css?v=1',
  './finzoni-banking.css?v=1',
  './finzoni-workspace.css?v=1',
  './manifest.json'
];

self.addEventListener('install', event => {
  self.skipWaiting(); // Force the new service worker to take over immediately
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        return cache.addAll(urlsToCache);
      })
  );
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin ||
      !urlsToCache.includes('.' + url.pathname + url.search)) return;

  event.respondWith(
    // Estratégia Network First, fallback para Cache
    fetch(event.request)
      .then(response => {
        // Se a resposta for válida, salva no cache e retorna
        if (response && response.status === 200 && response.type === 'basic') {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, responseToCache);
          });
        }
        return response;
      })
      .catch(() => {
        // Se a rede falhar (offline), busca no cache
        return caches.match(event.request);
      })
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.filter(cacheName => cacheName.startsWith('finzoni-cache-') && cacheName !== CACHE_NAME).map(cacheName => {
          return caches.delete(cacheName);
        })
      );
    }).then(() => self.clients.claim()) // Immediately take control of clients
  );
});

