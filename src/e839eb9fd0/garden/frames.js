// 框：從哪裡看這座庭（決策 E66）。純資料與純函式，瀏覽器與測試共用。
// 框只是「怎麼看」：不動石、砂紋、風格與境。畫在最上面，雨與雪都在框裡面。
// 造庭的時候只畫一圈虛線（看得到框會落在哪裡，石頭照樣拿得到）；觀庭與拾起來的圖才是完整的框。
// 顏色只用該風格的墨色與紙色，所以黑白風格的框也只有黑與白。這些是原創的幾何形狀，不是哪一座寺院的窗。
import { STYLES } from './atlas.js';
import { CANVAS } from './compose.js';

export const FRAMES = { none: '無', round: '圓窗', square: '方窗', shoji: '障子', long: '長窗' };
export const DEFAULT_FRAME = 'none';
export const knownFrame = (frame) => typeof frame === 'string' && Object.hasOwn(FRAMES, frame);

const el = (tag, attrs, children) => (children ? { tag, attrs, children } : { tag, attrs });
const { w: W, h: H } = CANVAS;
const WHOLE = `M0 0H${W}V${H}H0Z`;
const rect = (x, y, w, h) => `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
const circle = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

/** 每一種框的開口（看得到庭的地方）。 */
const OPENINGS = {
  round: circle(500, 360, 318),
  square: rect(150, 80, 700, 560),
  shoji: rect(250, 46, 500, 628),
  long: rect(60, 214, 880, 292),
};

/** 障子：左右各一扇拉開的紙門，中間看出去。每扇是紙色的面加墨色的格子。 */
function shojiPanels(paper, ink) {
  const panel = (x) => {
    const w = 196;
    const y = 46;
    const h = 628;
    const lines = [];
    for (let i = 1; i < 3; i += 1) lines.push(`M${x + (w * i) / 3} ${y}V${y + h}`);
    for (let j = 1; j < 6; j += 1) lines.push(`M${x} ${y + (h * j) / 6}H${x + w}`);
    return [el('path', { d: rect(x, y, w, h), fill: paper, stroke: ink, 'stroke-width': 7 }), el('path', { d: lines.join(''), fill: 'none', stroke: ink, 'stroke-width': 2.5 })];
  };
  return [...panel(34), ...panel(770)];
}

/**
 * 框的圖層。mode 'full'：完整的框（牆是墨色，開口邊上一道紙色的線）。mode 'outline'：只有開口的一圈虛線。
 * 沒有框、不認得的框或風格，回傳空陣列。
 */
export function frameLayer(style, frame, { mode = 'full' } = {}) {
  if (!knownFrame(frame) || frame === 'none' || !STYLES[style]) return [];
  const { paper, ink } = STYLES[style];
  const opening = OPENINGS[frame];
  if (mode === 'outline') return [el('path', { d: opening, fill: 'none', stroke: ink, 'stroke-width': 2, 'stroke-dasharray': '14 12' })];
  return [
    el('path', { d: `${WHOLE}${opening}`, fill: ink, 'fill-rule': 'evenodd' }),
    ...(frame === 'shoji' ? shojiPanels(paper, ink) : []),
    el('path', { d: opening, fill: 'none', stroke: paper, 'stroke-width': frame === 'round' ? 5 : 4 }),
  ];
}
