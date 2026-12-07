// Service worker: the game opens fast on a repeat visit and works without network after one full load.
// - a file with ?v= in its URL never changes (the version is its content hash or the deploy version): cache first,
//   and the older versions of the same file are dropped, so the cache does not grow with every deploy;
// - the page itself: network first, the cached copy when there is no network.
// Other sites (Telegram, the records server) are not touched.
const CACHE = 'cube-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

const fonts = u => u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || r.headers.has('range')) return;
  const own = u.origin === self.location.origin;
  if (!own && !fonts(u)) return;
  if (own && !u.searchParams.has('v') && r.mode !== 'navigate') return;
  e.respondWith(own && !u.searchParams.has('v') ? networkFirst(r) : cacheFirst(r, u));
});

async function cacheFirst(r, u) {
  const c = await caches.open(CACHE), hit = await c.match(r);
  if (hit) return hit;
  const res = await fetch(r);
  if (res.ok || res.type === 'opaque') {
    await c.put(r, res.clone());
    // drop the older versions of this file
    if (u.searchParams.has('v')) for (const k of await c.keys()) { const o = new URL(k.url); if (o.pathname === u.pathname && o.search !== u.search) await c.delete(k); }
  }
  return res;
}

async function networkFirst(r) {
  const c = await caches.open(CACHE);
  try {
    const res = await fetch(r);
    if (res.ok) await c.put(r.mode === 'navigate' ? './' : r, res.clone());
    return res;
  } catch (err) {
    const hit = await c.match(r.mode === 'navigate' ? './' : r, { ignoreSearch: true });
    if (hit) return hit;
    throw err;
  }
}
