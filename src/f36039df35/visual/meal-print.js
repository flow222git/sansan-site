// 〈平常心是道〉的版畫：同一片田野看三次（決策 P15）。圖層由 tools/make-print.mjs 畫好，這裡只疊起來。
// 禪：兩個人站在小路上說話，四季從身邊走過去。道：低頭看石階，螞蟻把掉下的飯粒搬進石縫。儒：石階上一頓飯，一口一口少下去，吃完再開下一頓。其餘的動法在 src/styles/print.css。
import { h } from '../ui/dom.js';
import data from './meal-print-data.js';

const DIR = 'assets/prints/ordinary-mind/';
export const YEAR = 28; // 四季一輪的秒數
export const MEAL = 38; // 一頓飯，從開動到下一頓的秒數
export const BITE = 2.4; // 隔幾秒吃一口
const FIRST = 1.2, FADE = .9;
// 每一口夾哪一道；每道吃幾口，剛好吃完
export const BITES = ['rice', 'greens', 'tofu', 'mush', 'rice', 'tofu', 'greens', 'mush', 'pickle', 'tofu', 'mush', 'rice', 'pickle'];
const WALK = { carry: 26, back: 18 }; // 搬飯的、回頭的各走幾秒
export const stills = ['path', 'ants', 'meal'].map((n) => `${DIR}${n}-still.webp`);

const { box, walks, rest, half } = data;
const place = ([x, y, w, t]) => `left:${x}%;top:${y}%;width:${w}%;height:${t}%`;
const pivot = ([px, py], [x, y, w, t]) => `;transform-origin:${((px - x) / w * 100).toFixed(1)}% ${((py - y) / t * 100).toFixed(1)}%`;
const layer = (file, attrs) => h('img', { src: `${DIR}${file}.webp`, alt: '', decoding: 'async', ...attrs });
const piece = (file, move, more = '') => layer(file, { class: 'print__move', fetchpriority: 'low', style: `${place(box[file])};--move:${move}${more}` });
const span = (cls, move, more, ...inside) => h('span', { class: `print__fill ${cls}`.trim(), style: `${move ? '--move:' + move : ''}${more}` }, inside);

const at = (s) => (s / MEAL * 100).toFixed(2) + '%';
const spot = ([x, y, size, tilt]) => `translate(${x}cqw, ${y}cqw) rotate(${tilt}deg) scale(${size})`;
// 少掉的那一口在上面慢慢淡掉，底下已經是下一個樣子；盤子空一會兒，再開下一頓
const dishes = [...new Set(BITES)].map((dish) => [dish, BITES.flatMap((d, i) => (d === dish ? [FIRST + i * BITE] : []))]);
const frames = () => [
  ...Object.entries(walks).map(([kind, steps]) => `@keyframes meal-${kind} { ${steps.map((s, i) => `${(i / (steps.length - 1) * 100).toFixed(1)}% { transform: ${spot(s)}; }`).join(' ')} }`),
  ...dishes.flatMap(([dish, times]) => times.map((t, i) => i === 0
    ? `@keyframes meal-${dish}-0 { 0%, ${at(t)} { opacity: 1; } ${at(t + FADE)}, ${at(MEAL - 1.8)} { opacity: 0; } 100% { opacity: 1; } }`
    : `@keyframes meal-${dish}-${i} { 0%, ${at(times[i - 1] - .1)} { opacity: 0; } ${at(times[i - 1])}, ${at(t)} { opacity: 1; } ${at(t + FADE)}, 100% { opacity: 0; } }`)),
].join('\n');

const year = `${YEAR}s linear infinite`;
// 落花、落雪：兩張一樣的上下接著，往下走一張的高度就接得起來
const fall = (file, sec, drift) => { const [x, y, w, t] = box[file]; return span('print__move', `meal-fall ${sec}s linear infinite`, `;top:${y}%;bottom:auto;height:${2 * t}%`, span('print__move', `meal-drift ${drift}s ease-in-out infinite alternate`, '', [0, 50].map((top) => layer(file, { fetchpriority: 'low', style: place([x, top, w, 50]) })))); };
const ant = (kind) => rest[kind].map(({ t, at: here }) => {
  const sec = WALK[kind], since = (-t * sec).toFixed(2), name = kind === 'back' ? 'ant' : 'load';
  return span('print__move', `meal-${kind} ${sec}s linear ${since}s infinite, meal-ends ${sec}s linear ${since}s infinite`, `;transform:${spot(here)};transform-origin:${data.foot.join('% ')}%`,
    span('', '', kind === 'back' ? 'transform:scaleX(-1)' : '', piece(`${name}-1`, 'meal-legs-a .34s steps(1) infinite'), piece(`${name}-2`, 'meal-legs-b .34s steps(1) infinite', ';opacity:0')));
});

export function mealPrint({ onError } = {}) {
  const [width, height] = data.size;
  return h('span', { class: 'print__plate' },
    h('style', null, frames()),
    layer('spring', { width, height, fetchpriority: 'high', onError }),
    h('span', { class: 'print__scene print__front' },
      span('print__move print__in', `meal-petals ${year}`, '', fall('petals', 17, 4)),
      span('print__move', `meal-summer ${year}`, ';opacity:0', layer('summer', { fetchpriority: 'low', style: place(box.summer) }), span('print__in', '', '', piece('sway', 'meal-sway 3.4s ease-in-out infinite alternate', ';transform-origin:88% 0'))),
      piece('autumn', `meal-autumn ${year}`, ';opacity:0'),
      piece('winter', `meal-winter ${year}`, ';opacity:0'),
      span('print__move print__in', `meal-snow ${year}`, ';opacity:0', fall('snow', 15, 5))),
    h('span', { class: 'print__turned' },
      layer('spring', { width, height }),
      h('span', { class: 'print__scene' },
        layer('step', { style: place(box.step) }),
        span('print__face print__face--1', '', '',
          piece('weed', 'meal-bend 4.2s ease-in-out infinite alternate', pivot(data.root, box.weed)),
          layer('spilled', { style: place(box.spilled) }),
          ant('back'), ant('carry'),
          layer('tile', { style: place(box.tile) })),
        span('print__face print__face--2', '', '',
          layer('table', { style: place(box.table) }),
          dishes.flatMap(([dish, times]) => times.map((_, i) => piece(`${dish}-${i}`, `meal-${dish}-${i} ${MEAL}s linear infinite`, `;opacity:${half[dish] === i ? 1 : 0}`)).reverse())))));
}
