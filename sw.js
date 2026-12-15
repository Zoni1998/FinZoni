const CACHE_NAME = 'finzoni-cache-v53';
const urlsToCache = [
  './',
  './index.html',
  './style.css?v=361',
  './assets/finzoni.svg',
  './assets/finzoni-180.png',
  './assets/finzoni-192.png',
  './assets/finzoni-512.png',
  './finzoni-app.css?v=21',
  './finzoni-nav-gesture.js?v=1',
  './app.js?v=390',
  './finzoni-home.js?v=1',
  './finzoni-statement.js?v=3',
  './zoni-context.js?v=354',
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
  // Ignora chamadas à API, Supabase ou outros serviços externos
  if (event.request.method !== 'GET' || new URL(event.request.url).pathname.startsWith('/api/') || !event.request.url.startsWith(self.location.origin)) {
    return;
  }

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
        cacheNames.filter(cacheName => cacheName !== CACHE_NAME).map(cacheName => {
          return caches.delete(cacheName);
        })
      );
    }).then(() => self.clients.claim()) // Immediately take control of clients
  );
});

