// 2026-12-07 起是二十件（賽門：「先上線」），頁名暫定「畫與故事」，分類等點點定；路徑仍是 #/koans。
// 每件的 type（點點給的分類）寫在標題下：十牛圖、佛典敘事、當代策展不稱公案。
// 公案六作（決策 E98；賽門 2026-12-07：「直接上線吧」）：六則公案各一件作品與一段故事，放在同一頁。
// 有公案卡的三則連到卡片；另三則站上還沒有卡，先只在這一頁。順序是編排，畫面不加編號。
import { href } from '../router.js';
import { h, view } from '../ui/dom.js';
import { usableWorks, workPiece } from './work-piece.js';

export async function koanWorks(ctx) {
  const works = usableWorks(ctx.visuals ? await ctx.visuals() : null);
  return view(
    'koan-works',
    '畫與故事',
    h('p', { class: 'btn-row' }, h('a', { class: 'btn btn--plain', href: href('paths') }, '← 參')),
    h('h1', { class: 'page-title' }, '畫與故事'),
    h('p', { class: 'lede' }, '二十件，各一幅畫、一段故事。多數是禪門公案與問答；也有後世的傳承敘事、十牛圖、佛典裡的一段，和一件參參自己的當代策展——各件標題下會寫明。畫是參參的創作試作，文字是轉述，都還是草稿。'),
    works.length
      ? works.map((w) =>
          workPiece(w, {
            heading: h('div', { class: 'work-piece__head' }, h('h2', { class: 'work-piece__title' }, w.node ? h('a', { href: href(`card/${w.node}`) }, w.name ?? '作品') : (w.name ?? '作品')), w.type && h('p', { class: 'work-piece__type small muted' }, w.type)),
          }),
        )
      : h('p', { class: 'muted' }, '作品暫時讀不到。'),
  );
}
