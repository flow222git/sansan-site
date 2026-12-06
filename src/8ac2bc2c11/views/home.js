// 首頁：一入一境。每次進入遇見一組圖文，停留期間不會自動更換。
import { activeFeatured, FEATURED_DATA } from '../home/featured.js';
import { eligibleHeroes, pickHero } from '../home/pick-hero.js';
import { href } from '../router.js';
import { h, statusBadge, view } from '../ui/dom.js';

// 和導覽列是同一組、同一個叫法。個人的東西在導覽列的「山房」。
const ENTRANCES = [
  { to: 'wander', title: '逛逛', text: '不必先知道要找什麼。' },
  { to: 'garden', title: '入庭', text: '一座石庭。選一組石走近。' },
  { to: 'paths', title: '禪徑', text: '帶著一個問題，走過幾張卡。' },
  { to: 'temples', title: '寺院與庭園', text: '禪宗的寺院與枯山水，有圖。' },
  { to: 'master', title: '禪室', text: '坐一會兒，看著一景。' },
];

// 本期策展只在這次開啟網站後第一次到首頁時出現；之後（含「再遇見一次」）照舊隨機。
let featuredSeen = false;

export async function home(ctx) {
  const heroes = eligibleHeroes(await ctx.repo.heroes(), { allowDraft: ctx.config.allowDraftContent });
  const lastId = await ctx.prefs.get('lastHeroId');
  // 本期策展（data/guide/featured.json）：讀不到、過期或主圖不在名單裡，就當作沒有。
  const featured = featuredSeen ? null : activeFeatured(await ctx.fetchJson(FEATURED_DATA).catch(() => null), heroes);
  featuredSeen = true;
  const hero = featured?.hero ?? pickHero(heroes, lastId);
  if (!hero) {
    return view('home', '入口', h('h1', { class: 'page-title' }, '參參'), h('p', { class: 'lede' }, '尚無可顯示的圖文組合。'));
  }
  await ctx.prefs.set('lastHeroId', hero.id);

  const asset = await ctx.repo.asset(hero.asset);
  const [primary] = await ctx.repo.entries([hero.primaryNode]);
  // 本期帶著一條禪徑：主卡在那條禪徑裡，「看它在說什麼」就帶著禪徑進去（卡片上會有上一站、下一站）。
  const path = featured?.path && (await ctx.repo.getPath(featured.path));
  const onPath = path?.steps.some((s) => s.node === hero.primaryNode);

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

  root.append(
    h('h1', { class: 'visually-hidden' }, '參參：一入一境'),
    h(
      'section',
      { class: 'encounter', 'aria-label': '此刻所遇' },
      h(
        'figure',
        { class: 'encounter__figure' },
        pureBtn,
        h(
          'figcaption',
          { class: 'encounter__caption' },
          h('span', null, hero.title),
        ),
      ),
      h(
        'div',
        { class: 'encounter__words' },
        hero.quote
          ? h('blockquote', { class: 'encounter__quote' }, hero.quote)
          : h('p', { class: 'encounter__quote' }, hero.title),
        h(
          'p',
          { class: 'encounter__attr' },
          hero.quote ? hero.attribution + (hero.quoteStatus === 'traditional_quote_locator_pending' ? '（出處待核）' : '') : '此圖無語',
          ' ',
          hero.reviewStatus !== 'verified' && statusBadge(hero.reviewStatus, { link: true }),
        ),
      ),
      h('p', { class: 'encounter__inquiry' }, h('small', null, '參'), hero.inquiry),
      h(
        'div',
        { class: 'encounter__actions btn-row' },
        primary && h('a', { class: 'btn', href: href(`card/${primary.id}`, onPath ? { path: path.id } : undefined) }, '看它在說什麼'),
        h('button', { class: 'btn btn--again', type: 'button', onClick: () => ctx.rerender() }, '再遇見一次'),
      ),
    ),
    // 給第一次來的人的一道門：一行說明與一個連結。不記錄誰看過，一直都在。
    h('p', { class: 'first-door' }, '參參是一座可以隨意走走的禪學園地。', h('a', { href: href('start') }, '第一次來？從這裡看起')),
    h(
      'nav',
      { class: 'entrances', 'aria-label': '入口' },
      ENTRANCES.map((e) => h('a', { href: href(e.to) }, h('strong', null, e.title), h('span', null, e.text))),
    ),
    h(
      'p',
      { class: 'beyond' },
      h('a', { href: href('start') }, '第一次來'),
      h('a', { href: href('pick') }, '拾起此刻'),
      h('a', { href: href('wander', { find: 1 }) }, '找一張卡'),
    ),
  );
  return root;
}
