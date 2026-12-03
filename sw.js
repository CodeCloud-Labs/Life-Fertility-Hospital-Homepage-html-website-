/* Service worker: fast repeat visits and a friendly offline page. Bump VERSION when you change files. */
const VERSION = 'lh-v1';
const CORE = ['offline.html', 'index.html', 'css/fonts.css', 'css/tokens.css', 'css/style.css', 'css/pages.css', 'css/sections.css', 'css/enhance.css', 'css/fontawesome.min.css', 'css/bootstrap-grid.min.css',
  'fonts/manrope-latin-400-normal.woff2', 'fonts/manrope-latin-600-normal.woff2', 'fonts/manrope-latin-700-normal.woff2', 'fonts/dm-serif-display-latin-400-normal.woff2', 'fonts/fa-solid-900.woff2', 'images/logo.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;            // external photos and APIs always go to the network
  if (r.mode === 'navigate') {                         // pages: network first, then cache, then offline page
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('offline.html'))));
    return;
  }
  e.respondWith(caches.match(r).then(m => {            // assets: cache first, refresh in the background
    const net = fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); } return res; }).catch(() => m);
    return m || net;
  }));
});
