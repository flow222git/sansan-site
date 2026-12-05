// 化境作品的畫法（詩、畫、庭），禪室與化境集共用。
// 作品都是整理過的資料；這裡只用 DOM 建元素，文字一律 textContent。
import { MODES } from '../art/brief.js';
import { PRINT } from '../art/engine.js';
import { printMarks } from '../art/print.js';
import { CANVAS } from '../garden/compose.js';
import { h } from '../ui/dom.js';
import { drawGarden } from './my-garden.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
function svg(tag, attrs, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs ?? {})) if (value != null && value !== false) el.setAttribute(key, value);
  el.append(...children.flat(Infinity).filter(Boolean));
  return el;
}
const fromMark = (mark) => svg(mark.tag, mark.attrs, (mark.children ?? []).flat(Infinity).map(fromMark));

/** 一件作品的畫面。mode 與 work 必須是整理過的資料。 */
export function workNode(mode, work) {
  if (mode === 'poem') return h('div', { class: 'art__poem' }, work.lines.map((line) => h('p', null, line)));
  if (mode === 'print') {
    return svg('svg', { class: 'art__print', viewBox: `0 0 ${PRINT.w} ${PRINT.h}`, role: 'img', 'aria-label': `黑白抽象版畫，${work.items.length} 個元素` }, printMarks(work).map(fromMark));
  }
  return svg(
    'svg',
    { class: 'art__garden', viewBox: `0 0 ${CANVAS.w} ${CANVAS.h}`, role: 'img', 'aria-label': `一方庭，${work.garden.stones.length} 組石` },
    drawGarden(work.garden, { interactive: false }),
  );
}

export const modeLabel = (mode) => MODES[mode] ?? mode;

/**
 * 「另開編輯」：把這一庭的副本放進「我的一方庭」再過去。
 * 我的一方庭只有一座，所以會取代原本那一座；一定先問過。回傳有沒有過去。
 */
export async function openInMyGarden(ctx, garden, { leaving = '' } = {}) {
  const current = await ctx.store.get('myGarden', null);
  const replaces = Array.isArray(current?.stones) && current.stones.length > 0;
  const question = `${replaces ? '「我的一方庭」只有一座，這會取代你現在擺的那一座。' : '這會把這一庭的副本放進「我的一方庭」。'}${leaving}要繼續嗎？`;
  if (!window.confirm(question)) return false;
  await ctx.store.set('myGarden', { style: garden.style, sand: garden.sand, stones: garden.stones });
  location.hash = '#/my-garden';
  return true;
}

export const today = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
