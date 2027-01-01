import { RANK, after, beerShift, dow, full, holidays, iso, md, most, parse, signed, ymd } from './calc.js';

const APK = 'https://github.com/tjsong1214/bbangdunggari/releases/latest/download/bbangdunggari.apk';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ico = (d, w = 22, s = 2.2) => `<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${s}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const LEFT = 'M15 5l-7 7 7 7', RIGHT = 'M9 5l7 7-7 7', PLUS = 'M12 6v12M6 12h12', MINUS = 'M6 12h12';
// 그림에도 버전을 붙여, 그림이 바뀌면 휴대폰에 남은 예전 그림 대신 새 그림을 받게 한다.
const V = document.querySelector('meta[name="version"]')?.content;
const art = (m, pose) => `./art/${m.art}-${pose}.svg${V && V !== 'dev' ? `?v=${V}` : ''}`;
const SIZE = { b: 31, d: 36, g: 39 }, LINE = { b: '#DFA04A', d: '#4A626F', g: '#F0735A' };
const face = (m, k = 1, pose = 'head') => `<span class="face"><img class="head" src="${art(m, pose)}" alt="" width="${Math.round(SIZE[m.art] * k)}" height="${Math.round(40 * k)}"></span>`;
const TABS = [['guide', '', 'M12 3.500a8.500 8.500 0 1 0 0 17a8.500 8.500 0 1 0 0-17M9 10v.5M15 10v.5M8.500 14.200q3.500 3 7 0'], ['log', '기록', 'M5 4h14v16H5zM9 9h6M9 13h6'], ['home', '홈'], ['stats', '통계', 'M5 20v-6M12 20V5M19 20v-10'], ['settings', '설정', 'M4 7h10M18 7h2M4 17h2M10 17h10M18 7a2 2 0 1 1-4 0a2 2 0 1 1 4 0M10 17a2 2 0 1 1-4 0a2 2 0 1 1 4 0']];
export const TAB_IDS = TABS.map((t) => t[0]);

export function makeViews(s) {
  const M = (id) => s.st.members.find((m) => m.id === id), nick = (id) => esc(M(id)?.nick), me = () => M(s.st.me.id), admin = () => s.st.me.admin, mine = (x) => admin() || x.by === s.st.me.id; // 올린 사람과 관리자만 고치거나 지운다
  const all = () => s.st.members, others = () => all().filter((m) => m.id !== s.st.me.id);
  const names = (ids) => ids.map(nick).join(', ');
  const brand = () => '<div class="brand j">빵둥가리 <span class="acc">당구장</span></div>';
  const nav = () => `<nav aria-label="메뉴">${TABS.map(([id, t, d]) => `<button data-tab="${id}"${id === 'home' ? ' class="home"' : ''}${s.tab === id ? ' aria-current="page"' : ''}><span>${id === 'home' ? face(me(), 1.05) : ico(d, 24, 2)}</span>${id === 'guide' ? esc(s.st.guide.tab) : t}</button>`).join('')}</nav>`;
  const off = () => (s.offline ? '<p class="off" role="status">인터넷이 없어요. 마지막으로 받은 기록이에요</p>' : '');
  // 위쪽 제목과 캐릭터는 그대로 두고 하얀 부분만 움직인다.
  const tabbed = (top, sheet, cls = '') => `<div class="scroll tabbed fixed${s.tab === 'guide' ? ' cast' : ''}">${top}<main class="sheet ${cls}" data-keep="${s.tab}${s.tab === 'guide' ? s.guide.id ?? '' : ''}">${off()}${sheet}</main></div>${nav()}`;
  const page = (top, sheet) => `<div class="scroll" data-keep="${s.page.name}">${top}<main class="sheet">${sheet}</main></div>`;
  // 글을 적지 않는 안쪽 화면도 탭처럼 위쪽을 고정한다. 적는 화면은 자판이 올라오면 좁아져서 함께 움직인다.
  const still = (top, sheet, cls = '') => `<div class="scroll fixed ${cls}">${top}<main class="sheet" data-keep="${s.page.name}">${sheet}</main></div>`;
  const back = (right = '') => `<div class="bar"><button class="ib" data-do="back" aria-label="돌아가기">${ico(LEFT)}</button>${right}</div>`;
  const ttl = (a, b) => `<div class="ttl"><h1>${a}</h1><p>${b}</p></div>`;
  const fig = (m, pose, x, size, alt = '', y = 0) => `<img src="${art(m, pose)}" alt="${alt}" style="--x:${x};--s:${size};--y:${y}">`;
  const stage = (h, figs, arcTop) => `<div class="arc" style="top:calc(var(--u) * ${arcTop})"></div><div class="stage" style="--h:${h}">${figs}</div>`;
  // 올해가 아닌 날에는 연도를 붙인다.
  const when = (on) => (on.slice(0, 4) === s.st.today.slice(0, 4) ? '' : `${on.slice(0, 4)}년 `) + full(on);
  const kv = (a, b) => `<div class="kv"><span>${a}</span><span>${b}</span></div>`;
  const bc = (id, n) => `<span class="bc${n < 0 ? ' minus' : ''}">${face(M(id))}${signed(n)}</span>`;
  const step = (key, label) => `<span class="step"><button class="ib" data-step="${key}:-1" aria-label="줄이기">${ico(MINUS, 20)}</button><b class="j">${label}</b><button class="ib" data-step="${key}:1" aria-label="늘리기">${ico(PLUS, 20)}</button></span>`;
  const link = (a, b, act) => `<button class="row" data-do="${act}"><span>${a}</span><span class="soft">${b}${ico(RIGHT, 18)}</span></button>`;
  const HOME = { b: 148, d: 148, g: 174 }, POSX = [74, 187, 302];

  // 앱 새 버전 안내와, 브라우저로 쓰는 안드로이드의 설치 안내
  const upd = (act, h, p, b) => `<button class="upd" data-do="${act}"><span><span class="j">${h}</span><small role="status">${esc(p)}</small></span><b class="j">${b}</b></button>`;
  const news = () => (s.android ? upd('install', '앱으로 쓰기', '설치하면 결투 알림을 받을 수 있어요', '설치') : s.push === 'off' ? upd('pushon', '결투 알림 켜기', s.msg || '신청이 오면 바로 알려줘요', '켜기') : s.inApp && s.latest > window.BbdApp.version() ? upd('update', '새 앱이 나왔어요', s.updating || '누르면 바로 업데이트할 수 있어요', '업데이트') : '');
  const steps = () => `<ol class="steps"><li><b>1. 설치 파일 받기</b><span>받은 파일을 누르고, 처음이면 이 출처 허용을 켠 뒤 설치해 주세요. ‘알 수 없는 앱’이라는 안내는 스토어를 거치지 않아서 나와요</span></li></ol><a class="btn" style="margin-top:10px" href="${APK}">설치 파일 받기</a><ol class="steps" style="margin-top:22px"><li><b>2. 설치가 끝나면 앱에서 시작하기</b><span>이름과 비밀번호를 한 번만 넣으면 돼요</span></li></ol><p class="msg" role="alert">${esc(s.msg)}</p><button class="btn sky" data-do="move">앱에서 시작하기</button>`;
  const install = () => still(`<header class="top">${back()}<div style="padding-bottom:20px">${ttl('앱으로 쓰기', '두 단계면 돼요')}</div></header>`, steps());
  // 홈
  const coming = () => s.st.duels.filter((d) => d.on >= s.st.today).sort((a, b) => (a.on < b.on ? -1 : 1))[0];
  const reply = (d, id) => (id === d.from ? '신청함' : d.replies[id] === true ? '좋아요' : d.replies[id] === false ? '어려워요' : '답을 기다려요');
  function home() {
    const g = s.d.games.at(-1), d = coming();
    const cell = (id, k) => {
      const m = M(id), a = g.start[id], b = g.next[id], W = { b: [126, 126, 118], d: [122, 122, 118], g: [122, 128, 128] }[m.art][k];
      return `<div><div class="pic"><img class="${['hop', '', 'sag'][k]}" src="${art(m, ['win', 'even', 'lose'][k])}" alt="" style="--s:${W}"></div><div class="who j"><span class="${k ? 'soft' : 'acc'}">${RANK[k]}</span> ${esc(m.nick)}</div><div class="mv j">${a === b ? `<b>${a}<small>개</small></b><span class="soft" style="font-size:14px">그대로</span>` : `<i>${a}</i>${`<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${b > a ? '#B33C5E' : '#5D6E88'}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="${b > a ? 'M5 17L18 7M10 6.500h8.500V15' : 'M5 7l13 10M10 17.500h8.500V9'}"/></svg>`}<b class="${b > a ? 'acc' : ''}">${b}<small>개</small></b>`}</div><small class="role">${['공짜', '게임비', '2차'][k]}</small></div>`;
    };
    return tabbed(`<header class="top">${brand()}<div class="now">${ttl('현재 다마 수', g ? `최종 승부 : ${ymd(g.on)}` : '아직 승부 없음')}</div>${stage(162, all().map((m, i) => fig(m, 'base', POSX[i], HOME[m.art], esc(m.nick), 2)).join(''), 190)}</header>`,
      `${news()}<div class="three board">${all().map((m) => { const c = s.d.now[m.id] - m.base; return `<div class="count"><span>${esc(m.nick)}</span><div class="j">${s.d.now[m.id]}<small>개</small></div><p class="${c > 0 ? 'up' : c < 0 ? 'down' : ''}" aria-label="처음 ${m.base}개보다 ${c ? signed(c) : '변화 없음'}">${c ? signed(c) : '–'}</p></div>`; }).join('')}</div>
<div class="pair"><button class="btn" data-do="record">${s.draft ? '이어서 기록하기' : '승부 기록하기'}</button><button class="btn sky" data-do="duel">결투 신청하기</button></div>
${d ? `<button class="date" data-duel="${d.id}">${face(M(d.from), 1.05)}<span><span class="j">${full(d.on)} 결투</span><small>${others().concat(me()).filter((m) => m.id !== d.from).map((m) => `${esc(m.nick)} ${reply(d, m.id)}`).join(', ')}</small></span>${ico(RIGHT, 18)}</button>` : ''}
${g ? `<button class="last" data-game="${g.id}" aria-label="지난번 승부 자세히 보기"><span><span class="j">지난번 승부</span><span>${md(g.on)}${ico(RIGHT, 18)}</span></span><div class="three">${g.rank.map(cell).join('')}</div></button>` : ''}`);
  }

  /** 새해 첫 승부 전에 보여주는 자리 */
  const first = (y) => `<button class="fresh" data-do="duel"><span class="trio">${all().map((m) => face(m, 1.15)).join('')}</span><span class="j">${y}년 첫 승부를 기다리고 있어요</span><small>결투 신청하기${ico(RIGHT, 16)}</small></button>`;
  // 기록
  function log() {
    const small = (id, k) => `<span>${face(M(id), .76)}<span><span class="soft">${RANK[k]}</span> ${nick(id)}</span></span>`;
    const now = s.st.today.slice(0, 4), sum = (y) => s.d.games.filter((x) => x.on.startsWith(y)).length;
    const head = (y) => `<section><h2 class="year"><span>${y}년</span><small>${sum(y)}게임</small></h2>`;
    let year = '', month = '', list = '';
    // 해가 바뀌면 첫 승부 전에도 새해 자리를 먼저 보여준다.
    if (s.d.games.length && !sum(now)) { list = `${head(now)}${first(now)}`; year = now; }
    for (const g of [...s.d.games].reverse()) {
      const [y, m] = g.on.split('-'), key = `${y}-${m}`;
      if (y !== year) { list += `${year ? '</section>' : ''}${head(y)}`; year = y; }
      if (key !== month) { list += `<h3>${Number(m)}월</h3>`; month = key; }
      const w = M(g.rank[0]);
      list += `<button class="card" data-game="${g.id}"><img src="${art(w, 'win')}" alt="" style="--s:${{ b: 136, d: 140, g: 143 }[w.art]}"><span><span class="when">${Number(g.on.slice(8))}일 ${dow(g.on)}${ico(RIGHT, 18)}</span><span class="won j"><span class="acc">1등</span> ${esc(w.nick)}</span><span class="rest">${small(g.rank[1], 1)}${small(g.rank[2], 2)}</span></span></button>`;
    }
    return tabbed(`<header class="top">${brand()}<div class="title big"><div><h1>기록</h1><p>총 ${s.d.games.length}게임</p></div><button class="pill j" data-do="cal">${ico('M5 6h14v14H5zM5 10h14M9 3v4M15 3v4', 20, 2)}달력</button></div></header>`, (list && `${list}</section>`) || '<p class="empty">첫 승부를 기다리고 있어요</p>', 'logs') + (s.cal ? calendar() : '');
  }
  const range = () => { const t = s.st.today, first = s.d.games[0]?.on ?? t; return [(+first.slice(0, 4)) * 12 + +first.slice(5, 7) - 1, (+t.slice(0, 4)) * 12 + +t.slice(5, 7) + 2]; };
  function calendar() {
    const { k, day } = s.cal, y = Math.floor(k / 12), m = k % 12, first = Date.UTC(y, m, 1), pad = new Date(first).getUTCDay(), len = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), [lo, hi] = range(), t = s.st.today;
    // 임시공휴일은 서버에 적어 두면 앱을 고치지 않아도 나온다.
    const off = { ...holidays(y), ...s.st.guide.holidays }, tone = (on) => (off[on] || new Date(parse(on)).getUTCDay() === 0 ? ' sun' : new Date(parse(on)).getUTCDay() === 6 ? ' sat' : '');
    let cells = '<span></span>'.repeat(pad);
    for (let i = 1; i <= len; i++) {
      const on = iso(first + (i - 1) * 864e5), g = s.d.games.filter((x) => x.on === on).at(-1), d = s.st.duels.find((x) => x.on === on && on >= t);
      const f = g ? M(g.rank[0]) : d ? M(d.from) : null;
      cells += `<button data-day="${on}" class="${g ? 'has' : d ? 'has duel' : ''}${on === t ? ' now' : ''}${tone(on)}" aria-pressed="${on === day}" aria-label="${full(on)}${off[on] ? `, ${esc(off[on])}` : ''}${g ? `, ${esc(f.nick)} 1등` : d ? `, ${esc(f.nick)}의 결투 신청` : on === t ? ', 오늘' : ''}">${f ? face(f, .72) : ''}${i}</button>`;
    }
    const gs = s.d.games.filter((x) => x.on === day), d = s.st.duels.find((x) => x.on === day && day >= t);
    const info = gs.length ? `${nick(gs.at(-1).rank[0])} 1등` : d ? `${nick(d.from)}의 결투` : day === t ? '오늘' : day > t ? '아직 약속이 없어요' : '기록이 없어요';
    const act = gs.length ? gs.map((g, i) => `<button class="btn" data-game="${g.id}"${i ? ' style="margin-top:8px"' : ''}>${gs.length > 1 ? `${i + 1}번째 게임 ` : ''}기록 보기</button>`).join('')
      : d ? `<button class="btn" data-duel="${d.id}">결투 보기</button>`
      : day > t ? '<button class="btn" data-do="duel">결투 신청하기</button>'
      : `<button class="btn" data-do="record">${day === t ? '오늘' : '이날'} 승부 기록하기</button>`;
    return `<div class="dim" data-do="shut"><section class="pop" role="dialog" aria-label="달력" data-stay><div class="mon"><button class="ib" data-mon="-1" aria-label="이전 달"${k <= lo ? ' disabled' : ''}>${ico(LEFT)}</button><h1>${y}년 ${m + 1}월</h1><button class="ib" data-mon="1" aria-label="다음 달"${k >= hi ? ' disabled' : ''}>${ico(RIGHT)}</button></div><div class="cal">${[...'일월화수목금토'].map((w, i) => `<i${i ? i === 6 ? ' class="sat"' : '' : ' class="sun"'}>${w}</i>`).join('')}${cells}</div><div class="pick"><span class="j">${full(day)}</span><span class="soft">${info}</span></div>${act}</section></div>`;
  }

  // 하루 상세
  function day() {
    const g = s.d.games.find((x) => x.id === s.page.id); if (!g) return '';
    const [a, b, c] = g.rank.map(M), STEP = [100, 74, 58], put = (m, pose, x, w, k) => fig(m, pose, x, w, `${RANK[k]} ${esc(m.nick)}`, STEP[k] - 4);
    // 시상대: 크림을 얹은 둥근 케이크. 1등이 가운데 가장 높은 자리에 선다.
    const cake = (k, x, [body, plate, shade]) => {
      const t = 238 - STEP[k], l = x - 54.5, w = 109 / 6, drip = Array.from({ length: 6 }, (_, i) => `V${t + (i % 2 ? 11 : 17)}a${w / 2} ${w / 2} 0 0 0 ${w} 0`).join('');
      return `<path d="M${l} ${t}V239h109V${t}Z" fill="${body}"/><path d="M${l + 89} ${t}V239h20V${t}Z" fill="${shade}" opacity=".55"/><path d="M${l} ${t}${drip}V${t}Z" fill="#fff"/><ellipse cx="${x}" cy="${t}" rx="54.5" ry="11" fill="#fff"/><ellipse cx="${x}" cy="${t}" rx="45.5" ry="6.5" fill="${plate}"/><text x="${x}" y="${t + [57, 48, 46][k]}" text-anchor="middle" font-size="${[27, 21, 20][k]}">${RANK[k]}</text>${k ? '' : [-37, 37].map((o) => `<path transform="translate(${x + o} ${t + 48})" d="M0-5.500l1.700 3.300 3.700.6-2.600 2.600.6 3.700L0 3l-3.400 1.700.6-3.700-2.600-2.600 3.700-.6Z" fill="#fff" stroke="#fff" stroke-width="1.500" stroke-linejoin="round"/>`).join('')}`;
    };
    const cakes = `<svg class="cakes j" viewBox="0 0 390 238" aria-hidden="true" fill="#2F3F5C">${cake(1, 83, ['#B9D6F2', '#DDECFB', '#98BFE3'])}${cake(2, 307, ['#FBE3A6', '#FFF3D0', '#EFCB74'])}${cake(0, 195, ['#F9BFCE', '#FFDDE6', '#EFA2B7'])}</svg>`;
    const cnt = (m) => { const n = g.next[m.id]; return `<div class="c"><div style="font-size:16px;line-height:22px">${esc(m.nick)}</div><div class="j" style="font-size:30px;line-height:38px">${g.start[m.id]}<span style="font-size:15px">개</span></div><div class="soft" style="font-size:14px;line-height:20px">다음엔 <b class="${n === g.start[m.id] ? '' : 'acc'}">${n}개</b></div></div>`; };
    const rounds = g.beers.map((r, i) => `<div class="round"><span class="soft" style="font-size:14px">맥주 ${i + 1}라운드</span><span>${bc(r.rank[0], -s.st.rules.beer)}${bc(r.rank[1], 0)}${bc(r.rank[2], s.st.rules.beer)}</span><span>${r.cans}캔씩</span></div>`).join('');
    const total = g.beers.length ? `<p class="soft" style="padding-bottom:6px;font-size:14px;line-height:20px;text-align:right">그 게임에만 ${g.rank.filter((i) => g.shift[i]).map((i) => `${nick(i)} ${signed(g.shift[i])}`).join(', ') || '변화 없음'}</p>` : '';
    return still(`<header class="top">${back(mine(g) ? `<button class="tb" data-do="edit">고치기</button>` : '')}${ttl(when(g.on), esc(g.venue) || '&nbsp;')}${stage(238, cakes + put(b, 'even', 83, { b: 128, d: 128, g: 138 }[b.art], 1) + put(c, 'lose', 307, { b: 126, d: 124, g: 134 }[c.art], 2) + put(a, 'win', 195, { b: 146, d: 148, g: 148 }[a.art], 0), 150)}</header>`,
      `<h2 style="font-size:18px">이날 친 다마 수</h2><div class="three" style="margin:10px -10px 0">${[b, a, c].map(cnt).join('')}</div><div class="sec"><h2>그날 정리</h2></div>${kv('게임비', nick(b.id))}${kv('2차', nick(c.id))}${g.bar ? kv('2차 장소', esc(g.bar)) : ''}${rounds}${total}${M(g.by) ? kv('기록한 사람', nick(g.by)) : ''}
<div class="sec" style="border-top:1px solid var(--line);margin-top:4px;padding-top:12px"><h2>사진</h2><label class="tb" style="display:flex;align-items:center;cursor:pointer">사진 추가<input type="file" accept="image/*" multiple data-file hidden></label></div><p class="msg" role="status">${esc(s.msg)}</p>${g.photos.length ? `<div class="shots">${g.photos.map((p, i) => `<button data-photo="${i}" aria-label="사진 ${i + 1} 크게 보기"><img src="${esc(p.url)}" alt="" loading="lazy"></button>`).join('')}</div>` : '<p class="soft" style="font-size:15px">아직 사진이 없어요</p>'}
${mine(g) ? '<div class="c" style="margin-top:22px;border-top:1px solid var(--line);padding-top:6px"><button class="tb soft" data-do="remove">이 기록 지우기</button></div>' : ''}`, 'podium');
  }
  function photo() {
    const g = s.d.games.find((x) => x.id === s.page.id), n = g?.photos.length; if (!n) return '';
    const i = Math.min(s.page.i, n - 1);
    return `<div class="view"><div class="bar"><h1>${when(g.on)}</h1><button class="ib" data-do="back" aria-label="닫기">${ico('M6 6l12 12M18 6L6 18')}</button></div><img src="${esc(g.photos[i].url)}" alt="${full(g.on)} 사진 ${i + 1}">${mine(g.photos[i]) ? '<button class="tb" data-do="unphoto">사진 지우기</button>' : ''}<div class="foot"><button class="ib" data-turn="-1" aria-label="이전 사진"${i ? '' : ' disabled'}>${ico(LEFT)}</button><span>${i + 1} / ${n}</span><button class="ib" data-turn="1" aria-label="다음 사진"${i < n - 1 ? '' : ' disabled'}>${ico(RIGHT)}</button></div></div>`;
  }

  // 기록하기와 맥주. 고치는 기록은 그 판을 치기 전의 다마 수로 보여준다.
  const seats = (rank, pose, extra, sizes) => `<div class="three seats" style="padding-top:14px">${all().map((m) => { const k = rank.indexOf(m.id); return `<button data-seat="${m.id}"><img src="${art(m, pose(k))}" alt="" style="--s:${sizes[m.art]}"><span class="nm j">${esc(m.nick)}${extra(m.id)}</span><span class="rk j${k === 0 ? ' one' : ''}">${k < 0 ? '·' : RANK[k]}</span></button>`; }).join('')}</div>`;
  function record() {
    const w = s.draft, r = w.rank, ok = r.length === 3, now = s.before(w), z = beerShift(w.beers, s.st.rules.beer, all().map((m) => m.id)), n = ok ? after(now, r, s.st.rules) : now;
    const diff = r.length === 3 ? [r[0], r[2]].map((i) => `${nick(i)} ${n[i]}개`).join(', ') : '';
    return page(`<header class="top">${back(`<button class="tb" data-do="again">순위 다시</button>`)}${ttl(w.on === s.st.today ? '오늘 승부' : when(w.on), ok ? '순위가 맞는지 확인해 주세요' : r.length ? '2등을 눌러주세요' : '끝나면 1등부터 차례로 눌러주세요')}${seats(r, (k) => (k === 0 ? 'head-win' : k === 2 ? 'head-lose' : 'head'), (i) => ` <small>${z[i] ? `${now[i]} → ${now[i] + z[i]}` : now[i]}개</small>`, { b: 84, d: 96, g: 110 })}</header>`,
      `<p class="next j">${ok ? `다음 당구는 ${diff}` : '순위를 고르면 다음 다마 수가 나와요'}</p><p>${ok ? `게임비는 ${nick(r[1])}, 2차는 ${nick(r[2])}` : `1등은 +${s.st.rules.win}개, 꼴등은 −${s.st.rules.win}개`}</p>
<div class="sec" style="margin-top:12px"><span class="soft" style="font-size:14px">맥주 빨리 먹기, 이번 게임에만</span><button class="tb" data-do="beer">라운드 추가</button></div>${w.beers.map((b, i) => `<div class="round"><span>${i + 1}라운드</span><span>${bc(b.rank[0], -s.st.rules.beer)}${bc(b.rank[1], 0)}${bc(b.rank[2], s.st.rules.beer)}</span><button class="tb soft" data-unbeer="${i}" aria-label="${i + 1}라운드 지우기">${b.cans}캔 ${ico('M7 7l10 10M17 7L7 17', 14, 2.4)}</button></div>`).join('')}
<label class="kv"><span>날짜</span><input type="date" data-in="on" value="${w.on}" max="${s.st.today}"></label><label class="kv"><span>당구장</span><input data-in="venue" value="${esc(w.venue)}" maxlength="40" placeholder="어디서 쳤나요?" list="venues"></label><label class="kv" style="border-bottom:1px solid var(--line)"><span>2차 장소</span><input data-in="bar" value="${esc(w.bar)}" maxlength="40" placeholder="나중에 적어도 돼요"></label><datalist id="venues">${[...new Set(s.st.games.map((g) => g.venue).filter(Boolean))].map((v) => `<option value="${esc(v)}">`).join('')}</datalist>
<p class="msg" role="alert">${esc(s.msg)}</p><button class="btn" data-do="save"${ok && !s.busy ? '' : ' disabled'}>${s.busy ? '저장하고 있어요' : '저장하기'}</button><p class="soft c" style="margin-top:10px;font-size:14px">쓰던 내용은 이 휴대폰에 남아 있어요</p>`);
  }
  function beer() {
    const { rank: r, cans } = s.page, ok = r.length === 3, now = s.before(s.draft), ids = all().map((m) => m.id);
    const old = beerShift(s.draft.beers, s.st.rules.beer, ids), z = beerShift(ok ? [{ rank: r }] : [], s.st.rules.beer, ids);
    return page(`<header class="top">${back('<button class="tb" data-do="again">순서 다시</button>')}${ttl('맥주 빨리 먹기', ok ? '비운 순서가 맞는지 확인해 주세요' : r.length ? '다음으로 비운 사람을 눌러주세요' : '가장 먼저 비운 사람부터 눌러주세요')}<div class="arc" style="top:calc(var(--u) * 170)"></div>${seats(r, (k) => (k < 0 ? 'base' : 'drink'), () => '', { b: 134, d: 134, g: 146 })}</header>`,
      `<p class="soft c" style="font-size:14px">지금부터 이 게임에서 칠 다마 수</p><div class="three" style="margin-top:4px">${all().map((m) => { const was = now[m.id] + old[m.id]; return `<div class="count"><div class="j" style="font-size:42px;line-height:48px">${was + z[m.id]}<small>개</small></div><p>${was}개${z[m.id] ? ` <b class="acc">${signed(z[m.id])}</b>` : ''}</p></div>`; }).join('')}</div>
<div class="row" style="margin-top:18px;border-bottom:1px solid var(--line)"><span>한 명당 캔 수</span>${step('cans', `${cans}캔`)}</div><p class="soft c" style="margin:14px 0;font-size:14px">다음 당구 다마 수에는 이어지지 않아요</p><button class="btn" data-do="addbeer"${ok ? '' : ' disabled'}>담기</button>`);
  }
  function result() {
    const g = s.d.games.find((x) => x.id === s.page.id), again = s.page.who; if (!g && !again) return '';
    const w = M(again ?? g.rank[0]);
    if (!g) return page(`<header class="top"><div class="c" style="padding-top:44px"><p class="soft" style="font-size:15px">1등을 하면 이렇게 나와요</p><h1 style="font-size:38px;line-height:48px">${esc(w.nick)} 1등!</h1></div><div class="cheer">${stage(318, fig(w, 'win', 195, 320), 130)}</div></header>`, '<p class="soft c" style="margin:10px 0 22px">아직 1등 기록이 없어요</p><button class="btn" data-do="back">닫기</button>');
    return page(`<header class="top"><div class="c" style="padding-top:44px"><p class="soft" style="font-size:15px">${when(g.on)}</p><h1 style="font-size:38px;line-height:48px">${esc(w.nick)} 1등!</h1></div><div class="cheer">${stage(318, fig(w, 'win', 195, 320), 130)}</div></header>`,
      `<p class="soft c" style="font-size:14px">다음 당구 다마 수</p><div class="three" style="margin-top:4px">${all().map((m) => { const c = g.next[m.id] - g.start[m.id]; return `<div class="count"><div class="j" style="font-size:40px;line-height:46px">${g.next[m.id]}<small>개</small></div><p style="font-size:15px">${esc(m.nick)}${c ? ` <b class="acc">${signed(c)}</b>` : ''}</p></div>`; }).join('')}</div><p class="c" style="margin-top:16px;padding:15px 0;border-top:1px solid var(--line)">게임비는 ${nick(g.rank[1])}, 2차는 ${nick(g.rank[2])}</p><button class="btn" data-do="${again ? 'back' : 'done'}">${again ? '닫기' : '확인'}</button>`);
  }

  // 결투
  const vs = (from) => stage(156, fig(M(from), 'base', 84, 184) + all().filter((m) => m.id !== from).map((m, i) => fig(m, 'base', [218, 312][i], { b: 122, d: 122, g: 142 }[m.art])).join(''), 150);
  function duel() {
    const p = s.page, min = iso(parse(s.st.today) + 864e5);
    return page(`<header class="top">${back()}${ttl('결투 신청', '언제 붙을까요?')}${vs(s.st.me.id)}</header>`,
      `<div class="mon" style="display:flex;align-items:center;justify-content:space-between;height:56px"><button class="ib" data-shift="-1" aria-label="하루 앞으로"${p.on <= min ? ' disabled' : ''}>${ico(LEFT)}</button><span class="j" style="font-size:25px">${full(p.on)}</span><button class="ib" data-shift="1" aria-label="하루 뒤로">${ico(RIGHT)}</button></div><label class="kv" style="border-bottom:1px solid var(--line)"><span>당구장</span><input data-in="venue" value="${esc(p.venue)}" maxlength="40" placeholder="정해지면 적어요"></label><p class="soft" style="margin-top:16px;font-size:14px">한마디 고르기</p><div class="says">${s.st.guide.says.map((t, i) => `<button class="on" data-say="${i}" aria-pressed="${i === p.say}">${esc(t)}</button>`).join('')}</div><p class="msg" role="alert">${esc(s.msg)}</p><button class="btn" data-do="send"${s.busy ? ' disabled' : ''}>${s.busy ? '보내고 있어요' : '결투 보내기'}</button>`);
  }
  function invite() {
    const d = s.st.duels.find((x) => x.id === s.page.id); if (!d) return '';
    const mine = d.from === s.st.me.id, a = d.replies[s.st.me.id];
    return page(`<header class="top">${back(mine ? '<button class="tb soft" data-do="cancel">신청 취소</button>' : '')}${ttl(`${nick(d.from)}의 결투장`, mine ? '결투장을 보냈어요' : '결투 신청이 왔어요')}${stage(248, fig(M(d.from), 'base', 195, 262), 138)}</header>`,
      `<p class="quote j">${esc(d.say)}</p><div style="margin-top:14px">${kv('날짜', full(d.on))}${d.venue ? kv('당구장', esc(d.venue)) : ''}${kv('내 다마 수', `${s.d.now[s.st.me.id]}개`)}${all().filter((m) => m.id !== d.from).map((m) => kv(esc(m.nick), reply(d, m.id))).join('')}</div><p class="msg" role="alert">${esc(s.msg)}</p>${mine ? '' : `<button class="btn" data-answer="1"${s.busy || a === true ? ' disabled' : ''}>${a === true ? '받아들였어요' : '받아들이기'}</button><button class="btn sky" style="margin-top:10px" data-answer="0"${s.busy || a === false ? ' disabled' : ''}>${a === false ? '어렵다고 답했어요' : '그날은 어려워요'}</button>`}`);
  }

  // 통계
  // 통계: 당구와 맥주를 나눠서 보여준다.
  const KEEP = 10; // 다마 수 변화는 최근 열 판까지
  /** 한 사람씩 따로 그린다. 1개의 높이는 셋이 같아서 서로 견줄 수 있다. */
  function track(past, y) {
    const t = past.slice(-KEEP - 1), end = t.length - 1, X0 = 66, X1 = 268, x = (i) => (end ? X0 + i * ((X1 - X0) / end) : X1);
    const rows = all().map((m) => { const v = t.map((c) => c[m.id]); return { m, v, hi: Math.max(...v), lo: Math.min(...v) }; });
    const unit = Math.min(26, 104 / Math.max(1, ...rows.map((r) => r.hi - r.lo))); let at = 0;
    const g = rows.map(({ m, v, hi, lo }, k) => {
      const h = Math.max(unit, (hi - lo) * unit) + 68, y = (n) => at + 34 + (hi - n) * unit + (hi === lo ? unit / 2 : 0), mid = at + h / 2, c = LINE[m.art], gap = v[end] - v[0];
      const dots = v.map((n, i) => { const up = i ? n - v[i - 1] : 0; return !up && i && i < end ? '' : `<circle cx="${x(i).toFixed(1)}" cy="${y(n)}" r="${i === end ? 6 : 4.500}" fill="${i ? c : '#fff'}" stroke="${c}" stroke-width="2.500"/>${(up && i < end) || !i ? `<text x="${x(i).toFixed(1)}" y="${y(n) + (up < 0 || (!i && v[1] > n) ? 22 : -11)}" text-anchor="middle" font-size="14" font-weight="700" fill="#2F3F5C">${n}</text>` : ''}`; }).join('');
      const out = `${k ? `<path d="M0 ${at}H350" stroke="#E4E9F2"/>` : ''}<image href="${art(m, 'head')}" x="2" y="${mid - 27}" width="38" height="36"/><text x="21" y="${mid + 25}" text-anchor="middle" font-size="13">${esc(m.nick)}</text><path d="M${X0} ${y(v[0])}H${X1}" stroke="#AEBBCD" stroke-width="1.500" stroke-dasharray="3 5"/><path d="M${v.map((n, i) => `${x(i).toFixed(1)} ${y(n)}`).join('L')}" fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>${dots}<text class="j" x="318" y="${mid + 3}" text-anchor="middle" font-size="27" fill="#2F3F5C">${v[end]}</text><text x="318" y="${mid + 22}" text-anchor="middle" font-size="14" font-weight="700" fill="${gap > 0 ? '#B33C5E' : '#5D6E88'}">${gap ? signed(gap) : '–'}</text>`;
      at += h; return out;
    }).join('');
    return `<div class="st"><h2>다마 수 변화</h2>${past.length > KEEP + 1 ? `<span class="soft">최근 ${KEEP}게임</span>` : ''}</div><svg class="chart" role="img" aria-label="${rows.map(({ m, v }) => `${esc(m.nick)} ${v[0]}개에서 ${v[end]}개`).join(', ')}" viewBox="0 0 350 ${at}" fill="#5D6E88">${g}</svg><p class="nt">점선은 ${past.length > KEEP + 1 ? `${KEEP}게임 전` : y ? `${y}년을 시작할 때의` : '시작한'} 다마 수예요</p>`;
  }
  function stats() {
    const y = s.d.years.includes(s.year) ? s.year : '', d = y ? s.d.year(y) : s.d, ids = all().map((m) => m.id), beer = s.stat === 'beer', step = s.st.rules.beer;
    const table = (name, cnt, last, order, by, val) => `<div class="st"><h2>${name}</h2><span class="soft">${cnt}</span></div><div class="tbl hd${last ? '' : ' no'}"><span></span><span>1등</span><span>2등</span><span>3등</span>${last ? `<span>${last}</span>` : ''}</div>${order.map((id, i) => `<div class="tbl${last ? '' : ' no'}"><span>${face(M(id))}${nick(id)}</span>${by[id].map((n) => `<span>${n}</span>`).join('')}${last ? `<span class="j${i ? '' : ' acc'}">${val(id)}</span>` : ''}</div>`).join('')}`;
    const top = (k, t) => { const o = most(d.pool, k, ids); return `<div><small>${t}</small>${o ? `${names(o.who)} ${o.n}번` : '아직 없어요'}</div>`; };
    const wide = Math.max(1, ...ids.map((id) => Math.abs(d.sway(id))));
    const sums = () => `<div class="st"><h2>다마 합계</h2></div>${[...ids].sort((a, b) => d.sway(a) - d.sway(b)).map((id) => { const n = d.sway(id); return `<div class="sum"><span>${face(M(id))}${nick(id)}</span><span class="axis"><i class="${n < 0 ? 'less' : 'more'}" style="width:${Math.abs(n) / wide * 50}%"></i></span><span class="j">${n ? signed(n) : 0}개</span></div>`; }).join('')}<p class="nt">1등 할 때마다 −${step}개, 3등 할 때마다 +${step}개를 모두 더한 수예요. 그날 게임에만 쓰고 다음 다마 수에는 이어지지 않아요</p>`;
    // 한 해를 고르면 그해의 1등을 먼저 보여준다. 올해는 아직 바뀔 수 있어서 '지금 1위'라고 적는다.
    const best = (y, d, beer) => {
      const order = beer ? d.byBeer : d.byPoint, same = (a, b) => (beer ? d.beer[a][0] === d.beer[b][0] && d.beer[a][2] === d.beer[b][2] : d.point(a) === d.point(b) && d.pool[a][0] === d.pool[b][0]);
      if (beer && !d.rounds) return '';
      const who = order.filter((id) => same(id, order[0])), live = y === s.st.today.slice(0, 4);
      return `<div class="best${who.length > 1 ? ' many' : ''}"><span class="trio">${who.map((id) => face(M(id), 1.15, 'head-win')).join('')}</span><span><small>${y}년 ${beer ? '맥주' : '당구'} ${live ? '지금 1위' : '1등'}</small><span class="j">${names(who)}</span></span><b class="j">${beer ? `${d.beer[who[0]][0]}번` : `${d.point(who[0])}점`}</b></div>`;
    };
    const chip = (id, t, n) => `<button data-stat="${id}" aria-pressed="${beer === (id === 'beer')}">${t}<small>${n}</small></button>`;
    return tabbed(`<header class="top">${brand()}<div class="arc" style="top:calc(var(--u) * 116);left:calc(var(--u) * 310);width:calc(var(--u) * 260)"></div><div class="big" style="padding:26px 24px 38px"><h1>통계</h1><p>${d.games.length ? y ? `${y}년 ${d.games.length}게임` : `${ymd(d.games[0].on)}부터` : '아직 승부 없음'}</p></div><div class="stage" style="--h:0">${fig(me(), beer ? 'drink' : 'base', 300, 156, '', 0)}</div></header>`,
      `<div class="years" role="group" aria-label="볼 해">${['', ...s.d.years].map((v) => `<button data-year="${v}" aria-pressed="${v === y}">${v ? `${v}년` : '전체'}</button>`).join('')}</div>${y && !d.games.length ? first(y) : `<div class="parts j">${chip('pool', '당구', `${d.games.length}게임`)}${chip('beer', '맥주', `${d.rounds}라운드`)}</div>${y ? best(y, d, beer) : ''}${beer && !d.rounds ? '<p class="empty">아직 맥주 기록이 없어요</p>' : beer
        ? `${sums()}${table('맥주 빨리 먹기', '', '', d.byBeer, d.beer)}`
        : `${table('승점', '1등 3점, 2등 1점, 3등 0점', '승점', d.byPoint, d.pool, (id) => `${d.point(id)}점`)}${track(d.track, y)}<div class="duo">${top(1, '게임비를 가장 많이 낸 사람')}${top(2, '2차를 가장 많이 산 사람')}</div>`}`}`);
  }

  // 빵둥갈
  const POSES = [['base', '기본'], ['win', '1등'], ['even', '2등'], ['lose', '꼴등'], ['drink', '맥주']];
  function guide() {
    const g = s.st.guide, m = M(s.guide.id), p = s.guide.pose, [b, d, k] = all();
    const chips = `<div class="four names j"><button data-who="0" aria-pressed="${!m}">${esc(g.tab)}</button>${all().map((o) => `<button data-who="${o.id}" aria-pressed="${o === m}">${face(o, .72)}${esc(o.nick)}</button>`).join('')}</div>`;
    const head = (h, t, figs) => `<header class="top">${brand()}<div class="big c"><h1>${esc(h)}</h1><p>${esc(t)}</p></div>${stage(200, figs, 138)}</header>`;
    // 처음에는 셋이 함께, 이름을 누르면 그 한 명만 나온다.
    if (!m) return tabbed(head(g.tab, '셋이 모이면 빵둥가리', fig(b, 'base', 66, 170, esc(b.nick)) + fig(k, 'base', 272, 226, esc(k.nick)) + fig(d, 'base', 168, 168, esc(d.nick))),
      `${chips}<section class="born"><h2>${esc(g.bornTitle)}</h2><div class="j">${all().map((o) => `<span>${esc(o.nick.slice(0, -1))}<span class="acc">${esc(o.nick.slice(-1))}</span></span>`).join('')}</div><p>${esc(g.born)}</p></section><section class="logo"><img src="./icons/icon-192.png" alt="빵둥가리 당구장 앱 아이콘" width="84" height="84"><div class="j"><b>빵둥가리</b><span>당구장</span></div></section><div style="margin-top:12px">${all().map((o) => `<button class="row" data-who="${o.id}" style="min-height:62px"><span>${face(o)}<span><span class="j" style="display:block;font-size:18px;line-height:23px">${esc(o.nick)}</span><span class="soft" style="display:block;font-size:14px;line-height:20px">${esc(g.who[o.id].tag)}</span></span></span><span class="soft">${ico(RIGHT, 18)}</span></button>`).join('')}</div>`);
    const pool = s.d.pool[m.id], won = s.d.games.filter((x) => x.rank[0] === m.id).at(-1), fact = (t, n, u) => `<div class="count"><span>${t}</span><div class="j">${n}<small>${u}</small></div></div>`;
    const more = `<button class="last crown" data-cheer="${m.id}"><img src="${art(m, 'head-win')}" alt=""><span class="j">${esc(m.nick)} 1등!</span><small>${won ? `${md(won.on)} 발표 다시 보기` : '1등 하면 나오는 화면 보기'}</small>${ico(RIGHT, 18)}</button><div class="sec"><h2>지금까지 기록</h2></div><div class="three facts">${fact('다마 수', s.d.now[m.id], '개')}${fact('승점', s.d.point(m.id), '점')}${fact('당구 1등', pool[0], '번')}${fact('게임비', pool[1], '번')}${fact('2차', pool[2], '번')}${fact('맥주 1등', s.d.beer[m.id][0], '번')}</div>`;
    return tabbed(head(m.nick, g.who[m.id].tag, fig(m, POSES[p][0], 195, POSES[p][0] === 'win' ? 212 : 238, `${esc(m.nick)} ${POSES[p][1]}`)),
      `${chips}<p class="story">${esc(g.who[m.id].story)}</p><div class="poses">${POSES.map(([q, t], i) => `<button data-pose="${i}" aria-pressed="${i === p}"><img src="${art(m, q)}" alt="">${t}</button>`).join('')}</div><p class="pose">${esc(g.poses[p])}</p>${more}`);
  }

  // 설정과 룰
  function settings() {
    const e = s.edit ?? s.newEdit(), same = JSON.stringify(e) === JSON.stringify(s.newEdit());
    const num = (label, key, v, unit = '개') => `<div class="row"><span>${label}</span>${admin() ? step(key, v + unit) : `<span class="j" style="font-size:19px">${v}${unit}</span>`}</div>`;
    return tabbed(`<header class="top">${brand()}<div style="padding:10px 0 20px">${ttl('설정', admin() ? '숫자는 나만 바꿀 수 있어요' : '숫자는 관리자가 바꿔요')}</div></header>`,
      `<h2 style="font-size:18px;margin-bottom:10px">처음 시작한 다마 수</h2>${all().map((m) => num(`${face(m)}${esc(m.nick)}`, `base${m.id}`, e.base[m.id])).join('')}${admin() ? '<p class="nt" style="font-size:14px;line-height:21px">바꾸면 지난 기록의 다마 수도 함께 달라져요. 저장하기 전에 한 번 더 물어볼게요</p>' : ''}<div class="sec"><h2>규칙</h2></div>${num('이기고 질 때', 'win', e.win)}${num('맥주 1등과 꼴등', 'beer', e.beer)}${num('가장 적게', 'lo', e.lo)}${num('가장 많이', 'hi', e.hi)}${link('우리 룰 보기', '', 'rules')}${s.inApp || s.push === 'on' ? link('결투 알림 시험해 보기', '', 'notice') : s.push === 'off' ? link('결투 알림 켜기', '', 'pushon') : ''}${s.push === 'no' ? '<p class="nt">알림이 꺼져 있어요. 휴대폰 설정 → 알림 → 빵둥가리에서 켜주세요</p>' : ''}${s.push && !admin() ? `<p class="msg" role="status">${esc(s.msg)}</p>` : ''}
${admin() ? `<p class="msg" role="status">${esc(s.msg)}</p><button class="btn" data-do="keep"${same || s.busy ? ' disabled' : ''}>저장하기</button><div class="sec"><h2>기록 보관</h2></div>${link('기록 내려받기', '', 'export')}${link('관리자 화면', '', 'admin')}` : ''}<div class="c" style="margin-top:14px"><button class="tb soft" data-do="logout">이 휴대폰에서 로그아웃</button></div>`);
  }
  function rules() {
    const r = s.st.rules, [a, b, c] = all(), row = (m, pose, h, p) => `<div class="rule"><img src="${art(m, pose)}" alt=""><div><h2>${h}</h2><p>${p}</p></div></div>`;
    return still(`<header class="top">${back()}<div style="padding-bottom:20px">${ttl('우리 룰', '이대로 저절로 계산돼요')}</div></header>`,
      `${row(c, 'win', `1등은 다음 당구부터 +${r.win}개`, `이긴 만큼 어려워져요. 가장 많이는 ${r.hi}개까지예요`)}${row(a, 'even', '2등은 게임비', '테이블 값을 내요. 다마 수는 그대로예요')}${row(b, 'lose', `꼴등은 −${r.win}개, 그리고 2차`, `다음엔 쉬워지지만 2차를 사요. 가장 적게는 ${r.lo}개까지예요`)}${row(a, 'drink', '맥주는 그 게임에만', `가장 빨리 비우면 바로 −${r.beer}개, 꼴등은 +${r.beer}개. 다음 당구에는 이어지지 않아요`)}<div class="nt" style="padding:16px 0"><p style="font-size:14px">처음 시작한 다마 수</p><p class="j" style="font-size:19px;line-height:27px;color:var(--ink)">${all().map((m) => `${esc(m.nick)} ${m.base}개`).join(', ')}</p><p style="font-size:15px">1개는 10점이에요</p></div>`);
  }

  const ask = () => (s.ask ? `<div class="dim" data-do="no"><section class="pop ask" role="alertdialog" aria-label="${esc(s.ask.title)}" data-stay>${s.ask.who ? `<img class="bye" src="${art(s.ask.who, 'lose')}" alt="">` : ''}<h1>${esc(s.ask.title)}</h1><p>${esc(s.ask.text)}</p><button class="btn" data-do="yes"${s.busy ? ' disabled' : ''}>${esc(s.ask.yes)}</button><button class="btn sky" data-do="no">${esc(s.ask.no ?? '그만두기')}</button></section></div>` : '');

  // 로그인. 별명은 초대 링크로 들어온 사람에게만 서버가 알려준다.
  const step3 = (h, p) => `<li><b>${h}</b><span>${p}</span></li>`;
  function login(ios, android) {
    let main; const cast = [{ art: 'b' }, { art: 'd' }, { art: 'g' }];
    if (!s.invite) main = '<h1>초대 링크로 들어와 주세요</h1><p class="sub">빵둥가리 셋만 들어올 수 있어요</p><label class="paste">받은 링크를 붙여 넣어도 돼요<input id="invite" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://"></label><p class="msg" role="alert"></p><button class="btn" data-do="join">들어가기</button>';
    else if (ios) main = `<h1>홈 화면에 먼저 추가해 주세요</h1><p class="sub">로그인은 홈 화면에 생긴 앱에서 해요</p><button class="btn" style="margin-top:16px" data-do="copy">${s.copied ? '복사했어요' : '1. 초대 링크 복사하기'}</button><p class="msg" role="status">${esc(s.msg)}</p><ol class="steps">${/KAKAOTALK/i.test(navigator.userAgent) ? step3('먼저 사파리에서 열기', '사파리 주소창에 복사한 링크를 붙여 넣어주세요.') : ''}${step3('2. 홈 화면에 추가', '공유 버튼을 누르고 ‘홈 화면에 추가’를 눌러주세요.')}${step3('3. 새로 생긴 앱 열기', '홈 화면의 빵둥가리를 열고 복사한 링크를 붙여 넣으면 돼요.')}</ol>`;
    else if (android) main = `<h1>앱을 먼저 설치해 주세요</h1><p class="sub">로그인은 설치한 앱에서 해요</p>${steps()}`;
    else if (s.done) main = `<div class="c"><img src="${art(s.who, 'win')}" alt="" width="190" height="190" style="margin-top:-20px"><h1>${esc(s.who.nick)}님, 한 게임 칠까요?</h1><p class="sub">이제 이 휴대폰에서는 바로 열려요</p><button class="btn" style="margin-top:20px" data-do="start">시작하기</button></div>`;
    else if (s.who) main = `<div class="hello"><h1 style="font-size:24px">${esc(s.who.nick)}님, 반가워요</h1><button class="tb" data-do="rename">이름 바꾸기</button></div><p class="sub">비밀번호 여섯 자리를 눌러주세요</p><div class="dots" role="img" aria-label="여섯 자리 중 ${s.pin.length}자리 입력함">${[0, 1, 2, 3, 4, 5].map((i) => `<i${i < s.pin.length ? ' class="on"' : ''}></i>`).join('')}</div><p class="msg" role="alert">${esc(s.msg)}</p><div class="three keys j">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '지움'].map((k) => (k ? `<button data-key="${k}"${k === '지움' ? ' class="del"' : ''}${s.busy ? ' disabled' : ''}>${k}</button>` : '<span></span>')).join('')}</div>`;
    else main = `<h1>누구신가요?</h1><p class="sub">처음 한 번만 고르면 다음부터는 바로 열려요</p>${s.names ? `<div class="three pickme j">${s.names.map((n) => `<button data-name="${n.id}"><img src="${art(n, 'head')}" alt="" width="${{ b: 66, d: 80, g: 90 }[n.art]}">${esc(n.nick)}</button>`).join('')}</div>` : `<p class="msg" role="alert" style="margin-top:40px">${esc(s.msg || '불러오고 있어요')}</p>${s.msg ? '<button class="btn" data-do="names">다시 불러오기</button>' : ''}`}`;
    return `<div class="scroll login" data-keep="login${s.who && !s.done ? '-pin' : ''}"><header class="top"><h2 class="sign">빵둥가리 당구장</h2>${stage(255, fig(cast[0], 'base', 66, 170) + fig(cast[2], 'base', 272, 226) + fig(cast[1], 'base', 168, 168), 189)}</header><main class="sheet">${main}</main></div>`;
  }
  const wait = () => `<div class="scroll"><header class="top"><h2 class="c" style="padding-top:calc(var(--u) * 78);font-size:calc(var(--u) * 47);line-height:1.25">빵둥가리 당구장</h2></header><main class="c" style="padding:60px 24px"><p>${esc(s.msg || '기록을 불러오고 있어요')}</p>${s.msg ? '<button class="btn" style="margin-top:20px" data-do="retry">다시 불러오기</button>' : ''}</main></div>`;
  // 관리자 화면. 관리자에게만 버튼이 보이고, 서버도 관리자에게만 내용을 준다.
  const ago = (at) => {
    const ms = Date.now() - Date.parse(at), k = new Date(Date.parse(at) + 9 * 36e5), on = k.toISOString().slice(0, 10), h = k.getUTCHours(), n = Math.round((Date.parse(s.st.today) - Date.parse(on)) / 864e5);
    if (ms < 3e5) return '방금';
    return `${n < 1 ? '오늘' : n === 1 ? '어제' : n < 7 ? `${n}일 전` : when(on).replace(/ .요일$/, '')} ${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(k.getUTCMinutes()).padStart(2, '0')}`;
  };
  function admins() {
    const top = `<header class="top">${back()}<div class="arc" style="top:calc(var(--u) * 82);left:calc(var(--u) * 310);width:calc(var(--u) * 260)"></div><div class="big" style="padding:6px 24px 38px"><h1>관리자 화면</h1><p>나만 볼 수 있어요</p></div><div class="stage" style="--h:0">${fig(me(), 'base', 300, 146)}</div></header>`;
    if (!s.adm) return still(top, `<p class="empty" role="status">${esc(s.msg || '불러오고 있어요')}</p>${s.msg ? '<button class="btn sky" data-do="admin2">다시 불러오기</button>' : ''}`);
    const by = s.page.by, ps = [...s.adm.people].sort((a, b) => b[by] - a[by] || (a.seen < b.seen ? 1 : -1)), max = ps[0][by], newest = Math.max(s.latest, ...ps.map((p) => p.version ?? 0));
    const row = (p) => { const i = ps.findIndex((x) => x[by] === p[by]); return `<div class="race"><span class="j ${i || !max ? 'soft' : 'acc'}">${i + 1}</span>${face(M(p.id), 1.1, i || !max ? 'head' : 'head-win')}<div><div class="j">${nick(p.id)}</div><i data-len="${max ? p[by] / max : 0}" style="width:${max ? p[by] / max * 100 : 0}%;background:${LINE[M(p.id).art]}"></i></div><b class="j${i || !max ? '' : ' acc'}">${p[by]}번</b></div>`; };
    const state = (p) => (p.kind === 'ios' ? ['아이폰', `알림 ${p.push ? '켜짐' : '꺼짐'}`, !p.push] : p.kind === 'app' && p.version ? [`앱 1.0.${p.version}`, p.version < newest ? '업데이트 필요' : '최신', p.version < newest] : p.kind === 'web' ? ['브라우저', '앱 아님', true] : ['', '다음 접속부터', false]);
    const info = (p) => { if (!p.login) return `<div class="row"><span>${face(M(p.id), 1.1)}${nick(p.id)}</span><span class="soft">로그인 안 함</span></div>`; const [kind, t, hot] = state(p); return `<div class="row stat">${face(M(p.id), 1.1)}<span>${ago(p.seen)}<small>${md(iso(Date.parse(p.login) + 9 * 36e5))} 로그인${kind ? `, ${kind}` : ''}</small></span><em class="${hot ? 'hot' : ''}">${t}</em></div>`; };
    return still(top, `<div class="parts three3 j">${[['week', '일주일'], ['month', '한 달'], ['all', '누적']].map(([k, t]) => `<button data-by="${k}" aria-pressed="${k === by}">${t}</button>`).join('')}</div>${ps.map(row).join('')}<p class="nt">${s.adm.since ? `${md(s.adm.since)}부터 세고, ` : ''}30분 안에 다시 열면 한 번이에요</p><div class="sec"><h2>마지막 접속</h2></div>${[...s.adm.people].map(info).join('')}`);
  }
  return { login, wait, main: () => ((s.page ? { day, photo, record, beer, result, duel, invite, rules, install, admins }[s.page.name]() : { home, log, stats, guide, settings }[s.tab]()) || wait()) + ask(), range };
}
