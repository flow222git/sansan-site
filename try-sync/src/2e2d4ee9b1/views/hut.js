// 山房：個人的東西都在這一頁。收著的、拾起的、留下的作品、去過的寺院、走過的卡。
// 資料預設只在這台裝置上，可匯出、可全部刪除。用 Google 帳號登入後會同步到雲端，別台裝置登入就看得到（決策 E115）。
// 沒有次數、進度或分數。
import { narration } from '../reading/tales.js';
import { notebook } from './notes.js';
import { href } from '../router.js';
import { h, nodeItem, view } from '../ui/dom.js';
import { worksSection } from './works.js';

let stopWatching = null;

/** 「帶到別的裝置」：登入、同步狀態、登出、刪除雲端資料。狀態變了只重畫這一塊。 */
function syncSection(ctx) {
  const sync = ctx.sync;
  if (!sync?.state.enabled) return null;
  const box = h('div', { class: 'sync-box', 'aria-live': 'polite' });
  const when = (iso) => new Date(iso).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  async function removeCloud() {
    if (!window.confirm('要刪除雲端上你的全部資料並登出嗎？這台裝置上的資料會留著；其他裝置上已經有的也不會被刪。這個動作無法復原。')) return;
    try {
      await sync.deleteCloud();
    } catch {
      window.alert('雲端的資料沒有刪除成功，請稍後再試。');
    }
  }
  function paint(state) {
    const busy = state.status === 'syncing' || state.status === 'signingIn';
    if (!sync.signedIn) {
      box.replaceChildren(
        h('p', { class: 'prose' }, '想在手機和電腦上看到同一份筆記、收藏、片刻與作品，可以用 Google 帳號登入。不登入也能照常使用，資料只留在這台裝置。'),
        h(
          'p',
          { class: 'small muted prose' },
          '登入後，筆記、收藏、走過的、去過的寺院與筆記、拾起的片刻（含照片）、留下的作品和擺的庭會存到雲端（Google 的 Firebase），這台裝置原有的資料會併進這個帳號。網站管理者在後台技術上看得到這些資料。坐一會兒的對談不會儲存，也不會上傳。隨時可以登出，或刪除雲端上的資料。',
        ),
        h('div', { class: 'btn-row', style: 'margin-top:0.8rem' }, h('button', { class: 'btn', type: 'button', disabled: busy || null, onPointerenter: () => sync.prepare(), onFocus: () => sync.prepare(), onTouchstart: () => sync.prepare(), onClick: () => sync.signIn() }, busy ? '登入中…' : '用 Google 登入')),
        state.message && h('p', { class: 'notice', style: 'margin-top:0.8rem' }, state.message),
      );
      return;
    }
    const line =
      state.status === 'syncing'
        ? '同步中…'
        : state.lastSyncAt
          ? `上次同步：${when(state.lastSyncAt)}`
          : '還沒有同步過。';
    box.replaceChildren(
      h('p', { class: 'prose' }, '已登入：', h('strong', null, state.email || 'Google 帳號'), '。別台裝置登入同一個帳號，就會看到同一份資料。'),
      h('p', { class: 'small muted' }, line),
      state.message && h('p', { class: 'notice', style: 'margin-top:0.6rem' }, state.message),
      h(
        'div',
        { class: 'btn-row', style: 'margin-top:0.8rem' },
        h('button', { class: 'btn', type: 'button', disabled: busy || null, onClick: () => sync.syncNow() }, '立即同步'),
        h('button', { class: 'btn', type: 'button', onClick: () => sync.signOut() }, '登出'),
        h('button', { class: 'btn', type: 'button', onClick: removeCloud }, '刪除雲端上我的資料'),
      ),
      h('p', { class: 'small muted', style: 'margin-top:0.6rem' }, '登出後，資料仍留在這台裝置，只是不再同步。'),
    );
  }
  stopWatching?.();
  stopWatching = sync.subscribe(paint);
  paint(sync.state);
  return box;
}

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
    const signedIn = !!ctx.sync?.signedIn;
    const ask = signedIn
      ? '要刪除這台裝置上所有的筆記、收藏、紀錄、拾起的片刻（含照片）、留下的作品、去過的寺院與自己擺的庭嗎？會先登出；雲端上的資料不受影響，下次登入會再帶回來。'
      : '要刪除這台裝置上所有的筆記、收藏、紀錄、拾起的片刻（含照片）、留下的作品、去過的寺院與自己擺的庭嗎？這個動作無法復原。';
    if (!window.confirm(ask)) return;
    // 先登出再刪，免得這次刪除被同步到雲端和別台裝置。
    if (signedIn) await ctx.sync.signOut();
    await ctx.store.clearAll();
    await ctx.moments.clearAll();
    ctx.sync?.forgetDevice();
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

    ctx.sync?.state.enabled && h('h2', { class: 'section-title' }, '帶到別的裝置'),
    syncSection(ctx),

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
      ctx.sync?.signedIn
        ? '你已登入，筆記、收藏、紀錄、拾起的片刻（含照片）、留下的作品與去過的寺院除了保存在這個瀏覽器，也同步到雲端。你可以帶走一份，或刪除這台裝置上的資料；雲端上的要在上面「帶到別的裝置」那一段刪。'
        : '筆記、收藏、紀錄、拾起的片刻（含照片）、留下的作品與去過的寺院保存在這個瀏覽器裡。同一個瀏覽器的其他使用者也可能看見。你可以帶走一份，或全部刪除。',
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
