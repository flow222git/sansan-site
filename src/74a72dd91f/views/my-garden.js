// 我的一方庭：自己擺石與物件、選砂紋、添苔；觀庭時可以俯看，也可以坐在緣側看（決策 E89）。可選的互動原型（Issue #4）。
// 沒有分數、沒有境界判定，也不是正式的禪修。配置只存在這台裝置上（和收藏放在一起，可匯出、可刪除）。
// 石形是點點的原創素材，有六種風格可選（src/garden/atlas.js）。SVG 的顏色都寫在屬性上，才能原樣轉成圖片拾起來。
import { readGarden } from '../garden/sand-store.js';
import { config } from '../config.js';
import { href } from '../router.js';
import { h, view } from '../ui/dom.js';
import { MOSS, STYLES, isMonochrome, sandStroke } from '../garden/atlas.js';
import { SCENES, atmosphere, stoneTransform } from '../garden/atmosphere.js';
import { CANVAS } from '../garden/compose.js';
import { FRAMES, frameLayer } from '../garden/frames.js';
import { ANGLE_STEP, BLEED, MAX_STONES, MOVE, SANDS, SAND_DENSITIES, SAND_DIRECTIONS, SIZE, describeStone, ownSandAround, ownSandHand, ownSandTransform, reduce, sanitize, toSaved } from '../garden/own.js';
import { PROPS, SETTINGS, pieceArt } from '../garden/props.js';
import { STONE_SHAPES } from '../garden/shapes.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const KEY = 'myGarden';

function s(tag, attrs, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs ?? {})) if (value != null && value !== false) el.setAttribute(key, value);
  el.append(...children.flat(Infinity).filter(Boolean));
  return el;
}

const mark = ({ tag, attrs }, extra) => s(tag, { ...attrs, ...extra });

/** 境的圖層是純資料（src/garden/atmosphere.js），在這裡變成 SVG。{ stone } 是「把那組石再畫一次」。 */
function atmo(node, state, spread = null) {
  if (node.stone) {
    const st = state.stones.find((x) => x.id === node.stone);
    return st ? s('g', { transform: stoneTransform(st) }, stoneBodies(state.style, st)) : null;
  }
  // 滿螢幕時，蓋住整張畫布的那幾層（晨光的暖色、雨天的暗）也跟著鋪出去
  const whole = spread && node.tag === 'rect' && node.attrs.width === CANVAS.w && node.attrs.height === CANVAS.h && !node.attrs.x && !node.attrs.y;
  return s(node.tag, whole ? { ...node.attrs, ...spread } : node.attrs, (node.children ?? []).map((c) => atmo(c, state, spread)));
}

/** 一組石的每一塊：先墊一圈紙色（耙線不會穿過石頭），再畫石面、刻面、細刻。 */
function stoneBodies(style, st) {
  const { paper } = STYLES[style];
  return pieceArt(style, st.shape).map((body) =>
    s('g', { transform: body.transform }, mark(body.outline, { fill: paper, stroke: paper, 'stroke-width': 22 }), mark(body.rock), body.cut.map((m) => mark(m)), body.grain.map((m) => mark(m))),
  );
}

// 溝的斷筆（很長的線、很短的空）與砂脊的斷筆（短而疏）。數字加起來是一輪的長度。
const RAKE_DASH = '340 6 520 9 210 5';
const RAKE_DASH_LENGTH = 1090;
const RIDGE_DASH = '60 14 130 22 36 30';

/**
 * 畫出一方庭。interactive 為假時不放選取框與可聚焦的屬性（拿去存成圖片用）。
 * moving 為真才畫雨絲（靜止的細雨只有濕石與水圈）；雪片靜止時也在。
 * framed 為真畫完整的框（觀庭、拾起來的圖）；否則只畫一圈虛線，石頭照樣拿得到。
 */
export function drawGarden(state, { interactive = true, moving = false, framed = !interactive, bleed = false } = {}) {
  // bleed：觀庭滿螢幕時，紙與砂一直鋪到畫布外面（決策 E73）
  const sheet = bleed ? { x: -BLEED, y: -BLEED, width: CANVAS.w + BLEED * 2, height: CANVAS.h + BLEED * 2 } : { width: CANVAS.w, height: CANVAS.h };
  const { paper, ink, sand } = STYLES[state.style];
  const around = ownSandAround(state);
  const mossInk = isMonochrome(state.style) ? ink : MOSS;
  const air = atmosphere(state);
  // 砂紋是手耙的（決策 E85）：溝偶爾有很短的斷筆，溝旁一道細而斷續的砂脊。境（雪）自己有斷筆時照境的。
  const weight = sandStroke(state.style).weight;
  const hand = ownSandHand(state, { bleed });
  const sandLine = { fill: 'none', stroke: sand, 'stroke-width': weight, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': RAKE_DASH, ...air.sand };
  const ridgeLine = { ...sandLine, 'stroke-width': Math.round(Number(sandLine['stroke-width']) * 45) / 100, 'stroke-dasharray': RIDGE_DASH };
  const lift = (i) => air.dashOffset(i) ?? (hand.rows[i] * 137) % RAKE_DASH_LENGTH;
  const layer = (nodes) => nodes.length > 0 && s('g', { class: 'atmo', 'pointer-events': 'none' }, nodes.map((node) => atmo(node, state, bleed ? sheet : null)));
  const stones = state.stones.map((st, i) => {
    const on = interactive && st.id === state.selected;
    // 可點範圍至少 132 個畫布單位（畫面寬 350px 時約 46px）。
    const hit = Math.max(110, (132 * 100) / st.size);
    return s(
      'g',
      {
        transform: stoneTransform(st),
        'data-stone': interactive && st.id,
        role: interactive && 'button',
        tabindex: interactive && 0,
        'aria-pressed': interactive && String(on),
        'aria-label': interactive && `第 ${i + 1} 組石：${describeStone(st)}`,
        style: interactive && 'touch-action:none;cursor:grab',
      },
      s('rect', {
        x: 50 - hit / 2, y: 50 - hit / 2, width: hit, height: hit, fill: 'transparent',
        stroke: on ? ink : 'none', 'stroke-width': 150 / st.size, 'stroke-dasharray': on ? `${600 / st.size} ${700 / st.size}` : null,
      }),
      st.moss && s('ellipse', { cx: 50, cy: 60, rx: 56, ry: 40, fill: 'url(#own-moss)' }),
      stoneBodies(state.style, st),
    );
  });
  return [
    s(
      'defs',
      null,
      // 苔：點。黑白風格是墨點，有色的風格是苔青。
      s(
        'pattern',
        { id: 'own-moss', width: 7, height: 7, patternUnits: 'userSpaceOnUse' },
        s('circle', { cx: 1.6, cy: 1.8, r: 1.1, fill: mossInk }),
        s('circle', { cx: 5.2, cy: 4.9, r: 0.9, fill: mossInk }),
        s('circle', { cx: 4.4, cy: 1.2, r: 0.5, fill: mossInk }),
      ),
      air.defs.map((node) => atmo(node, state)),
      // 遇石繞開：直紋在每組石的外圍讓出一塊（遮罩裡黑的地方不畫）
      around.holes.length
        ? s('mask', { id: 'own-sand-clear', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: CANVAS.w, height: CANVAS.h, ...sheet },
          s('rect', { ...sheet, fill: '#fff' }),
          around.holes.map((hole) => s('ellipse', { ...hole, fill: '#000' })))
        : null,
    ),
    s('rect', { ...sheet, fill: paper }),
    s('g', { mask: around.holes.length ? 'url(#own-sand-clear)' : null },
      s('g', { ...sandLine, transform: ownSandTransform(state) }, hand.main.map((d, i) => s('path', { d, 'stroke-dashoffset': lift(i) }))),
      s('g', { ...ridgeLine, transform: ownSandTransform(state) }, hand.ridge.map((d, i) => s('path', { d, 'stroke-dashoffset': (hand.rows[i] * 53) % 292 })))),
    s('g', { ...sandLine, 'stroke-dasharray': air.sand['stroke-dasharray'] ?? null }, hand.rings.map((d) => s('path', { d }))),
    layer(air.under),
    stones,
    layer(air.over),
    layer(air.front.filter((node) => moving || node.attrs.class !== 'atmo-rain')),
    layer(frameLayer(state.style, state.frame, { mode: framed ? 'full' : 'outline' })),
  ];
}

/** 把目前的庭轉成一張圖（給拾禪）。 */
async function snapshot(state) {
  const svg = s('svg', { xmlns: SVG_NS, viewBox: `0 0 ${CANVAS.w} ${CANVAS.h}`, width: CANVAS.w, height: CANVAS.h }, drawGarden({ ...state, selected: null }, { interactive: false }));
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = url;
    });
    const canvas = h('canvas', { width: 1600, height: Math.round((1600 * CANVAS.h) / CANVAS.w) });
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
    if (!blob) throw new Error('encode failed');
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const today = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

// 獨立的畫面把全景、鍵盤、聲音與動畫限定在庭內，換頁時一起卸除。
async function sandGarden(ctx, watchFilms) {
  const options = await readGarden(ctx.store);
  const frame = h('iframe', {
    class: 'sand-garden', title: '擺一座庭', allow: 'fullscreen',
    src: new URL('../garden/sand/index.html', import.meta.url).href,
    onLoad: () => {
      if (!frame.isConnected) return;
      const start = frame.contentWindow?.startGarden;
      if (typeof start === 'function') start({
        ...options, watchFilms,
        filmRoot: new URL('assets/garden/films/v1/', document.baseURI).href,
        leave: () => { location.hash = href('rest'); },
        classic: () => { location.hash = href('my-garden', { classic: 1 }); },
      });
      else frame.replaceWith(h('p', { class: 'notice' }, '庭園暫時無法開啟。', h('a', { href: href('my-garden', { classic: 1 }) }, '開啟原版庭園')));
    },
  });
  return view('sand-garden', '擺一座庭', frame);
}

export async function myGarden(ctx, route) {
  if (route?.query?.classic !== '1') return sandGarden(ctx, route?.query?.films === '1');
  let state = sanitize(await ctx.store.get(KEY, null));
  state = { ...state, selected: null };

  const stage = h('div', { class: 'own__stage paper' });
  const svg = s('svg', { class: 'own__svg', viewBox: `0 0 ${CANVAS.w} ${CANVAS.h}`, role: 'group', 'aria-label': '自己擺的庭' });
  const status = h('p', { class: 'small own__status', role: 'status' });
  const say = (text) => (status.textContent = text);

  const btn = (label, onClick, extra = {}) => h('button', { class: 'btn', type: 'button', onClick, ...extra }, label);
  const addBtns = Object.entries(STONE_SHAPES).map(([shape, def]) => btn(def.label, () => act({ type: 'add', shape }, `放了一組${def.label}。`)));
  // 庭裡的物件（決策 E89）：和石一樣放、一樣移，算在同一個上限裡。
  const propBtns = Object.entries(PROPS).map(([shape, def]) => btn(def.label, () => act({ type: 'add', shape }, `放了一${shape === 'pine' ? '株' : '座'}${def.label}。`)));
  const stoneBtns = [
    btn('放大', () => act({ type: 'resize', by: SIZE.step })),
    btn('縮小', () => act({ type: 'resize', by: -SIZE.step })),
    btn('左轉', () => act({ type: 'rotate', by: -ANGLE_STEP })),
    btn('右轉', () => act({ type: 'rotate', by: ANGLE_STEP })),
    btn('←', () => act({ type: 'move', dx: -MOVE.big }), { 'aria-label': '往左移' }),
    btn('↑', () => act({ type: 'move', dy: -MOVE.big }), { 'aria-label': '往上移' }),
    btn('↓', () => act({ type: 'move', dy: MOVE.big }), { 'aria-label': '往下移' }),
    btn('→', () => act({ type: 'move', dx: MOVE.big }), { 'aria-label': '往右移' }),
  ];
  const mossBtn = btn('添苔', () => act({ type: 'moss' }), { 'aria-pressed': 'false' });
  const removeBtn = btn('移走', () => act({ type: 'remove' }, '移走了一組石。'));
  const sandBtns = Object.entries(SANDS).map(([sand, label]) => {
    const b = btn(label, () => act({ type: 'sand', sand }, `砂紋：${label}。`));
    b.dataset.sand = sand;
    return b;
  });
  const styleBtns = Object.entries(STYLES).map(([style, def]) => {
    const b = btn(def.label, () => act({ type: 'style', style }, `風格：${def.label}。`));
    b.dataset.style = style;
    return b;
  });
  const sceneBtns = Object.entries(SCENES).map(([scene, label]) => {
    const b = btn(label, () => act({ type: 'scene', scene }, scene === 'none' ? '境：無。' : `境：${label}。石的位置沒有動。`));
    b.dataset.scene = scene;
    return b;
  });
  const densityBtns = Object.entries(SAND_DENSITIES).map(([density, label]) => {
    const b = btn(label, () => act({ type: 'density', density }, `砂紋的疏密：${label}。`));
    b.dataset.density = density;
    return b;
  });
  const directionBtns = Object.entries(SAND_DIRECTIONS).map(([direction, label]) => {
    const b = btn(label, () => act({ type: 'direction', direction }, `砂紋的方向：${label}。`));
    b.dataset.direction = direction;
    return b;
  });
  // 周遭（決策 E89）：坐看時庭外的牆與風景，一組一組選。俯看時看不到。
  const settingBtns = Object.entries(SETTINGS).map(([setting, label]) => {
    const b = btn(label, () => act({ type: 'setting', setting }, `周遭：${label}。按「觀」就看得到。`));
    b.dataset.setting = setting;
    return b;
  });
  const frameBtns = Object.entries(FRAMES).map(([frame, label]) => {
    const b = btn(label, () => act({ type: 'frame', frame }, frame === 'none' ? '框：無。' : `框：${label}。虛線是框的位置；按「觀」看框起來的樣子。`));
    b.dataset.frame = frame;
    return b;
  });
  // 動：預設不動，按了才動；下一陣（約半分鐘）就自己停，不會一直動下去。分頁看不見時暫停。這個不存檔。
  // 不用計時器：樣式裡的動畫播完固定的次數，每一條播完會通知，全部播完就是這一陣過去了。
  let moving = false;
  let falling = 0;
  const moveBtn = btn('動', () => {
    moving = !moving;
    draw();
    say(moving ? '下一陣。會自己停，也可以再按一次先停。' : '停了。');
  }, { 'aria-pressed': 'false' });
  svg.addEventListener('animationend', (e) => {
    // 只數雨絲與雪片；水圈比它們早結束，不算
    if (!e.target.closest?.('.atmo-rain, .atmo-snow')) return;
    falling -= 1;
    if (!moving || falling > 0) return;
    moving = false;
    draw();
    say('這一陣過去了。');
  });
  // 觀：收起所有工具，只留這座庭。
  let root = null;
  const watchBtn = btn('觀', () => setWatching(true));
  const backBtn = btn('回來', () => setWatching(false));
  // 視角（決策 E89，取代 E77 與 E87）：坐看是坐在緣側往庭裡看，可以上下左右看一定範圍；俯看是這張平面的庭。
  // 按「觀」直接是坐看（決策 E95，賽門 2026-12-07：「觀的時候直接出現坐看即可」）；「視角」那顆可以換回俯看。
  // 進坐看才去載入立體的那一份（src/garden/view3d.js，連同 three.js）。載不到或這台裝置開不了，就留在俯看，說一句。
  let solid = null; // 開著的坐看
  let wantSolid = false;
  async function openSolid() {
    wantSolid = true;
    status.classList.remove('is-alert'); // 再試一次：先把上一次的提示收起來
    viewBtn.disabled = true;
    let opened = null;
    try {
      const { openGarden3d } = await import('../garden/view3d.js');
      if (!wantSolid || solid) return;
      opened = await openGarden3d(state.frame === 'none' ? root : stage, state);
    } catch {
      wantSolid = false;
      // 觀庭時其他的字都收起來了；這一句要留在畫面上（樣式 own__status.is-alert），螢幕報讀也讀得到
      status.classList.add('is-alert');
      say('這台裝置開不了坐看，留在俯看。');
      return;
    } finally {
      viewBtn.disabled = false;
    }
    if (!wantSolid || solid) return opened.dispose();
    solid = opened;
    root.classList.add('is-3d');
    draw();
    say('視角：坐看。拖曳或用方向鍵可以上下左右看。');
  }
  function closeSolid() {
    wantSolid = false;
    if (!solid) return;
    solid.dispose();
    solid = null;
    root.classList.remove('is-3d');
    draw();
  }
  const viewBtn = btn('視角：俯看', () => {
    wake();
    if (solid) {
      closeSolid();
      say('視角：俯看。');
    } else openSolid();
  });
  const watchBar = h('p', { class: 'own__watchbar', hidden: true }, backBtn, viewBtn);
  // 滿螢幕（決策 E73）：觀庭時「回來」過幾秒自己收起來（樣式裡的一段動畫，不用計時器）；
  // 碰一下螢幕或按任何鍵，它再出來一下。Esc 隨時可以回來。
  function wake() {
    watchBar.style.animation = 'none';
    void watchBar.offsetWidth; // 讓動畫從頭再播一次
    watchBar.style.animation = '';
  }
  function setWatching(on) {
    if (on && state.selected) {
      state = reduce(state, { type: 'select', id: null });
      draw();
    }
    root.classList.toggle('is-watching', on);
    if (!on) closeSolid();
    status.classList.remove('is-alert');
    draw(); // 觀庭才畫完整的框
    watchBar.hidden = !on;
    if (on) wake();
    // 觀：直接坐看（決策 E95）。載入要一下子，這段時間看到的是俯看；開不了就留在俯看。
    if (on && config.garden3d) openSolid();
    (on ? backBtn : watchBtn).focus({ preventScroll: true });
    if (on) window.scrollTo(0, 0);
    // 全螢幕（決策 E70）：瀏覽器肯給就進全螢幕；不肯（例如 iPhone 的 Safari）也沒關係，樣式已經讓庭鋪滿整個視窗。
    const full = document.fullscreenElement ?? document.webkitFullscreenElement ?? null;
    try {
      if (on && !full) (root.requestFullscreen ?? root.webkitRequestFullscreen)?.call(root)?.catch?.(() => {});
      if (!on && full) (document.exitFullscreen ?? document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
    } catch { /* 不支援就留在鋪滿視窗的樣子 */ }
  }
  // 用系統的方式離開全螢幕（Esc、手勢、返回鍵），也一起回到造庭
  const onFullscreen = () => {
    if (!root?.isConnected) {
      for (const type of ['fullscreenchange', 'webkitfullscreenchange']) document.removeEventListener(type, onFullscreen);
      return;
    }
    const full = document.fullscreenElement ?? document.webkitFullscreenElement ?? null;
    if (!full && root.classList.contains('is-watching')) setWatching(false);
  };
  for (const type of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(type, onFullscreen);
  const onKey = (e) => {
    if (!root?.isConnected) return document.removeEventListener('keydown', onKey);
    if (!root.classList.contains('is-watching')) return;
    if (e.key === 'Escape') return setWatching(false);
    const turn = solid && { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, 3], ArrowDown: [0, -3] }[e.key];
    if (turn) {
      e.preventDefault();
      return solid.turn(...turn);
    }
    wake();
    if (document.activeElement !== backBtn) backBtn.focus({ preventScroll: true });
  };
  document.addEventListener('keydown', onKey);
  const onHide = () => {
    if (!root?.isConnected) return document.removeEventListener('visibilitychange', onHide);
    stage.classList.toggle('is-paused', document.hidden);
  };
  document.addEventListener('visibilitychange', onHide);
  const clearBtn = btn('清空', () => {
    if (!window.confirm('要把這座庭的石全部移走嗎？')) return;
    act({ type: 'clear' }, '清空了。');
  });
  const pickBtn = btn('把這座庭拾起來', async () => {
    pickBtn.disabled = true;
    try {
      await ctx.moments.add({ photo: await snapshot(state), text: state.scene === 'none' ? '自己擺的庭' : `自己擺的庭・${SCENES[state.scene]}`, pickedOn: today() });
      status.replaceChildren('拾起來了，放在', h('a', { href: href('pick') }, '拾起此刻'), ctx.sync?.signedIn ? '裡（私人，會同步到你的帳號）。' : '裡（私人，只在這台裝置）。');
    } catch {
      say('拾不起來：這個瀏覽器可能不允許儲存，或不支援把圖存下來。');
    }
    pickBtn.disabled = state.stones.length === 0;
  });
  const count = h('span', { class: 'small muted' });
  const selectedLabel = h('span', { class: 'small muted' });

  function draw({ refocus = false } = {}) {
    const watching = Boolean(root?.classList.contains('is-watching'));
    // 坐看開著的時候，平面這一張只留最前面的東西：動起來的雨絲與雪片、框（從窗裡看出去）
    if (solid) {
      const front = atmosphere(state).front.filter((node) => moving || node.attrs.class !== 'atmo-rain');
      svg.replaceChildren(...[...front, ...frameLayer(state.style, state.frame)].map((node) => atmo(node, state)));
    }
    // 坐看要不要開放，由 config.garden3d 決定
    viewBtn.hidden = !watching || !config.garden3d;
    viewBtn.textContent = `視角：${solid ? '坐看' : '俯看'}`;
    if (!solid) svg.replaceChildren(...drawGarden(state, { moving, framed: watching, bleed: watching && state.frame === 'none' }).flat(Infinity).filter(Boolean));
    // 庭以外的地方：有框是牆的墨色，沒有框是紙色（砂已經鋪出去了）
    root?.style.setProperty('--watch-bg', state.frame !== 'none' ? STYLES[state.style].ink : STYLES[state.style].paper);
    for (const b of frameBtns) b.setAttribute('aria-pressed', String(b.dataset.frame === state.frame));
    for (const b of settingBtns) b.setAttribute('aria-pressed', String(b.dataset.setting === state.setting));
    stage.classList.toggle('is-moving', moving);
    falling = moving ? svg.querySelectorAll('.atmo-rain path, .atmo-snow circle').length : 0;
    for (const b of sceneBtns) b.setAttribute('aria-pressed', String(b.dataset.scene === state.scene));
    // 晨光沒有會動的東西；沒有選境時也沒有。
    moveBtn.disabled = state.scene === 'none' || state.scene === 'morning';
    if (moveBtn.disabled) moving = false;
    moveBtn.setAttribute('aria-pressed', String(moving));
    moveBtn.textContent = moving ? '停' : '動';
    const sel = state.stones.find((st) => st.id === state.selected);
    for (const b of [...stoneBtns, mossBtn, removeBtn]) b.disabled = !sel;
    mossBtn.setAttribute('aria-pressed', String(Boolean(sel?.moss)));
    for (const b of [...addBtns, ...propBtns]) b.disabled = state.stones.length >= MAX_STONES;
    for (const b of sandBtns) b.setAttribute('aria-pressed', String(b.dataset.sand === state.sand));
    // 素砂沒有線可以調；繞石的圈沒有方向
    for (const b of densityBtns) { b.setAttribute('aria-pressed', String(b.dataset.density === state.density)); b.disabled = state.sand === 'plain'; }
    for (const b of directionBtns) { b.setAttribute('aria-pressed', String(b.dataset.direction === state.direction)); b.disabled = state.sand !== 'lines' && state.sand !== 'waves'; }
    for (const b of styleBtns) b.setAttribute('aria-pressed', String(b.dataset.style === state.style));
    stage.style.background = solid ? 'none' : STYLES[state.style].paper;
    clearBtn.disabled = state.stones.length === 0;
    pickBtn.disabled = state.stones.length === 0;
    count.textContent = `${state.stones.length}／${MAX_STONES} 組`;
    selectedLabel.textContent = sel ? describeStone(sel) : '先選一組石（點它，或用 Tab 鍵）。';
    if (refocus) (sel ? svg.querySelector(`[data-stone="${sel.id}"]`) : addBtns.find((b) => !b.disabled) ?? clearBtn)?.focus({ preventScroll: true });
  }

  async function act(action, message) {
    const next = reduce(state, action);
    if (next === state) return false;
    const inStage = svg.contains(document.activeElement);
    const wasDisabledSoon = document.activeElement;
    state = next;
    draw({ refocus: inStage });
    // 按鈕按完變成不能按（例如移走之後）：焦點不要掉到頁首。
    if (!inStage && wasDisabledSoon?.disabled) (addBtns.find((b) => !b.disabled) ?? sandBtns[0]).focus({ preventScroll: true });
    if (message) say(message);
    if (action.type !== 'select') {
      try {
        await ctx.store.set(KEY, toSaved(state));
      } catch {
        say('存不進去：這個瀏覽器可能不允許儲存。');
      }
    }
    return true;
  }

  // ---- 鍵盤：聚焦的石就是選中的石
  svg.addEventListener('focusin', (e) => {
    const id = e.target.closest?.('[data-stone]')?.dataset.stone;
    if (id && id !== state.selected) act({ type: 'select', id });
  });
  svg.addEventListener('keydown', (e) => {
    if (!e.target.closest?.('[data-stone]')) return;
    const stepSize = e.shiftKey ? MOVE.big : MOVE.step;
    const action = {
      ArrowLeft: { type: 'move', dx: -stepSize },
      ArrowRight: { type: 'move', dx: stepSize },
      ArrowUp: { type: 'move', dy: -stepSize },
      ArrowDown: { type: 'move', dy: stepSize },
      '+': { type: 'resize', by: SIZE.step },
      '=': { type: 'resize', by: SIZE.step },
      '-': { type: 'resize', by: -SIZE.step },
      '[': { type: 'rotate', by: -ANGLE_STEP },
      ']': { type: 'rotate', by: ANGLE_STEP },
      m: { type: 'moss' },
      M: { type: 'moss' },
      Delete: { type: 'remove' },
      Backspace: { type: 'remove' },
    }[e.key];
    if (!action) return;
    e.preventDefault();
    act(action);
  });

  // ---- 拖曳（滑鼠與觸控）
  let drag = null;
  const toCanvas = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  svg.addEventListener('pointerdown', (e) => {
    const id = e.target.closest?.('[data-stone]')?.dataset.stone;
    if (!id) {
      act({ type: 'select', id: null });
      return;
    }
    if (id !== state.selected) {
      state = reduce(state, { type: 'select', id });
      draw();
    }
    const stone = state.stones.find((st) => st.id === id);
    const p = toCanvas(e);
    drag = { id, dx: stone.x - p.x, dy: stone.y - p.y, x: stone.x, y: stone.y, moved: false };
    svg.setPointerCapture?.(e.pointerId);
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const p = toCanvas(e);
    drag.x = p.x + drag.dx;
    drag.y = p.y + drag.dy;
    drag.moved = true;
    // 拖的時候先把境的圖層收起來（影與雪是照石的位置算的），放開再畫回來。
    svg.dataset.dragging = '';
    // 拖曳途中只動這組石的位置，放開才整個重畫與存檔。
    const preview = reduce(state, { type: 'moveTo', id: drag.id, x: drag.x, y: drag.y }).stones.find((st) => st.id === drag.id);
    svg.querySelector(`[data-stone="${drag.id}"]`)?.setAttribute('transform', stoneTransform(preview));
  });
  const drop = () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    delete svg.dataset.dragging;
    if (d.moved) act({ type: 'moveTo', id: d.id, x: d.x, y: d.y });
  };
  svg.addEventListener('pointerup', drop);
  svg.addEventListener('pointercancel', drop);
  // 拖石頭的時候不要連頁面一起捲。
  svg.addEventListener('touchmove', (e) => drag && e.preventDefault(), { passive: false });

  const group = (label, ...children) => h('div', { class: 'own__group', role: 'group', 'aria-label': label }, h('p', { class: 'own__label' }, label), h('div', { class: 'btn-row' }, ...children));
  stage.append(svg);
  draw();
  root = view(
    'own',
    '自己擺的庭',
    h('p', { class: 'btn-row' }, h('a', { class: 'btn btn--plain', href: href('rest') }, '← 息'), h('a', { class: 'btn btn--plain', href: href('my-garden') }, '回新版庭園')),
    h('h1', { class: 'page-title' }, '自己擺一座庭'),
    h('p', { class: 'lede' }, '放幾組石，選砂紋與風格，添一點苔；也可以放一座石燈籠、換一個境、選一個框，或按「觀」坐下來看。沒有分數，也沒有對錯；這只是擺石頭，不是正式的禪修。'),
    // 兩個標籤拿掉了（決策 E72）。存在哪裡，頁尾那行「每動一下都會存在這台裝置上」有說；素材的作者與 AI 生成登錄在素材清單。
    !ctx.store.persistent && h('p', { class: 'pick__private' }, h('span', { class: 'small muted' }, '這個瀏覽器目前不允許儲存，關閉頁面後不會留下。')),
    watchBar,
    stage,
    status,
    group('放一組石', ...addBtns, count),
    group('放一樣物件', ...propBtns),
    group('選中的這一組', ...stoneBtns, mossBtn, removeBtn),
    h('p', { class: 'own__selected' }, selectedLabel),
    group('砂紋', ...sandBtns),
    group('砂紋的疏密', ...densityBtns),
    group('砂紋的方向', ...directionBtns),
    group('風格', ...styleBtns),
    group('境', ...sceneBtns, moveBtn),
    group('框', ...frameBtns),
    group('周遭（坐看時）', ...settingBtns),
    group('整座庭', watchBtn, clearBtn, pickBtn),
    h(
      'p',
      { class: 'small muted prose own__help' },
      '拖曳石頭可以移動。鍵盤：Tab 選石，方向鍵移動（加 Shift 走大步），＋／－ 放大縮小，[ ] 旋轉，M 添苔，Delete 移走。每動一下都會存在這台裝置上。',
    ),
    h(
      'p',
      { class: 'small muted own__others' },
      '也可以：',
      h('a', { href: href('garden') }, '入庭'),
      '、',
      h('a', { href: href('temples/gardens') }, '看收錄的枯山水'),
      '、',
      h('a', { href: href('pick') }, '拾起此刻'),
      '。',
    ),
  );
  root.addEventListener('pointerdown', () => { if (root.classList.contains('is-watching')) wake(); });
  return root;
}
