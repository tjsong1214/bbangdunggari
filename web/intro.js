import { move } from './motion.js';
import { esc } from './views.js';

const API = 'https://tvipnuqykhlqhzkijhfo.supabase.co/functions/v1/bbd';
const APK = 'https://github.com/tjsong1214/bbangdunggari/releases/latest/download/bbangdunggari.apk';
const V = document.querySelector('meta[name="version"]').content, art = (a, p) => `./art/${a}-${p}.svg${V === 'dev' ? '' : `?v=${V}`}`;
const main = document.getElementById('main'), code = new URLSearchParams(location.hash.slice(1)).get('i')?.match(/^[\w-]{8,64}$/)?.[0];
const LINK = `${location.origin}${location.pathname.replace(/[^/]*$/, '')}#i=${code}`;
const kakao = /KAKAOTALK/i.test(navigator.userAgent);
let os = /Android/i.test(navigator.userAgent) ? 'android' : 'iphone', copied = '';
const POSE = [['base', '기본'], ['win', '1등'], ['even', '2등'], ['lose', '꼴등'], ['drink', '맥주']];
const end = (w) => (w.charCodeAt(w.length - 1) - 0xAC00) % 28 > 0, sub = (w) => esc(w) + (end(w) ? '이' : '가');

const phone = ([id, cap]) => `<figure><div class="phone"><div><iframe src="./demo.html#${id}" title="${esc(cap)} 화면 예시" loading="lazy" tabindex="-1"></iframe></div></div><figcaption>${esc(cap)}</figcaption></figure>`;
const look = (tone, h, lead, list, shots, more = '') => `<section class="band ${tone}"><div class="wrap look"><div><h2>${h}</h2><p>${lead}</p><ul>${list.map((t) => `<li>${t}</li>`).join('')}</ul></div><div><div class="shots${shots.length > 2 ? ' three' : ''}">${shots.map(phone).join('')}</div>${more}</div></div></section>`;

function page({ members: M, rules: R, guide: G }) {
  const [B, D, K] = M, boss = esc(B.nick);
  const looks = [
    look('', '처음 한 번만 로그인', '이름을 고르고 비밀번호 여섯 자리를 누르면 끝이에요.', ['다음부터는 앱을 열면 바로 홈이 나와요', '이름 하나에 휴대폰 한 대라서 다른 사람이 내 이름으로 들어올 수 없어요', '초대 링크와 비밀번호가 둘 다 있어야 들어올 수 있어요'], [['name', '이름 고르기'], ['pin', '비밀번호']]),
    look('sky', '홈', '지금 몇 개 놓고 치는지가 가장 크게 보여요.', ['세 사람의 현재 다마 수와, 처음보다 몇 개 늘고 줄었는지', '승부 기록하기와 결투 신청하기 버튼', '다가오는 결투 날짜와 친구들의 답', '지난번 승부의 순위, 게임비와 2차를 낸 사람', '캐릭터를 누르면 폴짝 뛰어요'], [['home', '홈']]),
    look('', '승부 기록', '당구가 끝나면 1등과 2등만 누르세요. 꼴등은 저절로 정해져요.', ['다음 다마 수, 게임비와 2차 낼 사람이 바로 나와요', `맥주 빨리 먹기는 라운드를 몇 번이든 추가할 수 있고, 그 자리에서 몇 개로 칠지 보여줘요`, '당구장과 2차 장소, 지난 날짜도 적을 수 있어요', '쓰다가 앱을 닫아도 내용이 남아 있어요', '저장하면 1등 발표! 나머지 두 사람도 앱을 열 때 한 번씩 봐요'], [['record', '순위 고르기'], ['beer', '맥주 빨리 먹기'], ['result', '1등 발표']]),
    look('blush', '기록', '지금까지 친 게임이 해와 달로 나뉘어 있어요.', ['게임을 누르면 케이크 시상대에 셋이 올라서요', '그날 친 다마 수, 게임비, 2차, 맥주 라운드까지 다시 볼 수 있어요', '한 게임에 사진을 9장까지 올릴 수 있어요', '내가 올린 기록과 사진은 고치거나 지울 수 있어요', '같은 날 두 명이 따로 올리면 저장하기 전에 먼저 물어봐요'], [['log', '기록 목록'], ['day', '게임 자세히 보기']]),
    look('', '달력과 결투 신청', '치고 싶은 날을 골라 결투를 신청하세요.', ['이긴 날에는 1등 캐릭터가 달력에 나와요', '토요일은 파란색, 일요일과 공휴일은 빨간색이에요', '날짜와 당구장, 한마디를 골라 보내면 두 친구에게 알림이 가요', '받은 사람은 ‘받아들이기’나 ‘그날은 어려워요’로 답해요', '누가 답했는지 홈에서 바로 보여요'], [['cal', '달력'], ['duel', '결투 신청'], ['invite', '결투장']],
      `<div class="note"><img src="${art(K.art, 'head')}" alt=""><div><b>${esc(K.nick)}</b><span>결투 신청!<br>${esc(G.says[0])}</span></div><small>지금</small></div>`),
    look('sky', '통계', '당구와 맥주를 따로 볼 수 있어요.', ['당구: 1등 3점, 2등 1점으로 매긴 승점 순위', '다마 수 변화를 한 사람씩 그려서 언제 오르내렸는지 보여줘요', '게임비와 2차를 가장 많이 낸 사람', '맥주: 라운드마다 더하고 뺀 다마 수 합계와 순위'], [['pool', '당구'], ['sway', '맥주']]),
    look('blush', esc(G.tab), '셋을 소개하는 탭이에요. 이름 이야기와 로고도 여기 있어요.', ['캐릭터마다 다섯 가지 표정을 볼 수 있어요', '다마 수, 승점, 게임비와 2차를 낸 횟수', '가장 최근에 1등 한 날의 발표를 다시 볼 수 있어요'], [['trio', '셋이 함께'], ['who', '한 명씩']]),
    look('', '설정과 우리 룰', '숫자와 규칙을 한곳에서 볼 수 있어요.', ['우리 룰이 그림과 함께 정리되어 있어요', '결투 알림이 잘 오는지 시험해 볼 수 있어요', `시작 다마 수와 규칙은 ${boss}만 바꿀 수 있어요`], [['settings', '설정'], ['rules', '우리 룰']]),
  ];
  const right = (t, all, note = '') => `<tr><th scope="row">${t}</th><td class="${all ? '' : 'no'}">${all ? '<i role="img" aria-label="가능"></i>' : note}</td><td><i role="img" aria-label="가능"></i></td></tr>`;
  return `<nav class="menu" aria-label="차례"><div class="wrap">${[['about', '소개'], ['cast', '캐릭터'], ['rules', '규칙'], ['screens', '화면'], ['start', '시작'], ['install', '설치']].map(([id, t]) => `<button data-go="${id}">${t}</button>`).join('')}</div></nav>
<section class="band" id="about"><div class="wrap"><h2>어떤 앱인가요?</h2><p>당구를 치고 나면 누가 게임비를 내고, 누가 2차를 사고, 다음엔 몇 개로 칠지 헷갈리죠. 순위만 누르면 앱이 전부 정리해 줘요.</p>
<ol class="flow"><li><img src="${art(B.art, 'base')}" alt=""><h3>당구를 치고</h3><p>평소처럼 한 게임. 치는 동안 맥주 빨리 먹기도 적어요.</p></li><li><img src="${art(D.art, 'win')}" alt=""><h3>순위를 누르면</h3><p>1등부터 차례로 두 번이면 끝나요.</p></li><li><img src="${art(K.art, 'drink')}" alt=""><h3>다음이 정해져요</h3><p>다음 다마 수와 게임비, 2차 살 사람이 바로 나와요.</p></li></ol>
<ul class="facts"><li><b>우리 셋만</b><span>초대받은 사람만 들어올 수 있어요</span></li><li><b>무료, 광고 없음</b><span>친목용으로 만든 앱이에요</span></li><li><b>지난 기록도 그대로</b><span>예전에 친 게임부터 이어져요</span></li><li><b>아이폰과 안드로이드</b><span>둘 다 앱처럼 쓸 수 있어요</span></li></ul></div></section>
<section class="band sky" id="cast"><div class="wrap"><h2>캐릭터</h2><p>표정을 눌러보세요. 순위에 따라 앱 곳곳에서 이 모습으로 나와요.</p>
<ul class="cast">${M.map((m) => `<li data-who="${m.id}"><div class="pic"><img src="${art(m.art, 'base')}" alt="${esc(m.nick)}"></div><h3>${esc(m.nick)}</h3><p class="tag">${esc(G.who[m.id].tag)}</p><p class="story">${esc(G.who[m.id].story)}</p><div class="pose">${POSE.map(([p, t], i) => `<button data-pose="${p}" aria-pressed="${!i}">${t}</button>`).join('')}</div></li>`).join('')}</ul>
<div class="born"><p class="j">${M.map((m) => `<span>${esc(m.nick.slice(0, -1))}<b class="acc" style="font-weight:400">${esc(m.nick.slice(-1))}</b></span>`).join('')}</p><p>${esc(G.born)}</p></div></div></section>
<section class="band" id="rules"><div class="wrap"><h2>우리 룰</h2><p>한 게임으로 셋의 역할과 다음 다마 수가 정해져요. 계산은 앱이 해요.</p>
<ol class="rank"><li><img src="${art(D.art, 'win')}" alt=""><h3>1등</h3><p class="big">+${R.win}개</p><p>공짜! 대신 다음엔 어려워져요</p></li><li><img src="${art(B.art, 'even')}" alt=""><h3>2등</h3><p class="big">그대로</p><p>게임비를 내요</p></li><li><img src="${art(K.art, 'lose')}" alt=""><h3>꼴등</h3><p class="big">−${R.win}개</p><p>2차를 사고, 다음엔 쉬워져요</p></li></ol>
<div class="pint"><div><h3>맥주 빨리 먹기</h3><p class="soft">당구 치는 중에 해요. 결과는 <b class="acc">그 게임에만</b> 쓰고, 다음 다마 수에는 이어지지 않아요. 라운드는 몇 번이든 할 수 있어요.</p></div><ol><li><img src="${art(B.art, 'drink')}" alt=""><b class="acc">−${R.beer}개</b><span>제일 빨리</span></li><li><img src="${art(D.art, 'drink')}" alt=""><b>그대로</b><span>두 번째</span></li><li><img src="${art(K.art, 'drink')}" alt=""><b>+${R.beer}개</b><span>꼴등</span></li></ol></div></div></section>
<section class="band tint" id="screens" style="padding-bottom:clamp(28px,4vw,48px)"><div class="wrap"><h2>화면 둘러보기</h2><p>로그인부터 설정까지, 화면마다 무엇을 할 수 있는지 모았어요.</p><p class="sample">화면은 실제 앱이고, 안에 있는 기록은 예시예요. 휴대폰에서는 옆으로 밀어 보세요.</p></div></section>
${looks.join('')}
<section class="band blush"><div class="wrap"><h2>누가 무엇을 할 수 있나요?</h2><table class="who"><thead><tr><th scope="col">할 수 있는 일</th><th scope="col">${esc(D.nick)}, ${esc(K.nick)}</th><th scope="col">${boss}</th></tr></thead><tbody>${right('새 승부 기록하기', 1)}${right('사진 올리기', 1)}${right('결투 신청하고 답하기', 1)}${right('기록과 사진 고치기, 지우기', 0, '본인 것만')}${right('규칙과 시작 다마 수 바꾸기', 0, '보기만')}</tbody></table></div></section>
<section class="band"><div class="wrap"><h2>알아두면 좋은 것</h2><ul class="more"><li><b>인터넷이 없을 때</b><span>마지막으로 받은 기록은 볼 수 있어요. 저장은 연결된 뒤에 해요.</span></li><li><b>탭 넘기기</b><span>화면을 옆으로 밀면 옆 탭으로 가요.</span></li><li><b>뒤로가기 (안드로이드)</b><span>홈으로 돌아가고, 홈에서 누르면 종료할지 물어봐요.</span></li><li><b>업데이트</b><span>화면은 저절로 바뀌어요. 안드로이드 앱이 새로 나오면 홈에서 한 번 눌러 업데이트해요.</span></li></ul></div></section>
<section class="band sky" id="start"><div class="wrap start"><div class="date" role="img" aria-label="2027년 1월 4일 월요일"><span>2027년 1월</span><b>4</b><small>월요일</small></div><div><h2>1월 4일 모임부터 시작해요</h2><p>지난 게임까지의 다마 수를 그대로 이어받아 시작해요.</p><ol><li><b>모임 전까지</b><br>앱을 설치하고 로그인한 다음 알림을 허용해 주세요.</li><li><b>한 번 해보기</b><br>결투 신청을 하나 보내서 알림이 오는지 같이 확인해요.</li><li><b>모임 날</b><br>당구가 끝나면 셋 중 아무나 한 명만 기록하면 돼요.</li></ol></div></div></section>
<section class="band" id="install"><div class="wrap"><h2>설치 방법</h2><p>내 휴대폰을 고르고 차례대로 따라 해주세요. 비밀번호 여섯 자리는 ${sub(B.nick)} 따로 알려줘요.</p><div id="how"></div>
<div class="ask"><h3>자주 묻는 것</h3><details><summary>‘출처를 알 수 없는 앱’이라고 나와요</summary><p>스토어에 올리지 않고 우리끼리 쓰는 앱이라서 나와요. 허용하고 설치하면 돼요.</p></details><details><summary>이미 등록된 이름이라고 나와요</summary><p>이름 하나에 휴대폰 한 대만 쓸 수 있어요. 예전 휴대폰이 있으면 설정에서 로그아웃하고, 없으면 ${boss}에게 말해주세요.</p></details><details><summary>비밀번호를 틀렸더니 막혔어요</summary><p>여러 번 틀리면 15분 동안 막혀요. 조금 뒤에 다시 해주세요.</p></details><details><summary>결투 알림이 안 와요</summary><p>앱의 설정 탭에서 ‘결투 알림 시험해 보기’를 눌러보세요. 안드로이드는 알림이 15분쯤 늦게 올 수 있고, 아이폰은 iOS 16.4 이상에 홈 화면에 추가한 앱이어야 해요.</p></details></div></div></section>
<footer class="end"><div class="wrap" style="display:block;margin:0 auto"><h2>1월 4일에 만나요</h2><p style="margin-inline:auto">빵둥가리 당구장, 우리 셋의 친목용 앱</p></div><div>${[B, K, D].map((m) => `<img src="${art(m.art, 'win')}" alt="">`).join('')}</div></footer>`;
}

function how(M) {
  const copy = `<button class="btn sky" data-do="copy">초대 링크 복사하기</button><p class="ok" role="status">${copied}</p>`;
  const step = (h, p, more = '') => `<li><h4>${h}</h4><p>${p}</p>${more}</li>`, last = [M[os === 'iphone' ? 2 : 1].nick].map(esc)[0];
  const outer = kakao ? `<div class="warn"><b class="j" style="font-size:19px">카카오톡 안에서 보고 있어요</b><p>설치는 ${os === 'iphone' ? '사파리' : '크롬'}에서 해야 해요. 아래 버튼을 누르거나, 초대 링크를 복사해서 ${os === 'iphone' ? '사파리' : '크롬'} 주소창에 붙여 넣어주세요.</p><a class="btn" href="kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}">${os === 'iphone' ? '사파리' : '크롬'}에서 열기</a></div>` : '';
  const list = os === 'iphone' ? [
    step('초대 링크를 복사해요', '홈 화면에 만든 앱에서 한 번 더 쓰니까 먼저 복사해 주세요.', copy),
    step('사파리에서 초대 화면을 열어요', '이 소개 페이지가 아니라 초대 화면을 홈에 추가해야 해요.', `<a class="btn" href="./#i=${code}">초대 화면 열기</a>`),
    step('홈 화면에 추가해요', '공유 버튼(네모에서 위로 나온 화살표)을 누르고 ‘홈 화면에 추가’, ‘추가’를 차례로 눌러요. 공유 버튼이 안 보이면 점 세 개(···)를 먼저 눌러요. ‘웹 앱으로 열기’가 보이면 켜 두세요.'),
    step('새로 생긴 빵둥가리를 열어요', '빈칸에 복사한 링크를 붙여 넣고 ‘들어가기’를 눌러요.'),
    step('로그인해요', `${last} 이름을 고르고 비밀번호 여섯 자리를 누른 다음 ‘시작하기’를 눌러요.`),
    step('알림을 켜요', '홈에 ‘결투 알림 켜기’가 보이면 ‘켜기’를 누르고 허용해요. iOS 16.4 이상에서 돼요.'),
  ] : [
    step('설치 파일을 받아요', '크롬에서 열어주세요. 안드로이드 10 이상에서 쓸 수 있어요.', `<a class="btn" href="${APK}">설치 파일 받기</a>`),
    step('받은 파일을 눌러 설치해요', '‘출처를 알 수 없는 앱’ 안내가 나오면 허용해 주세요. 스토어를 거치지 않아서 나오는 안내예요.'),
    step('앱을 열어요', '설치가 끝나면 이 페이지로 돌아와서 아래 버튼을 눌러요. 앱이 바로 열려요.', `<a class="btn" href="bbd://join?i=${code}">앱에서 시작하기</a>`),
    step('로그인해요', `${last} 이름을 고르고 비밀번호 여섯 자리를 누른 다음 ‘시작하기’를 눌러요.`),
    step('알림을 허용해요', '알림을 보내도 되는지 물으면 ‘허용’을 눌러요. 그래야 결투 신청을 받을 수 있어요.'),
  ];
  document.getElementById('how').innerHTML = `${outer}<div class="tabs"><button data-os="iphone" aria-pressed="${os === 'iphone'}">아이폰</button><button data-os="android" aria-pressed="${os === 'android'}">안드로이드</button></div><ol class="do">${list.join('')}</ol>`;
}

const go = (id) => { const el = document.getElementById(id); if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY - 54, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
document.addEventListener('click', async (e) => {
  if (e.target.matches('.trio img, .cast .pic img')) return move(e.target, 'joy');
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.go) go(d.go);
  else if (d.pose) { const li = b.closest('[data-who]'), m = self.intro.members.find((x) => x.id === +li.dataset.who), img = li.querySelector('.pic img'); li.querySelectorAll('[data-pose]').forEach((x) => x.setAttribute('aria-pressed', x === b)); img.src = art(m.art, d.pose); move(img, { win: 'joy', lose: 'slump', drink: 'sip' }[d.pose] ?? 'nod'); }
  else if (d.os) { os = d.os; copied = ''; how(self.intro.members); }
  else if (d.do === 'copy') { try { await navigator.clipboard.writeText(LINK); copied = '복사했어요'; } catch { copied = '복사하지 못했어요. 단톡방의 초대 링크를 길게 눌러 복사해 주세요'; } how(self.intro.members); }
});

const tell = (t, again) => { main.innerHTML = `<div class="wait"><p>${t}</p>${again ? '<button class="btn" style="margin-top:18px">다시 불러오기</button>' : ''}</div>`; main.querySelector('button')?.addEventListener('click', load); };
async function load() {
  if (!code) return tell('단톡방에서 받은 소개 링크로 열어주세요. 우리 셋만 볼 수 있어요.');
  try {
    const r = await fetch(`${API}-intro`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ invite: code }) });
    if (r.status === 403) return tell('초대 링크가 바뀌었어요. 새 링크를 받아주세요.');
    if (!r.ok) throw new Error('server');
    self.intro = await r.json();
  } catch { return tell('불러오지 못했어요. 인터넷 연결을 확인해 주세요.', true); }
  main.innerHTML = page(self.intro); how(self.intro.members);
}
load();
