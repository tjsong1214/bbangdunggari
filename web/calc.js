// 다마 수는 저장하지 않고 언제나 기록에서 다시 계산한다.
export const DAY = 864e5;
export const parse = (d) => Date.parse(d + 'T00:00:00Z');
export const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
export const md = (d) => { const x = new Date(parse(d)); return `${x.getUTCMonth() + 1}월 ${x.getUTCDate()}일`; };
export const dow = (d) => '일월화수목금토'[new Date(parse(d)).getUTCDay()] + '요일';
export const full = (d) => `${md(d)} ${dow(d)}`;
export const ymd = (d) => `${d.slice(0, 4)}년 ${md(d)}`;
export const RANK = ['1등', '2등', '꼴등'];
export const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);

/** 맥주 라운드로 그 판에서만 달라지는 개수 */
export function beerShift(beers, step, ids) {
  const o = Object.fromEntries(ids.map((i) => [i, 0]));
  for (const b of beers) { o[b.rank[0]] -= step; o[b.rank[2]] += step; }
  return o;
}
/** 당구 결과로 달라진 다음 다마 수. 정해 둔 범위를 넘지 않는다. */
export function after(count, rank, r) {
  const n = { ...count };
  n[rank[0]] = Math.min(r.hi, n[rank[0]] + r.win);
  n[rank[2]] = Math.max(r.lo, n[rank[2]] - r.win);
  return n;
}
/** 승부 목록의 순위와 승점, 맥주를 센다. 전체와 해마다의 통계가 같은 계산을 쓴다. */
function tally(games, ids, step) {
  const zero = () => Object.fromEntries(ids.map((i) => [i, [0, 0, 0]])), pool = zero(), beer = zero(); let rounds = 0;
  for (const g of games) {
    g.rank.forEach((id, k) => pool[id][k]++);
    for (const b of g.beers) { rounds++; b.rank.forEach((id, k) => beer[id][k]++); }
  }
  const point = (id) => pool[id][0] * 3 + pool[id][1], sway = (id) => (beer[id][2] - beer[id][0]) * step;
  return {
    games, pool, beer, rounds, point, sway,
    byPoint: [...ids].sort((a, b) => point(b) - point(a) || pool[b][0] - pool[a][0]),
    byBeer: [...ids].sort((a, b) => beer[b][0] - beer[a][0] || beer[a][2] - beer[b][2]),
  };
}
export function derive(st) {
  const ids = st.members.map((m) => m.id), r = st.rules;
  let now = Object.fromEntries(st.members.map((m) => [m.id, m.base]));
  const track = [now];
  const games = [...st.games].sort((a, b) => (a.on === b.on ? a.seq - b.seq : a.on < b.on ? -1 : 1)).map((g) => {
    const start = now; now = after(now, g.rank, r); track.push(now);
    return { ...g, start, next: now, shift: beerShift(g.beers, r.beer, ids) };
  });
  /** 그해의 통계. 다마 수 변화는 그해 첫 승부 직전부터 그린다. */
  const year = (y) => { const own = games.filter((g) => g.on.startsWith(y)); return { ...tally(own, ids, r.beer), track: own.length ? [own[0].start, ...own.map((g) => g.next)] : [now] }; };
  return { ...tally(games, ids, r.beer), now, track, year, years: [...new Set([st.today.slice(0, 4), ...games.map((g) => g.on.slice(0, 4))])].sort().reverse() };
}
/** 가장 많이 한 사람들. 같으면 함께 보여준다. */
export function most(table, k, ids) { const n = Math.max(...ids.map((i) => table[i][k])); return n ? { n, who: ids.filter((i) => table[i][k] === n) } : null; }

// 공휴일. 2026년 5월에 시행된 '관공서의 공휴일에 관한 규정'을 따른다. 음력 날짜는 해마다 달라서 적어 둔다: 설날, 부처님오신날, 추석
const LUNAR = { 2026: '02-17 05-24 09-25', 2027: '02-07 05-13 09-15', 2028: '01-27 05-02 10-03', 2029: '02-13 05-20 09-22', 2030: '02-03 05-09 09-12', 2031: '01-23 05-28 10-01', 2032: '02-11 05-16 09-19', 2033: '01-31 05-06 09-08', 2034: '02-19 05-25 09-27', 2035: '02-08 05-15 09-16' };
const FIXED = [['01-01', '신정'], ['03-01', '삼일절', 1], ['05-01', '노동절', 1], ['05-05', '어린이날', 1], ['06-06', '현충일'], ['07-17', '제헌절', 1], ['08-15', '광복절', 1], ['10-03', '개천절', 1], ['10-09', '한글날', 1], ['12-25', '성탄절', 1]];
const years = {};
/** 그해의 공휴일과 대체공휴일. { '2027-01-01': '신정' } */
export function holidays(y) {
  if (years[y]) return years[y];
  const o = {}, one = FIXED.map(([d, n, sub]) => [`${y}-${d}`, n, sub]), add = (on, n) => { o[on] = o[on] ? `${o[on]}, ${n}` : n; }, day = (on) => new Date(parse(on)).getUTCDay(), next = (on, k = 1) => iso(parse(on) + k * DAY);
  const [seol, buddha, moon] = LUNAR[y]?.split(' ').map((d) => `${y}-${d}`) ?? [], sets = [[seol, '설날'], [moon, '추석']].filter((x) => x[0]).map(([on, n]) => [[next(on, -1), on, next(on)], n]);
  if (buddha) one.push([buddha, '부처님오신날', 1]);
  one.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  for (const [ds, n] of sets) ds.forEach((d, i) => add(d, i === 1 ? n : `${n} 연휴`));
  for (const [on, n] of one) add(on, n);
  const free = (on) => { let d = next(on); while (o[d] || day(d) % 6 === 0) d = next(d); add(d, '대체공휴일'); };
  // 설날과 추석은 일요일이나 다른 공휴일과 겹칠 때, 나머지는 토요일이나 일요일이나 서로 겹칠 때 하루를 더 쉰다. 신정과 현충일은 없다.
  for (const [ds] of sets) if (ds.some((d) => day(d) === 0 || one.some((x) => x[0] === d))) free(ds[2]);
  one.forEach(([on, , sub], i) => { if (sub && !sets.some((x) => x[0].includes(on)) && (day(on) % 6 === 0 || one[i - 1]?.[0] === on)) free(on); });
  return (years[y] = o);
}
