// 息：停一下，做一件小事（決策 E60）。
// 少而精，全是站上已有的能力：自己擺一座庭、坐一會兒（靜觀）、觀息，再加上本期那一展已經寫好的線下邀請。
// 沒有分數、任務或下一步；每一件都可以不做，也隨時可以停。這不是正式的禪修。
import { activeFeatured, FEATURED_DATA } from '../home/featured.js';
import { eligibleHeroes } from '../home/pick-hero.js';
import { ACTIONS } from '../practice/actions.js';
import { href } from '../router.js';
import { h, view } from '../ui/dom.js';

/** 站上可以做的。只列真的能做的，不放還沒做好的空殼。 */
export const REST_ITEMS = [
  { to: 'my-garden', title: '擺一座庭', text: '放幾組石，選砂紋，添一點苔。沒有對錯。' },
  { to: 'master', title: '坐一會兒', text: '看著一景，什麼都不做。' },
  { to: 'breath', title: '觀息', text: '一口氣，回到當下。' },
];

const pictures = {
  'my-garden': new URL('../garden/sand/pine.jpg', import.meta.url).href,
  master: 'assets/scenes/moon-small.webp',
  breath: 'assets/heroes/hero-05-enso.svg',
};

/** 禪行（決策 E82）：先放三項，其餘按了才展開。內容在 src/practice/actions.js（由點點的內容稿轉入）。 */
function actions(memory) {
  const item = (a) => h('li', { hidden: !memory.allActions && !ACTIONS.first.includes(a.id) }, h('a', { href: href(`action/${a.id.replace('zen-action-', '')}`) }, a.title), h('span', null, a.line));
  const list = h('ul', { role: 'list' }, ACTIONS.items.map(item));
  const more = h(
    'button',
    {
      class: 'btn btn--plain',
      type: 'button',
      'aria-expanded': String(!!memory.allActions),
      hidden: memory.allActions,
      onClick: () => {
        memory.allActions = true;
        const firstNew = list.querySelector('[hidden] a');
        for (const li of list.children) li.hidden = false;
        firstNew?.focus({ preventScroll: true });
        more.setAttribute('aria-expanded', 'true');
        more.hidden = true;
      },
    },
    `${ACTIONS.items.length} 項都看`,
  );
  return h('section', { class: 'rest__actions', 'aria-labelledby': 'rest-actions' }, h('h2', { class: 'section-title', id: 'rest-actions' }, ACTIONS.title), h('p', { class: 'muted' }, ACTIONS.line), list, more);
}

export async function rest(ctx) {
  // 不在螢幕前也可以做的：只放本期那一展已經寫好的那一句（點點 2026-12-07 審查 E5），不另外寫一份、不列十二則。
  // 本期的判定和首頁同一套（data/guide/featured.json）；沒有有效的本期，或那一展沒有邀請，這一段就不出現。其餘各展的邀請留在各展的結尾。
  const heroes = eligibleHeroes(await ctx.repo.heroes(), { allowDraft: ctx.config.allowDraftContent });
  const current = activeFeatured(await ctx.fetchJson(FEATURED_DATA).catch(() => null), heroes);
  const featured = current?.path ? await ctx.repo.getPath(current.path) : null;
  const away = featured?.exhibit?.offline ? [featured] : [];
  return view(
    'rest',
    '息',
    h('h1', { class: 'page-title' }, '息'),
    h('p', { class: 'lede' }, '停一下，做一件小事。沒有分數，沒有任務，隨時可以停。'),
    h(
      'ul',
      { class: 'rest__list', role: 'list' },
      REST_ITEMS.map((item) => h('li', { class: 'rest__item' },
        h('img', { src: pictures[item.to], alt: '', width: 320, height: 200, decoding: 'async' }),
        h('h2', null, h('a', { href: href(item.to) }, item.title)), h('p', null, item.text))),
    ),
    actions(ctx.browse ?? {}),
    away.length > 0 &&
      h(
        'section',
        { class: 'rest__away', 'aria-labelledby': 'rest-away' },
        h('h2', { class: 'section-title', id: 'rest-away' }, '離開螢幕也可以'),
        h('ul', { role: 'list' }, away.map((p) => h('li', null, h('span', null, p.exhibit.offline), ' ', h('a', { class: 'small', href: href(`path/${p.id}`) }, p.title)))),
      ),
    h('p', { class: 'small muted node-list__note' }, '這些只是安靜的小事，不是正式的禪修，也不能代替老師的指導。'),
  );
}
