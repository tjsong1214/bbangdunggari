// 인터넷이 없어도 앱이 열리게 화면 파일을 휴대폰에 둔다. 기록은 여기서 다루지 않는다.
const BOX = 'bbd-1', FONT = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
const FIRST = ['./', './manifest.webmanifest', './icons/icon-192.png', ...['b', 'd', 'g'].flatMap((c) => ['head', 'base', 'win', 'lose', 'drink', 'even', 'head-win', 'head-lose', 'cheer'].map((m) => `./art/${c}-${m}.svg`))];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(BOX).then((c) => c.addAll(FIRST))); });
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('bbd-') && k !== BOX) await caches.delete(k);
  await self.clients.claim();
})()));
// 결투 알림. 아이폰에서는 앱 아이콘과 함께 보인다.
self.addEventListener('push', (e) => {
  let m = {}; try { m = e.data.json(); } catch { /* 내용이 없는 알림 */ }
  e.waitUntil(self.registration.showNotification(m.title || '빵둥가리 당구장', { body: m.body || '새 소식이 있어요', tag: m.duel || 'bbd', icon: './icons/icon-192.png', data: { duel: m.duel } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const { duel } = e.notification.data || {};
  e.waitUntil((async () => {
    const [w] = await self.clients.matchAll({ type: 'window' });
    if (!w) return self.clients.openWindow(duel ? `./#d=${duel}` : './');
    await w.focus(); if (duel) w.postMessage({ duel });
  })());
});
const keep = async (req, res) => { if (res.ok || res.type === 'opaque') (await caches.open(BOX)).put(req, res.clone()); return res; };
self.addEventListener('fetch', (e) => {
  const { request: q } = e, u = new URL(q.url), own = u.origin === location.origin;
  if (q.method !== 'GET' || (!own && !FONT.test(q.url)) || u.pathname.endsWith('/version.json')) return;
  if (q.mode === 'navigate' && !/\/(index\.html)?$/.test(u.pathname)) return; // 소개 페이지는 앱 화면 자리에 저장하지 않는다
  if (q.mode === 'navigate') return e.respondWith(fetch(q.url, { cache: 'no-cache' }).then((r) => keep('./', r)).catch(async () => (await caches.match('./')) || Response.error()));
  // 버전이 붙은 파일과 글꼴은 바뀌지 않으므로 휴대폰에 있는 것을 먼저 쓴다.
  if (u.searchParams.has('v') || !own) return e.respondWith(caches.match(q).then((r) => r || fetch(q).then(async (n) => {
    if (own) { const c = await caches.open(BOX); for (const k of await c.keys()) { const o = new URL(k.url); if (o.pathname === u.pathname && o.search !== u.search) await c.delete(k); } }
    return keep(q, n);
  }).catch(async () => (await caches.match(q, { ignoreSearch: true })) || Response.error())));
  e.respondWith(fetch(q, { cache: 'no-cache' }).then((r) => keep(q, r)).catch(async () => (await caches.match(q)) || Response.error()));
});
