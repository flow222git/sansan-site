// 公案六作（決策 E98；賽門 2026-12-07：「直接上線吧」）：六則公案各一件作品與一段故事，放在同一頁。
// 有公案卡的三則連到卡片；另三則站上還沒有卡，先只在這一頁。順序是編排，畫面不加編號。
import { href } from '../router.js';
import { h, view } from '../ui/dom.js';
import { usableWorks, workPiece } from './work-piece.js';

export async function koanWorks(ctx) {
  const works = usableWorks(ctx.visuals ? await ctx.visuals() : null).filter((w) => w.name);
  return view(
    'koan-works',
    '公案六作',
    h('p', { class: 'btn-row' }, h('a', { class: 'btn btn--plain', href: href('paths') }, '← 參')),
    h('h1', { class: 'page-title' }, '公案六作'),
    h('p', { class: 'lede' }, '六則公案，各一幅畫、一段故事。畫是參參的創作試作，故事是據禪籍的轉述，都還是草稿。'),
    works.length
      ? works.map((w) =>
          workPiece(w, {
            heading: h('h2', { class: 'work-piece__title' }, w.node ? h('a', { href: href(`card/${w.node}`) }, w.name) : w.name),
          }),
        )
      : h('p', { class: 'muted' }, '作品暫時讀不到。'),
  );
}
