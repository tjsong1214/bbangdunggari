// 앱을 열 때 나오는 화면. 오픈 축하 세 가지와 평소 네 가지가 있고, 열 때마다 차례로 하나씩 보여준다.
// 어느 쪽을 쓸지는 서버 설정(guide.splash)의 open, daily, off로 정하므로 바꿀 때 새 버전을 올리지 않아도 된다.
const V = document.querySelector('meta[name="version"]')?.content, art = (n, p) => `./art/${n}-${p}.svg${V && V !== 'dev' ? `?v=${V}` : ''}`;
const img=(n,p,x,y,w,c='')=>`<img class="${c}" src="${art(n,p)}" alt="" style="left:${x}px;top:${y}px;width:${w}px;height:${w}px">`;
const go=(el,k,o)=>el.animate(k,{fill:'both',easing:'ease-out',...o});
const word=(t,y,c='')=>`<div class="mark ${c}" style="top:${y}px">${[...t].map(x=>`<span>${x}</span>`).join('')}</div>`;
const pop=(el,delay,d=340)=>go(el,[{opacity:0,transform:'scale(.3) translateY(24px)'},{opacity:1,transform:'scale(1.14) translateY(-5px)',offset:.65},{opacity:1,transform:'none'}],{duration:d,delay});
const out=(l,at)=>go(l,[{opacity:1},{opacity:0}],{duration:260,delay:at}).finished;
const INK=['#F39DB3','#B33C5E','#F2B632','#35AE8D','#4F8FC9','#FF8466'],LIGHT=['#FFC4D3','#FFD978','#9BE3CC','#A9D3FF','#FFB09B','#fff'];
const seed=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const line=(t,y,c='')=>`<div class="say ${c}" style="top:${y}px">${[...t].map(x=>`<span>${x}</span>`).join('')}</div>`;
// 셋의 자리: 이름, 왼쪽, 위, 크기, 그림자 폭
const TRIO=[['b',-14,462,166,74],['g',190,430,198,60],['d',109,484,144,54]];
const trio=()=>TRIO.map(([n,x,y,w,s])=>`<div class="sh" style="left:${x+w/2-s/2}px;top:${y+w*.968-5}px;width:${s}px"></div>`).join('')+TRIO.map(([n,x,y,w])=>img(n,'cheer',x,y,w,'pal')).join('');
/** 만세하며 뛴다. beats: [시작, 높이, 걸리는 시간] */
function hop(el,sh,beats,tilt){el.style.transformOrigin='50% 96%';beats.forEach(([at,h,d],i)=>{const r=i%2?-tilt:tilt;
 el.animate([{transform:'none',easing:'ease-out'},{transform:'scale(1.1,.86)',offset:.16,easing:'cubic-bezier(.2,.7,.4,1)'},{transform:`translateY(${-h}px) rotate(${r}deg) scale(.97,1.05)`,offset:.5,easing:'cubic-bezier(.6,0,.8,.4)'},{transform:'scale(1.12,.84)',offset:.84,easing:'ease-out'},{transform:'none'}],{duration:d,delay:at});
 sh.animate([{transform:'none'},{transform:'scaleX(1.1)',offset:.16},{transform:'scaleX(.55)',offset:.5},{transform:'scaleX(1.12)',offset:.84},{transform:'none'}],{duration:d,delay:at})})}
function cheer(l,start,all,high){const c=l.querySelectorAll('.pal'),sh=l.querySelectorAll('.sh');[0,2,1].forEach((who,i)=>{ // 왼쪽부터 차례로
 const at=start+i*150;go(c[who],[{transform:'translateY(440px)'},{transform:'translateY(-26px)',offset:.7},{transform:'none'}],{duration:440,delay:at,fill:'backwards'});go(sh[who],[{opacity:0},{opacity:0,offset:.6},{}],{duration:440,delay:at,fill:'backwards'});
 hop(c[who],sh[who],[[at+480,46,430],[at+930,58,450],...all.map((t,k)=>high?[t,k?44:150,k?440:640]:[t,k?64:92,k?480:560])],[5,7,6][who])})}
const wave=(el,at,gap=45)=>[...el.children].forEach((x,i)=>pop(x,at+i*gap,320));
/** 불꽃 한 발: 솟아올라 터지고 반짝이며 진다 */
function burst(g,t,{x,y,at,c,n=26,r=92,two},rnd){const up=430,k=t-at;if(k<-up||k>1250)return;
 if(k<0){const p=1+k/up,e=1-(1-p)**2,yy=620+(y-620)*e;g.strokeStyle=c;g.lineWidth=4;g.globalAlpha=.85;g.lineCap='round';g.beginPath();g.moveTo(x,yy+34*(1-e)+8);g.lineTo(x,yy);g.stroke();return}
 const p=k/1250,e=1-(1-p)**3,f=Math.max(0,p-.07),q=1-(1-f)**3;
 if(k<150){g.globalAlpha=(1-k/150)*.55;g.fillStyle='#fff';g.beginPath();g.arc(x,y,16+k*.22,0,7);g.fill()}
 for(let i=0;i<n;i++){const a=i/n*6.283+rnd()*.12,R=r*(i%2?1:.62)*(.94+rnd()*.12),gy=46*p*p,gq=46*f*f;g.globalAlpha=p<.55?1:Math.max(0,1-(p-.55)/.45)*(rnd()>.25||p<.7?1:.3);g.strokeStyle=g.fillStyle=i%2?c:two;g.lineWidth=i%2?4:3;g.lineCap='round';
  g.beginPath();g.moveTo(x+Math.cos(a)*R*q,y+Math.sin(a)*R*q+gq);g.lineTo(x+Math.cos(a)*R*e,y+Math.sin(a)*R*e+gy);g.stroke();g.beginPath();g.arc(x+Math.cos(a)*R*e,y+Math.sin(a)*R*e+gy,i%2?3.6:2.6,0,7);g.fill()}}
/** 색종이 한 조각. 힘차게 나갔다가 팔랑거리며 떨어진다 */
function bit(g,k,p){if(k<0)return;const s=k/1000,d=(1-Math.exp(-2.6*s))/2.6,x=p.x+p.vx*d+Math.sin(s*p.w+p.a)*9*Math.min(1,s*2),y=p.y+p.vy*d+150*s*s*.5+70*s;if(y>900)return;
 g.save();g.translate(x,y);g.rotate(p.a+s*p.r);g.scale(1,Math.cos(s*p.f+p.a));g.globalAlpha=1;g.fillStyle=p.c;if(p.o){g.beginPath();g.arc(0,0,4.5,0,7);g.fill()}else g.fillRect(-4.5,-7,9,14);g.restore()}
function shower(n,rnd,make){return Array.from({length:n},(_,i)=>({a:rnd()*6.28,r:(rnd()-.5)*9,f:5+rnd()*7,w:2+rnd()*3,c:INK[i%6],o:i%4===0,...make(i,rnd)}))}
/** 캔버스를 시간에 맞춰 그린다 */
function film(l,draw,end){const c=l.querySelector('canvas'),g=c.getContext('2d'),t0=performance.now(),{mx,my}=l.room,d=Math.min(2,devicePixelRatio||1)*l.k;c.style.cssText=`left:${-mx}px;top:${-my}px;width:${390+mx*2}px;height:${800+my*2}px`;c.width=(390+mx*2)*d;c.height=(800+my*2)*d;
 const step=()=>{if(!l.isConnected)return;const t=l.at??performance.now()-t0;g.setTransform(d,0,0,d,mx*d,my*d);g.globalAlpha=1;g.clearRect(-mx,-my,390+mx*2,800+my*2);draw(g,t);if(l.at!=null||t<end)requestAnimationFrame(step)};step()}
const END=3500,leave=l=>out(l.parentNode,END-260);
const OPEN = [
{ cls: 'night',
 html:`<canvas></canvas><div class="hill"></div>${line('빵둥가리 당구장의',236)}${line('오픈을 축하합니다!',278,'l')}${trio()}`,
 play(l){const B=[[92,150,480,0,1,100],[300,120,830,1,0,112],[196,92,1230,3,5,96],[66,112,1610,4,1,96],[322,168,1800,2,5,92],[195,128,2200,0,5,138],[84,172,2420,1,4,92],[310,96,2560,3,1,104]].map(([x,y,at,c,d,r])=>({x,y,at,c:LIGHT[c],two:LIGHT[d],r,n:r>120?40:28}));
  const sky=seed(7),stars=Array.from({length:34},()=>[-80+sky()*550,-60+sky()*390,.8+sky()*1.3,sky()*6]);
  film(l,(g,t)=>{g.fillStyle='#fff';stars.forEach(([x,y,r,a])=>{g.globalAlpha=.35+.35*Math.sin(t/260+a);g.beginPath();g.arc(x,y,r,0,7);g.fill()});B.forEach((b,i)=>burst(g,t,b,seed(i+1)))},END);
  const[a,b]=l.querySelectorAll('.say');wave(a,420,35);wave(b,760,50);cheer(l,60,[2130,2700]);return leave(l)}},
{ html:`<div class="hill"></div><svg class="flags" width="390" height="110" viewBox="0 0 390 110" style="left:0;top:0;overflow:visible"><path d="M-174 -76Q-90 -14 -10 18Q195 96 400 18Q480 -14 564 -76" fill="none" stroke="#2F3F5C" stroke-width="3"/>${[...Array(11)].map((_,i)=>{const t=(i+.5)/11,x=-10+410*t,y=18+156*t*(1-t),c=['#F39DB3','#fff','#F2B632','#8CC4F0','#FF8466'][i%5];return`<path d="M${x-15} ${y-1}H${x+15}L${x} ${y+30}Z" fill="${c}"/>`}).join('')}</svg><canvas></canvas>${line('빵둥가리 당구장의',190)}${line('오픈을 축하합니다!',232,'l')}${trio()}
 ${[0,1].map(i=>`<svg class="gun" width="92" height="92" viewBox="0 0 92 92" style="${i?'left:calc(298px + var(--mx))':'left:calc(0px - var(--mx))'};top:694px;overflow:visible"><g style="position:static" transform="${i?'translate(92 0) scale(-1 1)':''}"><path d="M8 88L38 22L72 56Z" fill="#F39DB3" stroke="#F39DB3" stroke-width="6" stroke-linejoin="round"/><path d="M26 49L46 71M17 69L26 79" stroke="#fff" stroke-width="8"/><ellipse cx="55" cy="39" rx="25" ry="11" transform="rotate(45 55 39)" fill="#B33C5E"/></g></svg>`).join('')}`,
 play(l){const R=seed(3),shot=(at,left,n)=>shower(n,R,(i,r)=>{const a=(left?-1.16:-1.98)+(r()-.5)*.72,v=1050+r()*1050;return{x:left?56-l.room.mx:334+l.room.mx,y:732,vx:Math.cos(a)*v,vy:Math.sin(a)*v,at:at+r()*70}}),P=[...shot(520,1,44),...shot(720,0,44),...shot(1500,0,40),...shot(1640,1,40),...shot(2420,1,46),...shot(2420,0,46)];
  film(l,(g,t)=>{P.forEach(p=>bit(g,t-p.at,p));[[1,520],[0,720],[0,1500],[1,1640],[1,2420],[0,2420]].forEach(([left,at])=>{const x=left?56-l.room.mx:334+l.room.mx;const k=(t-at)/190;if(k<0||k>1)return;g.globalAlpha=1-k;g.strokeStyle='#F2B632';g.lineWidth=5;g.lineCap='round';for(let i=0;i<8;i++){const a=i/8*6.28;g.beginPath();g.moveTo(x+Math.cos(a)*(14+22*k),732+Math.sin(a)*(14+22*k));g.lineTo(x+Math.cos(a)*(22+34*k),732+Math.sin(a)*(22+34*k));g.stroke()}})},END);
  const[u,v]=l.querySelectorAll('.gun'),kick=(e,at,x)=>e.animate([{transform:'none'},{transform:`translate(${x}px,12px) scale(.92)`,offset:.25},{transform:'none'}],{duration:260,delay:at});
  go(u,[{transform:'translate(-90px,60px)'},{transform:'none'}],{duration:300,delay:100});go(v,[{transform:'translate(90px,60px)'},{transform:'none'}],{duration:300,delay:160});
  setTimeout(()=>{[500,1620,2400].forEach(t=>kick(u,t-430,-8));[700,1480,2400].forEach(t=>kick(v,t-430,8))},430);
  go(l.querySelector('.flags'),[{transform:'translateY(-110px)'},{transform:'translateY(8px)',offset:.7},{transform:'none'}],{duration:480,delay:60});
  const[a,b]=l.querySelectorAll('.say');wave(a,500,35);wave(b,820,50);cheer(l,60,[2130,2700]);return leave(l)}},
{ html:`<div class="hill"></div><svg width="6" height="160" style="left:192px;top:0;overflow:visible" class="rope"><path d="M3 -120V160" stroke="#2F3F5C" stroke-width="4"/></svg><div class="ball" style="left:105px;top:92px;width:180px;height:220px;transform-origin:50% 0">${['L','R'].map((h,i)=>`<svg class="half" width="180" height="220" viewBox="0 0 180 220" style="left:0;top:0;overflow:visible;transform-origin:90px 62px"><defs><clipPath id="${h}ID)"><rect x="${i?90:0}" y="0" width="90" height="220"/></clipPath></defs><g style="position:static" clip-path="url(#${h}ID)"><circle cx="90" cy="134" r="76" fill="#F2B632"/><path d="M32 112Q44 76 78 66" fill="none" stroke="#FFE49A" stroke-width="10" stroke-linecap="round"/><circle cx="90" cy="134" r="36" fill="#fff"/><text x="90" y="153" text-anchor="middle" style="position:static" font-family="Jua" font-size="54" fill="#2F3F5C">1</text></g></svg>`).join('')}</div><canvas></canvas><div class="flag" style="left:33px;top:238px;width:324px;height:142px;transform-origin:50% 0;background:#fff;border-radius:0 0 18px 18px;box-shadow:0 6px 0 #F9BFCE"><div class="say" style="left:0;top:26px;width:324px;font-size:29px;line-height:40px">빵둥가리 당구장의</div><div class="say l" style="left:0;top:70px;width:324px;font-size:37px;line-height:48px">오픈을 축하합니다!</div></div>${trio()}`,
 play(l){const at=1560,R=seed(9),P=[...shower(120,R,(i,r)=>{const a=-1.57+(r()-.5)*5,v=260+r()*900;return{x:195+(r()-.5)*70,y:238,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.7,at:at+r()*420}}),...shower(50,R,(i,r)=>({x:-80+r()*550,y:-90,vx:(r()-.5)*80,vy:60,at:at+300+r()*900}))];
  film(l,(g,t)=>P.forEach(p=>bit(g,t-p.at,p)),END);
  const ball=l.querySelector('.ball'),[x,y]=l.querySelectorAll('.half'),f=l.querySelector('.flag');
  for(const e of[ball,l.querySelector('.rope')])go(e,[{transform:'translateY(-330px)'},{transform:'translateY(14px)',offset:.7},{transform:'none'}],{duration:520,delay:40,fill:'backwards'});
  [[620,-3]].forEach(([t,r])=>ball.animate([{transform:'none'},{transform:`rotate(${r}deg)`},{transform:`rotate(${-r*.6}deg)`},{transform:'none'}],{duration:270,delay:t}));
  const open=r=>[{transform:'none'},{transform:`rotate(${r*1.25}deg)`,offset:.45},{transform:`rotate(${r*.9}deg)`,offset:.72},{transform:`rotate(${r}deg)`}];go(x,open(74),{duration:620,delay:at});go(y,open(-74),{duration:620,delay:at});
  go(f,[{transform:'scaleY(0)',opacity:0},{transform:'scaleY(.1)',opacity:1,offset:.08},{transform:'scaleY(1.08)',opacity:1,offset:.62},{transform:'scaleY(.97)',opacity:1,offset:.82},{transform:'none',opacity:1}],{duration:560,delay:at+90});
  cheer(l,60,[at-320,2300,2790],1);return leave(l)}},
];
const DAILY = [
{ html:`<div class="hill"></div>${word('빵둥가리',176)}${word('당구장',242,'two')}${img('b','base',4,402,172)}${img('g','base',172,346,228)}${img('d','base',116,424,152)}`,
 play(l){const[w,t]=l.querySelectorAll('.mark'),s=[...w.children],[b,g,d]=l.querySelectorAll('img');
  const drop=(el,at,h)=>{el.style.transformOrigin='50% 96%';go(el,[{transform:`translateY(${-h}px) scale(.96,1.05)`,easing:'cubic-bezier(.5,0,.9,.6)'},{transform:'none',offset:.5},{transform:'scale(1.13,.84)',offset:.62},{transform:'scale(.96,1.06) translateY(-10px)',offset:.8},{transform:'none'}],{duration:520,delay:at})};
  drop(b,0,640);drop(d,230,640);drop(g,470,640);
  pop(s[0],250);pop(s[1],480);pop(s[2],720);pop(s[3],780);pop(t,930,360);
  go(l.querySelector('.hill'),[{transform:'none'},{transform:'translateY(9px)'},{transform:'none'}],{duration:170,delay:730,fill:'none'});
  return out(l.parentNode,1620)}},
{ html:`<div class="hill"></div>${word('빵둥가리',176)}${word('당구장',242,'two')}${img('b','base',258,428,136)}${img('d','base',166,432,134)}${img('g','base',-18,370,204)}`,
 play(l){const[w,t]=l.querySelectorAll('.mark'),[b,d,g]=l.querySelectorAll('img');g.style.transformOrigin='50% 55%';
  go(g,[{transform:'translateX(-330px) rotate(-560deg)',easing:'cubic-bezier(.3,.3,.5,1)'},{transform:'translateX(14px) rotate(14deg)',offset:.82},{transform:'none'}],{duration:980});
  const bump=(el,at,x,r)=>{el.style.transformOrigin='50% 96%';go(el,[{transform:'none'},{transform:`translate(${x}px,-34px) rotate(${r}deg)`,offset:.38},{transform:`translate(${x*.4}px,0) scale(1.08,.9)`,offset:.72},{transform:'none'}],{duration:460,delay:at})};
  bump(d,720,16,12);bump(b,810,14,14);pop(w,860);pop(t,1000);return out(l.parentNode,1700)}},
{ html:`<div class="hill"></div>${word('빵둥가리',206)}${word('당구장',272,'two')}<div style="left:0;top:380px;width:390px;height:130px;overflow:hidden">${img('b','head',48,22,92,'h')}${img('d','head',149,24,92,'h')}${img('g','head',246,10,104,'h')}</div><div style="left:45px;top:536px;width:300px;height:12px;border-radius:6px;background:#fff"></div><div class="gauge" style="left:45px;top:536px;width:300px;height:12px;border-radius:6px;background:#F39DB3;transform-origin:0 50%"></div><svg class="ball" width="46" height="46" viewBox="0 0 46 46" style="left:22px;top:519px"><circle cx="23" cy="23" r="22" fill="#F2B632"/><circle cx="23" cy="23" r="12" fill="#fff"/><text x="23" y="29" text-anchor="middle" font-family="Jua" font-size="17" fill="#2F3F5C" style="position:static">1</text></svg>`,
 play(l){const[w,t]=l.querySelectorAll('.mark'),h=l.querySelectorAll('.h'),e='cubic-bezier(.4,.1,.5,1)';
  go(l.querySelector('.gauge'),[{transform:'scaleX(0)'},{transform:'none'}],{duration:1250,easing:e});go(l.querySelector('.ball'),[{transform:'rotate(0)'},{transform:'translateX(300px) rotate(750deg)'}],{duration:1250,easing:e});
  h.forEach((x,i)=>go(x,[{transform:'translateY(130px)'},{transform:'translateY(-12px)',offset:.62},{transform:'none'}],{duration:400,delay:[190,430,730][i]}));
  pop(w,60);pop(t,180);h.forEach((x,i)=>go(x,[{transform:'none'},{transform:'translateY(-16px)'},{transform:'none'}],{duration:280,delay:1290+i*60,fill:'none'}));return out(l.parentNode,1700)}},
{ html:`<div class="hill"></div>${word('빵둥가리',122)}${word('당구장',188,'two')}<svg width="190" height="210" viewBox="0 0 190 210" style="left:104px;top:274px;overflow:visible"><defs><clipPath id="ID"><path d="M14 10H134V190a14 14 0 0 1-14 14H28a14 14 0 0 1-14-14Z"/></clipPath></defs><path d="M134 54h26a18 18 0 0 1 18 18v56a18 18 0 0 1-18 18h-26" fill="none" stroke="#fff" stroke-width="13"/><path d="M14 10H134V190a14 14 0 0 1-14 14H28a14 14 0 0 1-14-14Z" fill="#fff" opacity=".75"/><g clip-path="url(#ID)" style="position:static"><g class="beer" style="position:static"><rect x="0" y="32" width="150" height="240" fill="#F2B632"/><rect x="0" y="32" width="150" height="16" fill="#FFD978"/></g><path d="M36 60v110M62 60v110" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".45"/></g><g class="foam" style="position:static" fill="#fff"><circle cx="30" cy="22" r="22"/><circle cx="62" cy="12" r="26"/><circle cx="96" cy="16" r="24"/><circle cx="122" cy="26" r="19"/></g></svg>${img('b','drink',14,470,142)}${img('g','drink',224,446,166)}${img('d','drink',124,482,138)}<div class="wave" style="scale:var(--wide) 1;left:-20px;top:0;width:430px;height:1120px;transform-origin:50% 0"><svg width="430" height="60" viewBox="0 0 430 60" style="left:0;top:0" fill="#fff"><circle cx="30" cy="42" r="36"/><circle cx="92" cy="34" r="33"/><circle cx="154" cy="42" r="37"/><circle cx="218" cy="33" r="33"/><circle cx="282" cy="42" r="37"/><circle cx="344" cy="34" r="33"/><circle cx="404" cy="42" r="36"/></svg><div style="left:0;top:40px;width:430px;height:1080px;background:#fff"></div></div>`,
 play(l){const[w,t]=l.querySelectorAll('.mark'),p=l.querySelectorAll('img');pop(w,40);pop(t,160);
  go(l.querySelector('.beer'),[{transform:'translateY(190px)'},{transform:'none'}],{duration:760,delay:120});go(l.querySelector('.foam'),[{transform:'translateY(186px) scale(.9)'},{transform:'none'}],{duration:760,delay:120});
  p.forEach((x,i)=>{x.style.transformOrigin='50% 96%';go(x,[{transform:'translateY(150px)',opacity:0},{transform:'translateY(-10px)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:380,delay:180+i*90});go(x,[{transform:'none'},{transform:'rotate(-9deg)'},{transform:'none'}],{duration:420,delay:860,fill:'none'})});
  const v=l.querySelector('.wave');go(v,[{transform:'translateY(900px)'},{transform:'translateY(-130px)'}],{duration:420,delay:1230,easing:'ease-in'});
  const end=go(v,[{transform:'translateY(-130px)'},{transform:'translateY(920px)'}],{duration:420,delay:1690,easing:'ease-in',fill:'forwards'});
  setTimeout(()=>{l.parentNode.style.background='none';[...l.children].forEach(c=>c!==v&&(c.style.visibility='hidden'))},1670);return end.finished}},
];


const SETS = { open: OPEN, daily: DAILY };
const within = (ms, job) => Promise.race([job, new Promise((r) => setTimeout(r, ms))]);
/** 이번 차례의 화면을 보여준다. 끝나거나 누르면 done을 한 번 부른다. 돌려주는 함수를 부르면 바로 끝난다. 보여주지 않으면 null이다. */
export function splash(kind, turn, done) {
  const set = SETS[kind];
  if (!set || matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate) return null;
  const o = set[turn % set.length], box = document.createElement('div'), l = document.createElement('div');
  const k = Math.min(innerWidth / 390, innerHeight / 790), room = { mx: Math.max(0, (innerWidth / k - 390) / 2), my: (innerHeight / k - 800) / 2 };
  box.className = `splash ${o.cls || ''} ${kind}`; box.setAttribute('aria-hidden', 'true'); box.style.setProperty('--mx', `${room.mx}px`); box.style.setProperty('--wide', (390 + room.mx * 2) / 390);
  l.className = 'scene'; l.room = { mx: room.mx, my: Math.max(0, room.my) }; l.k = k; l.style.transform = `translate(${(innerWidth - 390 * k) / 2}px, ${(innerHeight - 800 * k) / 2}px) scale(${k})`;
  l.innerHTML = o.html.replaceAll('ID)"', 'sp"').replaceAll('ID)', 'sp)').replace('id="ID"', 'id="sp"'); l.style.visibility = 'hidden';
  box.append(l); document.body.append(box);
  let over = false;
  const end = () => { if (over) return; over = true; document.removeEventListener('visibilitychange', hide); box.remove(); done(); };
  const hide = () => { if (document.hidden) end(); };
  box.addEventListener('click', end); document.addEventListener('visibilitychange', hide); setTimeout(end, 6500); // 무슨 일이 있어도 홈으로 들어간다
  // 그림과 글꼴을 잠깐만 기다린다. 늦으면 그냥 시작한다.
  within(900, Promise.all([...[...l.querySelectorAll('img')].map((i) => i.decode().catch(() => {})), document.fonts?.load("40px Jua", '빵둥가리당구장의오픈을축하합니다').catch(() => {})])).then(() => {
    if (over) return;
    l.style.visibility = '';
    try { o.play(l).then(end, end); } catch { end(); }
  });
  return end;
}
