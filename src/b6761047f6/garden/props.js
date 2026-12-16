// 庭裡除了石以外可以擺的東西（決策 E89）：石燈籠、松、手水鉢。
// 和石組用同一種資料（每一塊有自己的 transform，畫在 ±100 的格子裡；見 atlas.js 的 stoneArt），
// 所以選取、移動、影、雪、濕都走同一套。
// 這些造形是 Claude 先做的暫代圖（原創、程式產生），正式造形待點點；點點的石組素材在 atlas.js，沒有動。
// 形不寫在這裡：由 tools/make-props.mjs 產生 props-top.js（俯看的輪廓）與 props3d.json（坐看的立體），兩邊同一份幾何。
// 純資料與純函式，瀏覽器與測試共用。
import { MOSS, STYLES, stoneArt } from './atlas.js';
import { PROP_TOPS } from './props-top.js';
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

const cache = new Map();

/**
 * 一樣東西的圖層，格式和 stoneArt 一樣（outline、rock、cut、grain）。不認得回傳 null。
 * 畫的是從正上方看下去的樣子，輪廓來自 props-top.js——和坐看的立體是同一份幾何，
 * 所以俯看時佔多大、朝哪裡，換到坐看就是那樣（點點 2026-12-07 審查 B3）。
 * 高的蓋住低的：整樣東西先塗成墨色，每一塊的邊再用細節色刻出來，看得出一層一層。
 */
export function propArt(style, shape) {
  if (!STYLES[style] || !isProp(shape)) return null;
  const key = style + ':' + shape;
  if (!cache.has(key)) {
    const { paper, ink, detail } = STYLES[style];
    const engraved = style === 'engraving';
    const green = style === 'ochre' || style === 'wash';
    const { radius, parts } = PROP_TOPS[shape];
    const k = 100 / radius;
    // 線的粗細：不管這樣東西多大，畫出來差不多一樣粗
    const w = (width) => n((width * 100) / radius / 3);
    const shapeOf = (part) => polygon(part.outline.map(([x, z]) => [n(x * k), n(z * k)]));
    const order = [...parts].sort((a, b) => (a.role === 'water' ? 1 : 0) - (b.role === 'water' ? 1 : 0) || a.top - b.top);
    const whole = order.map(shapeOf).join(' ');
    const cut = [];
    order.forEach((part, i) => {
      const d = shapeOf(part);
      if (part.role === 'water') cut.push(path(d, engraved ? line(ink, w(1.6)) : { fill: detail }));
      else if (part.role === 'leaf') cut.push(path(d, green ? { fill: MOSS, stroke: ink, 'stroke-width': w(1.2), 'stroke-linejoin': 'round' } : line(engraved ? ink : detail, w(1.6))));
      else if (part.role === 'body' && i > 0) cut.push(path(d, line(engraved ? ink : detail, w(1.4))));
    });
    // 最上面那片屋頂的脊：從中心到每個角（石燈籠的笠）
    const roof = [...order].reverse().find((part) => part.role === 'body' && part.outline.length >= 5 && part.outline.length <= 8 && Math.max(...part.outline.map(([x, z]) => Math.hypot(x, z))) > radius * 0.8);
    if (roof) cut.push(path(roof.outline.map(([x, z]) => 'M0 0L' + n(x * k) + ' ' + n(z * k)).join(''), line(engraved ? ink : detail, w(1.2))));
    const s = n(radius / 100);
    cache.set(key, [{
      transform: 'translate(50 50) rotate(0) scale(' + s + ' ' + s + ')',
      outline: path(whole, { fill: paper, stroke: ink, 'stroke-width': w(2) }),
      rock: path(whole, engraved ? { fill: 'white', stroke: ink, 'stroke-width': w(2) } : { fill: ink }),
      cut,
      grain: [],
    }]);
  }
  return cache.get(key);
}

/** 石組或物件的圖層：哪一種都從這裡拿。 */
export const pieceArt = (style, shape) => stoneArt(style, shape) ?? propArt(style, shape);
