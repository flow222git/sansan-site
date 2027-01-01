// 進站第一則：每次進首頁都先看到這一則，按「下一則」才遇見別的畫（賽門 2027-01-01，決策 E116）。
// 三句話是賽門的原稿，一字不改；「原來，」不動，後半句跟著畫面輪流出現。不記錄誰看過。
import { href } from '../router.js';
import { h, view } from '../ui/dom.js';
import { frames, sayMove, stonesSvg } from '../visual/six-stones.js';

export const SAYS = ['可以這樣想。', '只是這樣。', '這樣就好。'];

export function first() {
  const stage = h('div', { class: 'first__stage' });
  stage.insertAdjacentHTML('beforeend', stonesSvg);
  // 裝置設成「減少動態」時石頭都在原位、三句話都在；想看它變再按。
  const play = h('button', { class: 'first__play', type: 'button', onClick: () => { play.textContent = root.toggleAttribute('data-play') ? '停下來' : '讓石頭變'; } }, '讓石頭變');
  const root = h('section', { class: 'first', 'aria-label': '進門第一則' },
    h('style', null, frames),
    stage,
    h('div', { class: 'first__words', 'data-no-phrase': '' },
      h('h2', null, SAYS.map((tail, i) => h('span', { class: 'first__line' }, h('span', { class: 'first__same' }, '原來，'), h('span', { class: 'first__tail first__move', style: sayMove(i) }, tail)))),
      h('p', null, '參與進去，參透一點。這裡是參參。'),
      h('a', { class: 'encounter__next', href: href('', { next: 1 }) }, '下一則 →'),
      play));
  return view('home', '入口', h('h1', { class: 'visually-hidden' }, '參參'), root);
}
