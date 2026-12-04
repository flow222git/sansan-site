// 隨意逛逛：所有知識皆可直接閱讀，不需解鎖。
import { NODE_TYPES } from '../data/schema.js';
import { href } from '../router.js';
import { h, nodeItem, view } from '../ui/dom.js';

export async function wander(ctx, route) {
  const state = { type: NODE_TYPES[route.query.type] ? route.query.type : null, query: '' };
  const list = h('ul', { class: 'node-list', 'aria-live': 'polite' });
  const count = h('p', { class: 'small muted', role: 'status' });
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': '依禪院所在篩選' });

  async function refresh() {
    const nodes = await ctx.repo.listNodes(state);
    list.replaceChildren(...nodes.map((n) => nodeItem(n)));
    count.textContent = nodes.length ? `${nodes.length} 張卡` : '這裡暫時沒有東西。';
    for (const btn of chips.children) btn.setAttribute('aria-pressed', String((btn.dataset.type || null) === state.type));
  }

  const chip = (type, label, sub) => {
    const btn = h(
      'button',
      {
        class: 'btn',
        type: 'button',
        onClick: () => {
          state.type = type;
          refresh();
        },
      },
      label,
      sub && h('small', null, sub),
    );
    btn.dataset.type = type ?? '';
    return btn;
  };
  chips.append(chip(null, '全部'), ...Object.entries(NODE_TYPES).map(([type, t]) => chip(type, t.hall, t.label)));

  async function random() {
    const nodes = await ctx.repo.listNodes(state);
    if (nodes.length) location.hash = href(`card/${nodes[Math.floor(Math.random() * nodes.length)].id}`);
  }

  await refresh();
  return view(
    'wander',
    '隨意逛逛',
    h('p', { class: 'eyebrow' }, '山林禪院'),
    h('h1', { class: 'page-title' }, '隨意逛逛'),
    h('p', { class: 'lede' }, '沒有順序，也沒有進度。想停就停，想走就走。'),
    h(
      'div',
      { class: 'toolbar' },
      chips,
      h(
        'div',
        { class: 'field' },
        h('label', { for: 'wander-q' }, '找一個字'),
        h('input', {
          id: 'wander-q',
          type: 'search',
          autocomplete: 'off',
          onInput: (e) => {
            state.query = e.target.value;
            refresh();
          },
        }),
      ),
      h('div', { class: 'btn-row' }, h('button', { class: 'btn', type: 'button', onClick: random }, '隨手翻一張'), count),
    ),
    list,
    h(
      'p',
      { class: 'small muted', style: 'margin-top:2.4rem' },
      '禪院另有：',
      h('a', { href: href('master') }, '問禪室'),
      '、',
      h('a', { href: href('hut') }, '我的山房'),
      '；日用院尚無內容。',
    ),
  );
}
