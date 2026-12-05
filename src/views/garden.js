// 入庭：一方黑白枯山水。每組石是一張有內容的知識卡。
// 遠觀只有線條 → 走近一組石，填上墨色 → 再近，看到版畫肌理與斜視 → 進原本的知識卡。
// 石形與砂紋都是程式畫的占位素材（src/garden/shapes.js），不是正式美術。
// 不自動輪播：構圖只在「入庭」時輪替，這次瀏覽之內固定。
import { href } from '../router.js';
import { favoriteButton, h, statusBadge, typeLabel, view } from '../ui/dom.js';
import { CANVAS, COMPOSITIONS, DEPTHS, DEPTH_LABELS, camera, enterGarden, findComposition, hitBox, sandPaths, step } from '../garden/compose.js';
import { STONE_SHAPES } from '../garden/shapes.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
function s(tag, attrs, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs ?? {})) if (value != null && value !== false) el.setAttribute(key, value);
  el.append(...children.flat(Infinity).filter(Boolean));
  return el;
}

// 這次瀏覽的庭（構圖、石組對應的節點、視角、選取）。只放在分頁的 sessionStorage。
const KEY = 'sansan:garden';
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
    /* 不能儲存時，只是回來不會保留這座庭 */
  }
}

/** 版畫肌理：斜向的刻線，以及墨色裡的飛白。只有黑與白，不用灰階。 */
function defs() {
  return s(
    'defs',
    null,
    s(
      'pattern',
      { id: 'garden-hatch', width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(-28)' },
      s('rect', { width: 6, height: 6, class: 'garden__ink' }),
      s('path', { d: 'M0 1.5 H6 M0 4.4 H3.6', class: 'garden__carve' }),
    ),
    s(
      'filter',
      { id: 'garden-grain', x: '-5%', y: '-5%', width: '110%', height: '110%' },
      s('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.5', numOctaves: 2, seed: 7, result: 'noise' }),
      s('feColorMatrix', { in: 'noise', type: 'matrix', values: '0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 14 -8.4', result: 'specks' }),
      s('feComposite', { in: 'specks', in2: 'SourceAlpha', operator: 'in', result: 'cut' }),
      s('feMerge', null, s('feMergeNode', { in: 'SourceGraphic' }), s('feMergeNode', { in: 'cut' })),
    ),
  );
}

export async function garden(ctx) {
  const saved = readSession();
  const all = await ctx.repo.listNodes();
  const entered = enterGarden({
    nodes: all,
    session: saved,
    lastId: await ctx.prefs.get('lastGarden', null),
    restore: Boolean(saved.returning),
  });
  if (entered.fresh) await ctx.prefs.set('lastGarden', entered.composition);
  writeSession({ composition: entered.composition, ids: entered.ids, depth: entered.depth, chosen: entered.chosen, returning: false });

  const others = h(
    'p',
    { class: 'small muted garden__others' },
    '也可以：',
    h('a', { href: href('my-garden') }, '擺一方自己的庭'),
    '、',
    h('a', { href: href('wander') }, '隨意逛逛'),
    '、',
    h('a', { href: href('paths') }, '走一條禪徑'),
    '、',
    h('a', { href: href('wander', { find: 1 }) }, '依主題找一找'),
    '。',
  );
  const head = [
    h('p', { class: 'eyebrow' }, '入庭'),
    h('h1', { class: 'page-title' }, '入一方庭'),
    h('p', { class: 'lede' }, '遠看只有線條。選一組石走近，再近一些，就到了它背後的那張卡。'),
  ];
  const composition = findComposition(entered.composition);
  const entries = await ctx.repo.entries(entered.ids);
  if (!composition || entries.length === 0) {
    return view('garden', '入庭', ...head, h('p', { class: 'notice' }, '庭裡暫時沒有可以走近的石。'), others);
  }
  const nodes = await Promise.all(entries.map((e) => ctx.repo.getNode(e.id)));
  const favorites = await Promise.all(entries.map((e) => favoriteButton(ctx, e.id)));
  const slots = composition.slots.slice(0, entries.length);
  let state = { depth: entered.depth, chosen: entered.chosen };

  // ---- 庭（SVG）
  const hint = h('p', { class: 'small garden__hint', 'aria-hidden': 'true' }, ' ');
  const stones = slots.map((slot, i) => {
    const shape = STONE_SHAPES[slot.shape];
    const box = hitBox(slot);
    const art = s(
      'g',
      { transform: `translate(${slot.x - slot.size / 2} ${slot.y - slot.size / 2}) scale(${slot.size / 100})` },
      shape.rocks.map((d) => s('path', { class: 'garden__rock', d })),
      shape.rocks.map((d) => s('path', { class: 'garden__tex', d, fill: 'url(#garden-hatch)' })),
      shape.cuts.map((d) => s('path', { class: 'garden__cut', d })),
    );
    const label = `${typeLabel(entries[i].type)}・${entries[i].title}`;
    const g = s(
      'g',
      { class: 'garden__stone', role: 'button', tabindex: 0, 'aria-label': `第 ${i + 1} 組石：${label}`, 'aria-pressed': 'false' },
      s('rect', { class: 'garden__hit', x: box.x, y: box.y, width: box.w, height: box.h }),
      art,
    );
    const pick = () => {
      // 已經在這組石的近觀：再選一次就進原本的知識卡。
      if (state.depth === 'near' && state.chosen === i) {
        writeSession({ scrollY: window.scrollY, returning: true });
        location.hash = href(`card/${entries[i].id}`);
        return;
      }
      act({ type: 'choose', i });
    };
    g.addEventListener('click', pick);
    g.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      pick();
    });
    const show = () => (hint.textContent = label);
    const clear = () => (hint.textContent = ' ');
    for (const [name, fn] of [['focus', show], ['pointerenter', show], ['blur', clear], ['pointerleave', clear]]) g.addEventListener(name, fn);
    return { g, art };
  });
  const world = s(
    'g',
    { class: 'garden__world' },
    s('g', { class: 'garden__sand' }, sandPaths(composition).map((d) => s('path', { d }))),
    stones.map((st) => st.g),
  );
  const svg = s(
    'svg',
    { class: 'garden__svg', viewBox: `0 0 ${CANVAS.w} ${CANVAS.h}`, role: 'group', 'aria-label': `枯山水，${entries.length} 組石` },
    defs(),
    world,
  );

  // ---- 文字與控制
  const depths = h(
    'ol',
    { class: 'garden__depths small', 'aria-label': '視角' },
    DEPTHS.map((d) => h('li', { 'data-depth': d }, DEPTH_LABELS[d])),
  );
  const panel = h('div', { class: 'garden__panel', 'aria-live': 'polite' });
  const closerBtn = h('button', { class: 'btn btn--primary', type: 'button', onClick: () => act({ type: 'closer' }) }, '再近一些');
  const backBtn = h('button', { class: 'btn', type: 'button', onClick: () => act({ type: 'back' }) }, '退一步');

  function describe() {
    if (state.depth === 'far' || state.chosen == null) {
      return [h('p', { class: 'garden__prompt' }, `庭中有 ${entries.length} 組石。選一組走近。`)];
    }
    const entry = entries[state.chosen];
    const node = nodes[state.chosen];
    const meta = h(
      'p',
      { class: 'meet__meta' },
      h('span', null, typeLabel(entry.type)),
      entry.reviewStatus !== 'verified' && statusBadge(entry.reviewStatus),
    );
    if (state.depth === 'mid') {
      return [meta, h('h2', { class: 'garden__title' }, entry.title), h('p', { class: 'garden__prompt' }, '再近一些，看它的肌理。')];
    }
    return [
      meta,
      h('h2', { class: 'garden__title' }, h('a', { href: href(`card/${entry.id}`) }, entry.title)),
      h('p', { class: 'garden__summary' }, entry.summary),
      node?.inquiry && h('p', { class: 'meet__inquiry' }, h('small', null, '參　', h('span', { class: 'badge badge--quiet' }, '策展提問')), node.inquiry),
      h(
        'div',
        { class: 'btn-row garden__open' },
        h('a', { class: 'btn btn--primary', href: href(`card/${entry.id}`), 'aria-label': `讀其意：${entry.title}` }, '讀其意'),
        favorites[state.chosen],
      ),
    ];
  }

  function draw() {
    root.dataset.depth = state.depth;
    const cam = camera(composition, state);
    world.style.transform = `translate(${cam.x}px, ${cam.y}px) scale(${cam.k})`;
    stones.forEach((st, i) => {
      const on = state.depth !== 'far' && state.chosen === i;
      st.g.classList.toggle('is-chosen', on);
      st.g.setAttribute('aria-pressed', String(on));
      if (on && state.depth === 'near') st.art.setAttribute('filter', 'url(#garden-grain)');
      else st.art.removeAttribute('filter');
    });
    for (const li of depths.children) {
      if (li.dataset.depth === state.depth) li.setAttribute('aria-current', 'step');
      else li.removeAttribute('aria-current');
    }
    closerBtn.hidden = state.depth !== 'mid';
    backBtn.hidden = state.depth === 'far';
    panel.replaceChildren(...describe().filter(Boolean));
  }

  function act(action) {
    const next = step(state, action, entries.length);
    if (next === state) return;
    const focused = document.activeElement;
    state = next;
    draw();
    writeSession({ depth: state.depth, chosen: state.chosen });
    // 原本聚焦的按鈕收起來了：把焦點交回那組石，鍵盤不會掉到頁首。
    if ((focused === closerBtn || focused === backBtn) && focused.hidden) {
      (state.depth === 'far' ? stones[state.chosen ?? 0].g : backBtn).focus({ preventScroll: true });
    }
  }

  const root = view(
    'garden',
    '入庭',
    ...head,
    h(
      'figure',
      { class: 'garden__figure' },
      h('div', { class: 'garden__stage' }, svg),
      h(
        'figcaption',
        { class: 'garden__caption small' },
        h('span', null, `構圖「${composition.name}」（${COMPOSITIONS.length} 種之一，下次入庭輪替）`),
        h('span', { class: 'badge' }, '程序化占位素材・非正式美術'),
      ),
    ),
    hint,
    depths,
    panel,
    h('div', { class: 'btn-row garden__controls' }, closerBtn, backBtn),
    others,
  );
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.depth !== 'far') act({ type: 'back' });
  });
  // 進卡片前記下視角、選取與捲動位置；回來時（上一頁）是同一座庭、同一個視角。
  root.addEventListener('click', (e) => {
    if (e.target.closest?.('a[href^="#/card/"]')) writeSession({ scrollY: window.scrollY, returning: true });
  });
  if (saved.returning) root.dataset.scrollY = String(saved.scrollY ?? 0);
  draw();
  return root;
}
