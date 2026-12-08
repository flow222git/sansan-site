// 入庭：三種策展構圖、這一次入庭用哪一種、哪幾組石對應哪些節點、遠中近三段視角。
// 純邏輯，瀏覽器與測試共用。不碰網路、不碰儲存；亂數由外部注入。
import { eligible, pickBatch } from '../wander/encounters.js';
import { SAND_KINDS, STONE_SHAPES, sandArea } from './shapes.js';

export const CANVAS = { w: 1000, h: 720 };
/** 石組可點範圍的最小邊長（畫布單位）。畫面寬 350px 時約 46px，守住 44px 的觸控大小。 */
export const MIN_HIT = 132;
export const DEPTHS = ['far', 'mid', 'near'];
export const DEPTH_LABELS = { far: '遠觀', mid: '漸近', near: '近觀' };
const ZOOM = { far: 1, mid: 2.2, near: 3.6 };

/**
 * 三種構圖。slots 是石組（x、y 為中心，size 為寬）；sand 是砂紋。
 * 名稱只描述布局，不指涉任何一座實際的庭園。
 */
export const COMPOSITIONS = [
  {
    id: 'drift',
    name: '橫',
    note: '五組石由左至右散開。',
    slots: [
      { x: 170, y: 470, size: 150, shape: 'triad' },
      { x: 400, y: 300, size: 120, shape: 'low' },
      { x: 590, y: 520, size: 130, shape: 'pair' },
      { x: 790, y: 250, size: 150, shape: 'tall' },
      { x: 880, y: 560, size: 120, shape: 'scatter' },
    ],
    sand: [
      { kind: 'rings', at: 0, rx: 140, count: 4, gap: 18 },
      { kind: 'rings', at: 3, rx: 130, count: 3, gap: 18 },
      { kind: 'lines', x1: 300, x2: 700, y: 640, count: 4, gap: 14 },
    ],
  },
  {
    id: 'slant',
    name: '斜',
    note: '四組石沿對角線由近而遠。',
    slots: [
      { x: 200, y: 560, size: 170, shape: 'lean' },
      { x: 430, y: 410, size: 130, shape: 'scatter' },
      { x: 650, y: 290, size: 150, shape: 'pair' },
      { x: 850, y: 150, size: 130, shape: 'low' },
    ],
    sand: [
      { kind: 'rings', at: 0, rx: 150, count: 4, gap: 18 },
      { kind: 'waves', x1: 480, x2: 940, y: 520, count: 5, gap: 16 },
    ],
  },
  {
    id: 'round',
    name: '環',
    note: '六組石圍著中央的空處。',
    slots: [
      { x: 500, y: 130, size: 130, shape: 'tall' },
      { x: 790, y: 260, size: 130, shape: 'low' },
      { x: 760, y: 540, size: 140, shape: 'triad' },
      { x: 480, y: 610, size: 120, shape: 'scatter' },
      { x: 220, y: 520, size: 140, shape: 'pair' },
      { x: 210, y: 240, size: 130, shape: 'lean' },
    ],
    sand: [{ kind: 'rings', at: { x: 500, y: 370 }, rx: 150, count: 4, gap: 20 }],
  },
];

/** 每次入庭都保留一組石給這張卡（Issue #14：第一次來的人從庭裡走到這則公案）。其他石組照常輪替。 */
export const FEATURED_ID = 'koan-polishing-tile';
/** 保留的是哪一組石：構圖裡低矮的那一組（沒有就第一組）。 */
export function featuredSlot(composition) {
  const i = composition.slots.findIndex((s) => s.shape === 'low');
  return i < 0 ? 0 : i;
}

export const findComposition = (id) => COMPOSITIONS.find((c) => c.id === id) ?? null;

/** 石組的可點範圍：以石組為中心的正方形，至少 MIN_HIT。 */
export function hitBox(slot) {
  const s = Math.max(slot.size, MIN_HIT);
  return { x: slot.x - s / 2, y: slot.y - s / 2, w: s, h: s };
}

/** 砂紋的中心：繞著某組石（石是俯視的，中心就是石的中心），或畫布上的一個點。 */
function sandCentre(composition, sand) {
  if (typeof sand.at === 'number') {
    const slot = composition.slots[sand.at];
    return { cx: slot.x, cy: slot.y };
  }
  return { cx: sand.at.x, cy: sand.at.y };
}

/** 一種構圖的全部砂紋路徑（d 字串）。 */
export function sandPaths(composition) {
  return composition.sand.flatMap((sand) =>
    SAND_KINDS[sand.kind](sand.kind === 'rings' ? { ...sand, ...sandCentre(composition, sand) } : sand),
  );
}

/**
 * 砂紋模組要放在哪裡：把 200×110 的模組（中心 100,55）搬到構圖指定的位置。
 * 繞石的以最外圈對齊 rx；直紋與波紋等比放大到指定的寬度，只取前 count 條線。
 * 回傳 [{ kind, transform, count }]；count 為 null 表示整個模組都畫。
 */
export function sandLayers(composition) {
  return composition.sand.map((sand) => {
    if (sand.kind === 'rings') {
      const { cx, cy } = sandCentre(composition, sand);
      const k = Math.round((sand.rx / 92) * 1000) / 1000;
      return { kind: sand.kind, transform: `translate(${cx} ${cy}) scale(${k}) translate(-100 -55)`, count: null };
    }
    const k = Math.round(((sand.x2 - sand.x1) / 188) * 1000) / 1000;
    const midY = sand.y + ((sand.count - 1) * sand.gap) / 2;
    const moduleMid = 24 + ((sand.count - 1) * 8.5) / 2;
    return { kind: sand.kind, transform: `translate(${(sand.x1 + sand.x2) / 2} ${midY}) scale(${k}) translate(-100 -${moduleMid})`, count: sand.count };
  });
}

/** 有東西的範圍占畫布的比例（石組以外框計、砂紋以範圍計，偏保守）。留白 = 1 − 這個值。 */
export function inkedShare(composition) {
  const stones = composition.slots.reduce((sum, s) => sum + s.size * s.size * 0.85, 0);
  const sand = composition.sand.reduce((sum, s) => sum + sandArea(s), 0);
  return (stones + sand) / (CANVAS.w * CANVAS.h);
}

/** 輪替：接在上一次用過的構圖後面；沒有紀錄或紀錄失效時從第一種開始。 */
export function nextComposition(lastId) {
  const i = COMPOSITIONS.findIndex((c) => c.id === lastId);
  return COMPOSITIONS[(i + 1) % COMPOSITIONS.length];
}

/**
 * 入庭。
 * - session 是這次瀏覽已經定下來的庭（構圖與石組對應的節點）：還有效就沿用，當次固定。
 * - 沒有或已失效（節點不在了、變成空卡）：換下一種構圖，重新挑節點。
 * - 只用有內容的節點；節點比石組少時，石組跟著減少。
 * - 保留的那張卡（FEATURED_ID）有內容時一定在庭裡，放在 featuredSlot 那一組石；沿用的庭裡沒有它就重新挑。
 * - restore 為真時連視角與選取一起沿用（從卡片返回）。
 * 回傳 { composition, ids, depth, chosen, fresh }。
 */
export function enterGarden({ nodes, session = {}, lastId = null, restore = false, random = Math.random } = {}) {
  const usable = eligible(nodes ?? []);
  const known = new Set(usable.map((n) => n.id));
  const kept = findComposition(session.composition);
  const ids = Array.isArray(session.ids) ? session.ids : [];
  const valid =
    kept &&
    ids.length > 0 &&
    ids.length === Math.min(kept.slots.length, usable.length) &&
    new Set(ids).size === ids.length &&
    ids.every((id) => known.has(id)) &&
    (!known.has(FEATURED_ID) || ids.includes(FEATURED_ID));

  if (valid) {
    const chosen = Number.isInteger(session.chosen) && session.chosen >= 0 && session.chosen < ids.length ? session.chosen : null;
    const depth = restore && chosen != null && DEPTHS.includes(session.depth) ? session.depth : 'far';
    return { composition: kept.id, ids, depth, chosen: depth === 'far' && !restore ? null : chosen, fresh: false };
  }
  const composition = nextComposition(lastId);
  let picked = pickBatch(usable, { size: composition.slots.length, random }).ids;
  if (known.has(FEATURED_ID)) {
    const rest = picked.filter((id) => id !== FEATURED_ID).slice(0, Math.max(picked.length - 1, 0));
    const at = Math.min(featuredSlot(composition), rest.length);
    picked = [...rest.slice(0, at), FEATURED_ID, ...rest.slice(at)];
  }
  return { composition: composition.id, ids: picked, depth: 'far', chosen: null, fresh: true };
}

/**
 * 視角的變化。動作：
 * - { type: 'choose', i }：遠觀時走近那組石；已在那組石前再選一次就更近；選別組則轉向那一組（漸近）。
 * - { type: 'closer' }：再近一些。
 * - { type: 'back' }：退一步。退回遠觀時仍記得剛才看的是哪一組。
 */
export function step(state, action, count = Infinity) {
  const at = DEPTHS.indexOf(state.depth);
  if (action.type === 'choose') {
    if (!Number.isInteger(action.i) || action.i < 0 || action.i >= count) return state;
    if (state.depth !== 'far' && state.chosen === action.i) return { ...state, depth: 'near' };
    return { ...state, depth: 'mid', chosen: action.i };
  }
  if (action.type === 'closer') {
    if (state.chosen == null) return state;
    return { ...state, depth: DEPTHS[Math.min(at + 1, DEPTHS.length - 1)] };
  }
  if (action.type === 'back') return { ...state, depth: DEPTHS[Math.max(at - 1, 0)] };
  return state;
}

/** 視角對應的位移與放大：遠觀看全庭，走近後以選中的石組為中心。 */
export function camera(composition, state) {
  const slot = state.chosen == null ? null : composition.slots[state.chosen];
  if (!slot || state.depth === 'far') return { x: 0, y: 0, k: 1 };
  const k = ZOOM[state.depth];
  return { x: CANVAS.w / 2 - slot.x * k, y: CANVAS.h / 2 - slot.y * k, k };
}

export { STONE_SHAPES };
