// 寺院與庭園：寺院圖鑑與枯山水兩個分頁。
// 寺院是知識圖譜裡的卡（type: temple）。各寺院的故事在它自己的卡片上；去過的紀錄在山房。
// 寺院圖鑑與枯山水是圖文並列的：每一座配上它自己的版畫（經登錄表與節點對應，和卡片頁、隨意逛逛同一幅）。
// 這些圖是依卡片文字做的策展示意，不是實景，每一張圖旁與清單上方都標明。
import { COUNTRIES, GARDEN_STYLES } from '../data/schema.js';
import { href } from '../router.js';
import { h, statusBadge, view } from '../ui/dom.js';
import { ownArt } from '../visual/related-works.js';

const TABS = [
  { key: null, label: '寺院' },
  { key: 'gardens', label: '枯山水' },
];
const place = (t) => [COUNTRIES[t.country], t.region, t.city].filter(Boolean).join('・');

const ART_NOTE = '圖是參參原創的黑白版畫（AI 協作繪製，審查中），依卡片文字做的策展示意，不是寺院或庭園的實景。';

/** 清單裡的一張圖。替代文字留空：旁邊就是這一座的名稱與解說，圖的性質由「策展示意」標明。讀不出來時整塊拿掉。 */
function itemArt(visual) {
  if (!visual) return null;
  const box = h('span', { class: 'node-item__art' });
  box.append(
    h('img', { src: visual.asset.source.path, alt: '', width: '300', height: '200', loading: 'lazy', decoding: 'async', onError: () => box.remove() }),
    h('span', { class: 'node-item__art-note' }, '策展示意'),
  );
  return box;
}

function templeItem(entry, { parent, visited, extra, art } = {}) {
  const t = entry.temple;
  return h(
    'li',
    null,
    h(
      'a',
      { class: art ? 'node-item node-item--art' : 'node-item', href: href(`card/${entry.id}`) },
      itemArt(art),
      h(
        'span',
        { class: 'node-item__head' },
        h('span', { class: 'node-item__title' }, entry.title),
        h('span', { class: 'node-item__meta' }, [place(t), t.school ?? '宗派待補'].join('　')),
        parent && h('span', { class: 'badge badge--quiet' }, `${parent.title}塔頭`),
        visited && h('span', { class: 'badge badge--quiet' }, '去過'),
        entry.reviewStatus !== 'verified' && statusBadge(entry.reviewStatus),
      ),
      extra ?? h('span', { class: 'node-item__summary' }, entry.summary),
    ),
  );
}

async function catalog(ctx, route) {
  const facets = await ctx.repo.templeFacets();
  const visited = new Set((await ctx.footprints.list()).map((f) => f.id));
  const visuals = await ctx.visuals();
  const state = {
    country: COUNTRIES[route.query.country] ? route.query.country : null,
    region: route.query.region || null,
    school: null, // null＝不限；''＝宗派待補
    query: '',
  };
  const list = h('ul', { class: 'node-list', 'aria-live': 'polite' });
  const count = h('p', { class: 'small muted', role: 'status' });

  const group = (label, key, options) => {
    const el = h('div', { class: 'chips', role: 'group', 'aria-label': label });
    const chip = (value, text, n) => {
      const btn = h(
        'button',
        {
          class: 'btn',
          type: 'button',
          onClick: () => {
            state[key] = value;
            refresh();
          },
        },
        text,
        n != null && h('small', null, String(n)),
      );
      btn.dataset.value = value == null ? '*' : value;
      return btn;
    };
    el.append(chip(null, '不限'), ...options.map((o) => chip(o.value, o.label, o.count)));
    el.sync = () => {
      for (const btn of el.children) {
        btn.setAttribute('aria-pressed', String(btn.dataset.value === (state[key] == null ? '*' : state[key])));
      }
    };
    return el;
  };

  const groups = [
    group('依國家篩選', 'country', facets.countries.map((c) => ({ ...c, label: COUNTRIES[c.value] }))),
    group('依地區篩選', 'region', facets.regions.map((r) => ({ ...r, label: r.value }))),
    group('依宗派篩選', 'school', facets.schools.map((x) => ({ ...x, label: x.value || '宗派待補' }))),
  ];

  async function refresh() {
    const items = await ctx.repo.listTemples(state);
    const parents = await Promise.all(items.map((n) => ctx.repo.parentOf(n.id)));
    list.replaceChildren(...items.map((n, i) => templeItem(n, { parent: parents[i], visited: visited.has(n.id), art: ownArt(visuals, n) })));
    count.textContent = items.length ? `${items.length} 座` : '沒有符合的寺院。';
    groups.forEach((g) => g.sync());
  }
  await refresh();

  const labelled = (text, el) => h('div', { class: 'filter-row' }, h('span', { class: 'filter-row__label' }, text), el);
  return [
    h('p', { class: 'lede' }, '以台灣與日本為主，京都優先。每一座都連著站上的人物與公案，可以從卡片走過去。'),
    h(
      'p',
      { class: 'notice' },
      '目前的介紹是未查核的草稿：依一般知識寫成，宗派、年代、人名與故事都還沒有對照寺方資料或研究文獻，位置也只是約略。開放時間與預約方式這裡不提供，請一律以各寺官網為準。',
    ),
    h(
      'div',
      { class: 'toolbar' },
      labelled('國家', groups[0]),
      facets.regions.length > 0 && labelled('地區', groups[1]),
      labelled('宗派', groups[2]),
      h(
        'div',
        { class: 'field' },
        h('label', { for: 'temple-q' }, '找寺院（名稱、地區、宗派）'),
        h('input', {
          id: 'temple-q',
          type: 'search',
          autocomplete: 'off',
          onInput: (e) => {
            state.query = e.target.value;
            refresh();
          },
        }),
      ),
      count,
    ),
    h('p', { class: 'small muted node-list__note' }, ART_NOTE),
    list,
  ];
}

function gardenItem(g, art) {
  return h(
    'li',
    null,
    h(
      'a',
      { class: art ? 'node-item node-item--art' : 'node-item', href: href(`card/${g.id}`) },
      itemArt(art),
      h(
        'span',
        { class: 'node-item__head' },
        h('span', { class: 'node-item__title' }, g.title),
        h('span', { class: 'node-item__meta' }, [GARDEN_STYLES[g.garden.style], g.at?.title].filter(Boolean).join('　')),
        g.reviewStatus !== 'verified' && statusBadge(g.reviewStatus),
      ),
      h('span', { class: 'node-item__summary' }, g.summary),
    ),
  );
}

async function gardens(ctx) {
  const items = await ctx.repo.listGardens({ style: 'karesansui' });
  const visuals = await ctx.visuals();
  const groups = new Map();
  for (const g of items) {
    const key = g.at?.temple?.region ?? '其他';
    groups.set(key, [...(groups.get(key) ?? []), g]);
  }
  // 專題的說明文字由點點撰寫成一張概念卡（id：concept-karesansui）；有了才顯示，沒有就不放空白段落。
  const [topic] = await ctx.repo.entries(['concept-karesansui']);
  return [
    h('p', { class: 'lede' }, '以石、砂與少量植栽構成的庭園。每一座都連到它所在的寺院。'),
    topic &&
      h(
        'p',
        { class: 'prose' },
        topic.summary,
        ' ',
        h('a', { href: href(`card/${topic.id}`) }, `讀「${topic.title}」`),
        ' ',
        topic.reviewStatus !== 'verified' && statusBadge(topic.reviewStatus),
      ),
    h(
      'p',
      { class: 'notice' },
      '目前的介紹是未查核的草稿：作庭者、年代與平面構成依一般知識寫成，還沒有對照研究文獻。並非所有日本庭園都是枯山水；石組的寓意屬於詮釋，頁面上會標成「傳說」或「策展詮釋」。',
    ),
    h(
      'p',
      { class: 'btn-row' },
      h('a', { class: 'btn', href: href('garden') }, '入庭'),
    ),
    items.length > 0 && h('p', { class: 'small muted node-list__note' }, ART_NOTE),
    items.length
      ? [...groups].map(([region, list]) => [
          h('h2', { class: 'section-title' }, `${region}（${list.length} 座）`),
          h(
            'ul',
            { class: 'node-list' },
            list.map((g) => gardenItem(g, ownArt(visuals, g))),
          ),
        ])
      : h('p', { class: 'muted' }, '還沒有收錄枯山水。'),
  ];
}

const PANELS = { gardens };

export async function temples(ctx, route) {
  const tab = route.params.tab ?? null;
  const current = TABS.find((t) => t.key === tab);
  const body = await (PANELS[tab] ?? catalog)(ctx, route);
  return view(
    'temples',
    tab ? `${current.label}・寺院與庭園` : '寺院與庭園',
    h('h1', { class: 'page-title' }, '寺院與庭園'),
    h(
      'nav',
      { class: 'tabs', 'aria-label': '寺院與庭園的分頁' },
      TABS.map((t) =>
        h('a', { href: href(t.key ? `temples/${t.key}` : 'temples'), 'aria-current': t.key === tab ? 'page' : null }, t.label),
      ),
    ),
    body,
  );
}
