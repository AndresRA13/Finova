const CACHE_NAME = '__FINOVA_CACHE_NAME__'.startsWith('__')
  ? 'finova-pwa-dev-v2'
  : '__FINOVA_CACHE_NAME__';

const EXT_CACHE_NAME = 'finova-ext-assets-v1';

const PRECACHE_ASSETS = /*__FINOVA_PRECACHE_START__*/ [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.ico',
  '/favicon.png',
  '/assets/images/Finova.png',
  '/assets/images/apple-touch-icon.png',
  '/assets/icons/icon-72x72.png',
  '/assets/icons/icon-96x96.png',
  '/assets/icons/icon-128x128.png',
  '/assets/icons/icon-144x144.png',
  '/assets/icons/icon-152x152.png',
  '/assets/icons/icon-192x192.png',
  '/assets/icons/icon-384x384.png',
  '/assets/icons/icon-512x512.png',
] /*__FINOVA_PRECACHE_END__*/;

const HASHED_BUNDLE_RE = /^\/assets\/.*-[A-Za-z0-9_-]{6,}\.(js|css)$/;

function isCdnFontOrIcon(url) {
  return (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com' ||
    url.hostname === 'cdnjs.cloudflare.com'
  );
}

self.addEventListener('install', (event) => {
  if (!self.registration.active) {
    self.skipWaiting();
  }

  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.allSettled(
        PRECACHE_ASSETS.map(async (asset) => {
          try {
            const req = new Request(asset, { cache: 'reload' });
            const res = await fetch(req);
            if (res.ok) {
              await cache.put(asset, res);
            }
          } catch {
            // Ignore individual precache failure (e.g. offline initial boot)
          }
        })
      );
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames.map((name) => {
            if (name !== CACHE_NAME && name !== EXT_CACHE_NAME) {
              return caches.delete(name);
            }
            return null;
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (!url.protocol.startsWith('http')) return;

  // Bypass Vite dev server HMR and raw source modules
  if (
    url.origin === self.location.origin &&
    (url.pathname.startsWith('/@') ||
      url.pathname.startsWith('/src/') ||
      url.pathname.startsWith('/node_modules/'))
  ) {
    return;
  }

  // Cache static UI fonts & FontAwesome offline via Stale-While-Revalidate
  if (isCdnFontOrIcon(url)) {
    event.respondWith(
      caches.open(EXT_CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(event.request);
        const fetchPromise = fetch(event.request)
          .then((res) => {
            if (res && (res.ok || res.type === 'opaque')) {
              cache.put(event.request, res.clone());
            }
            return res;
          })
          .catch(() => cached);

        return cached || fetchPromise;
      })
    );
    return;
  }

  // Bypass Firebase / external API traffic
  if (url.origin !== self.location.origin) {
    return;
  }

  // SPA Navigations: Network-first with cached /index.html offline fallback
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', clone));
          }
          return res;
        })
        .catch(async () => {
          const cachedIndex = await caches.match('/index.html');
          if (cachedIndex) return cachedIndex;
          const cachedRoot = await caches.match('/');
          if (cachedRoot) return cachedRoot;
          return new Response('Sin conexión a Internet. Abre Finova nuevamente cuando recuperes señal.', {
            status: 503,
            statusText: 'Service Unavailable',
            headers: new Headers({ 'Content-Type': 'text/plain; charset=utf-8' }),
          });
        })
    );
    return;
  }

  // Immutable hashed Vite JS/CSS bundles: Cache-first for instant PWA launch
  if (HASHED_BUNDLE_RE.test(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(event.request);
        if (cached) return cached;
        const networkRes = await fetch(event.request);
        if (networkRes && networkRes.ok) {
          cache.put(event.request, networkRes.clone());
        }
        return networkRes;
      })
    );
    return;
  }

  // Other same-origin static files (icons, manifest, favicon): Stale-While-Revalidate
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(event.request);
      const networkPromise = fetch(event.request)
        .then((res) => {
          if (res && res.ok) {
            cache.put(event.request, res.clone());
          }
          return res;
        })
        .catch(() => cached);

      return cached || networkPromise;
    })
  );
});
