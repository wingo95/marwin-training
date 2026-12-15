// Hors ligne : réseau d'abord (mises à jour immédiates), cache en secours si pas de réseau ou réseau trop lent.
const cacheName = 'marwin-v19';
const assets = ["./", "./index.html", "./core.js", "./audio.js", "./muscles.js", "./timer.js", "./sync.js", "./templates.js", "./seance.js", "./adjust.js", "./catalog.js", "./lieu.js", "./builder.js", "./live.js", "./programme.js", "./repas.js", "./suivi.js", "./fold.js", "./manifest.webmanifest", "./icon.png", "./voix.json"];
self.addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(cacheName); await c.addAll(assets.map(a => new Request(a, { cache: 'reload' }))); await self.skipWaiting(); })()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== cacheName) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  let asset = assets.find(p => new URL(p, self.registration.scope).pathname === url.pathname);
  if (!asset && e.request.mode === 'navigate') asset = './';
  if (!asset) return;
  e.respondWith((async () => {
    const c = await caches.open(cacheName);
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(asset, r.clone()); return r; });
    const slow = new Promise(res => setTimeout(res, asset === './voix.json' ? 800 : 3500));
    try {
      const r = await Promise.race([net, slow]);
      if (r) return r;
    } catch (err) {}
    const hit = await c.match(asset);
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  })());
});
