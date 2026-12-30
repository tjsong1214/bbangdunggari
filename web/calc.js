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
export function derive(st) {
  const ids = st.members.map((m) => m.id), r = st.rules;
  let now = Object.fromEntries(st.members.map((m) => [m.id, m.base]));
  const track = [now], zero = () => Object.fromEntries(ids.map((i) => [i, [0, 0, 0]]));
  const pool = zero(), beer = zero(); let rounds = 0;
  const games = [...st.games].sort((a, b) => (a.on === b.on ? a.seq - b.seq : a.on < b.on ? -1 : 1)).map((g) => {
    const start = now; now = after(now, g.rank, r); track.push(now);
    g.rank.forEach((id, k) => pool[id][k]++);
    for (const b of g.beers) { rounds++; b.rank.forEach((id, k) => beer[id][k]++); }
    return { ...g, start, next: now, shift: beerShift(g.beers, r.beer, ids) };
  });
  const point = (id) => pool[id][0] * 3 + pool[id][1], sway = (id) => (beer[id][2] - beer[id][0]) * r.beer;
  return {
    games, now, track, pool, beer, rounds, point, sway,
    byPoint: [...ids].sort((a, b) => point(b) - point(a) || pool[b][0] - pool[a][0]),
    byBeer: [...ids].sort((a, b) => beer[b][0] - beer[a][0] || beer[a][2] - beer[b][2]),
  };
}
/** 가장 많이 한 사람들. 같으면 함께 보여준다. */
export function most(table, k, ids) { const n = Math.max(...ids.map((i) => table[i][k])); return n ? { n, who: ids.filter((i) => table[i][k] === n) } : null; }
