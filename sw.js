/* My Zoo service worker: precaches the app shell so the game opens offline. */
const VERSION = 'myzoo-v2';
const SHELL = [
  './', 'index.html', 'privacy.html', 'manifest.webmanifest',
  'fonts/fredoka.css', 'fonts/fredoka-latin-wght-normal.woff2', 'fonts/fredoka-latin-ext-wght-normal.woff2',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.url.includes('/.well-known/')) return; // always go to the network for Digital Asset Links
  if (req.mode === 'navigate') {
    // network first so updates arrive; fall back to the matching cached page, then the game
    e.respondWith(fetch(req).then(r => {
      const path = new URL(req.url).pathname;
      const dest = (path === '/' || path.endsWith('/index.html')) ? 'index.html'
        : (path.endsWith('privacy.html') ? 'privacy.html' : null);
      if (dest && r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(dest, copy)); }
      return r;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('index.html'))));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return r;
  })));
});
