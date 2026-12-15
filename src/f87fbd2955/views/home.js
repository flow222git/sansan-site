// 首頁：櫥窗。一幅圖、一句話；「看它在說什麼」收著，想看再展開。
// 每次進來（或重新整理）從主圖 14 張＋插畫 56 幅裡隨機遇見一幅，避開這台裝置最近看過的 20 幅（決策 E109）。
// 不輪播、不自動換：賽門 2026-12-09「移除輪播，每次 refresh 更新就好」。
import { readingTools } from './reading.js';
import { homePool, pickSequence, pushRecent, readRecent } from '../home/pick-encounter.js';
import { eligibleHeroes } from '../home/pick-hero.js';
import { heroMotionLayer } from '../visual/hero-motion.js';
import { workFrame, usableWorks } from './work-piece.js';
import { href } from '../router.js';
import { h, statusBadge, view } from '../ui/dom.js';

export async function home(ctx, route = {}) {
  const heroes = eligibleHeroes(await ctx.repo.heroes(), { allowDraft: ctx.config.allowDraftContent });
  const works = usableWorks(await ctx.visuals().catch(() => null));
  const recent = readRecent(await ctx.prefs.get('recentHome'), await ctx.prefs.get('lastHeroId'));
  const linked = heroes.find(hero => hero.id === route.query?.hero);
  const item = linked ? { kind: 'hero', hero: linked, id: linked.id } : pickSequence(homePool(heroes, works), recent, 1)[0];
  if (!item) {
    return view('home', '入口', h('h1', { class: 'page-title' }, '參參'), h('p', { class: 'lede' }, '尚無可顯示的圖文組合。'));
  }
  await ctx.prefs.set('recentHome', pushRecent(recent, item.id));
  const p = await encounterParts(ctx, item);

  const root = view('home', '入口');
  const wrap = h('div', { class: 'encounter__image-wrap' + (p.kind === 'work' ? ' encounter__image-wrap--work' : '') }, p.figure());

  // 靜靜看：點圖（或在圖上按 Enter／空白鍵）就只留圖，再點一次回來。不另外佔一顆按鈕。
  const pureBtn = h('button', { class: 'encounter__pure', type: 'button', 'aria-pressed': 'false', 'aria-label': '靜靜看：只留這幅圖', onClick: () => setPure(!root.hasAttribute('data-pure')) }, wrap);
  function setPure(on) {
    root.toggleAttribute('data-pure', on);
    for (const el of document.querySelectorAll('.site-header, .site-footer, .to-top, .skip-link')) el.inert = on;
    pureBtn.focus({ preventScroll: true });
    pureBtn.setAttribute('aria-pressed', String(on));
    pureBtn.setAttribute('aria-label', on ? '回到文字' : '靜靜看：只留這幅圖');
  }
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.hasAttribute('data-pure')) setPure(false);
  });

  root.append(
    h('h1', { class: 'visually-hidden' }, '參參'),
    h(
      'section',
      { class: 'encounter', 'aria-label': '此刻所遇' },
      h('figure', { class: 'encounter__figure' }, pureBtn, h('figcaption', { class: 'encounter__caption' }, h('span', null, p.caption))),
      h('div', { class: 'encounter__words' }, p.words),
      h('details', { class: 'encounter__more fold' }, h('summary', null, '看它在說什麼'), h('div', { class: 'encounter__more-body' }, readingTools(ctx, item.kind, item.work ?? item.hero), p.more)),
    ),
    // 給第一次來的人的一道門：一行說明與一個連結。不記錄誰看過，一直都在。
    h('p', { class: 'first-door' }, '參參是一座可以隨意走走的禪學園地。', h('a', { href: href('start') }, '第一次來？從這裡看起')),
  );
  if (linked) root.querySelector('.encounter__more').open = true;
  return root;
}

/** 一幅的圖、圖說、那一句、展開後的內容。 */
async function encounterParts(ctx, item) {
  if (item.kind === 'work') return workParts(ctx, item.work);
  const hero = item.hero;
  const asset = await ctx.repo.asset(hero.asset);
  const [primary] = await ctx.repo.entries([hero.primaryNode]);
  return {
    kind: 'hero',
    id: hero.id,
    caption: hero.title,
    figure: () => {
      if (!asset) return [missing()];
      const img = h('img', { src: asset.file, alt: asset.alt, style: `object-position:${asset.focus?.x ?? 50}% ${asset.focus?.y ?? 50}%`, onError: () => img.parentElement?.classList.add('is-missing') });
      const tmp = h('div');
      // 主圖上的一點動靜（決策 E84）：疊在圖上的一層，圖本身不動
      tmp.insertAdjacentHTML('beforeend', heroMotionLayer(asset.id, asset.focus?.x ?? 50));
      return [img, ...tmp.childNodes];
    },
    words: [
      hero.quote ? h('blockquote', { class: 'encounter__quote' }, hero.quote) : h('p', { class: 'encounter__quote' }, hero.title),
      h(
        'p',
        { class: 'encounter__attr' },
        hero.quote ? hero.attribution + (hero.quoteStatus === 'traditional_quote_locator_pending' ? '（出處待核）' : '') : '此圖無語',
        ' ',
        hero.reviewStatus !== 'verified' && statusBadge(hero.reviewStatus, { link: true }),
      ),
    ],
    more: [hero.inquiry && h('p', { class: 'encounter__inquiry' }, h('small', null, '參'), hero.inquiry), primary && h('a', { href: href(`card/${primary.id}`) }, `讀「${primary.title}」`)].filter(Boolean),
  };
}

// 插畫：那一句是點點寫的現代擬寫，不是古人的話；展開是畫與故事頁的那幾段，再給一個去處。
async function workParts(ctx, work) {
  const copy = work.copy;
  const [card] = work.node ? await ctx.repo.entries([work.node]).catch(() => []) : [];
  const story = Array.isArray(copy.story) ? copy.story.map((para) => h('p', null, String(para))) : [];
  return {
    kind: 'work',
    id: work.id,
    caption: work.name ?? work.title,
    figure: () => [workFrame(work, { onError: (e) => e?.target?.closest?.('.encounter__image-wrap')?.classList.add('is-missing') })],
    words: [
      h('p', { class: 'encounter__quote' }, copy.line),
      h('p', { class: 'encounter__attr' }, '參參擬寫，不是原文', copy.credit ? `・${copy.credit}` : '', ' ', work.reviewStatus !== 'verified' && copy.copyStatus && statusBadge('draft', { link: true })),
    ],
    more: [...story, card ? h('a', { href: href(`card/${card.id}`) }, `讀「${card.title}」`) : h('a', { href: href('koans') }, '到「畫與故事」看更多')],
  };
}

function missing() {
  const d = h('div');
  queueMicrotask(() => d.parentElement?.classList.add('is-missing'));
  return d;
}
