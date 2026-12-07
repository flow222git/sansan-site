// 禪行的一項（決策 E82）：坐禪、行禪、作務、飲茶、觀石、掃地。
// 只有幾行字：準備、怎麼做、怎麼結束、留意什麼。沒有計時、分數、記錄，也不必盯著螢幕。
import { ACTIONS } from '../practice/actions.js';
import { href } from '../router.js';
import { h, view } from '../ui/dom.js';

const ROUTE_LABELS = { master: '坐一會兒', 'my-garden': '擺一座庭' };

export async function action(ctx, route) {
  const item = ACTIONS.items.find((a) => a.id === `zen-action-${route.params.id}`);
  if (!item) return view('action', '找不到', h('p', null, h('a', { href: href('rest') }, '← 息')), h('h1', { class: 'page-title' }, '沒有這一項'));
  const cards = await ctx.repo.entries(item.relatedNodes);
  const exhibits = (await ctx.repo.paths()).filter((p) => item.relatedExhibits.includes(p.id));
  return view(
    'action',
    item.title,
    h('p', null, h('a', { href: href('rest'), 'data-return-focus': true }, '← 息')),
    h('h1', { class: 'page-title' }, item.title),
    h('p', { class: 'action__line' }, item.line),
    h('p', { class: 'small muted' }, item.duration),
    h('p', { class: 'action__prepare' }, item.prepare),
    h('ol', { class: 'action__steps' }, item.steps.map((s) => h('li', null, s))),
    h('p', { class: 'action__finish' }, item.finish),
    item.existingRoute && h('p', null, h('a', { class: 'btn', href: href(item.existingRoute) }, ROUTE_LABELS[item.existingRoute])),
    h(
      'section',
      { class: 'action__more', 'aria-label': '也可以看' },
      h(
        'ul',
        { role: 'list' },
        exhibits.map((p) => h('li', null, h('a', { href: href(`path/${p.id}`) }, p.title))),
        cards.map((c) => h('li', null, h('a', { href: href(`card/${c.id}`) }, c.title))),
      ),
    ),
    h('p', { class: 'small muted node-list__note' }, item.care),
    h('p', { class: 'small muted node-list__note' }, '這是參參自己寫的日常小事，不是正式的禪修教學，也不能代替老師的指導。'),
  );
}
