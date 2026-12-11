// 인터넷이 없어도 열리게. 화면은 늘 새것을 먼저 받고, 못 받을 때만 담아 둔 것을 쓴다
const APP = 'tree-app-d93bfbb682', FONTS = 'tree-fonts';
const SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(APP).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('tree-app-') && k !== APP) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || r.headers.has('range')) return;
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(async (c) => {
      const hit = await c.match(r.url);
      if (hit) return hit;
      const got = await fetch(r);
      if (got.ok || got.type === 'opaque') c.put(r.url, got.clone());
      return got;
    }));
    return;
  }
  if (u.origin !== location.origin) return;
  const home = new URL(self.registration.scope).pathname;
  if (r.mode === 'navigate') {
    if (u.pathname !== home) return;
    e.respondWith((async () => {
      const c = await caches.open(APP);
      try {
        const got = await fetch(r, { signal: AbortSignal.timeout(6000) });
        if (got.ok) { e.waitUntil(c.put('./', got.clone())); return got; }
      } catch { /* 인터넷이 없을 때 */ }
      return (await c.match('./')) || fetch(r);
    })());
    return;
  }
  e.respondWith(caches.open(APP).then(async (c) => (await c.match(r)) || fetch(r)));
});
