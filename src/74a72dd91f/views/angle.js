// 換個角度看（決策 P15）：一張會換的圖，旁邊只有幾句話。原文、像與不像收在「讀原文」裡。
import { SCHOOLS, mirrors } from '../reading/mirrors.js';
import { stories } from '../reading/tales.js';
import { h } from '../ui/dom.js';
import { enlarge } from '../ui/viewer.js';
import * as brick from '../visual/brick-print.js';
import * as meal from '../visual/meal-print.js';
import * as moon from '../visual/moon-print.js';
import * as ox from '../visual/ox-print.js';
import { mirrorBlock } from './mirror.js';
import { workOriginal } from './work-piece.js';

const PRINTS = { moon: [moon.moonPrint, moon.stills], brick: [brick.brickPrint, brick.stills], meal: [meal.mealPrint, meal.stills], ox: [ox.oxPrint, ox.stills] };

// 第一面的「讀原文」可以再接一段相關的原典（例如畫裡用到的頌）
function moreOriginal({ story, note }) {
  const { quote, origin, sourceUrl } = stories.find((s) => s.id === story);
  return [h('p', null, note), h('blockquote', { lang: 'zh-Hant' }, quote),
    h('p', { class: 'small muted' }, sourceUrl ? h('a', { href: sourceUrl, target: '_blank', rel: 'noopener noreferrer' }, origin) : origin)];
}

// 長版只有書名時，保留單篇核過的版本及日期。
function editionNote({ name, sourceUrl, checkedAt }) {
  return h('p', { class: 'small muted' },
    h('a', { href: sourceUrl, target: '_blank', rel: 'noopener noreferrer' }, name), '・核對於 ' + checkedAt);
}

export function angleSpread({ angle, entry, title, work, tools }) {
  const { faces } = angle, [print, stills] = PRINTS[angle.print];
  let now = 0;
  const side = (i, heading, paragraphs, original) => h('section', { class: 'angle__side', hidden: i > 0 },
    h('div', { class: 'angle__tate' }, heading, h('div', { class: 'story-telling' }, paragraphs.map((p) => h('p', null, p)))), original);
  const mirror = mirrors.find((m) => m.id === angle.mirror);
  const sides = faces.map((f, i) => i === 0
    ? side(i, h('h1', null, title), entry.paragraphs, workOriginal(work, { extra: [f.edition && editionNote(f.edition), f.more && moreOriginal(f.more)] }))
    : side(i, h('h2', null, f.title), f.paragraphs, mirrorBlock(mirror, { school: f.school })));

  const figure = h('figure', { class: 'print' });
  const plate = print({ onError: () => figure.replaceChildren(h('p', { class: 'muted' }, faces[now].alt)) });
  const zoom = enlarge(plate, () => stills[now], () => faces[now].alt);
  const play = h('button', { type: 'button', class: 'print__play', onClick: () => { figure.toggleAttribute('data-play'); sync(); } });
  figure.append(zoom, play);
  const turns = faces.map((f, i) => h('button', { type: 'button', onClick: () => { now = i; sync(); } }, SCHOOLS[f.school]));

  function sync() {
    figure.toggleAttribute('data-turned', now > 0);
    figure.setAttribute('data-face', String(now));
    zoom.setAttribute('aria-label', `放大觀看：${faces[now].alt}`);
    play.textContent = figure.hasAttribute('data-play') ? '停下來' : faces[now].play;
    turns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === now)));
    sides.forEach((s, i) => { s.hidden = i !== now; });
  }
  sync();
  return h('article', { class: 'angle', 'data-no-phrase': '' },
    figure,
    h('div', { class: 'angle__words' },
      h('div', { class: 'angle__sides', 'aria-live': 'polite' }, sides),
      h('div', { class: 'angle__turn', role: 'group', 'aria-label': '換個角度看' }, turns),
      tools));
}
