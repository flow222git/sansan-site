// 〈尋牛〉兩面共用山路、牧人和三層霧。禪面多一條空繩，換面時霧不重來。
import { h } from '../ui/dom.js';
import data from './ox-print-data.js';

const DIR = 'assets/prints/oxherding-seeking/';
export const stills = [DIR + 'seeking-still.webp', DIR + 'lost-heart-still.webp'];
const layer = (name, attrs) => h('img', { src: DIR + name + '.webp', alt: '', decoding: 'async', ...attrs });
const pose = ([x, y, opacity]) => `transform:translate(${x}%,${y}%);opacity:${opacity}`;
const frames = data.mist.map(({ name, stops }) =>
  `@keyframes ox-${name} {${stops.map(([t, ...at]) => `${t}%{${pose(at)}}`).join('')}}`
).join('\n');

export function oxPrint({ onError } = {}) {
  const [width, height] = data.size, [x, y, w, hgt] = data.cord;
  return h('span', { class: 'print__plate' },
    h('style', null, frames),
    layer('path', { width, height, fetchpriority: 'high', onError }),
    h('span', { class: 'print__scene print__cord' },
      layer('cord', { style: `left:${x}%;top:${y}%;width:${w}%;height:${hgt}%`, onError })),
    h('span', { class: 'print__scene print__mist' },
      data.mist.map(({ name, left, top, width, rest, elapsed }) => layer(name, {
        class: 'print__move',
        style: `left:${left}%;top:${top}%;width:${width}%;${pose(rest)};--move:ox-${name} ${data.round}s ease-in-out -${elapsed}s infinite`,
      }))));
}
