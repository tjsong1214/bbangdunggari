// 캐릭터의 움직임. 의미가 있는 순간에만 짧게 한 번 움직인다. 목록, 통계, 설정에서는 쓰지 않는다.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const MOVES = {
  // 1등: 웅크렸다가 두 번 뛴다
  joy: [950, [['none', 0], ['scale(1.08, .9)', .1], ['translateY(-17%) rotate(-5deg) scale(.97, 1.05)', .3], ['scale(1.05, .94)', .5], ['translateY(-9%) rotate(5deg)', .7], ['scale(1.03, .97)', .88], ['none', 1]]],
  // 2등: 고개만 끄덕
  nod: [420, [['none', 0], ['translateY(3%) scale(1.02, .97)', .4], ['none', 1]]],
  // 꼴등: 풀썩 주저앉았다가 일어난다
  slump: [1100, [['none', 0], ['scale(1.07, .86)', .25], ['scale(1.05, .9) rotate(-3deg)', .5], ['scale(1.04, .92) rotate(3deg)', .75], ['none', 1]]],
  // 맥주: 뒤로 젖혀 들이켠다
  sip: [900, [['none', 0], ['rotate(-11deg) translateY(-2%)', .3], ['rotate(-13deg) translateY(-3%)', .62], ['scale(1.05, .95)', .82], ['none', 1]]],
  // 결투: 한 발 앞으로 나선다
  dare: [800, [['none', 0], ['translateX(-4%) rotate(-4deg)', .22], ['translateX(6%) rotate(5deg) scale(1.07)', .45], ['translateX(5%) rotate(3deg) scale(1.06)', .68], ['none', 1]]],
  // 앱을 열 때: 아래에서 쏙 올라온다
  hello: [620, [['translateY(70%) scale(.85)', 0], ['translateY(-7%) scale(.98, 1.04)', .62], ['scale(1.03, .97)', .82], ['none', 1]]],
  // 1등 발표: 위에서 떨어져 통 튄다
  land: [1500, [['translateY(-130%) rotate(-8deg)', 0], ['none', .3], ['scale(1.14, .82)', .37], ['translateY(-20%) rotate(5deg) scale(.96, 1.06)', .55], ['scale(1.07, .91)', .72], ['translateY(-9%) rotate(-4deg)', .85], ['none', 1]]],
  tick: [420, [['scale(.6)', 0], ['scale(1.18)', .6], ['none', 1]]],
};
export function move(el, name, delay = 0) {
  if (!el || calm.matches || !el.animate) return;
  const [duration, frames] = MOVES[name];
  el.style.transformOrigin = '50% 95%';
  el.animate(frames.map(([transform, offset]) => ({ transform, offset, easing: 'ease-in-out' })), { duration, delay, fill: 'backwards' });
}
/** 1등을 발표할 때만 한 번 흩날리는 색종이 */
export function confetti(box) {
  if (!box || calm.matches || !box.animate) return;
  const colors = ['#F9BFCE', '#B33C5E', '#F2B632', '#35AE8D', '#4F8FC9', '#FF8466'], h = box.clientHeight, w = box.clientWidth;
  for (let i = 0; i < 34; i++) {
    const p = document.createElement('i'), x = Math.random() * w, turn = 360 + Math.random() * 540, drift = (Math.random() - .5) * 90;
    p.className = 'bit'; p.style.cssText = `left:${x}px;background:${colors[i % 6]};${i % 3 ? '' : 'width:7px;height:7px;border-radius:50%;'}`;
    box.append(p);
    p.animate([{ transform: 'translate(0, -20px) rotate(0)', opacity: 1 }, { opacity: 1, offset: .8 }, { transform: `translate(${drift}px, ${h + 20}px) rotate(${turn}deg)`, opacity: 0 }], { duration: 1900 + Math.random() * 1500, delay: 350 + Math.random() * 700, easing: 'cubic-bezier(.3, .2, .6, 1)', fill: 'both' }).onfinish = () => p.remove();
  }
}
