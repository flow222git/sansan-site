// 賞畫：單獨看一幅版畫（Issue #15「由美入禪」）。
// 先只有畫。想知道它說什麼，再「看它在說什麼」進那張卡；也可以沿資料裡有據的關聯看別幅，或在這裡拾一則。
// 每一步都可以停：沒有必經的下一步，不要求收藏、不要求留言。
// 圖一律經過登錄表與節點對應（src/visual/for-node.js），標示與替代文字和隨意逛逛、卡片頁共用。
import { href } from '../router.js';
import { h, notFound, typeLabel, view } from '../ui/dom.js';
import { ownArt, relatedWorks } from '../visual/related-works.js';

export async function gaze(ctx, route) {
  const node = await ctx.repo.getNode(route.params.id);
  const visuals = await ctx.visuals();
  const visual = node && ownArt(visuals, node);
  // 沒有這張卡，或它沒有自己的版畫：沒有畫可以單獨看。
  if (!visual) return notFound();
  const works = relatedWorks(visuals, await ctx.repo.getRelated(node.id));

  const figure = h('figure', { class: 'gaze__figure' });
  figure.append(
    h('span', { class: 'paper' },
      h('img', {
        src: visual.asset.source.path,
        alt: visual.alt,
        width: '600',
        height: '400',
        decoding: 'async',
        // 圖讀不出來時不留一個破圖：說明一句，看它在說什麼與其他出口都還在。
        onError: () => figure.replaceChildren(h('p', { class: 'notice' }, '這幅畫暫時讀不出來。')),
      }),
    ),
  );
  if (visual.label) figure.append(h('figcaption', { class: 'small muted' }, visual.label));

  return view(
    'gaze',
    `賞畫：${node.title}`,
    h('p', { class: 'btn-row gaze__back' }, h('button', { class: 'btn btn--plain', type: 'button', onClick: () => history.back() }, '← 返回')),
    figure,
    h('p', { class: 'eyebrow gaze__meta' }, `賞畫・${typeLabel(node.type)}`),
    h('h1', { class: 'gaze__title' }, node.title),
    h(
      'div',
      { class: 'btn-row gaze__actions' },
      h('a', { class: 'btn btn--primary', href: href(`card/${node.id}`), 'aria-label': `看它在說什麼：${node.title}` }, '看它在說什麼'),
      h('a', { class: 'btn btn--plain', href: href('pick', { at: node.id }) }, '在這裡拾一則'),
    ),
    h(
      'section',
      { class: 'gaze__related', 'aria-label': '有據的相關作品' },
      h('h2', { class: 'section-title' }, '有據的相關作品'),
      works.length
        ? [
            h(
              'ul',
              { class: 'gaze__list' },
              works.map((w) =>
                h(
                  'li',
                  null,
                  h(
                    'a',
                    { href: href(`art/${w.node.id}`), 'aria-label': `賞畫：${w.node.title}（${w.label}）` },
                    h('span', { class: 'paper' }, h('img', { src: w.visual.asset.source.path, alt: '', width: '300', height: '200', loading: 'lazy', decoding: 'async' })),
                    h('span', { class: 'gaze__list-title' }, w.node.title),
                  ),
                  h('span', { class: 'small muted' }, `${w.label}${w.visual.site ? '・策展示意' : ''}`),
                ),
              ),
            ),
            h('p', { class: 'small muted' }, '只列資料裡寫明關聯的卡；關聯的依據在各自的卡片頁。'),
          ]
        : h('p', { class: 'muted' }, '這幅畫目前沒有資料上有據的相關作品。'),
    ),
    h('p', { class: 'small muted gaze__onward' }, '也可以就停在這裡，或', h('a', { href: href('wander') }, '再遇見別的'), '。'),
  );
}
