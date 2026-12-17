// 化境「一畫」的畫法：把構圖參數畫成黑白抽象版畫的元素。只有黑與白。
// 輸入必須是 sanitizeWork('print', …) 整理過的資料；輸出是 { tag, attrs, children? } 的樹，
// 由頁面用 DOM 建出來（不經過任何字串標記）。純函式，瀏覽器與測試共用。
import { stoneArt } from '../garden/atlas.js';
import { VISUAL_BOX, motifMarks } from '../visual/motifs.js';
import { PRINT } from './engine.js';

const INK = '#111';
const PAPER = '#fff';
const el = (tag, attrs, children) => ({ tag, attrs, ...(children ? { children } : {}) });
const n = (v) => Math.round(v * 10) / 10;
/** 石用的素材風格：線＝線刻，砂＝剪紙，刻＝木版刻白。 */
const STONE_STYLE = { line: 'engraving', grain: 'papercut', woodcut: 'woodcut' };

function drawItem(item, { texture, weight }) {
  const solid = texture !== 'line';
  const line = (d, width) => el('path', { d, fill: 'none', stroke: INK, 'stroke-width': n(width * weight), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  switch (item.kind) {
    case 'stone': {
      const bodies = stoneArt(STONE_STYLE[texture], item.shape);
      return [
        el(
          'g',
          { transform: `translate(${item.x} ${item.y}) rotate(${item.angle}) scale(${n(item.size / 100)}) translate(-50 -50)` },
          bodies.map((b) => el('g', { transform: b.transform }, [b.rock, ...b.cut, ...b.grain])),
        ),
      ];
    }
    case 'ring': {
      const around = 2 * Math.PI * item.r;
      return [
        el('circle', {
          cx: item.x, cy: item.y, r: item.r, fill: 'none', stroke: INK, 'stroke-width': n(item.width * weight), 'stroke-linecap': 'round',
          'stroke-dasharray': `${n(around * (1 - item.gap))} ${n(around * item.gap)}`, transform: `rotate(${item.angle} ${item.x} ${item.y})`,
        }),
      ];
    }
    case 'disc':
      return [el('circle', { cx: item.x, cy: item.y, r: item.r, fill: solid ? INK : PAPER, stroke: INK, 'stroke-width': n(3 * weight) })];
    case 'waves':
      return Array.from({ length: item.count }, (_, i) => {
        const y = item.y + i * item.gap;
        const a = item.amp * (i % 2 ? -1 : 1);
        return line(`M50 ${n(y)}Q175 ${n(y - a)} 300 ${n(y)}T550 ${n(y)}`, 2.2);
      });
    case 'ridge': {
      const { x, y, w, h } = item;
      const d = `M${x} ${y}L${n(x + w * 0.28)} ${n(y - h * 0.62)}L${n(x + w * 0.44)} ${n(y - h * 0.5)}L${n(x + w * 0.6)} ${n(y - h)}L${n(x + w * 0.82)} ${n(y - h * 0.4)}L${x + w} ${y}`;
      return [el('path', { d: `${d}Z`, fill: solid ? INK : PAPER, stroke: INK, 'stroke-width': n(3 * weight), 'stroke-linejoin': 'round' })];
    }
    case 'cloud':
      return Array.from({ length: item.count }, (_, i) => {
        const x = item.x + i * 26;
        const y = item.y + i * 15;
        const w = item.w - i * 40;
        return line(`M${x} ${y}H${n(x + w * 0.45)}M${n(x + w * 0.55)} ${y}H${n(x + w)}`, 3);
      });
    case 'bamboo': {
      // 一節一節：直線中間留三個空。
      const part = item.h / 4;
      const d = Array.from({ length: 4 }, (_, i) => `M${item.x} ${n(item.y + i * part + 5)}V${n(item.y + (i + 1) * part - 5)}`).join('');
      return [line(d, item.width)];
    }
    case 'emblem': {
      // 共用意象的標準樣子，去掉它自己的紙。
      const [, ...marks] = motifMarks(item.motif, { style: 'woodcut' });
      return [el('g', { transform: `translate(${item.x} ${item.y}) scale(${n(item.size / VISUAL_BOX.w)}) translate(${-VISUAL_BOX.w / 2} ${-VISUAL_BOX.h / 2})` }, marks)];
    }
    case 'line':
      return [line(`M${item.x1} ${item.y1}L${item.x2} ${item.y2}`, 3)];
    default:
      return [];
  }
}

/** 砂的質感：固定位置的小點（不用亂數，同一張畫每次畫都一樣）。 */
function specks() {
  return Array.from({ length: 70 }, (_, i) => el('circle', { cx: 30 + ((i * 197) % 540), cy: 40 + ((i * 311) % 720), r: 0.9 + (i % 3) * 0.4, fill: INK }));
}

/** 一張畫的全部元素（由下到上）：紙、砂點、構圖、邊框。 */
export function printMarks(work) {
  const weight = work.contrast === 'strong' ? 1.5 : 1;
  return [
    el('rect', { width: PRINT.w, height: PRINT.h, fill: PAPER }),
    ...(work.texture === 'grain' ? specks() : []),
    ...work.items.flatMap((item) => drawItem(item, { texture: work.texture, weight })),
    el('rect', { x: 14, y: 14, width: PRINT.w - 28, height: PRINT.h - 28, fill: 'none', stroke: INK, 'stroke-width': n(2 * weight) }),
  ];
}
