// 〈千江月〉的版畫：同一輪月，一面是河，一面是碗（決策 P15）。圖層由 tools/make-print.mjs 畫好，這裡只疊起來。
// 禪：月光一次只在一處，從眼前走到遠處再回來。儒：雲飄過月亮，每一碗水一起暗、一起亮。動法都在 src/styles/print.css。
import { h } from '../ui/dom.js';
import data from './moon-print-data.js';

const DIR = 'assets/prints/thousand-rivers/';
export const STEP = 3.6; // 月光在每一處停留的秒數
export const DRIFT = 48; // 雲飄一輪的秒數，和 print.css 的明暗是同一個時鐘
export const stills = [DIR + 'river-still.webp', DIR + 'bowls-still.webp'];

const layer = (file, attrs) => h('img', { src: `${DIR}${file}.webp`, alt: '', decoding: 'async', ...attrs });
const box = ([x, y, w, t]) => `left:${x}%;top:${y}%;width:${w}%;height:${t}%`;
const since = (phase) => `-${(DRIFT * ((data.start + phase) % 1)).toFixed(2)}s`;

function light(area, n) {
  const style = `${box(area)};--at:${(n * STEP - 1.2).toFixed(1)}s;--beat:${[1.9, 1.7, 2.1][n % 3]}s`;
  return h('span', { class: 'print__light', style }, layer(`river-light-${n + 1}a`), layer(`river-light-${n + 1}b`));
}

// 外層的寬是「整張圖加這片雲」，走完自己的寬就剛好從左邊外面到右邊外面
function cloud({ box: [, y, w, t], phase }, n) {
  const at = (data.start + phase) % 1;
  const style = `left:${-w}%;top:${y}%;width:${(100 + w).toFixed(3)}%;height:${t}%;--since:${since(phase)};--rest:${(at * 100).toFixed(1)}%`;
  return h('span', { class: 'print__cloud', style }, layer(`cloud-${n + 1}`, { style: `width:${(w / (100 + w) * 100).toFixed(3)}%` }));
}

export function moonPrint({ onError } = {}) {
  const [width, height] = data.size;
  return h('span', { class: 'print__plate', style: `--round:${(data.lights.length * STEP).toFixed(1)}s;--drift:${DRIFT}s;--since:${since(0)}` },
    layer('river', { width, height, fetchpriority: 'high', onError }),
    h('span', { class: 'print__lights print__front' }, data.lights.map(light)),
    h('span', { class: 'print__turned' },
      layer('bowls', { width, height }),
      h('span', { class: 'print__shade' }),
      h('span', { class: 'print__glow' }, ['a', 'b'].map((k) => layer(`bowls-light-${k}`, { style: box(data.glow) }))),
      h('span', { class: 'print__sky' }, layer('cloud-low', { class: 'print__low', style: box(data.low) }), h('span', { class: 'print__veil' }), data.clouds.map(cloud))));
}
