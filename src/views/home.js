// 首頁：一入一境。每次進入遇見一組圖文，停留期間不會自動更換。
import { eligibleHeroes, pickHero } from '../home/pick-hero.js';
import { href } from '../router.js';
import { favoriteButton, h, statusBadge, view } from '../ui/dom.js';

const ENTRANCES = [
  { to: 'garden', title: '入一方庭', text: '遠看只有線條，選一組石走近。' },
  { to: 'wander', title: '隨意逛逛', text: '禪機處處，隨處可參。' },
  { to: 'paths', title: '走一條禪徑', text: '帶著一個問題，走過幾個節點。' },
  { to: 'master', title: '進禪室', text: '坐一會兒；想說話，就說。' },
  { to: 'hut', title: '回我的山房', text: '收著的，和走過的。' },
];

export async function home(ctx) {
  const heroes = eligibleHeroes(await ctx.repo.heroes(), { allowDraft: ctx.config.allowDraftContent });
  const lastId = await ctx.prefs.get('lastHeroId');
  const hero = pickHero(heroes, lastId);
  if (!hero) {
    return view('home', '入口', h('h1', { class: 'page-title' }, '參參'), h('p', { class: 'lede' }, '尚無可顯示的圖文組合。'));
  }
  await ctx.prefs.set('lastHeroId', hero.id);

  const asset = await ctx.repo.asset(hero.asset);
  const [primary] = await ctx.repo.entries([hero.primaryNode]);
  const related = await ctx.repo.entries(hero.related);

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
  const pureBtn = h(
    'button',
    {
      class: 'btn',
      type: 'button',
      'aria-pressed': 'false',
      onClick: () => setPure(!root.hasAttribute('data-pure')),
    },
    '靜靜看',
  );
  function setPure(on) {
    root.toggleAttribute('data-pure', on);
    pureBtn.setAttribute('aria-pressed', String(on));
    pureBtn.textContent = on ? '回到文字' : '靜靜看';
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
        wrap,
        h(
          'figcaption',
          { class: 'encounter__caption' },
          h('span', null, hero.title),
          asset?.placeholder && h('span', { class: 'badge' }, '占位圖・非正式插畫'),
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
        primary && h('a', { class: 'btn', href: href(`card/${primary.id}`) }, '讀其意'),
        pureBtn,
        h('button', { class: 'btn btn--again', type: 'button', onClick: () => ctx.rerender() }, h('span', { class: 'label-plain' }, '再一參'), h('span', { class: 'label-scenic' }, '再遇見一次')),
        await favoriteButton(ctx, hero.id),
      ),
      related.length > 0 &&
        h(
          'ul',
          { class: 'encounter__related' },
          h('li', null, '由此可往'),
          related.map((n) => h('li', null, h('a', { href: href(`card/${n.id}`) }, n.title))),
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
      h('a', { href: href('temples') }, '尋禪：寺院與枯山水'),
      h('a', { href: href('pick') }, '拾禪：拾起此刻'),
      h('a', { href: href('wander', { find: 1 }) }, '全部知識與搜尋'),
      h('span', null, '禪學總圖譜（籌備中）'),
      h('span', null, '基礎學堂（籌備中）'),
    ),
    h('p', { class: 'tagline' }, '禪機處處，隨處可參'),
  );
  return root;
}
