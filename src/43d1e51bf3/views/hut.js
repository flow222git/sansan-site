// 山房：個人的東西都在這一頁。收著的、拾起的、留下的作品、去過的寺院、走過的卡。
// 資料只在這台裝置上，可匯出、可全部刪除。沒有次數、進度或分數。
import { narration } from '../reading/tales.js';
import { notebook } from './notes.js';
import { href } from '../router.js';
import { h, nodeItem, view } from '../ui/dom.js';
import { worksSection } from './works.js';

export async function hut(ctx, route = {}) {
  const favorites = await ctx.favorites.list();
  const history = await ctx.history.list();
  const footprints = await ctx.footprints.list();
  const momentCount = await ctx.moments.count();
  const heroes = new Map((await ctx.repo.heroes()).map((x) => [x.id, x]));
  const entries = new Map(
    (await ctx.repo.entries([...favorites, ...history, ...footprints].map((x) => x.id))).map((e) => [e.id, e]),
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
            { class: 'node-item', href: href('', { hero: hero.id }) },
            h('span', { class: 'node-item__head' }, h('span', { class: 'node-item__title' }, hero.title), h('span', { class: 'node-item__meta' }, '一境')),
            h('span', { class: 'node-item__summary' }, narration('hero', hero)?.[0] ?? hero.inquiry),
          ),
        );
      }
      return entries.has(id) ? nodeItem(entries.get(id)) : null;
    })
    .filter(Boolean);

  // 走過的卡：只列出來，不計次數。
  const historyItems = history.filter((x) => entries.has(x.id)).map((x) => nodeItem(entries.get(x.id)));

  // 去過的寺院：日期與自己留的幾句話。在各寺院的卡片上記。
  const footprintItems = footprints
    .filter((f) => entries.has(f.id))
    .sort((a, b) => (b.visitedOn ?? '').localeCompare(a.visitedOn ?? ''))
    .map((f) =>
      h(
        'li',
        null,
        h(
          'a',
          { class: 'node-item', href: href(`card/${f.id}`) },
          h('span', { class: 'node-item__head' }, h('span', { class: 'node-item__title' }, entries.get(f.id).title), h('span', { class: 'node-item__meta' }, f.visitedOn ?? '日期未記')),
          f.note && h('span', { class: 'node-item__summary' }, f.note),
        ),
      ),
    );

  async function exportData() {
    // 拾起的照片轉成文字一起放進同一個檔，所以照片多的時候檔案會很大。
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
    if (!window.confirm('要刪除這台裝置上所有的筆記、收藏、紀錄、拾起的片刻（含照片）、留下的作品、去過的寺院與自己擺的庭嗎？這個動作無法復原。')) return;
    await ctx.store.clearAll();
    await ctx.moments.clearAll();
    ctx.rerender();
  }

  // 從作品的連結（#/works）進來時，焦點落在「留下的作品」。
  const atWorks = route.name === 'works';

  const page = view(
    'hut',
    '山房',
    h('p', { class: 'btn-row' }, h('a', { class: 'btn btn--plain', href: href('paths') }, '← 念')),
    h('h1', { class: 'page-title' }, '山房'),
    h('p', { class: 'lede' }, '你收起來的、留下的、走過的，都在這裡。沒有進度，也沒有分數。'),
    !ctx.store.persistent && h('p', { class: 'notice', style: 'margin-top:1.4rem' }, '這個瀏覽器目前不允許儲存，收藏與紀錄在關閉頁面後不會留下。'),

    await notebook(ctx, route.query?.at === 'notes'),

    h('h2', { class: 'section-title' }, '收著的'),
    favoriteItems.length
      ? h('ul', { class: 'node-list' }, favoriteItems)
      : h('p', { class: 'muted' }, '還沒有收藏。遇到想留下的，按「收藏」。'),

    h('h2', { class: 'section-title' }, '拾起的'),
    h(
      'p',
      { class: 'muted' },
      momentCount ? `拾起了 ${momentCount} 則。` : '還沒有拾起什麼。',
      h('a', { href: href('pick') }, momentCount ? '去看看，或再拾一則' : '去拾一則'),
    ),

    h('h2', { class: 'section-title', id: 'hut-works', tabindex: '-1', 'data-return-focus': atWorks ? '' : null }, '留下的作品'),
    await worksSection(ctx),

    h('h2', { class: 'section-title' }, '去過的寺院'),
    footprintItems.length
      ? h('ul', { class: 'node-list' }, footprintItems)
      : h('p', { class: 'muted' }, '還沒有記下去過哪裡。在任何一座寺院的卡片上都可以記。', h('a', { href: href('temples') }, '看寺院')),

    h('h2', { class: 'section-title' }, '走過的'),
    historyItems.length
      ? h('ul', { class: 'node-list' }, historyItems)
      : h('p', { class: 'muted' }, '還沒有走過哪裡。', h('a', { href: href('wander') }, '去走走')),

    h('h2', { class: 'section-title' }, '我的資料'),
    h(
      'p',
      { class: 'small muted prose' },
      '筆記、收藏、紀錄、拾起的片刻（含照片）、留下的作品與去過的寺院保存在這個瀏覽器裡。同一個瀏覽器的其他使用者也可能看見。你可以帶走一份，或全部刪除。',
    ),
    h(
      'div',
      { class: 'btn-row', style: 'margin-top:0.8rem' },
      h('button', { class: 'btn', type: 'button', onClick: exportData }, '匯出一份'),
      h('button', { class: 'btn', type: 'button', onClick: clearData }, '全部刪除'),
    ),
  );
  if (atWorks || route.query?.at === 'notes') page.dataset.land = '1';
  return page;
}
