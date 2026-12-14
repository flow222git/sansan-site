// 行動版維持同一頁，三份完整清單用原生 details 收合。舊連結先打開指定段落，再定位。
// 場：寺院與建築、庭園、書畫與器物在同一頁（訪第一批，Issue #15；點點 2026-12-07 的整合稿）。
// 頁面前段先讓三種內容都看得到：寺院與庭園各引三座，文物依類別分組；完整的寺院清單與枯山水在後面，一座都沒有少。
// 舊網址 #/temples/gardens 仍然可用：同一頁，焦點落在「枯山水」那一段。#/temples/list、#/temples/works 落在寺院清單與書畫器物。
// 還沒有的內容（展覽、活動）不放空的入口。
// 寺院是知識圖譜裡的卡（type: temple）。各寺院的故事在它自己的卡片上；去過的紀錄在山房。
// 寺院圖鑑與枯山水是圖文並列的：每一座配上它自己的版畫（經登錄表與節點對應，和卡片頁、隨意逛逛同一幅）。
// 這些圖是依卡片文字做的策展示意，不是實景，每一張圖旁與清單上方都標明。
import { ARTWORK_KINDS, ARTWORK_LIFE_THEMES, ARTWORK_TAGS, COUNTRIES, GARDEN_STYLES } from '../data/schema.js';
import { compact } from '../ui/browse.js';
import { filters, sectionJump } from '../ui/filters.js';
import { scene, sources } from './scenes.js';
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
  const memory = ctx.browse ?? {};
  const state = (memory.temple ??= {
    country: COUNTRIES[route.query.country] ? route.query.country : null,
    region: route.query.region || null,
    school: null, // null＝不限；''＝宗派待補
    query: '',
  });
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

  let revision = 0;
  async function refresh() {
    const token = ++revision;
    const items = await ctx.repo.listTemples({ ...state });
    const parents = await Promise.all(items.map((n) => ctx.repo.parentOf(n.id)));
    if (token !== revision) return;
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
      { class: 'fold toolbar', open: memory.searchOpen ?? false, onToggle: (e) => { memory.searchOpen = e.target.open; } },
      h('summary', null, '找一座寺院'),
      h(
        'div',
        { class: 'field' },
        h('label', { for: 'temple-q' }, '名稱、地區或宗派'),
        h('input', {
          id: 'temple-q', value: state.query,
          type: 'search',
          autocomplete: 'off',
          onInput: (e) => {
            state.query = e.target.value;
            refresh();
          },
        }),
      ),
      labelled('國家', groups[0]),
      h('details', { class: 'visit__facets', open: !compact() || !!state.region || state.school != null },
        h('summary', null, '地區、宗派'),
        facets.regions.length > 0 && labelled('地區', groups[1]),
        labelled('宗派', groups[2])),
      h('div', { class: 'btn-row' }, count, h('button', { type: 'button', class: 'btn btn--plain',
        onClick: (e) => {
          Object.assign(state, { country: null, region: null, school: null, query: '' });
          e.target.closest('.toolbar').querySelector('input').value = '';
          refresh();
        },
      }, '清除條件')),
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

/** 頁面前段：三種內容各一塊。寺院與庭園只引幾座，連到後面的完整清單；文物有自己的篩選與分類。 */
function collection(ctx, key, heading, body) {
  const memory = ctx.browse ?? {};
  return h('details', {
    class: 'visit__collection',
    open: memory[key] ?? (!compact() || key === ctx.browse?.selected),
    onToggle: (event) => { memory[key] = event.target.open; },
  }, h('summary', null, heading), body);
}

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
      block('temples', '場域', brief(temples, (t) => place(t.temple)), h('p', null, h('a', { href: href('temples/list') }, `看全部 ${allTemples.length} 座寺院`))),
    allGardens.length > 0 &&
      block('gardens', '庭園', brief(gardens, (g) => g.at?.title ?? ''), h('p', null, h('a', { href: href('temples/gardens') }, `看全部 ${allGardens.length} 座枯山水`))),
    works.length > 0 && h('section', { class: 'visit__block visit__block--works', 'aria-labelledby': 'visit-works' },
      collection(ctx, 'works',
        h('h2', { class: 'section-title', id: 'visit-works', tabindex: '-1', 'data-return-focus': at === 'works' ? '' : null }, '文物', h('small', { class: 'small muted' }, `${works.length} 件`)),
        worksBody(works, linked, visuals, ctx.browse ?? {}))),
  );
}

/** 文物的類別順序（畫面上分段的先後）。 */
export const WORK_KIND_ORDER = ['painting', 'calligraphy', 'sculpture', 'print', 'book', 'object', 'ritual', 'textile'];

/**
 * 文物（賽門 2026-12-09：「分門別類下標籤」）：有館方影像的照類別分段，上面一排主題標籤可以篩。
 * 名品只附官方連結的放最後；有參參臨摹的，掛臨摹圖並寫明不是原作影像。
 */
function worksBody(works, linked, visuals, memory) {
  const shown = works.filter((w) => !w.artwork.linkOnly);
  const section = (title, list, art) => {
    const items = list.map((w) => ({ w, el: workItem(w, art(w)) }));
    const count = h('span', { class: 'small muted' }, `（${list.length} 件）`);
    const el = h('section', { class: 'visit__kind' }, h('h3', { class: 'visit__sub', tabindex: '-1' }, title, count), h('ul', { class: 'node-list' }, items.map((x) => x.el)));
    return { el, items, count, title };
  };
  const sections = WORK_KIND_ORDER.map((k) => shown.filter((w) => w.artwork.kind === k))
    .map((list, i) => list.length && section(ARTWORK_KINDS[WORK_KIND_ORDER[i]], list, (w) => ownArt(visuals, w)))
    .filter(Boolean);
  const linkedSection = linked.length ? section('名品，只附官方連結', linked, (w) => (w.artwork.trace ? ownArt(visuals, w) : null)) : null;

  const groups = [...sections, linkedSection].filter(Boolean);
  const { jump, sync } = sectionJump(groups);

  // 篩選兩排：主題（畫了什麼）與生活（E112，跟生活有什麼關係）。一次只選一個，再點一次或按「看全部」回到全部。
  const tagCounts = new Map();
  for (const w of works) for (const t of w.artwork.tags ?? []) tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
  const lifeCounts = new Map();
  for (const w of works) if (w.artwork.life) lifeCounts.set(w.artwork.life.theme, (lifeCounts.get(w.artwork.life.theme) ?? 0) + 1);
  const rows = [
    { name: '主題', options: ARTWORK_TAGS.filter((t) => tagCounts.has(t)).map((t) => ({ key: `tag:${t}`, label: t, count: tagCounts.get(t), has: (w) => (w.artwork.tags ?? []).includes(t) })) },
    { name: '生活', options: Object.entries(ARTWORK_LIFE_THEMES).filter(([id]) => lifeCounts.has(id)).map(([id, th]) => ({ key: `life:${id}`, label: th.name, count: lifeCounts.get(id), note: th.question, has: (w) => w.artwork.life?.theme === id })) },
  ].filter((r) => r.options.length);
  let pick = rows.flatMap((r) => r.options).find((o) => o.key === memory.workTag) ?? null;
  const buttons = [];
  const status = h('p', { class: 'work-filter__status small muted', role: 'status' });
  const rights = h('p', { class: 'small muted' }, '最後一段的作品，影像沒有開放授權，參參不放館方的圖。其中幾件最有代表性的，參參自己臨摹了一張，圖上標明是臨摹，不是原作；點進去有著錄與官方頁面的連結，到那裡看原作。');
  const apply = () => {
    memory.workTag = pick?.key;
    let total = 0;
    for (const s of groups) {
      let n = 0;
      for (const { w, el } of s.items) {
        const on = !pick || pick.has(w);
        el.hidden = !on;
        if (on) n += 1;
      }
      s.el.hidden = n === 0;
      s.count.textContent = `（${n} 件）`;
      total += n;
    }
    sync();
    rights.hidden = !linkedSection || linkedSection.el.hidden;
    for (const b of buttons) b.el.setAttribute('aria-pressed', String(pick?.key === b.key));
    status.replaceChildren(...(pick ? [`「${pick.label}」${total} 件　`, pick.note ? `${pick.note}　` : '', h('button', { type: 'button', class: 'btn btn--plain', onClick: () => { pick = null; apply(); } }, '看全部')] : []));
  };
  const filter = rows.length
    ? filters('依主題或生活篩選',
        rows.map((r) =>
          h(
            'div',
            { class: 'work-filter__row' },
            h('span', { class: 'work-filter__name small muted' }, r.name),
            h('div', { class: 'chips' }, r.options.map((o) => {
              const el = h('button', { type: 'button', class: 'btn', 'aria-pressed': 'false', onClick: () => { pick = pick?.key === o.key ? null : o; apply(); } }, o.label, h('small', null, String(o.count)));
              buttons.push({ el, key: o.key });
              return el;
            })),
          ),
        ),
        status,
      )
    : null;

  if (pick) apply();
  return [
    h('p', { class: 'small muted' }, `共 ${works.length} 件。圖是館方提供的影像，照原樣顯示。這些是館藏，不等於正在展出；要去看之前，請以館方當時的公告為準。`),
    h('div', { class: 'work-tools' }, filter, jump),
    sections.map((s) => s.el),
    linkedSection && [
      rights,
      linkedSection.el,
    ],
  ];
}

export async function temples(ctx, route) {
  const illustration = await scene(ctx, 'scene-temple');
  ctx.browse ??= {};
  ctx.browse.selected = route.params.tab;
  const atGardens = route.params.tab === 'gardens';
  const atList = route.params.tab === 'list';
  // 頁內連結（點點 2026-12-07）：手機上前段很長，先給三個去處。連到的是同一頁的三段。
  const jump = h(
    'nav',
    { class: 'visit__jump', 'aria-label': '這一頁的三段' },
    h('a', { href: href('temples/list') }, '場域'),
    h('a', { href: href('temples/gardens') }, '庭園'),
    h('a', { href: href('temples/works') }, '文物'),
  );
  const page = view(
    'temples',
    atGardens ? '枯山水・場' : route.params.tab === 'works' ? '文物・場' : '場',
    h('h1', { class: 'page-title' }, '場'),
    h('p', { class: 'lede' }, '沿著寺院、庭園、書畫與器物，慢慢走近禪。'),
    jump,
    illustration && h('figure', { class: 'visit__landscape' },
      h('img', { src: illustration.file, ...sources(illustration, '100vw'), alt: illustration.alt, width: 1344, height: 756, decoding: 'async' }),
      h('figcaption', { class: 'small muted' }, '山門意象 · 參參原創插畫')),
    await front(ctx, { at: route.params.tab === 'works' ? 'works' : null }),
    collection(ctx, 'list',
      h('h2', { class: 'section-title', id: 'temples-list', tabindex: '-1', 'data-return-focus': atList ? '' : null }, '全部的寺院'),
      await catalog(ctx, route)),
    collection(ctx, 'gardens',
      h('h2', { class: 'section-title', id: 'temples-gardens', tabindex: '-1', 'data-return-focus': atGardens ? '' : null }, '枯山水'),
      await gardens(ctx)),
    // 整頁說一次：介紹是草稿、圖是示意。
    h('p', { class: 'small muted node-list__note' }, LIST_NOTE, '石組的寓意屬於詮釋，卡片上會標成「傳說」或「策展詮釋」。'),
  );
  // 直接開 #/temples/list、gardens、works（不是從站內點過來）也要落在那一段：告訴 main.js 第一次畫也要定位。
  if (route.params.tab) page.dataset.land = '1';
  page.addEventListener('click', (e) => {
    const link = e.target.closest('a');
    if (!link || link.hash !== location.hash || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const target = page.querySelector('[data-return-focus]');
    if (!target) return;
    e.preventDefault();
    target.closest('details').open = true;
    target.focus({ preventScroll: true });
    target.scrollIntoView();
  });
  return page;
}
