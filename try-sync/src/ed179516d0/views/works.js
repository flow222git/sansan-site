// 留下的作品（原「化境集」）：留下來的詩、畫、庭。私人，只在這台裝置；可以放下（刪除）、匯出。
// 不再是獨立的一頁：這裡只產生山房裡的那一段，由 src/views/hut.js 放進去。
import { describeBrief } from '../art/brief.js';
import { href } from '../router.js';
import { h } from '../ui/dom.js';
import { modeLabel, openInMyGarden, workNode } from './art-view.js';
import { transformPanel } from './transform.js';

export async function worksSection(ctx) {
  const all = await ctx.artworks.list();
  const status = h('p', { class: 'small art__status', role: 'status' });

  async function exportAll() {
    const data = { app: 'sansan', kind: 'artworks', exportedAt: new Date().toISOString(), artworks: await ctx.artworks.list() };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    h('a', { href: url, download: 'sansan-artworks.json' }).click();
    URL.revokeObjectURL(url);
  }

  const items = all.map((a) => {
    const name = a.title || `無題（${modeLabel(a.mode)}）`;
    return h(
      'li',
      { class: 'art__item' },
      h('h3', { class: 'art__heading' }, name, h('span', { class: 'badge badge--quiet' }, modeLabel(a.mode))),
      h('div', { class: `art__frame art__frame--${a.mode}${a.mode === 'poem' ? '' : ' paper'}` }, workNode(a.mode, a.work)),
      a.note && h('p', { class: 'art__note' }, h('small', null, '一念　'), a.note),
      // 13. 作品的技術說明收起來，想看再展開。
      h(
        'details',
        { class: 'fold' },
        h('summary', null, '這件作品的資料'),
        h(
          'p',
          { class: 'small muted art__meta' },
          [a.madeOn, a.role && `模擬角色：${a.role}（不是這位禪師的作品）`, `來源：${a.source}・本機示範`].filter(Boolean).join('　'),
        ),
        h('p', { class: 'small muted' }, describeBrief(a.brief)),
      ),
      h(
        'div',
        { class: 'btn-row' },
        a.mode === 'garden' && h('button', { class: 'btn', type: 'button', onClick: () => openInMyGarden(ctx, a.work.garden) }, '另開編輯'),
        h(
          'button',
          {
            class: 'btn',
            type: 'button',
            'aria-label': `放下：${name}`,
            onClick: async () => {
              if (!window.confirm(`要放下「${name}」嗎？放下後無法復原。`)) return;
              await ctx.artworks.remove(a.id);
              ctx.rerender();
            },
          },
          '放下',
        ),
      ),
    );
  });

  return [
    h(
      'p',
      { class: 'pick__private' },
      h('span', { class: 'badge' }, ctx.sync?.signedIn ? '私人・已同步到你的帳號' : '私人・只在這台裝置'),
      h('span', { class: 'badge' }, '參參現代創作・本機示範'),
    ),
    h('p', { class: 'small muted prose' }, '這裡只收藏你留下的作品。作品可能含對談片段，匯出時會一併帶走。完整對談離開禪室後即消失。'),
    items.length
      ? h('ul', { class: 'art__list' }, items)
      : ctx.engine.isDemo && ctx.engine.id !== 'http'
        ? h('p', { class: 'muted' }, '還沒有留下什麼。禪室的對談開放之後，談過可以留下一件；現在可以在下面自己排一件。')
        : h('p', { class: 'muted' }, '還沒有留下什麼。', h('a', { href: href('master') }, '去禪室坐一會兒'), '，談過之後按「今日至此」，可以留下一件。'),
    status,
    // 進階：自己選意象排一件。不是主要的路；主要的路是禪室的「今日至此」。
    h(
      'details',
      { class: 'zen__who', style: 'margin-top:1.6rem' },
      h('summary', null, '自己選意象排一件（進階）'),
      h('div', { class: 'art__slot' }, transformPanel(ctx, { getRole: () => '', onClose: () => ctx.rerender() })),
    ),
    h(
      'p',
      { class: 'small muted', style: 'margin-top:1.2rem' },
      items.length > 0 && h('button', { class: 'btn', type: 'button', onClick: exportAll }, '匯出作品'),
      ' ',
      h('a', { href: href('my-garden') }, '自己擺一座庭'),
      '（擺好的也存在這裡）',
    ),
  ];
}
