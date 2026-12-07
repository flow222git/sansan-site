// 訪：寺院與建築、庭園、書畫與器物在同一頁（訪第一批，Issue #15；點點 2026-12-07 的整合稿）。
// 頁面前段先讓三種內容都看得到：寺院與庭園各引三座、書畫與器物三件全列；完整的寺院清單與枯山水在後面，一座都沒有少。
// 舊網址 #/temples/gardens 仍然可用：同一頁，焦點落在「枯山水」那一段。#/temples/list、#/temples/works 落在寺院清單與書畫器物。
// 還沒有的內容（展覽、活動）不放空的入口。
// 寺院是知識圖譜裡的卡（type: temple）。各寺院的故事在它自己的卡片上；去過的紀錄在山房。
// 寺院圖鑑與枯山水是圖文並列的：每一座配上它自己的版畫（經登錄表與節點對應，和卡片頁、隨意逛逛同一幅）。
// 這些圖是依卡片文字做的策展示意，不是實景，每一張圖旁與清單上方都標明。
import { ARTWORK_KINDS, COUNTRIES, GARDEN_STYLES } from '../data/schema.js';
import { href } from '../router.js';
import { h, view } from '../ui/dom.js';
import { ownArt } from '../visual/related-works.js';
import { artFrame } from './art-frame.js';
import { FROM_VISIT } from './origin.js';

const place = (t) => [COUNTRIES[t.country], t.region, t.city].filter(Boolean).join('・');

// 清單上方說一次：圖是示意、時間看官網。各列與各圖不再各自掛標示。（「草稿」的字樣依決策 E74 收起來了）
const LIST_NOTE = '寺院與庭園的圖是策展示意，不是實景。開放時間請以各寺官網為準。';
/** 前段先引介的寺院（點點 2026-12-07 建議的三座）。不在資料裡的略過。完整清單在後面。 */
export const INTRO_TEMPLES = ['temple-nongchan', 'temple-chungtai', 'temple-yunlai'];
/** 前段先引介的庭園（點點 2026-12-07 的策展選擇）：石群與留白、植栽與遠景、狹長空間的流向。用固定的 ID 取，不在資料裡的略過。完整清單在後面。 */
export const INTRO_GARDENS = ['garden-ryoanji-hojo', 'garden-shodenji', 'garden-daisenin-shoin'];

/** 清單裡的一張圖。替代文字留空：旁邊就是這一座的名稱與解說，圖的性質由「策展示意」標明。讀不出來時整塊拿掉。 */
function itemArt(visual) {
  if (!visual) return null;
  // 館方影像不疊紙紋；框是 3:2，圖在裡面完整顯示（不裁切）。
  const box = artFrame(visual, null, { extra: 'node-item__art' });
  box.append(h('img', { src: visual.asset.source.path, alt: '', width: '300', height: '200', loading: 'lazy', decoding: 'async', onError: () => box.remove() }));
  return box;
}

function templeItem(entry, { parent, visited, extra, art } = {}) {
  const t = entry.temple;
  return h(
    'li',
    null,
    h(
      'a',
      { class: art ? 'node-item node-item--art' : 'node-item', href: href(`card/${entry.id}`, FROM_VISIT) },
      itemArt(art),
      h(
        'span',
        { class: 'node-item__head' },
        h('span', { class: 'node-item__title' }, entry.title),
        h('span', { class: 'node-item__meta' }, [place(t), t.school].filter(Boolean).join('　')),
        parent && h('span', { class: 'badge badge--quiet' }, `${parent.title}塔頭`),
        visited && h('span', { class: 'badge badge--quiet' }, '去過'),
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
    // 篩選與搜尋收成一個，預設收著：打開這一頁就是清單。
    h(
      'details',
      { class: 'fold toolbar' },
      h('summary', null, '找一座寺院'),
      h(
        'div',
        { class: 'field' },
        h('label', { for: 'temple-q' }, '名稱、地區或宗派'),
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
      labelled('國家', groups[0]),
      facets.regions.length > 0 && labelled('地區', groups[1]),
      labelled('宗派', groups[2]),
      count,
    ),
    list,
  ];
}

function gardenItem(g, art) {
  return h(
    'li',
    null,
    h(
      'a',
      { class: art ? 'node-item node-item--art' : 'node-item', href: href(`card/${g.id}`, FROM_VISIT) },
      itemArt(art),
      h(
        'span',
        { class: 'node-item__head' },
        h('span', { class: 'node-item__title' }, g.title),
        h('span', { class: 'node-item__meta' }, [GARDEN_STYLES[g.garden.style], g.at?.title].filter(Boolean).join('　')),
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
    topic && h('p', { class: 'prose' }, topic.summary, ' ', h('a', { href: href(`card/${topic.id}`) }, `讀「${topic.title}」`)),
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

/** 書畫與器物：館藏作品。每一件有館方影像、作者與年代、一段觀看的文字；點進去是作品卡。 */
function workItem(w, art) {
  const a = w.artwork;
  return h(
    'li',
    null,
    h(
      'a',
      { class: art ? 'node-item node-item--art' : 'node-item', href: href(`card/${w.id}`, FROM_VISIT) },
      itemArt(art),
      h(
        'span',
        { class: 'node-item__head' },
        h('span', { class: 'node-item__title' }, w.title),
        h('span', { class: 'node-item__meta' }, [ARTWORK_KINDS[a.kind], a.artist, a.date, a.linkOnly && a.institution?.split('（')[0]].filter(Boolean).join('　')),
      ),
      h('span', { class: 'node-item__summary' }, w.summary),
    ),
  );
}

/** 頁面前段：三種內容各一塊。寺院與庭園只引幾座，連到後面的完整清單；書畫與器物三件全列。 */
async function front(ctx, { at }) {
  const visuals = await ctx.visuals();
  const allTemples = await ctx.repo.listTemples({});
  const allGardens = await ctx.repo.listGardens({ style: 'karesansui' });
  const works = (await ctx.repo.listNodes({ type: 'artwork' })).sort((a, b) => (a.artwork.order ?? 99) - (b.artwork.order ?? 99));
  const linked = works.filter((w) => w.artwork.linkOnly);
  const byId = new Map(allTemples.map((t) => [t.id, t]));
  const temples = INTRO_TEMPLES.map((id) => byId.get(id)).filter(Boolean);
  const gardenById = new Map(allGardens.map((g) => [g.id, g]));
  const gardens = INTRO_GARDENS.map((id) => gardenById.get(id)).filter(Boolean);
  const brief = (items, meta) =>
    h('ul', { class: 'visit__brief', role: 'list' }, items.map((n) => h('li', null, h('a', { href: href(`card/${n.id}`, FROM_VISIT) }, n.title), h('span', { class: 'small muted' }, meta(n)))));
  const block = (key, title, ...children) => h('section', { class: `visit__block visit__block--${key}`, 'aria-labelledby': `visit-${key}` }, h('h2', { class: 'section-title', id: `visit-${key}`, tabindex: '-1', 'data-return-focus': at === key ? '' : null }, title), children);
  return h(
    'div',
    { class: 'visit__front' },
    allTemples.length > 0 &&
      block('temples', '寺院與建築', brief(temples, (t) => place(t.temple)), h('p', null, h('a', { href: href('temples/list') }, `看全部 ${allTemples.length} 座寺院`))),
    allGardens.length > 0 &&
      block('gardens', '庭園', brief(gardens, (g) => g.at?.title ?? ''), h('p', null, h('a', { href: href('temples/gardens') }, `看全部 ${allGardens.length} 座枯山水`))),
    works.length > 0 &&
      block(
        'works',
        '書畫與器物',
        h('ul', { class: 'node-list' }, works.filter((w) => !w.artwork.linkOnly).map((w) => workItem(w, ownArt(visuals, w)))),
        h('p', { class: 'small muted' }, '圖是館方提供的影像，照原樣顯示。這些是館藏，不等於正在展出；要去看之前，請以館方當時的公告為準。'),
        // 影像沒有開放授權的名品：只有文字與官方頁面的連結，不放圖、不仿作。
        linked.length > 0 && [
          h('h3', { class: 'visit__sub' }, '名品，只附官方連結'),
          h('p', { class: 'small muted' }, '這些作品的影像沒有開放授權，參參不放圖，也不仿畫。點進去有著錄與官方頁面的連結，到那裡看原作的影像。'),
          h('ul', { class: 'node-list' }, linked.map((w) => workItem(w, null))),
        ],
      ),
  );
}

export async function temples(ctx, route) {
  const atGardens = route.params.tab === 'gardens';
  const atList = route.params.tab === 'list';
  // 頁內連結（點點 2026-12-07）：手機上前段很長，先給三個去處。連到的是同一頁的三段。
  const jump = h(
    'nav',
    { class: 'visit__jump', 'aria-label': '這一頁的三段' },
    h('a', { href: href('temples/list') }, '寺院與建築'),
    h('a', { href: href('temples/gardens') }, '庭園'),
    h('a', { href: href('temples/works') }, '書畫與器物'),
  );
  const page = view(
    'temples',
    atGardens ? '枯山水・訪' : route.params.tab === 'works' ? '書畫與器物・訪' : '訪',
    h('h1', { class: 'page-title' }, '訪'),
    h('p', { class: 'lede' }, '沿著寺院、庭園、書畫與器物，慢慢走近禪。'),
    jump,
    await front(ctx, { at: route.params.tab === 'works' ? 'works' : null }),
    h('h2', { class: 'section-title', id: 'temples-list', tabindex: '-1', 'data-return-focus': atList ? '' : null }, '全部的寺院'),
    await catalog(ctx, route),
    h('h2', { class: 'section-title', id: 'temples-gardens', tabindex: '-1', 'data-return-focus': atGardens ? '' : null }, '枯山水'),
    await gardens(ctx),
    // 整頁說一次：介紹是草稿、圖是示意。
    h('p', { class: 'small muted node-list__note' }, LIST_NOTE, '石組的寓意屬於詮釋，卡片上會標成「傳說」或「策展詮釋」。'),
  );
  // 直接開 #/temples/list、gardens、works（不是從站內點過來）也要落在那一段：告訴 main.js 第一次畫也要定位。
  if (route.params.tab) page.dataset.land = '1';
  return page;
}
