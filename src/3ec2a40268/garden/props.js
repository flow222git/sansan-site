// 庭裡除了石以外可以擺的東西（決策 E89）：石燈籠、松、手水鉢。
// 和石組用同一種資料（每一塊有自己的 transform，畫在 ±100 的格子裡；見 atlas.js 的 stoneArt），
// 所以選取、移動、影、雪、濕都走同一套。
// 這些造形是 Claude 先做的暫代圖（原創、程式產生），正式造形待點點；點點的石組素材在 atlas.js，沒有動。
// 純資料與純函式，瀏覽器與測試共用。
import { MOSS, STYLES, stoneArt } from './atlas.js';
import { STONE_SHAPES } from './shapes.js';

export const PROPS = {
  lantern: { label: '石燈籠' },
  pine: { label: '松' },
  basin: { label: '手水鉢' },
};
/** 庭裡可以擺的全部：石組六式加上面三樣。 */
export const PIECES = { ...STONE_SHAPES, ...PROPS };
export const isProp = (shape) => typeof shape === 'string' && Object.hasOwn(PROPS, shape);

/** 周遭（決策 E89）：坐看時庭外的那一圈，一組一組選。只影響坐看。 */
export const SETTINGS = { bamboo: '土牆竹林', hills: '白牆遠山', open: '開闊' };
export const DEFAULT_SETTING = 'bamboo';
export const knownSetting = (key) => typeof key === 'string' && Object.hasOwn(SETTINGS, key);

const n = (v) => Number(v.toFixed(1));
const el = (tag, attrs) => ({ tag, attrs });
const path = (d, attrs) => el('path', { d, ...attrs });
const polygon = (points) => 'M' + points.map((p) => p.join(' ')).join('L') + 'Z';
const line = (color, width) => ({ fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });

/** 松的一片葉團：上緣起伏、下緣平。 */
function pad(cx, cy, rx, ry, seed) {
  const points = [];
  for (let i = 0; i <= 10; i += 1) {
    const t = Math.PI * (1 - i / 10);
    const bump = 1 + 0.12 * Math.sin(i * 2.4 + seed);
    points.push([n(cx + Math.cos(t) * rx), n(cy - Math.sin(t) * ry * bump)]);
  }
  points.push([n(cx + rx * 0.7), n(cy + ry * 0.35)], [n(cx - rx * 0.6), n(cy + ry * 0.4)]);
  return polygon(points);
}

// 每樣東西：[在 100×100 格子裡的 transform, 輪廓, 刻面（線）, 刻面（面）]
const SHAPES = {
  lantern: [{
    transform: 'translate(50 52) rotate(0) scale(0.34 0.46)',
    outline: polygon([[-6, -100], [6, -100], [10, -84], [58, -58], [62, -48], [34, -48], [30, -10], [44, -6], [44, 6], [16, 10], [18, 70], [46, 80], [50, 100], [-50, 100], [-46, 80], [-18, 70], [-16, 10], [-44, 6], [-44, -6], [-30, -10], [-34, -48], [-62, -48], [-58, -58], [-10, -84]]),
    faces: ['M-14 -40H14V-16H-14Z'],
    lines: ['M-40 0H40', 'M-40 88H40'],
  }],
  pine: [{
    transform: 'translate(50 50) rotate(0) scale(0.6 0.62)',
    outline: `${polygon([[-12, 100], [-5, 44], [-24, -4], [-12, -8], [4, 30], [12, -34], [23, -31], [15, 100]])} ${pad(-34, -18, 42, 20, 1)} ${pad(28, -44, 44, 22, 2)} ${pad(-4, -74, 34, 20, 3)}`,
    faces: [],
    lines: ['M-62 -20q28 -10 54 -2', 'M-2 -46q30 -12 60 -2', 'M-26 -76q22 -10 44 -2', 'M0 92q3 -30 -2 -52'],
  }],
  basin: [{
    transform: 'translate(50 58) rotate(0) scale(0.36 0.26)',
    outline: polygon([[-70, -22], [70, -22], [80, 8], [62, 70], [40, 100], [-40, 100], [-62, 70], [-80, 8]]),
    faces: ['M-54 -12H54L44 2H-44Z'],
    lines: ['M-58 40q58 14 116 0'],
  }],
};

const cache = new Map();

/** 一樣東西的圖層，格式和 stoneArt 一樣（outline、rock、cut、grain）。不認得回傳 null。 */
export function propArt(style, shape) {
  if (!STYLES[style] || !SHAPES[shape]) return null;
  const key = `${style}:${shape}`;
  if (!cache.has(key)) {
    const { paper, ink, detail } = STYLES[style];
    const engraved = style === 'engraving';
    const leaf = shape === 'pine' && (style === 'ochre' || style === 'wash');
    cache.set(key, SHAPES[shape].map((body) => ({
      transform: body.transform,
      outline: path(body.outline, { fill: paper, stroke: ink, 'stroke-width': 6 }),
      rock: path(body.outline, engraved ? { fill: 'white', stroke: ink, 'stroke-width': 6 } : { fill: ink }),
      cut: [
        ...body.faces.map((d) => path(d, engraved ? line(ink, 4) : { fill: detail })),
        ...body.lines.map((d) => path(d, line(engraved ? ink : leaf ? MOSS : detail, 4))),
      ],
      grain: [],
    })));
  }
  return cache.get(key);
}

/** 石組或物件的圖層：哪一種都從這裡拿。 */
export const pieceArt = (style, shape) => stoneArt(style, shape) ?? propArt(style, shape);
