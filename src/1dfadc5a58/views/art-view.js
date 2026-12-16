// 化境作品的畫法（詩、畫、庭），禪室與化境集共用。
// 作品都是整理過的資料；這裡只用 DOM 建元素，文字一律 textContent。
import { MODES } from '../art/brief.js';
import { PRINT } from '../art/engine.js';
import { printMarks } from '../art/print.js';
import { CANVAS } from '../garden/compose.js';
import { h } from '../ui/dom.js';
import { fromMark, svg } from '../ui/svg.js';
import { DRAFT, fromClassic } from '../garden/sand-store.js';
import { drawGarden } from './my-garden.js';

/** 一件作品的畫面。mode 與 work 必須是整理過的資料。 */
export function workNode(mode, work) {
  if (mode === 'poem') return h('div', { class: 'art__poem' }, work.lines.map((line) => h('p', null, line)));
  if (mode === 'print') {
    return svg('svg', { class: 'art__print', viewBox: `0 0 ${PRINT.w} ${PRINT.h}`, role: 'img', 'aria-label': `黑白抽象版畫，${work.items.length} 個元素` }, printMarks(work).map(fromMark));
  }
  return svg(
    'svg',
    { class: 'art__garden', viewBox: `0 0 ${CANVAS.w} ${CANVAS.h}`, role: 'img', 'aria-label': `一座庭，${work.garden.stones.length} 組石` },
    drawGarden(work.garden, { interactive: false }),
  );
}

export const modeLabel = (mode) => MODES[mode] ?? mode;

/**
 * 「另開編輯」：把這一庭的副本放進「自己擺的庭」再過去。
 * 先確認再取代草稿。庭帖與原版庭園都不動。
 */
export async function openInMyGarden(ctx, garden, { leaving = '' } = {}) {
  const current = await ctx.store.get(DRAFT, null);
  const replaces = current != null;
  const question = replaces
    ? '這會取代造庭草稿，已留存的庭帖不受影響。'
    : '這會把這一庭的副本帶到「擺一座庭」。';
  if (!window.confirm(question + leaving + '要繼續嗎？')) return false;
  await ctx.store.set(DRAFT, fromClassic(garden));
  location.hash = '#/my-garden';
  return true;
}

export const today = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
