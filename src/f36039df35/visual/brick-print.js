// 〈磨磚作鏡〉的版畫：同一輪落日、同一個跪著的人，一面在磨磚，一面在拔苗（決策 P15）。圖層由 tools/make-print.mjs 畫好，這裡只疊起來。
// 禪：一推一拉地磨，磚粉往下落、越積越多，磚還是磚。儒：把苗往上拉高一截，根還在土裡；前面已經拉過的一株一株垂下去。其餘的動法在 src/styles/print.css。
import { h } from '../ui/dom.js';
import data from './brick-print-data.js';

const DIR = 'assets/prints/polishing-tile/';
export const ROUND = 32; // 苗從全是青的到全枯，再從頭開始的秒數
const FIRST = 2.4, GAP = 1.9; // 第一株在第幾秒垂下去，之後每隔幾秒一株
const TUG = [[0, -6], [6, -6], [15, -2], [22, -5.5], [32, 1.5], [39, -4], [54, 9], [80, 9], [96, -6], [100, -6]]; // 手臂抬幾度：試兩下，第三下拉高一截
export const stills = [DIR + 'yard-still.webp', DIR + 'field-still.webp'];

const { box, near } = data;
// 垂下去的先後不照位置排
const turn = (i) => (i * 7 + 3) % near.length;
export const wilts = near.map((_, i) => +(FIRST + near.filter((_, k) => turn(k) < turn(i)).length * GAP).toFixed(1));

const place = ([x, y, w, t]) => `left:${x}%;top:${y}%;width:${w}%;height:${t}%`;
const pivot = ([px, py], [x, y, w, t]) => `;transform-origin:${((px - x) / w * 100).toFixed(1)}% ${((py - y) / t * 100).toFixed(1)}%`;
const layer = (file, attrs) => h('img', { src: `${DIR}${file}.webp`, alt: '', decoding: 'async', ...attrs });
const piece = (file, at, move, more = '') => layer(file, { class: 'print__move', style: `${place(at)};--move:${move}${more}` });

// 手繞著肩膀轉，苗跟著手走
const hand = (deg) => { const a = deg * Math.PI / 180, [x, y] = data.hand; return [x * Math.cos(a) - y * Math.sin(a) - x, x * Math.sin(a) + y * Math.cos(a) - y].map((v) => v.toFixed(2) + 'cqw').join(', '); };
const at = (s) => (s / ROUND * 100).toFixed(2) + '%';
const frames = () => [
  `@keyframes brick-arm { ${TUG.map(([k, deg]) => `${k}% { transform: rotate(${deg}deg); }`).join(' ')} }`,
  `@keyframes brick-sprout { ${TUG.map(([k, deg]) => `${k}% { transform: translate(${hand(deg)}); }`).join(' ')} }`,
  ...wilts.flatMap((s, i) => [
    `@keyframes brick-green-${i + 1} { 0%, ${at(s)} { opacity: 1; transform: none; } ${at(s + 1.5)} { opacity: 1; transform: scale(1.12, .62); } ${at(s + 2.3)}, ${at(ROUND - 2.2)} { opacity: 0; transform: scale(1.18, .5); } ${at(ROUND - 2.1)} { opacity: 0; transform: none; } 100% { opacity: 1; transform: none; } }`,
    `@keyframes brick-dry-${i + 1} { 0%, ${at(s + .9)} { opacity: 0; transform: scale(.92, 1.45); } ${at(s + 1.9)} { opacity: 1; transform: scale(.97, 1.12); } ${at(s + 4)}, ${at(ROUND - 2.2)} { opacity: 1; transform: none; } 100% { opacity: 0; transform: none; } }`,
  ]),
].join('\n');

const saw = '2.3s ease-in-out infinite alternate', tug = '8s ease-in-out infinite';
// 靜止時單數枯、雙數青
const plant = ({ green, dry }, i) => [
  piece(`green-${i + 1}`, green, `brick-green-${i + 1} ${ROUND}s ease-in-out infinite`, `;transform-origin:50% 88%;opacity:${i % 2}`),
  piece(`dry-${i + 1}`, dry, `brick-dry-${i + 1} ${ROUND}s ease-in-out infinite`, `;transform-origin:50% 88%;opacity:${1 - i % 2}`)];

export function brickPrint({ onError } = {}) {
  const [width, height] = data.size;
  return h('span', { class: 'print__plate' },
    h('style', null, frames()),
    layer('yard', { width, height, fetchpriority: 'high', onError }),
    h('span', { class: 'print__scene print__front' },
      piece('monk', box.monk, `brick-lean ${saw}`, pivot(data.knee, box.monk)),
      piece('heap', box.heap, 'brick-heap 46s linear infinite', ';transform-origin:55% 92%'),
      [1, 2, 3].map((n) => piece(`dust-${n}`, box[`dust-${n}`], `brick-dust 4.6s linear ${(-1.53 * n).toFixed(2)}s infinite`, `;opacity:${n === 1 ? .9 : 0}`)),
      piece('brick', box.brick, `brick-saw ${saw}`)),
    h('span', { class: 'print__turned' },
      layer('field', { width, height }),
      h('span', { class: 'print__scene' },
        piece('farmer', box.farmer, `brick-heave ${tug}`, pivot(data.knee, box.farmer)),
        h('span', { class: 'print__earth', style: `clip-path:inset(0 0 ${(100 - data.ground).toFixed(2)}% 0)` }, piece('sprout', box.sprout, `brick-sprout ${tug}`)),
        layer('soil', { style: place(box.soil) }),
        piece('arm', box.arm, `brick-arm ${tug}`, pivot(data.shoulder, box.arm)),
        near.map(plant))));
}
