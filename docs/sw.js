/* Keeps the app itself on the phone, so it opens without a signal. Data never passes through here. */
const NAME = 'app-a7529b52', SHELL = ['./', 'app.js?v=VERSION', 'icon-192.png', 'manifest.webmanifest'].map(x => x.replace('VERSION', NAME.slice(4)));
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('app-') && x !== NAME).map(x => caches.delete(x)))).then(() => self.clients.claim())));
const keep = async (name, q, r) => { if (r.ok || r.type === 'opaque') (await caches.open(name)).put(q, r.clone()); return r; };
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(caches.match(q).then(c => c || fetch(q).then(r => keep('fonts', q, r))));
  if (u.origin !== location.origin) return;
  if (q.mode === 'navigate') return e.respondWith((async () => { const net = fetch(q).then(r => keep(NAME, './', r)); net.catch(() => {}); const c = await caches.match('./'); if (!c) return net; return Promise.race([net.catch(() => c), new Promise(r => setTimeout(() => r(c), 2500))]); })());
  e.respondWith(caches.match(q).then(c => c || fetch(q).then(r => keep(NAME, q, r))));
});
