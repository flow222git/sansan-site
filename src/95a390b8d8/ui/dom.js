// 小型 DOM 輔助。所有文字都以 textContent 寫入，不使用 innerHTML。
import { config } from '../config.js';
import { NODE_TYPES, REVIEW_STATUS } from '../data/schema.js';
import { href } from '../router.js';

export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs ?? {})) {
    if (value == null || value === false) continue;
    if (key === 'class') el.className = value;
    else if (key.startsWith('on')) el.addEventListener(key.slice(2).toLowerCase(), value);
    else if (value === true) el.setAttribute(key, '');
    else el.setAttribute(key, value);
  }
  el.append(...children.flat(Infinity).filter((c) => c != null && c !== false));
  return el;
}

/** 每個畫面的最外層；title 會成為分頁標題。 */
export function view(name, title, ...children) {
  const el = h('div', { class: `view view--${name}` }, ...children);
  el.dataset.title = title;
  return el;
}

/**
 * 審查狀態的標籤。link: true 時是連結，通往導引頁「關於草稿」那一段。
 * link 只能用在不在別的連結裡面的地方（清單的每一項本身是連結，那裡不能用）。
 */
export function statusBadge(reviewStatus, { link = false } = {}) {
  if (!config.showReviewMarks) return null;
  if (reviewStatus === 'verified') return h('span', { class: 'badge badge--quiet' }, REVIEW_STATUS.verified);
  const label = REVIEW_STATUS[reviewStatus] ?? reviewStatus;
  if (!link) return h('span', { class: 'badge' }, label);
  return h('a', { class: 'badge badge--link', href: href('start', { at: 'draft' }), 'aria-label': `${label}：這是什麼意思` }, label);
}

export const typeLabel = (type) => NODE_TYPES[type]?.label ?? type;

/** 節點清單的一列；extra 可附加在標題列（例如造訪次數）。 */
export function nodeItem(entry, { query, extra } = {}) {
  return h(
    'li',
    null,
    h(
      'a',
      { class: 'node-item', href: href(`card/${entry.id}`, query) },
      h(
        'span',
        { class: 'node-item__head' },
        h('span', { class: 'node-item__title' }, entry.title),
        h('span', { class: 'node-item__meta' }, typeLabel(entry.type)),
        extra,
      ),
      h('span', { class: 'node-item__summary' }, entry.summary),
    ),
  );
}

/** 收藏切換鈕。 */
export async function favoriteButton(ctx, id) {
  const label = (on) => (on ? '已收藏' : '收藏');
  const on = await ctx.favorites.has(id);
  const btn = h(
    'button',
    {
      class: 'btn',
      type: 'button',
      'aria-pressed': String(on),
      onClick: async () => {
        const next = await ctx.favorites.toggle(id);
        btn.setAttribute('aria-pressed', String(next));
        btn.textContent = label(next);
      },
    },
    label(on),
  );
  return btn;
}

export function notFound() {
  return view(
    'notfound',
    '找不到',
    h('p', { class: 'eyebrow' }, '此路不通'),
    h('h1', { class: 'page-title' }, '這裡沒有東西'),
    h('p', { class: 'lede' }, '也許它還沒被寫下來，也許網址有誤。'),
    h('p', { style: 'margin-top:1.4rem' }, h('a', { class: 'btn', href: '#/' }, '回到入口')),
  );
}
