// 빵둥가리 당구장 자동 백업
// 처음 한 번만 start를 실행하면, 그다음부터 매일 새벽 5시쯤 스스로 확인해서 저장합니다.
function start() {
  const box = PropertiesService.getScriptProperties();
  DriveApp.getFolderById(FOLDER); // 저장할 폴더가 있는지 먼저 본다
  if (!box.getProperty('key')) {
    const key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    const r = ask(key, { action: 'pair', code: CODE });
    if (r.status !== 200) throw new Error(r.status === 403 ? '연결 번호가 지났거나 이미 쓰였습니다. Claude에게 새 번호를 달라고 해주세요.' : '연결하지 못했습니다. 잠시 뒤 다시 실행해 주세요. (' + r.status + ')');
    box.setProperty('key', key);
  }
  ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === 'backup').forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('backup').timeBased().everyDays(1).atHour(5).inTimezone(ZONE).create();
  backup();
  console.log('연결과 첫 저장을 마쳤습니다. 이제 매일 새벽에 저절로 확인합니다.');
}

const FOLDER = '__FOLDER__'; // 사본을 넣을 드라이브 폴더
const CODE = '__CODE__'; // 처음 연결할 때 한 번만 쓰는 번호
const SERVER = 'https://tvipnuqykhlqhzkijhfo.supabase.co/functions/v1/bbd-backup';
const ZONE = 'Asia/Seoul', KEEP = 30, NAME = '빵둥가리 전체 기록 ', SHEET = '빵둥가리 승부 기록', PHOTOS = '승부 사진';

function ask(key, body) {
  const r = UrlFetchApp.fetch(SERVER, { method: 'post', contentType: 'application/json', headers: { 'x-backup-key': key }, payload: JSON.stringify(body), muteHttpExceptions: true });
  return { status: r.getResponseCode(), text: r.getContentText('UTF-8') };
}

function backup() {
  const box = PropertiesService.getScriptProperties(), key = box.getProperty('key');
  if (!key) throw new Error('먼저 start를 실행해 주세요.');
  const r = ask(key, { action: 'data' });
  if (r.status !== 200) throw new Error('기록을 받지 못했습니다. (' + r.status + ')');
  const got = JSON.parse(r.text), data = got.data, text = JSON.stringify(data, null, 1);
  const folder = DriveApp.getFolderById(FOLDER);
  const mark = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8));
  const copies = list(folder, (n) => /^빵둥가리 전체 기록 \d{4}-\d{2}-\d{2}\.json$/.test(n)).sort((a, b) => (a.getName() < b.getName() ? 1 : -1));
  const changed = mark !== box.getProperty('mark') || !copies.length;
  if (changed) {
    const name = NAME + Utilities.formatDate(new Date(), ZONE, 'yyyy-MM-dd') + '.json', same = copies.find((f) => f.getName() === name);
    if (same) same.setContent(text); else copies.unshift(folder.createFile(name, text, 'application/json'));
    copies.slice(KEEP).forEach((f) => f.setTrashed(true)); // 이 프로그램이 만든 오래된 사본만 휴지통으로
  }
  photos(folder, got.photos);
  sheet(folder, box, data, changed);
  box.setProperty('mark', mark); // 모두 끝난 다음에 적어야, 도중에 멈추면 다음 날 다시 한다
  console.log(changed ? '바뀐 기록을 저장했습니다.' : '바뀐 기록이 없습니다.');
}

function list(folder, ok) {
  const out = [], it = folder.getFiles();
  while (it.hasNext()) { const f = it.next(); if (ok(f.getName())) out.push(f); }
  return out;
}

/** 새 사진만 받는다. 앱에서 지운 사진도 여기에는 남는다. */
function photos(folder, all) {
  if (!all.length) return;
  const it = folder.getFoldersByName(PHOTOS), box = it.hasNext() ? it.next() : folder.createFolder(PHOTOS);
  const have = new Set(list(box, () => true).map((f) => f.getName().replace(/^.*_/, '')));
  for (const p of all) if (!have.has(p.name.replace(/^.*_/, ''))) box.createFile(UrlFetchApp.fetch(p.url).getBlob().setName(p.name));
}

/** 사람이 읽기 쉬운 표. 언제나 같은 시트 하나를 최신으로 고친다. */
function sheet(folder, box, data, changed) {
  let book = null;
  try { const id = box.getProperty('sheet'); if (id && !DriveApp.getFileById(id).isTrashed()) book = SpreadsheetApp.openById(id); } catch (e) { book = null; }
  if (!book) {
    book = SpreadsheetApp.create(SHEET); DriveApp.getFileById(book.getId()).moveTo(folder); book.setSpreadsheetTimeZone(ZONE);
    book.getSheets()[0].setName('승부 기록'); book.insertSheet('맥주 빨리 먹기', 1); box.setProperty('sheet', book.getId()); changed = true;
  }
  const main = book.getSheetByName('승부 기록') || book.insertSheet('승부 기록', 0), beer = book.getSheetByName('맥주 빨리 먹기') || book.insertSheet('맥주 빨리 먹기');
  const t = tables(data);
  if (changed || main.getLastRow() < 5) { fill(main, t.main, 4); fill(beer, t.beer, 1); main.setFrozenRows(4); beer.setFrozenRows(1); }
  main.getRange(1, 1, 2, 2).setValues([['현재 다마 수', t.now], ['마지막 확인', Utilities.formatDate(new Date(), ZONE, 'yyyy-MM-dd HH:mm')]]);
  main.getRange(1, 1, 2, 1).setFontWeight('bold');
}
function fill(sh, rows, top) {
  sh.clear();
  const w = rows[0].length, all = sh.getRange(top, 1, rows.length, w);
  all.setNumberFormat('@').setValues(rows).setVerticalAlignment('middle').setHorizontalAlignment('center');
  sh.getRange(top, 1, 1, w).setFontWeight('bold').setBackground('#F9BFCE').setFontColor('#2F3F5C');
  for (let i = 1; i <= w; i++) sh.setColumnWidth(i, i === 1 ? 110 : /장소|당구장/.test(rows[0][i - 1]) ? 170 : 92);
}

/** 앱과 같은 방법으로 다마 수를 계산해 표로 만든다. 최근 게임이 위에 온다. */
function tables(data) {
  const nick = Object.fromEntries(data.members.map((m) => [m.id, m.nick])), ids = data.members.map((m) => m.id), s = data.settings;
  const safe = (v) => { const x = String(v == null ? '' : v); return /^[=+\-@]/.test(x) ? "'" + x : x; };
  let now = Object.fromEntries(data.members.map((m) => [m.id, m.base]));
  const main = [], beer = [];
  for (const g of data.games) {
    const before = now; now = Object.assign({}, now);
    now[g.first] = Math.min(s.hi, now[g.first] + s.win); now[g.third] = Math.max(s.lo, now[g.third] - s.win);
    main.unshift([g.played_on, '일월화수목금토'[new Date(g.played_on + 'T00:00:00Z').getUTCDay()], safe(g.venue), nick[g.first], nick[g.second], nick[g.third], ...ids.map((i) => String(before[i])), ...ids.map((i) => String(now[i])), safe(g.bar), String(g.beers.length), nick[g.made_by] || '']);
    beer.unshift(...g.beers.map((b) => [g.played_on, String(b.round), nick[b.first], nick[b.second], nick[b.third], String(b.cans)]));
  }
  return {
    now: ids.map((i) => nick[i] + ' ' + now[i] + '개').join(', '),
    main: [['날짜', '요일', '당구장', '1등', '2등 (게임비)', '꼴등 (2차)', ...ids.map((i) => nick[i] + ' 그날'), ...ids.map((i) => nick[i] + ' 다음'), '2차 장소', '맥주 라운드', '기록한 사람'], ...main],
    beer: [['날짜', '라운드', '1등', '2등', '꼴등', '캔 수'], ...beer],
  };
}
