// 인터넷이 없어도 앱이 열리게 화면 파일을 휴대폰에 둔다. 기록은 여기서 다루지 않는다.
const BOX = 'bbd-1', FONT = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
const FIRST = ['./', './manifest.webmanifest', './icons/icon-192.png', ...['b', 'd', 'g'].flatMap((c) => ['head', 'base', 'win', 'lose', 'drink', 'even', 'head-win', 'head-lose'].map((m) => `./art/${c}-${m}.svg`))];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(BOX).then((c) => c.addAll(FIRST))); });
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('bbd-') && k !== BOX) await caches.delete(k);
  await self.clients.claim();
})()));
const keep = async (req, res) => { if (res.ok || res.type === 'opaque') (await caches.open(BOX)).put(req, res.clone()); return res; };
self.addEventListener('fetch', (e) => {
  const { request: q } = e, u = new URL(q.url), own = u.origin === location.origin;
  if (q.method !== 'GET' || (!own && !FONT.test(q.url)) || u.pathname.endsWith('/version.json')) return;
  if (q.mode === 'navigate') return e.respondWith(fetch(q.url, { cache: 'no-cache' }).then((r) => keep('./', r)).catch(async () => (await caches.match('./')) || Response.error()));
  // 버전이 붙은 파일과 글꼴은 바뀌지 않으므로 휴대폰에 있는 것을 먼저 쓴다.
  if (u.searchParams.has('v') || !own) return e.respondWith(caches.match(q).then((r) => r || fetch(q).then(async (n) => {
    if (own) { const c = await caches.open(BOX); for (const k of await c.keys()) { const o = new URL(k.url); if (o.pathname === u.pathname && o.search !== u.search) await c.delete(k); } }
    return keep(q, n);
  })));
  e.respondWith(fetch(q).then((r) => keep(q, r)).catch(async () => (await caches.match(q)) || Response.error()));
});
