// 禪徑：以一個問題串聯 5–10 個節點。可以隨時離開，沒有完成度。
import { href } from '../router.js';
import { h, notFound, statusBadge, typeLabel, view } from '../ui/dom.js';

export async function paths(ctx) {
  const all = await ctx.repo.paths();
  return view(
    'paths',
    '禪徑',
    h('p', { class: 'eyebrow' }, '帶著一個問題走'),
    h('h1', { class: 'page-title' }, '走一條禪徑'),
    h('p', { class: 'lede' }, '每條路由一個問題串起幾個節點。中途可以岔出去，也可以不走完。'),
    h(
      'ul',
      { class: 'node-list', style: 'margin-top:1.4rem' },
      all.map((p) =>
        h(
          'li',
          null,
          h(
            'a',
            { class: 'node-item', href: href(`path/${p.id}`) },
            h(
              'span',
              { class: 'node-item__head' },
              h('span', { class: 'node-item__title' }, p.title),
              h('span', { class: 'node-item__meta' }, `${p.steps.length} 站`),
              p.reviewStatus !== 'verified' && statusBadge(p.reviewStatus),
            ),
            h('span', { class: 'node-item__summary' }, p.question ?? p.summary ?? ''),
          ),
        ),
      ),
    ),
  );
}

export async function path(ctx, route) {
  const p = await ctx.repo.getPath(route.params.id);
  if (!p) return notFound();
  const entries = new Map((await ctx.repo.entries(p.steps.map((s) => s.node))).map((e) => [e.id, e]));
  return view(
    'path',
    p.title,
    h('p', { class: 'btn-row' }, h('a', { class: 'btn btn--plain', href: href('paths') }, '← 所有禪徑')),
    h('p', { class: 'eyebrow' }, '禪徑 ', p.reviewStatus !== 'verified' && statusBadge(p.reviewStatus, { link: true })),
    h('h1', { class: 'page-title' }, p.title),
    p.question && h('p', { class: 'inquiry', style: 'margin-top:0' }, p.question),
    p.summary
      ? h('p', { class: 'lede', style: 'margin-top:1.4rem' }, p.summary)
      : h('p', { class: 'small muted' }, '這條禪徑目前只有站序，引導文字待點點補入。'),
    h(
      'ol',
      { class: 'path-steps' },
      p.steps.map((s) => {
        const e = entries.get(s.node);
        return h(
          'li',
          null,
          e
            ? h('a', { href: href(`card/${e.id}`, { path: p.id }) }, e.title)
            : h('span', { class: 'muted' }, s.node),
          e && h('span', { class: 'small muted' }, `　${typeLabel(e.type)}`),
          h('p', null, s.note ?? e?.summary ?? ''),
        );
      }),
    ),
  );
}
