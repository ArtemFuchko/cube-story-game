// Service worker: the game opens fast on a repeat visit and works without network after one full load.
// - a file with ?v= in its URL never changes (the version is its content hash or the deploy version): cache first,
//   and the older versions of the same file are dropped, so the cache does not grow with every deploy;
// - the page itself: network first, the cached copy when there is no network;
// - fonts (no version in the URL, and their stylesheet comes back opaque, so an error cannot be told from a good copy):
//   the cached copy at once, a fresh one fetched behind it for the next visit.
// Other sites (Telegram, the records server) are not touched.
const CACHE = 'cube-v2';   // v2: skins come packed, one file each (deploy/build-site.mjs): the old sheets leave the cache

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
  if (!own) e.respondWith(staleWhileRevalidate(r, e));
  else e.respondWith(u.searchParams.has('v') ? cacheFirst(r, u, e) : networkFirst(r));
});

async function cacheFirst(r, u, e) {
  const c = await caches.open(CACHE), hit = await c.match(r);
  if (hit) return hit;
  const res = await fetch(r);
  if (res.ok) {
    await c.put(r, res.clone());
    fresh.set(u.pathname, u.search);
    e.waitUntil(pruneSoon());
  }
  return res;
}

// pathname -> the version fetched since the last prune; older versions of those files are dropped in one pass,
// not on every download (the first load fetches a thousand files)
const fresh = new Map();
let pruning = null;
function pruneSoon() {
  return pruning || (pruning = (async () => {
    await new Promise(ok => setTimeout(ok, 3000));
    const c = await caches.open(CACHE), now = new Map(fresh);
    fresh.clear(); pruning = null;
    for (const k of await c.keys()) { const o = new URL(k.url); if (now.has(o.pathname) && now.get(o.pathname) !== o.search) await c.delete(k); }
  })());
}

async function staleWhileRevalidate(r, e) {
  const c = await caches.open(CACHE), hit = await c.match(r);
  const update = fetch(r).then(async res => { if (res.ok || res.type === 'opaque') await c.put(r, res.clone()); return res; });
  if (!hit) return update;
  e.waitUntil(update.catch(() => {}));
  return hit;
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
