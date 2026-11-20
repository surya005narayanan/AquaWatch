const CACHE_NAME = 'aquawatch-shell-v1';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/logo.svg',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
];

// Install Event - Precache app shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[AquaWatch SW] Precaching application shell');
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('[AquaWatch SW] Precache warning:', err);
      });
    })
  );
  self.skipWaiting();
});

// Activate Event - Clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log('[AquaWatch SW] Removing legacy cache:', key);
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch Event - Cache-First for static shell, Network-First for API
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // NEVER cache mutating requests (POST, PATCH, PUT, DELETE)
  if (event.request.method !== 'GET') {
    return;
  }

  // Never cache sensitive authenticated API endpoints indiscriminately
  if (url.pathname.startsWith('/api/')) {
    // Network-only or network with clean failure so client handles offline gracefully
    event.respondWith(
      fetch(event.request).catch(() => {
        return new Response(
          JSON.stringify({
            offline: true,
            error: 'Backend currently unreachable. Operating in offline mode.',
          }),
          {
            headers: { 'Content-Type': 'application/json' },
            status: 503,
          }
        );
      })
    );
    return;
  }

  // Static assets & App Shell: Cache-First with Network Fallback
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        // Fetch in background to update cache for next time (stale-while-revalidate)
        fetch(event.request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(event.request, networkResponse);
              });
            }
          })
          .catch(() => {});
        return cachedResponse;
      }

      return fetch(event.request)
        .then((networkResponse) => {
          // If valid response, clone into cache
          if (
            networkResponse &&
            networkResponse.status === 200 &&
            (event.request.url.startsWith(self.location.origin) ||
              event.request.url.includes('tile.openstreetmap.org'))
          ) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
          return networkResponse;
        })
        .catch(() => {
          // Fallback to index.html for navigation requests (SPA support offline)
          if (event.request.mode === 'navigate') {
            return caches.match('/index.html');
          }
        });
    })
  );
});

// Optional Background Sync (Chrome/Android where supported)
self.addEventListener('sync', (event) => {
  if (event.tag === 'aquawatch-sync-reports') {
    console.log('[AquaWatch SW] Background sync event triggered');
    event.waitUntil(
      self.clients.matchAll().then((clients) => {
        clients.forEach((client) => {
          client.postMessage({ type: 'TRIGGER_BACKGROUND_SYNC' });
        });
      })
    );
  }
});
