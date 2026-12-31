import { derive } from './calc.js';
import { makeViews } from './views.js';

// 소개 페이지 안에서 앱 화면 하나를 예시 기록으로 그린다. 이름과 소개 글은 소개 페이지가 받아 둔 것을 쓴다.
const { members, rules, guide } = parent.intro ?? {};
const TODAY = '2027-03-20';
const GAMES = [['01-04', 132], ['01-15', 213], ['01-29', 321], ['02-05', 312], ['02-19', 123], ['02-26', 231], ['03-05', 132], ['03-12', 312]];
const three = (n) => [...String(n)].map(Number), BEER = [213, 231, 321, 213, 132, 213, 231, 321];
const games = GAMES.map(([d, r], i) => ({ id: `g${i}`, on: `2027-${d}`, seq: 1, by: 1 + i % 3, venue: '단골 당구장', bar: '골목 호프', rank: three(r), beers: [{ rank: three(BEER[i]), cans: 1 }, ...(i % 2 ? [{ rank: three(BEER[(i + 3) % 8]), cans: 1 }] : [])], photos: [] }));
const duel = { id: 'd', on: '2027-03-27', from: 3, venue: '단골 당구장', say: guide?.says[0], replies: { 1: true } };
const draft = { id: null, on: TODAY, venue: '단골 당구장', bar: '', rank: [2, 1, 3], beers: [{ rank: [2, 3, 1], cans: 1 }] };

const s = { token: '1', invite: 'x', st: { today: TODAY, me: { id: 1, admin: true }, members, rules, guide, games, duels: [duel] }, d: null, tab: 'home', page: null, cal: null, ask: null, draft: null, edit: null, guide: { id: null, pose: 0 }, stat: 'pool', latest: 0, updating: '', inApp: false, android: false, offline: false, busy: false, msg: '', names: members, who: null, pin: '', done: false, push: 'on' };
s.newEdit = () => ({ base: Object.fromEntries(members.map((m) => [m.id, m.base])), ...rules });
const SHOW = {
  name: { token: null }, pin: { token: null, who: members?.[1], pin: '1234' },
  home: {}, record: { page: { name: 'record' }, draft }, beer: { page: { name: 'beer', rank: [2, 3, 1], cans: 1 }, draft: { ...draft, beers: [] } }, result: { page: { name: 'result', id: 'g7' } },
  log: { tab: 'log' }, day: { page: { name: 'day', id: 'g7' } }, cal: { tab: 'log', cal: { k: 2027 * 12 + 2, day: '2027-03-27' } },
  duel: { page: { name: 'duel', on: '2027-03-27', venue: '단골 당구장', say: 0 } }, invite: { page: { name: 'invite', id: 'd' } },
  pool: { tab: 'stats' }, sway: { tab: 'stats', stat: 'beer' },
  trio: { tab: 'guide' }, who: { tab: 'guide', guide: { id: 3, pose: 0 } }, settings: { tab: 'settings' }, rules: { page: { name: 'rules' } },
};
if (members) {
  const name = location.hash.slice(1);
  s.d = derive(s.st); s.before = () => s.d.now;
  Object.assign(s, SHOW[name] ?? {});
  const view = makeViews(s);
  document.getElementById('app').innerHTML = s.token ? view.main() : view.login(false, false);
  document.body.inert = true;
}
