// 尋禪／禪的足跡：寺院圖鑑、故事、地圖、我的足跡。
// 寺院是知識圖譜裡的節點（type: temple），這裡只是它們的四個入口。
// 寺院圖鑑與枯山水是圖文並列的：每一座配上它自己的版畫（經登錄表與節點對應，和卡片頁、隨意逛逛同一幅）。
// 這些圖是依卡片文字做的策展示意，不是實景，每一張圖旁與清單上方都標明。
import { ACCOUNT_KINDS, COUNTRIES, COORDINATE_PRECISION, GARDEN_STYLES, STORY_KINDS } from '../data/schema.js';
import { href } from '../router.js';
import { placeLabels, project } from '../temples/projection.js';
import { h, statusBadge, view } from '../ui/dom.js';
import { ownArt } from '../visual/related-works.js';

const TABS = [
  { key: null, label: '寺院圖鑑' },
  { key: 'gardens', label: '枯山水' },
  { key: 'stories', label: '故事' },
  { key: 'map', label: '地圖' },
  { key: 'footprints', label: '我的足跡' },
];
const SVG = 'http://www.w3.org/2000/svg';
const s = (tag, attrs, ...children) => {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs ?? {})) if (v != null) el.setAttribute(k, v);
  el.append(...children.filter((c) => c != null));
  return el;
};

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
    h('p', { class: 'lede' }, '以台灣與日本為主，京都優先。這些寺院和人物、公案是同一張知識圖譜上的節點。'),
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

async function stories(ctx) {
  const withStories = (await ctx.repo.listTemples()).filter((n) => n.temple.stories > 0);
  const nodes = await Promise.all(withStories.map((n) => ctx.repo.getNode(n.id)));
  const items = nodes.flatMap((node) =>
    (node.accounts ?? [])
      .filter((a) => STORY_KINDS.includes(a.kind))
      .map((a) =>
        h(
          'li',
          { class: 'story' },
          h(
            'p',
            { class: 'story__head' },
            h('span', { class: 'badge' }, ACCOUNT_KINDS[a.kind]),
            ' ',
            h('a', { href: href(`card/${node.id}`) }, node.title),
          ),
          a.title && h('h3', { class: 'story__title' }, a.title),
          h('p', { class: 'prose' }, a.text),
          a.source && h('p', { class: 'small muted' }, `出處：${a.source}`),
        ),
      ),
  );
  return [
    h('p', { class: 'lede' }, '寺院的創建史、祖師的行跡、流傳的故事。每一則都標明它是寺院自述、歷史研究，還是傳說。'),
    items.length
      ? h('ul', { class: 'story-list' }, items)
      : h('p', { class: 'notice' }, '故事還沒有寫入。這一頁會列出各寺院標為「寺院自述」「歷史研究」「傳說」的敘述，等點點完成研究後補上。'),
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
      h('a', { class: 'btn', href: href('garden') }, '入庭（黑白枯山水原型）'),
      h('a', { class: 'btn', href: href('my-garden') }, '擺一方自己的庭'),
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

const AREAS = [
  { key: 'kyoto', label: '京都', filter: { region: '京都' } },
  // 全日本的比例下，京都的寺院會擠成一團，所以合併成一個標記，點進去看京都的圖。
  { key: 'japan', label: '日本', filter: { country: 'jp' }, collapse: { region: '京都', area: 'kyoto' } },
  { key: 'taiwan', label: '台灣', filter: { country: 'tw' } },
];

async function map(ctx, route) {
  const area = AREAS.find((a) => a.key === route.query.area) ?? AREAS[0];
  const visited = new Set((await ctx.footprints.list()).map((f) => f.id));
  const all = await ctx.repo.listTemples(area.filter);
  const located = all.filter((n) => n.temple.coordinates);
  const unlocated = all.filter((n) => !n.temple.coordinates);
  const grouped = area.collapse ? located.filter((n) => n.temple.region === area.collapse.region) : [];
  const single = located.filter((n) => !grouped.includes(n));
  const mean = (pick) => grouped.reduce((sum, n) => sum + pick(n.temple.coordinates), 0) / grouped.length;
  const projected = project([
    ...single.map((n) => ({ id: n.id, title: n.title, link: href(`card/${n.id}`), ...n.temple.coordinates })),
    ...(grouped.length
      ? [{ id: `area-${area.collapse.area}`, title: `${area.collapse.region}（${grouped.length} 座）`, link: href('temples/map', { area: area.collapse.area }), lat: mean((c) => c.lat), lng: mean((c) => c.lng) }]
      : []),
  ]);
  const { width, height } = projected;
  // 手機上字級較大（見樣式），標籤的估算寬度也要跟著放大。
  const narrow = window.matchMedia('(max-width: 640px)').matches;
  const points = placeLabels(projected.points, narrow ? { width, charWidth: 27, lineHeight: 30 } : { width });

  const svg = s(
    'svg',
    { viewBox: `0 0 ${width} ${height}`, class: 'temple-map', role: 'img', 'aria-label': `${area.label}寺院相對位置示意圖，共 ${points.length} 座。清單見下方。` },
    s('text', { x: width - 16, y: 26, 'text-anchor': 'end', class: 'temple-map__north' }, '北 ↑'),
    ...points.map((p) => {
      const a = s(
        'a',
        { href: p.link, class: `temple-map__point${visited.has(p.id) ? ' is-visited' : ''}`, 'aria-label': p.title },
        s('circle', { cx: p.x, cy: p.y, r: 22, class: 'temple-map__hit' }),
        s('circle', { cx: p.x, cy: p.y, r: visited.has(p.id) ? 7 : 5, class: 'temple-map__dot' }),
        s('text', { x: p.label.x, y: p.label.y, 'text-anchor': p.label.anchor }, p.title),
      );
      return a;
    }),
  );

  const anyUnverified = located.some((n) => !n.temple.coordinates.verified);
  return [
    h('p', { class: 'lede' }, '各寺院的相對位置。這是示意圖，沒有底圖、道路或比例尺。'),
    h(
      'div',
      { class: 'chips', role: 'group', 'aria-label': '選擇地區' },
      AREAS.map((a) =>
        h('a', { class: 'btn', href: href('temples/map', { area: a.key }), 'aria-current': a.key === area.key ? 'true' : null }, a.label),
      ),
    ),
    anyUnverified &&
      h('p', { class: 'notice' }, '位置是約略標示，尚未以官方資料查核，不能用來導航。要前往請以各寺官網的交通資訊為準。'),
    points.length ? h('div', { class: 'temple-map-wrap' }, svg) : h('p', { class: 'muted' }, '這個地區還沒有可標示位置的寺院。'),
    h('h2', { class: 'section-title' }, `${area.label}的寺院`),
    h(
      'ul',
      { class: 'node-list' },
      located.map((n) =>
        templeItem(n, {
          visited: visited.has(n.id),
          extra: h(
            'span',
            { class: 'node-item__summary' },
            `${COORDINATE_PRECISION[n.temple.coordinates.precision]}${n.temple.coordinates.verified ? '' : '・未查核'}`,
          ),
        }),
      ),
    ),
    unlocated.length > 0 && h('h2', { class: 'section-title' }, '尚未標示位置'),
    unlocated.length > 0 &&
      h('ul', { class: 'node-list' }, await Promise.all(unlocated.map(async (n) => templeItem(n, { parent: await ctx.repo.parentOf(n.id), visited: visited.has(n.id) })))),
  ];
}

async function footprints(ctx) {
  const mine = await ctx.footprints.list();
  const entries = new Map((await ctx.repo.entries(mine.map((f) => f.id))).map((e) => [e.id, e]));
  const total = (await ctx.repo.listTemples()).length;
  const items = mine
    .filter((f) => entries.has(f.id))
    .sort((a, b) => (b.visitedOn ?? '').localeCompare(a.visitedOn ?? ''))
    .map((f) =>
      templeItem(entries.get(f.id), {
        extra: h('span', { class: 'node-item__summary' }, [f.visitedOn ?? '日期未記', f.note].filter(Boolean).join('　')),
      }),
    );
  return [
    h('p', { class: 'lede' }, '你去過的寺院，和你自己留下的幾句話。'),
    h(
      'p',
      { class: 'notice' },
      '足跡只存在這台裝置的瀏覽器裡，不會上傳，也不會跨裝置同步。可以在',
      h('a', { href: href('hut') }, '我的山房'),
      '匯出或清除。',
    ),
    items.length
      ? [h('p', { class: 'small muted' }, `${items.length} 座（圖鑑共 ${total} 座）`), h('ul', { class: 'node-list' }, items)]
      : h('p', { class: 'muted' }, '還沒有足跡。在任何一座寺院的頁面按「我去過」，就會記在這裡。'),
  ];
}

const PANELS = { gardens, stories, map, footprints };

export async function temples(ctx, route) {
  const tab = route.params.tab ?? null;
  const current = TABS.find((t) => t.key === tab);
  const body = await (PANELS[tab] ?? catalog)(ctx, route);
  return view(
    'temples',
    tab ? `${current.label}・尋禪` : '尋禪',
    h('p', { class: 'eyebrow' }, '寺院與枯山水'),
    h('h1', { class: 'page-title' }, '尋禪'),
    h(
      'nav',
      { class: 'tabs', 'aria-label': '尋禪的入口' },
      TABS.map((t) =>
        h('a', { href: href(t.key ? `temples/${t.key}` : 'temples'), 'aria-current': t.key === tab ? 'page' : null }, t.label),
      ),
    ),
    body,
  );
}
