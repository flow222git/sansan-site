// 我的山房：收藏與走過的路。資料只在這台裝置上，可匯出、可全部刪除。
import { href } from '../router.js';
import { h, nodeItem, view } from '../ui/dom.js';

export async function hut(ctx) {
  const favorites = await ctx.favorites.list();
  const history = await ctx.history.list();
  const momentCount = await ctx.moments.count();
  const artworkCount = await ctx.artworks.count();
  const heroes = new Map((await ctx.repo.heroes()).map((x) => [x.id, x]));
  const entries = new Map(
    (await ctx.repo.entries([...favorites, ...history].map((x) => x.id))).map((e) => [e.id, e]),
  );

  const favoriteItems = favorites
    .map(({ id }) => {
      const hero = heroes.get(id);
      if (hero) {
        return h(
          'li',
          null,
          h(
            'a',
            { class: 'node-item', href: href(`card/${hero.primaryNode}`) },
            h('span', { class: 'node-item__head' }, h('span', { class: 'node-item__title' }, hero.title), h('span', { class: 'node-item__meta' }, '一境')),
            h('span', { class: 'node-item__summary' }, hero.quote ?? hero.inquiry),
          ),
        );
      }
      return entries.has(id) ? nodeItem(entries.get(id)) : null;
    })
    .filter(Boolean);

  const historyItems = history
    .filter((x) => entries.has(x.id))
    .map((x) => nodeItem(entries.get(x.id), { extra: x.visits > 1 && h('span', { class: 'small muted' }, `重逢 ${x.visits} 次`) }));

  async function exportData() {
    // 拾禪的照片轉成文字一起放進同一個檔，所以照片多的時候檔案會很大。
    const encodePhoto = (photo) =>
      new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(photo);
      });
    const all = { ...(await ctx.store.exportAll()), moments: await ctx.moments.exportAll({ encodePhoto }) };
    const blob = new Blob([JSON.stringify(all, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    h('a', { href: url, download: 'sansan-my-hut.json' }).click();
    URL.revokeObjectURL(url);
  }
  async function clearData() {
    if (!window.confirm('要刪除這台裝置上所有的收藏、紀錄、拾得的片刻（含照片）、化境集與一方庭嗎？這個動作無法復原。')) return;
    await ctx.store.clearAll();
    await ctx.moments.clearAll();
    ctx.rerender();
  }

  return view(
    'hut',
    '我的山房',
    h('p', { class: 'eyebrow' }, '我的山房'),
    h('h1', { class: 'page-title' }, '回我的山房'),
    h('p', { class: 'lede' }, '這裡放著你收起來的，和你走過的。沒有進度，也沒有分數。'),
    !ctx.store.persistent && h('p', { class: 'notice', style: 'margin-top:1.4rem' }, '這個瀏覽器目前不允許儲存，收藏與紀錄在關閉頁面後不會留下。'),

    h('h2', { class: 'section-title' }, '收著的'),
    favoriteItems.length
      ? h('ul', { class: 'node-list' }, favoriteItems)
      : h('p', { class: 'muted' }, '還沒有收藏。遇到想留下的，按「收藏」。'),

    h('h2', { class: 'section-title' }, '拾得的'),
    h(
      'p',
      { class: 'muted' },
      momentCount ? `拾起了 ${momentCount} 則。` : '還沒有拾起什麼。',
      h('a', { href: href('pick') }, momentCount ? '去看看，或再拾一則' : '去拾一則'),
    ),

    h('h2', { class: 'section-title' }, '化境集'),
    h(
      'p',
      { class: 'muted' },
      artworkCount ? `收下了 ${artworkCount} 件詩、畫或庭。` : '還沒有收下什麼。在禪室談過之後，可以選「化境」。',
      h('a', { href: href(artworkCount ? 'works' : 'master') }, artworkCount ? '去看看' : '去禪室'),
    ),

    h('p', { class: 'muted' }, h('a', { href: href('my-garden') }, '我的一方庭'), '：自己擺的石與砂紋也存在這裡。'),

    h('h2', { class: 'section-title' }, '走過的'),
    historyItems.length
      ? h('ul', { class: 'node-list' }, historyItems)
      : h('p', { class: 'muted' }, '還沒有走過哪裡。', h('a', { href: href('wander') }, '去逛逛')),

    h('h2', { class: 'section-title' }, '我的資料'),
    h(
      'p',
      { class: 'small muted prose' },
      '收藏、紀錄、拾得的片刻（含照片）與化境集只存在這台裝置的瀏覽器裡，沒有上傳到任何地方。你可以帶走一份，或全部刪除。',
    ),
    h(
      'div',
      { class: 'btn-row', style: 'margin-top:0.8rem' },
      h('button', { class: 'btn', type: 'button', onClick: exportData }, '匯出一份'),
      h('button', { class: 'btn', type: 'button', onClick: clearData }, '全部刪除'),
    ),
  );
}
