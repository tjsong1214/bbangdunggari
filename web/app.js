import { derive, iso, parse } from './calc.js';
import { confetti, move, race } from './motion.js';
import { TAB_IDS, makeViews } from './views.js';
import { splash } from './splash.js';

const API = 'https://tvipnuqykhlqhzkijhfo.supabase.co/functions/v1/bbd';
const app = document.getElementById('app');
const store = { // 남런과 주소가 같아서 이름 앞에 bbd를 붙여 구분한다.
  get(k) { try { return localStorage.getItem('bbd.' + k); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem('bbd.' + k) : localStorage.setItem('bbd.' + k, v); } catch { /* 저장이 막힌 브라우저 */ } },
  json(k) { try { return JSON.parse(this.get(k)); } catch { return null; } },
};
const invited = new URLSearchParams(location.hash.slice(1)).get('i');
if (invited) store.set('invite', invited);
const PUSH = API + '-push', ADMIN = API + '-admin';
const phone = window.BbdApp; // 안드로이드 앱 안에서 열렸을 때만 있다
const androidBrowser = /Android/.test(navigator.userAgent) && !phone;
const s = { token: store.get('token'), invite: invited || store.get('invite'), st: null, d: null, tab: 'home', page: null, cal: null, ask: null, draft: store.json('draft'), edit: null, guide: { id: null, pose: 0 }, stat: 'pool', want: location.hash.match(/^#d=([0-9a-f-]{36})$/)?.[1], latest: 0, updating: '', inApp: !!phone, android: androidBrowser, offline: false, busy: false, msg: '', names: null, who: null, pin: '', done: false };
// 로그인하자마자 앱을 닫으면 화면 쪽 저장이 사라질 수 있다. 그때는 앱이 따로 적어 둔 것으로 되살린다.
if (!s.token && phone?.token) { const kept = phone.token(); if (/^[0-9a-f]{64}$/.test(kept)) { s.token = kept; store.set('token', kept); } }
const tellApp = () => phone?.setToken(s.token || '');
const iosBrowser = /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches;

const SAY = { offline: '인터넷 연결을 확인해 주세요', invite: '초대 링크가 바뀌었어요. 새 링크를 받아주세요', pin: '비밀번호가 달라요. 다시 눌러주세요', wait: '여러 번 틀려서 잠시 막혔어요. 15분 뒤에 다시 해주세요', taken: '이미 다른 휴대폰에 등록된 이름이에요. 관리자에게 말해주세요', pin_not_set: '아직 비밀번호가 준비되지 않았어요', admin: '관리자만 할 수 있어요', owner: '올린 사람만 고치거나 지울 수 있어요', twin: '그날 기록이 이미 있어요', future: '아직 오지 않은 날이에요', past: '내일부터 고를 수 있어요', exists: '그날은 이미 결투 신청이 있어요', photo: '이 사진은 열 수 없어요. 다른 사진을 골라주세요', many: '사진은 한 게임에 9장까지예요', gone: '이미 지워진 기록이에요' };
const say = (e) => SAY[e.message] || '잠시 문제가 생겼어요. 다시 해주세요';
async function api(action, data = {}, url = API) {
  let r;
  try { r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...(s.token ? { 'x-device-token': s.token } : {}) }, body: JSON.stringify({ action, ...data }) }); } catch { throw new Error('offline'); }
  const body = await r.json().catch(() => ({ error: 'server' }));
  if (!r.ok) throw new Error(body.error || 'server');
  return body;
}

s.newEdit = () => ({ base: Object.fromEntries(s.st.members.map((m) => [m.id, m.base])), ...s.st.rules });
/** 이 판을 치기 전의 다마 수. 지난 날짜를 적거나 고칠 때는 그 앞까지만 계산한다. */
s.before = (w) => {
  const old = s.st.games.find((g) => g.id === w.id);
  const games = s.st.games.filter((g) => g.id !== w.id && (g.on < w.on || (g.on === w.on && (!old || old.on !== w.on || g.seq < old.seq))));
  return derive({ ...s.st, games }).now;
};
const view = makeViews(s);
function use(st) { s.st = st; if (s.want) { const id = s.want; s.want = null; if (st.duels.some((d) => d.id === id)) setTimeout(() => window.bbdDuel(id)); } s.d = derive(st); store.set('state', JSON.stringify(st)); }
function render() {
  const old = app.querySelector('[data-keep]'), key = old?.dataset.keep, y = old?.scrollTop ?? 0, at = document.activeElement?.dataset?.in;
  app.innerHTML = !s.token || s.done ? view.login(iosBrowser, androidBrowser) : s.st ? view.main() : view.wait();
  const now = app.querySelector('[data-keep]');
  if (now && key && now.dataset.keep === key) now.scrollTop = y;
  if (at) app.querySelector(`[data-in="${at}"]`)?.focus({ preventScroll: true });
  if (s.fx) { const run = s.fx; s.fx = null; run(); } // 이번에 그린 화면에서 한 번만 움직인다
}
const $ = (q) => app.querySelector(q);
/** 방금 순위가 정해진 사람만 움직인다. */
const seatFx = (before, now, names) => { s.fx = () => now.forEach((id, k) => { if (!before.includes(id)) move($(`[data-seat="${id}"] img`), names[k], k && before.length ? (k - before.length) * 180 : 0); }); };
/** 셋이 차례로 인사한다. 앱을 열었을 때 한 번만 한다. */
const hello = () => { if (s.splash || s.want || s.greeted || !s.st || s.page || s.tab !== 'home' || document.hidden) return; s.greeted = true; s.quiet = performance.now() + 950; app.querySelectorAll('.top .stage img').forEach((el, i) => move(el, 'hello', 80 + i * 110)); };
const setDraft = (w) => { s.draft = w; store.set('draft', w && JSON.stringify(w)); };

// 뒤로 가기 버튼으로 앞 화면에 돌아가게 한다.
function open(name, data = {}) { history.pushState({ n: (history.state?.n ?? 0) + 1 }, ''); s.trail = [...(s.trail ?? []), { page: s.page, cal: s.cal, y: $('[data-keep]')?.scrollTop ?? 0 }]; s.page = { name, ...data }; s.cal = null; s.msg = ''; render(); app.querySelector('[data-keep]')?.scrollTo(0, 0); }
const back = () => { if (s.trail?.length) history.back(); else { s.page = null; render(); } };
/** 저장한 뒤처럼 앞 화면을 곧바로 보여줘야 할 때 쓴다. */
const leave = () => { const p = s.trail?.pop(); s.page = p?.page ?? null; s.cal = p?.cal ?? null; if (p) { s.skip = true; history.back(); } };
function home() { const n = s.trail?.length ?? 0; s.trail = []; s.page = null; s.cal = null; s.tab = 'home'; s.msg = ''; if (n) { s.skip = true; history.go(-n); } render(); }
addEventListener('popstate', () => {
  if (s.skip) { s.skip = false; return; }
  if (s.ask) s.ask = null;
  const p = s.trail?.pop(); if (!p) return;
  s.page = p.page; s.cal = p.cal; s.msg = ''; render(); $('[data-keep]')?.scrollTo(0, p.y); // 보던 자리로 돌아온다
});

/** 친구가 올린 가장 최근 승부는 앱을 열었을 때 1등 발표를 한 번 보여준다. 다른 일을 하는 중이면 다음으로 미룬다. */
function cheer() {
  if (!s.token || !s.st) return;
  const seen = store.json('seen'), last = s.d.games.at(-1), fresh = seen && last && last.by !== s.st.me.id && !seen.includes(last.id);
  if (fresh && (!idle() || s.page || s.cal)) return;
  store.set('seen', JSON.stringify(s.st.games.map((g) => g.id))); // 처음 들어온 휴대폰에서는 지난 기록을 모두 본 것으로 한다
  if (fresh) { s.fx = party; open('result', { id: last.id }); }
}
let turn = 0; // 늦게 도착한 옛 기록이 방금 저장한 기록을 덮지 않게 순서를 센다
async function load() {
  const mine = ++turn;
  try {
    const got = await api('state'), wait = (s.quiet ?? 0) - performance.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait)); // 인사하는 동안에는 화면을 바꾸지 않는다
    if (mine !== turn) return;
    use(got); s.offline = false; s.msg = s.page || s.busy ? s.msg : ''; setTimeout(cheer, 60); }
  catch (e) {
    if (mine !== turn) return;
    if (e.message === 'device') return logout();
    if (s.st) s.offline = e.message === 'offline'; else s.msg = say(e);
  }
  render();
}
function logout() { for (const k of ['token', 'state', 'draft', 'push', 'seen', 'kind']) store.set(k, null); Object.assign(s, { token: null, st: null, d: null, page: null, cal: null, ask: null, draft: null, edit: null, trail: [], tab: 'home', who: null, pin: '', msg: '' }); tellApp(); return loadNames(); }
/** 서버에 적고 새 기록을 받아 화면에 반영한다. 실패하면 쓰던 내용을 그대로 둔다. */
async function write(action, data, then, fail) {
  if (s.busy) return;
  s.busy = true; s.msg = ''; turn++; render();
  try { const r = await api(action, data); turn++; use(r.state); s.offline = false; s.busy = false; s.ask = null; then?.(r); }
  catch (e) { s.busy = false; s.ask = null; if (e.message === 'device') return logout(); if (fail?.(e)) return; s.msg = say(e); }
  render();
}
async function loadNames() {
  if (!s.invite || iosBrowser || androidBrowser) return render();
  s.msg = ''; render();
  try { s.names = (await api('names', { invite: s.invite })).members; } catch (e) { if (e.message === 'invite') { store.set('invite', null); s.invite = null; } s.msg = say(e); }
  render();
}
/** 번호를 누를 때는 화면을 새로 그리지 않고 점과 안내만 바꾼다. 그래야 보던 자리가 움직이지 않는다. */
function dots() {
  app.querySelectorAll('.dots i').forEach((el, i) => el.classList.toggle('on', i < s.pin.length));
  app.querySelector('.dots').setAttribute('aria-label', `여섯 자리 중 ${s.pin.length}자리 입력함`);
  app.querySelector('.msg').textContent = s.msg; app.querySelectorAll('[data-key]').forEach((el) => { el.disabled = s.busy; });
}
async function login() {
  s.busy = true; s.msg = '확인하고 있어요'; dots();
  try { const { token } = await api('login', { invite: s.invite, member_id: s.who.id, pin: s.pin }); s.token = token; store.set('token', token); tellApp(); s.done = true; s.msg = ''; load(); tellKind(); } catch (e) { s.msg = say(e); }
  s.pin = ''; s.busy = false; if (s.done || !app.querySelector('.dots')) render(); else dots();
}

// 아이폰 알림: 홈 화면에 추가한 앱에서만, 버튼을 눌렀을 때 켤 수 있다.
const canPush = !phone && 'PushManager' in window && 'Notification' in window && !!navigator.serviceWorker && !androidBrowser && !iosBrowser;
const pushState = () => { s.push = !canPush ? '' : Notification.permission === 'denied' ? 'no' : Notification.permission === 'granted' && store.get('push') ? 'on' : 'off'; };
async function pushOn(ask) {
  if (ask && await Notification.requestPermission() !== 'granted') throw new Error('push');
  const reg = await navigator.serviceWorker.ready; let sub = await reg.pushManager.getSubscription();
  if (!sub) { const { key } = await api('key', {}, PUSH); sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)) }); }
  const mark = `${s.token.slice(0, 8)} ${sub.endpoint}`;
  if (store.get('push') !== mark) { await api('on', { sub: sub.toJSON() }, PUSH); store.set('push', mark); }
}
/** 알림을 켜 둔 휴대폰의 주소가 바뀌었으면 다시 등록한다. */
const pushKeep = () => { if (canPush && s.token && Notification.permission === 'granted' && store.get('push')) pushOn(false).then(pushState).catch(() => {}); };
const tellPush = (action, id) => api(action, { id }, PUSH).catch(() => {}); // 못 보내도 결투는 저장되어 있다

const blank = (on) => ({ id: null, on, venue: '', bar: '', rank: [], beers: [] });
/** 두 명을 고르면 남은 한 명은 저절로 정해진다. */
const seat = (r, id) => { if (r.includes(id)) return r; const a = [...r, id]; return a.length === 2 ? [...a, s.st.members.find((m) => !a.includes(m.id)).id] : a; };
const nextSat = () => { const t = parse(s.st.today), w = new Date(t).getUTCDay(); return iso(t + ((6 - w) || 7) * 864e5); };
const LIMIT = { win: [0, 5], beer: [0, 5], lo: [1, 30], hi: [31, 99] };
const ask = (title, text, yes, run, more) => { s.ask = { title, text, yes, run, ...more }; render(); };
const game = () => s.d.games.find((g) => g.id === s.page.id);

/** 1등 발표 */
const party = () => { move($('.stage img'), 'land'); confetti($('.top')); app.querySelectorAll('.count b').forEach((el, i) => move(el, 'tick', 1300 + i * 160)); };

/** 관리자 화면의 내용은 열 때마다 새로 받고 휴대폰에 남기지 않는다. */
async function seeAdmin() {
  try { s.adm = await api('see', {}, ADMIN); s.fx = () => race(app.querySelectorAll('.race')); } catch (e) { s.msg = say(e); }
  if (s.page?.name === 'admins') render(); else s.fx = null;
}
/** 이 휴대폰의 앱 버전을 관리자에게 알린다. 바뀌었을 때만 보낸다. */
async function tellKind() {
  const kind = phone ? 'app' : /iPhone|iPad|iPod/.test(navigator.userAgent) ? 'ios' : 'web', version = phone?.version?.() || null, mark = `${s.token.slice(0, 8)} ${kind} ${version}`;
  if (store.get('kind') === mark) return;
  try { await api('mine', { kind, version }, ADMIN); store.set('kind', mark); } catch { /* 다음에 열 때 다시 보낸다 */ }
}

const DO = {
  back, done: home, retry: load, names: loadNames, start() { s.done = false; s.fx = hello; render(); }, rename() { s.who = null; s.pin = ''; s.msg = ''; render(); },
  join() { const c = app.querySelector('#invite').value.trim().match(/#i=([\w-]{8,64})$/); if (!c) { app.querySelector('.msg').textContent = '받은 링크 전체를 붙여 넣어주세요'; return; } s.invite = c[1]; store.set('invite', s.invite); loadNames(); },
  async copy() { try { await navigator.clipboard.writeText(`${location.origin}${location.pathname}#i=${s.invite}`); s.copied = true; s.msg = ''; } catch { s.msg = '복사하지 못했어요. 받은 링크를 길게 눌러 복사해 주세요'; } render(); },
  cal() { const t = s.st.today; s.cal = { k: +t.slice(0, 4) * 12 + +t.slice(5, 7) - 1, day: t }; render(); }, shut() { s.cal = null; render(); },
  record() { const on = s.cal?.day ?? s.st.today; if (!s.draft || s.draft.id || (s.cal && s.draft.on !== on && !s.draft.rank.length && !s.draft.beers.length)) setDraft(blank(on)); open('record'); },
  edit() { const { id, on, venue, bar, rank, beers } = game(), go = () => { setDraft({ id, on, venue, bar, rank: [...rank], beers: beers.map((b) => ({ rank: [...b.rank], cans: b.cans })) }); s.ask = null; open('record'); }; if (s.draft && !s.draft.id && (s.draft.rank.length || s.draft.beers.length)) ask('쓰던 기록이 있어요', '고치기 시작하면 아직 저장하지 않은 기록은 사라져요', '그래도 고치기', go); else go(); },
  again() { if (s.page.name === 'beer') s.page.rank = []; else setDraft({ ...s.draft, rank: [] }); render(); },
  beer() { open('beer', { rank: [], cans: 1 }); },
  addbeer() { setDraft({ ...s.draft, beers: [...s.draft.beers, { rank: s.page.rank, cans: s.page.cans }] }); back(); },
  save(again = false) { const w = s.draft; write('game_save', { game: w, again: again === true }, (r) => { setDraft(null); if (w.id) leave(); else { s.page = { name: 'result', id: r.id }; s.fx = party; } }, (e) => e.message === 'twin' && (load(), ask('그날 기록이 이미 있어요', '다른 친구가 먼저 올렸을 수 있어요. 한 게임 더 친 거라면 저장해 주세요', '한 게임 더 저장하기', () => DO.save(true)), true)); },
  remove() { const g = game(); ask('이 기록을 지울까요?', '사진까지 함께 지워지고 되돌릴 수 없어요', '지우기', () => write('game_delete', { id: g.id }, () => { if (s.draft?.id === g.id) setDraft(null); home(); s.tab = 'log'; })); },
  unphoto() { const p = game().photos[Math.min(s.page.i, game().photos.length - 1)]; ask('이 사진을 지울까요?', '되돌릴 수 없어요', '지우기', () => write('photo_delete', { id: p.id }, () => { if (!game().photos.length) leave(); })); },
  duel() { open('duel', { on: s.cal && s.cal.day > s.st.today ? s.cal.day : nextSat(), venue: s.d.games.filter((g) => g.venue).at(-1)?.venue ?? '', say: 0 }); },
  send() { const p = s.page; write('duel_send', { on: p.on, venue: p.venue, say: s.st.guide.says[p.say] }, (r) => { s.page = { name: 'invite', id: r.id }; s.fx = () => move($('.stage img'), 'dare', 150); tellPush('duel', r.id); }); },
  cancel() { const { id } = s.page; ask('결투 신청을 취소할까요?', '다시 신청할 수 있어요', '취소하기', () => write('duel_cancel', { id }, home)); },
  rules() { open('rules'); }, admin() { s.adm = null; open('admins', { by: 'week' }); seeAdmin(); }, admin2() { s.msg = ''; render(); seeAdmin(); }, logout() { ask('로그아웃할까요?', '다시 쓰려면 초대 링크와 비밀번호가 필요해요', '로그아웃', async () => { try { await api('logout'); } catch { s.ask = null; s.msg = '인터넷에 연결된 뒤에 로그아웃해 주세요'; return render(); } logout(); }); },
  keep() { const e = s.edit, base = s.st.members.some((m) => m.base !== e.base[m.id]), go = () => write('settings_save', e, () => { s.edit = null; s.msg = '저장했어요'; }); if (base || e.win !== s.st.rules.win || e.lo !== s.st.rules.lo || e.hi !== s.st.rules.hi) ask('정말 바꿀까요?', '지난 기록의 다마 수가 모두 새 숫자로 다시 계산돼요', '바꾸기', go); else go(); },
  export() { const text = JSON.stringify({ ...s.st, games: s.st.games.map((g) => ({ ...g, photos: g.photos.length })) }, null, 1), name = `빵둥가리-기록-${s.st.today}.json`; if (phone) { s.msg = phone.saveFile(name, text) ? '다운로드 폴더에 저장했어요' : '저장하지 못했어요'; return render(); } const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
  install() { open('install'); },
  async move() { // 이름 하나에 휴대폰 한 대라서, 브라우저의 등록을 풀고 앱으로 넘어간다.
    if (s.token) { try { await api('logout'); } catch (e) { if (e.message !== 'device') { s.msg = say(e); return render(); } } logout(); }
    location.href = `bbd://join?i=${s.invite}`;
  },
  update() { phone.update(); }, async pushon() { if (s.busy) return; s.busy = true; try { await pushOn(true); s.msg = '알림을 켰어요'; } catch (e) { s.msg = e.message === 'push' ? '알림이 허용되지 않았어요. 휴대폰 설정에서 빵둥가리 알림을 켜주세요' : say(e); } s.busy = false; pushState(); render(); },
  async notice() { if (!phone) { s.msg = '보내고 있어요'; render(); try { s.msg = (await api('test', {}, PUSH)).sent ? '보냈어요. 잠시 뒤에 떠요' : '알림이 꺼져 있어요. 아래에서 다시 켜주세요'; if (s.msg.startsWith('알림이')) { store.set('push', null); pushState(); } } catch (e) { s.msg = say(e); } return render(); } const m = s.st.members.find((x) => x.id === s.st.me.id); phone.tryNotice(m.art, m.nick, '결투 신청!', `이렇게 보여요. ${s.st.guide.says[0]}`); },
  yes() { s.ask?.run(); }, no() { if (!s.busy) { s.ask = null; render(); } },
};
app.addEventListener('click', (e) => {
  // 홈과 빵둥갈의 캐릭터를 톡 건드리면 반긴다
  if (e.target.matches('.tabbed .stage img')) return move(e.target, 'joy');
  // 시상대에서는 순위에 어울리게 움직인다. 2등, 꼴등, 1등 순서로 놓여 있다.
  if (e.target.matches('.podium .stage img')) return move(e.target, ['nod', 'slump', 'joy'][[...app.querySelectorAll('.podium .stage img')].indexOf(e.target)]);
  const b = e.target.closest('button, [data-stay], .dim'); if (!b || b.disabled || 'stay' in b.dataset) return;
  const d = b.dataset;
  if (d.do) DO[d.do]();
  else if (d.tab) { s.tab = d.tab; s.cal = null; s.guide = { id: null, pose: 0 }; s.stat = 'pool'; s.year = ''; s.msg = ''; s.edit = null; render(); app.querySelector('[data-keep]')?.scrollTo(0, 0); }
  else if (d.cheer) { const who = +d.cheer; open('result', { who, id: s.d.games.filter((g) => g.rank[0] === who).at(-1)?.id }); party(); }
  else if (d.game) open('day', { id: d.game }); else if (d.duel) { s.fx = () => move($('.stage img'), 'dare', 150); open('invite', { id: d.duel }); } else if (d.photo) open('photo', { id: s.page.id, i: +d.photo });
  else if (d.turn) { s.page.i += +d.turn; render(); }
  else if (d.day) { s.cal.day = d.day; render(); } else if (d.mon) { s.cal.k += +d.mon; render(); }
  else if (d.seat) { const id = +d.seat; const beer = s.page.name === 'beer', old = beer ? s.page.rank : s.draft.rank, now = seat(old, id); if (beer) s.page.rank = now; else setDraft({ ...s.draft, rank: now }); seatFx(old, now, beer ? ['sip', 'sip', 'sip'] : ['joy', 'nod', 'slump']); render(); }
  else if (d.unbeer) { setDraft({ ...s.draft, beers: s.draft.beers.filter((_, i) => i !== +d.unbeer) }); render(); }
  else if (d.step) {
    const [k, n] = d.step.split(':'), move = (v, [lo, hi]) => Math.min(hi, Math.max(lo, v + +n));
    if (k === 'cans') s.page.cans = move(s.page.cans, [1, 9]);
    else { s.edit ??= s.newEdit(); s.msg = ''; if (k.startsWith('base')) s.edit.base[k.slice(4)] = move(s.edit.base[k.slice(4)], [1, 60]); else s.edit[k] = move(s.edit[k], LIMIT[k]); }
    render();
  } else if (d.shift) { s.page.on = iso(parse(s.page.on) + +d.shift * 864e5); render(); }
  else if (d.by) { if (d.by !== s.page.by) { s.page.by = d.by; s.fx = () => race(app.querySelectorAll('.race')); render(); } }
  else if (d.year != null) { if (d.year !== (s.year ?? '')) { s.year = d.year; render(); app.querySelector('[data-keep]')?.scrollTo(0, 0); } }
  else if (d.stat) { if (d.stat !== s.stat) { s.stat = d.stat; s.fx = () => move($('.stage img'), s.stat === 'beer' ? 'sip' : 'nod'); render(); app.querySelector('[data-keep]')?.scrollTo(0, 0); } }
  else if (d.say) { s.page.say = +d.say; render(); }
  else if (d.answer) { const { id } = s.page; write('duel_reply', { id, yes: d.answer === '1' }, () => { if (d.answer === '1') s.fx = () => move($('.stage img'), 'joy'); tellPush('reply', id); }); }
  else if (d.who) { const id = +d.who || null; if (id !== s.guide.id) { s.guide = { id, pose: 0 }; s.fx = () => app.querySelectorAll('.stage img').forEach((el, i) => move(el, 'hello', i * 110)); render(); } } else if (d.pose) { s.guide.pose = +d.pose; s.fx = () => move($('.stage img'), ['nod', 'joy', 'nod', 'slump', 'sip'][s.guide.pose]); render(); }
  else if (d.name) { s.who = s.names.find((n) => n.id === +d.name); s.pin = ''; s.msg = ''; render(); }
  else if (d.key && !s.busy) { s.pin = d.key === '지움' ? s.pin.slice(0, -1) : (s.pin + d.key).slice(0, 6); s.msg = ''; if (s.pin.length === 6) login(); else dots(); }
});
app.addEventListener('input', ({ target: t }) => { const k = t.dataset.in; if (!k || k === 'on') return; if (s.page.name === 'record') setDraft({ ...s.draft, [k]: t.value }); else s.page[k] = t.value; });
app.addEventListener('change', ({ target: t }) => {
  if (t.dataset.in === 'on') { if (t.value && t.value <= s.st.today) setDraft({ ...s.draft, on: t.value }); render(); }
  else if ('file' in t.dataset) photos([...t.files]);
});
/** 사진을 긴 쪽 1600으로 줄여 올린다. 다시 그리면서 찍은 위치 같은 숨은 정보도 사라진다. */
async function photos(files) {
  const { id } = s.page; if (!files.length || s.busy) return;
  s.busy = true;
  try {
    for (const [i, f] of files.entries()) {
      s.msg = `사진을 올리고 있어요 (${i + 1}/${files.length})`; render();
      const img = await createImageBitmap(f).catch(() => { throw new Error('photo'); }), k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      turn++; use((await api('photo_add', { game_id: id, data: c.toDataURL('image/jpeg', .84).split(',')[1] })).state);
    }
    s.msg = '';
  } catch (e) { s.msg = say(e); }
  s.busy = false; render();
}

// 옆으로 밀어 탭 이동
let swipe = null;
app.addEventListener('touchstart', (e) => { const t = e.touches[0]; swipe = e.touches.length === 1 && s.st && !s.page && !s.cal && !s.ask && !s.done && t.clientX > 24 && t.clientX < innerWidth - 24 ? { x: t.clientX, y: t.clientY, at: e.timeStamp } : null; }, { passive: true });
app.addEventListener('touchend', (e) => {
  const f = swipe, t = e.changedTouches[0]; swipe = null; if (!f) return;
  const dx = t.clientX - f.x; if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(t.clientY - f.y) * 2 || e.timeStamp - f.at > 700) return;
  const next = TAB_IDS[TAB_IDS.indexOf(s.tab) - Math.sign(dx)]; if (next) app.querySelector(`[data-tab="${next}"]`).click();
});

const idle = () => s.token && !s.splash && !s.done && !s.busy && !document.hidden && !s.edit && !s.ask && !(s.page && ['record', 'beer', 'duel'].includes(s.page.name));
const refresh = () => { if (idle()) load(); };
document.addEventListener('visibilitychange', refresh); addEventListener('online', refresh); addEventListener('offline', () => { if (s.st) { s.offline = true; if (idle()) render(); } }); setInterval(refresh, 120000);
addEventListener('hashchange', () => { if (!s.token) location.reload(); });
const version = document.querySelector('meta[name=version]').content;
async function checkVersion() {
  if (version === 'dev' || document.hidden || (s.token ? !idle() || s.page : s.pin || s.busy)) return; // 로그인 전에도 새 화면으로 바꾼다
  try { const now = (await (await fetch('./version.json', { cache: 'no-store' })).json()).version; if (now === version || sessionStorage.getItem('bbd.reload') === now) return; sessionStorage.setItem('bbd.reload', now); location.reload(); } catch { /* 다음에 다시 확인한다 */ }
}
document.addEventListener('visibilitychange', checkVersion); setInterval(checkVersion, 60000);

navigator.serviceWorker?.addEventListener('message', (e) => { if (e.data?.duel) window.bbdDuel(e.data.duel); });
pushState();
// 안드로이드 앱이 부르는 것들
window.bbdDuel = (id) => { s.splash?.(); if (!s.token || s.done || (s.page && ['record', 'beer'].includes(s.page.name))) return; if (s.st?.duels.some((d) => d.id === id)) { s.fx = () => move($('.stage img'), 'dare', 150); open('invite', { id }); } else { s.want = id; load(); } };
/** 휴대폰의 뒤로 가기 버튼. 창과 안쪽 화면은 한 단계씩 닫고, 다른 탭이면 홈으로, 홈이면 종료할지 묻는다. 처리했으면 true. */
window.bbdBack = () => {
  if (s.splash) { s.splash(); return true; }
  if (!s.token || s.done || !s.st) { if (s.who && !s.done) { DO.rename(); return true; } return false; }
  if (s.ask) DO.no(); else if (s.cal) DO.shut(); else if (s.page) back();
  else if (s.tab !== 'home') $('[data-tab="home"]').click();
  else { s.fx = () => move($('.bye'), 'hello', 60); ask('앱을 종료할까요?', '다음 승부에서 만나요', '종료', () => phone?.close?.(), { who: s.st.members.find((m) => m.id === s.st.me.id), no: '계속 보기' }); }
  return true;
};
window.bbdLatest = (n) => { s.latest = n; if (idle() && !s.page) render(); };
window.bbdUpdate = (text) => { s.updating = text; if (idle() && !s.page) render(); };
let looked = 0;
const lookUpdate = () => { if (phone && !document.hidden && Date.now() - looked > 1800000) { looked = Date.now(); phone.checkUpdate(); } };
document.addEventListener('visibilitychange', lookUpdate); setInterval(lookUpdate, 600000); lookUpdate();
if (s.want) history.replaceState(null, '', location.pathname);
navigator.serviceWorker?.register('./sw.js').catch(() => {});

const saved = s.token && store.json('state');
if (saved) { saved.today = iso(Date.now() + 9 * 3600000); s.st = saved; s.d = derive(saved); }
render();
tellApp();
/** 앱을 새로 열 때마다 여는 화면을 차례로 하나씩 보여준다. 알림을 눌러 들어왔거나 새 버전으로 다시 읽을 때는 건너뛴다. */
function opening() {
  if (!s.token || !s.st || s.want || performance.getEntriesByType('navigation')[0]?.type === 'reload') return;
  const n = +store.get('splash') || 0;
  s.splash = splash(s.st.guide.splash ?? 'open', n, () => { s.splash = null; hello(); setTimeout(cheer, 1000); checkVersion(); });
  if (s.splash) store.set('splash', (n + 1) % 12); // 세 가지와 네 가지 모두 순서가 끊기지 않는 수
}
opening();
if (s.token) { hello(); load().then(hello); pushKeep(); tellKind(); } else loadNames();
checkVersion();
