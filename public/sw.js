const CACHE_NAME = 'arcana-shell-v3';
const BACKGROUNDS_CACHE_NAME = 'arcana-backgrounds-v1';
const APP_SHELL = ['/', '/index.html', '/manifest.webmanifest', '/arcana-icon.svg'];
const BACKGROUND_ASSETS = [
  '/backgrounds/bg-home.jpg',
  '/backgrounds/bg-spreads.jpg',
  '/backgrounds/bg-shop.jpg',
  '/backgrounds/bg-history.jpg',
  '/backgrounds/bg-profile.jpg',
];

async function precacheResilient(cacheName, urls) {
  const cache = await caches.open(cacheName);
  await Promise.allSettled(
    urls.map(async (url) => {
      try {
        const response = await fetch(new Request(url, { cache: 'reload' }));
        if (response && response.ok) {
          await cache.put(url, response.clone());
        }
      } catch {
        // Individual image fetch error must not break Service Worker installation
      }
    })
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches
        .open(CACHE_NAME)
        .then((cache) => cache.addAll(APP_SHELL))
        .catch(() => undefined),
      precacheResilient(BACKGROUNDS_CACHE_NAME, BACKGROUND_ASSETS),
    ])
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  const validCaches = new Set([CACHE_NAME, BACKGROUNDS_CACHE_NAME]);
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter(
            (k) =>
              !validCaches.has(k) &&
              (k.startsWith('arcana-shell-') || k.startsWith('arcana-backgrounds-'))
          )
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (event.request.headers.has('range')) return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith('/backgrounds/')) {
    event.respondWith(
      caches.open(BACKGROUNDS_CACHE_NAME).then(async (cache) => {
        const cached = (await cache.match(event.request)) || (await cache.match(url.pathname));
        if (cached) {
          return cached;
        }
        try {
          const networkResponse = await fetch(event.request);
          if (networkResponse && networkResponse.ok) {
            await cache.put(url.pathname, networkResponse.clone());
          }
          return networkResponse;
        } catch {
          return new Response('', { status: 504, statusText: 'Offline' });
        }
      })
    );
    return;
  }

  if (
    url.pathname.startsWith('/audio/') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/@vite/') ||
    url.pathname.startsWith('/node_modules/')
  ) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
