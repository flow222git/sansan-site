// 隨意逛逛：禪機處處，隨處可參。
// 一進來先遇見一批混合媒介的節點；想找特定的東西再展開「依主題探索」。所有知識皆可直接閱讀，不需解鎖。
import { NODE_TYPES } from '../data/schema.js';
import { href } from '../router.js';
import { favoriteButton, h, nodeItem, statusBadge, typeLabel, view } from '../ui/dom.js';
import { fromMark, svg } from '../ui/svg.js';
import { visualForNode } from '../visual/for-node.js';
import { assignLayouts, pickBatch } from '../wander/encounters.js';

const BATCH_SIZE = 10;
// 這次瀏覽的探索脈絡（哪一批、看過哪些、篩選、捲動位置）。只放在分頁的 sessionStorage，關掉分頁就沒有了。
const KEY = 'sansan:wander';
function readSession() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
}
function writeSession(patch) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...readSession(), ...patch }));
  } catch {
    /* 不能儲存時，只是回來不會保留脈絡 */
  }
}

/** 一張圖：程式畫的用 SVG；檔案素材用 img（延後載入、依焦點裁切）。 */
function artNode(visual) {
  if (visual.picture) {
    return svg('svg', { viewBox: `0 0 ${visual.picture.box.w} ${visual.picture.box.h}`, role: 'img', 'aria-label': visual.alt }, visual.picture.marks.map(fromMark));
  }
  const { source, focus } = visual.asset;
  return h('img', { src: source.path, alt: visual.alt, loading: 'lazy', decoding: 'async', style: `object-position:${focus.x}% ${focus.y}%` });
}

/**
 * 一則相遇。每一則都有圖：image 版型是大圖，其他版型是標題旁的小圖。
 * 版型不同，但 DOM 順序一律是：類型 → 標題 → 圖 → 內容 → 動作。
 */
async function meeting(ctx, { entry, node, layout, asset, visual, trail }) {
  const big = layout === 'image';
  // 大圖：這張卡有專屬的版畫就用版畫；沒有才用主圖，再沒有就是它的意象圖。
  const own = visual.asset.category === 'illustration';
  const figure = big && asset?.file && !own
    ? h(
        'figure',
        { class: 'meet__figure' },
        h('img', { src: asset.file, alt: asset.alt, loading: 'lazy', decoding: 'async', style: `object-position:${asset.focus?.x ?? 50}% ${asset.focus?.y ?? 50}%` }),
        asset.placeholder && h('figcaption', null, h('span', { class: 'badge' }, '占位圖・非正式插畫')),
      )
    : h(
        'figure',
        { class: big ? 'meet__figure meet__figure--art' : 'meet__art' },
        // 有專屬版畫的大圖可以點進去單獨看（賞畫）；小圖與示意圖不設連結，免得一則裡有太多入口。
        big && own ? h('a', { class: 'meet__gaze', href: href(`art/${entry.id}`), 'aria-label': `賞畫：${entry.title}` }, artNode(visual)) : artNode(visual),
        // 大圖下標明圖的性質；小圖只在寺院與庭園標（那不是實景），其餘的說明在清單底下。
        big ? visual.label && h('figcaption', null, h('span', { class: 'badge' }, visual.label)) : visual.site && h('figcaption', { class: 'meet__art-note' }, '策展示意'),
      );
  const body = {
    image: () => null,
    quote: () =>
      h(
        'blockquote',
        { class: 'meet__quote', lang: 'zh-Hant' },
        node.original.text,
        (node.attribution ?? node.sources[0]?.work) && h('footer', null, node.attribution ?? `《${node.sources[0].work}》`),
      ),
    inquiry: () =>
      h('p', { class: 'meet__inquiry' }, h('small', null, '參　', h('span', { class: 'badge badge--quiet' }, '策展提問')), node.inquiry),
    plain: () => null,
  }[layout]();

  return h(
    'li',
    { class: `meet meet--${layout}` },
    h(
      'p',
      { class: 'meet__meta' },
      h('span', null, typeLabel(entry.type)),
      entry.reviewStatus !== 'verified' && statusBadge(entry.reviewStatus),
    ),
    h('h2', { class: 'meet__title' }, h('a', { href: href(`card/${entry.id}`) }, entry.title)),
    figure,
    body,
    (layout === 'plain' || layout === 'image') && h('p', { class: 'meet__summary' }, entry.summary),
    h(
      'div',
      { class: 'meet__actions btn-row' },
      h('a', { class: 'btn', href: href(`card/${entry.id}`), 'aria-label': `讀其意：${entry.title}` }, '讀其意'),
      await favoriteButton(ctx, entry.id),
    ),
    trail.length > 0 &&
      h(
        'p',
        { class: 'meet__trail small' },
        '循跡　',
        trail.map((r) => h('a', { href: href(`card/${r.node.id}`) }, `${r.label}・${r.node.title}`)),
      ),
  );
}

export async function wander(ctx, route) {
  const saved = readSession();
  const deepType = NODE_TYPES[route.query.type] ? route.query.type : null;
  const state = {
    // 網址帶 type 或 find 時直接進「找一找」；否則沿用這次瀏覽上次的狀態。
    finding: Boolean(deepType || route.query.find) || (saved.finding ?? false),
    type: deepType ?? (route.query.find ? null : saved.type ?? null),
    query: deepType || route.query.find ? '' : saved.query ?? '',
  };
  const all = await ctx.repo.listNodes();
  const byId = new Map(all.map((n) => [n.id, n]));
  const heroes = await ctx.repo.heroes();
  const visuals = await ctx.visuals();

  // ---- 相遇
  const meetList = h('ul', { class: 'meet-list' });
  const meetStatus = h('p', { class: 'small muted', role: 'status' });
  async function drawBatch(ids) {
    const entries = ids.map((id) => byId.get(id)).filter(Boolean);
    // 只載入這一批的完整內容，其餘仍然只靠索引。
    const nodes = await Promise.all(entries.map((e) => ctx.repo.getNode(e.id)));
    const assets = await Promise.all(
      entries.map((e) => {
        const hero = heroes.find((x) => x.primaryNode === e.id);
        return hero ? ctx.repo.asset(hero.asset) : null;
      }),
    );
    const layouts = assignLayouts(
      // 每一則都有圖。有主圖的、以及每四則的第一則可以當大圖（張數由 assignLayouts 限制），其餘是標題旁的小圖。
      nodes.map((n, i) => ({ image: Boolean(assets[i]?.file) || i % 4 === 0, quote: Boolean(n.original?.text), inquiry: Boolean(n.inquiry) })),
    );
    const trails = await Promise.all(entries.map(async (e) => (await ctx.repo.getRelated(e.id)).filter((r) => !r.node.stub).slice(0, 2)));
    meetList.replaceChildren(
      ...(await Promise.all(
        entries.map((entry, i) => meeting(ctx, { entry, node: nodes[i], layout: layouts[i], asset: assets[i], visual: visualForNode(visuals, entry), trail: trails[i] })),
      )),
    );
    meetStatus.textContent = entries.length ? '' : '這裡暫時沒有可以遇見的東西。';
  }
  async function another() {
    const { ids, seen } = pickBatch(all, { size: BATCH_SIZE, seen: readSession().seen ?? [] });
    writeSession({ batch: ids, seen, scrollY: 0, returning: false });
    await drawBatch(ids);
    return ids;
  }
  const kept = (saved.batch ?? []).filter((id) => byId.has(id) && !byId.get(id).stub);
  if (kept.length) await drawBatch(kept);
  else await another();

  // ---- 找一找（原本的分類與搜尋）
  const list = h('ul', { class: 'node-list', 'aria-live': 'polite' });
  const count = h('p', { class: 'small muted', role: 'status' });
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': '依禪院所在篩選' });
  async function refresh() {
    const nodes = await ctx.repo.listNodes(state);
    list.replaceChildren(...nodes.map((n) => nodeItem(n)));
    count.textContent = nodes.length ? `${nodes.length} 張卡` : '這裡暫時沒有東西。';
    for (const btn of chips.children) btn.setAttribute('aria-pressed', String((btn.dataset.type || null) === state.type));
    writeSession({ type: state.type, query: state.query });
  }
  const chip = (type, label, sub) => {
    const btn = h(
      'button',
      {
        class: 'btn',
        type: 'button',
        onClick: () => {
          state.type = type;
          refresh();
        },
      },
      label,
      sub && h('small', null, sub),
    );
    btn.dataset.type = type ?? '';
    return btn;
  };
  chips.append(chip(null, '全部知識'), ...Object.entries(NODE_TYPES).map(([type, t]) => chip(type, t.hall, t.label)));
  const search = h('input', {
    id: 'wander-q',
    type: 'search',
    autocomplete: 'off',
    value: state.query,
    onInput: (e) => {
      state.query = e.target.value;
      refresh();
    },
  });
  await refresh();

  const meetPanel = h(
    'section',
    { id: 'wander-meet', 'aria-label': '此刻遇見的' },
    meetStatus,
    meetList,
    h('p', { class: 'small muted meet__note' }, '這裡的圖是參參原創的黑白版畫（AI 協作繪製），還在審查中。寺院與庭園的圖是依卡片文字做的策展示意，不是實際的樣子；人物的圖也不是肖像。'),
  );
  const findPanel = h(
    'section',
    { id: 'wander-find', 'aria-label': '依主題探索' },
    h('h2', { class: 'section-title' }, '依主題探索'),
    h('div', { class: 'toolbar' }, chips, h('div', { class: 'field' }, h('label', { for: 'wander-q' }, '找一個字'), search), count),
    list,
  );
  const againBtn = h(
    'button',
    {
      class: 'btn btn--primary',
      type: 'button',
      onClick: async () => {
        setFinding(false);
        await another();
        meetPanel.scrollIntoView({ block: 'start' });
        meetList.querySelector('a')?.focus({ preventScroll: true });
      },
    },
    '再遇見一些',
  );
  const findBtn = h(
    'button',
    {
      class: 'btn',
      type: 'button',
      'aria-controls': 'wander-find',
      onClick: () => {
        setFinding(!state.finding);
        if (state.finding) search.focus();
      },
    },
    '找一找',
  );
  // 只有使用者自己切換時才記住；從深連結進來的不記，下次直接點「逛逛」仍然先看到相遇。
  function setFinding(on, remember = true) {
    state.finding = on;
    findPanel.hidden = !on;
    meetPanel.hidden = on;
    findBtn.setAttribute('aria-expanded', String(on));
    findBtn.textContent = on ? '回到相遇' : '找一找';
    if (remember) writeSession({ finding: on });
  }
  setFinding(state.finding, false);

  const root = view(
    'wander',
    '隨意逛逛',
    h('p', { class: 'eyebrow' }, '隨意逛逛'),
    h('h1', { class: 'page-title' }, '禪機處處，隨處可參'),
    h('p', { class: 'lede' }, '不必先知道要找什麼，隨意走走。'),
    h('div', { class: 'btn-row wander__actions' }, againBtn, findBtn),
    meetPanel,
    findPanel,
    h(
      'p',
      { class: 'small muted', style: 'margin-top:2.4rem' },
      '另有：',
      h('a', { href: href('garden') }, '入庭'),
      '、',
      h('a', { href: href('temples') }, '尋禪'),
      '、',
      h('a', { href: href('master') }, '問禪室'),
      '、',
      h('a', { href: href('hut') }, '我的山房'),
      '。',
    ),
  );
  // 點進卡片前記下捲動位置；回來時（上一頁或再點「逛逛」）回到同一批、同一個位置。
  root.addEventListener('click', (e) => {
    if (e.target.closest?.('a[href^="#/card/"], a[href^="#/art/"]')) writeSession({ scrollY: window.scrollY, returning: true });
  });
  if (saved.returning && !deepType && !route.query.find) {
    root.dataset.scrollY = String(saved.scrollY ?? 0);
    writeSession({ returning: false });
  }
  return root;
}
