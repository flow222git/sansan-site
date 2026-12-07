// 首頁：櫥窗。一幅圖、一句話；「看它在說什麼」收著，想看再展開。
// 有本期策展（data/guide/featured.json）時，開站第一眼是那一展；否則是隨機的一入一境。
// 不顯示「再遇見一次」，不自動輪播；重新進站（或過一陣子再來）自然會遇見別的。
import { activeFeatured, FEATURED_DATA } from '../home/featured.js';
import { eligibleHeroes, pickHero } from '../home/pick-hero.js';
import { heroMotionLayer } from '../visual/hero-motion.js';
import { href } from '../router.js';
import { h, statusBadge, view } from '../ui/dom.js';

// 本期策展只在這次開啟網站後第一次到首頁時出現；之後回到首頁照舊隨機。
let featuredSeen = false;

export async function home(ctx) {
  const heroes = eligibleHeroes(await ctx.repo.heroes(), { allowDraft: ctx.config.allowDraftContent });
  const lastId = await ctx.prefs.get('lastHeroId');
  // 本期策展：讀不到、過期、id 無效，或那一展不存在，就當作沒有。
  let featured = featuredSeen ? null : activeFeatured(await ctx.fetchJson(FEATURED_DATA).catch(() => null), heroes);
  featuredSeen = true;
  const exhibit = featured?.path ? await ctx.repo.getPath(featured.path) : null;
  if (!exhibit?.exhibit) featured = null;
  const hero = featured?.hero ?? pickHero(heroes, lastId);
  if (!hero) {
    return view('home', '入口', h('h1', { class: 'page-title' }, '參參'), h('p', { class: 'lede' }, '尚無可顯示的圖文組合。'));
  }
  await ctx.prefs.set('lastHeroId', hero.id);

  const asset = await ctx.repo.asset(hero.asset);
  const [primary] = await ctx.repo.entries([hero.primaryNode]);

  const wrap = h('div', { class: 'encounter__image-wrap' });
  if (asset) {
    wrap.append(
      h('img', {
        src: asset.file,
        alt: asset.alt,
        style: `object-position:${asset.focus?.x ?? 50}% ${asset.focus?.y ?? 50}%`,
        onError: () => wrap.classList.add('is-missing'),
      }),
    );
    // 主圖上的一點動靜（決策 E84）：疊在圖上的一層，圖本身不動
    wrap.insertAdjacentHTML('beforeend', heroMotionLayer(asset.id, asset.focus?.x ?? 50));
  } else {
    wrap.classList.add('is-missing');
  }

  const root = view('home', '入口');
  // 靜靜看：點圖（或在圖上按 Enter／空白鍵）就只留圖，再點一次回來。不另外佔一顆按鈕。
  const pureBtn = h('button', { class: 'encounter__pure', type: 'button', 'aria-pressed': 'false', 'aria-label': '靜靜看：只留這幅圖', onClick: () => setPure(!root.hasAttribute('data-pure')) }, wrap);
  function setPure(on) {
    root.toggleAttribute('data-pure', on);
    pureBtn.setAttribute('aria-pressed', String(on));
    pureBtn.setAttribute('aria-label', on ? '回到文字' : '靜靜看：只留這幅圖');
  }
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.hasAttribute('data-pure')) setPure(false);
  });

  // 那一句話：本期是策展自撰的一句（標明不是古人的話）；隨機時是主圖的原句與出處。
  const words = featured
    ? h(
        'div',
        { class: 'encounter__words' },
        h('p', { class: 'encounter__quote' }, exhibit.exhibit.line),
        h('p', { class: 'encounter__attr' }, '參參自撰', ' ', exhibit.reviewStatus !== 'verified' && statusBadge(exhibit.reviewStatus, { link: true })),
      )
    : h(
        'div',
        { class: 'encounter__words' },
        hero.quote ? h('blockquote', { class: 'encounter__quote' }, hero.quote) : h('p', { class: 'encounter__quote' }, hero.title),
        h(
          'p',
          { class: 'encounter__attr' },
          hero.quote ? hero.attribution + (hero.quoteStatus === 'traditional_quote_locator_pending' ? '（出處待核）' : '') : '此圖無語',
          ' ',
          hero.reviewStatus !== 'verified' && statusBadge(hero.reviewStatus, { link: true }),
        ),
      );

  // 看它在說什麼：預設收著；展開是一小段導讀和一個自然的去處。
  const more = featured
    ? [h('p', null, exhibit.summary), h('a', { href: href(`path/${exhibit.id}`) }, `走進「${exhibit.title}」`)]
    : [hero.inquiry && h('p', { class: 'encounter__inquiry' }, h('small', null, '參'), hero.inquiry), primary && h('a', { href: href(`card/${primary.id}`) }, `讀「${primary.title}」`)];

  root.append(
    h('h1', { class: 'visually-hidden' }, '參參'),
    h(
      'section',
      { class: 'encounter', 'aria-label': featured ? `本期：${exhibit.title}` : '此刻所遇' },
      h('figure', { class: 'encounter__figure' }, pureBtn, h('figcaption', { class: 'encounter__caption' }, h('span', null, featured ? exhibit.title : hero.title))),
      words,
      h('details', { class: 'encounter__more fold' }, h('summary', null, '看它在說什麼'), h('div', { class: 'encounter__more-body' }, more)),
    ),
    // 給第一次來的人的一道門：一行說明與一個連結。不記錄誰看過，一直都在。
    h('p', { class: 'first-door' }, '參參是一座可以隨意走走的禪學園地。', h('a', { href: href('start') }, '第一次來？從這裡看起')),
  );
  return root;
}
