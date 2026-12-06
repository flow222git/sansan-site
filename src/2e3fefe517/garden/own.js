// 我的一方庭：自己擺石、選砂紋與苔。純邏輯（狀態與動作），瀏覽器與測試共用。
// 沒有分數、沒有完成度、沒有對錯的判定；這只是擺石頭。
import { DEFAULT_STYLE, STYLES, sandStroke } from './atlas.js';
import { DEFAULT_SCENE, knownScene } from './atmosphere.js';
import { DEFAULT_FRAME, knownFrame } from './frames.js';
import { CANVAS } from './compose.js';
import { STONE_SHAPES, linePaths, ringPaths, wavePaths } from './shapes.js';

export const MAX_STONES = 12;
export const SIZE = { min: 60, max: 260, step: 20, initial: 130 };
export const ANGLE_STEP = 15;
export const MOVE = { step: 10, big: 40 };
export const MARGIN = 40;
export const SANDS = { plain: '素砂', lines: '直紋', waves: '波紋', rings: '繞石' };

/** 存檔的版本。1（沒有這個欄位的舊檔）：風格、砂紋、石。2：多了境，後來又多了框（選填）。舊檔照樣讀得進來，境與框都當作「無」。 */
export const GARDEN_VERSION = 2;
export const emptyGarden = () => ({ style: DEFAULT_STYLE, sand: 'lines', scene: DEFAULT_SCENE, frame: DEFAULT_FRAME, stones: [], selected: null });
/** 要存起來的部分（選中哪一組不存）。 */
export const toSaved = (state) => ({ version: GARDEN_VERSION, style: state.style, sand: state.sand, scene: state.scene, frame: state.frame, stones: state.stones });
const knownStyle = (style) => typeof style === 'string' && Object.hasOwn(STYLES, style);

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const place = (x, y) => ({ x: clamp(Math.round(x), MARGIN, CANVAS.w - MARGIN), y: clamp(Math.round(y), MARGIN, CANVAS.h - MARGIN) });
const turn = (a) => (((Math.round(a) % 360) + 360) % 360);

// 新放的石依序落在這些位置，避開已經有石的地方，不會全部疊在中央。
const SPOTS = [
  [500, 360], [300, 250], [700, 470], [260, 500], [740, 230], [500, 560],
  [500, 170], [150, 340], [850, 360], [400, 430], [620, 300], [380, 150],
];
function freeSpot(stones) {
  const free = SPOTS.find(([x, y]) => stones.every((s) => Math.hypot(s.x - x, s.y - y) > 70));
  return free ?? SPOTS[stones.length % SPOTS.length];
}

/** 把存起來的資料整理成合法的狀態；壞掉或不認得的部分直接丟掉。沒有風格的舊存檔用木版刻白。 */
export function sanitize(raw) {
  const base = emptyGarden();
  if (!raw || typeof raw !== 'object') return base;
  const stones = [];
  const seen = new Set();
  for (const s of Array.isArray(raw.stones) ? raw.stones : []) {
    if (stones.length >= MAX_STONES) break;
    if (!s || !STONE_SHAPES[s.shape] || typeof s.id !== 'string' || seen.has(s.id)) continue;
    if (![s.x, s.y, s.size, s.angle].every(Number.isFinite)) continue;
    seen.add(s.id);
    stones.push({ id: s.id, shape: s.shape, ...place(s.x, s.y), size: clamp(Math.round(s.size), SIZE.min, SIZE.max), angle: turn(s.angle), moss: Boolean(s.moss) });
  }
  return { style: knownStyle(raw.style) ? raw.style : base.style, sand: SANDS[raw.sand] ? raw.sand : base.sand, scene: knownScene(raw.scene) ? raw.scene : base.scene, frame: knownFrame(raw.frame) ? raw.frame : base.frame, stones, selected: seen.has(raw.selected) ? raw.selected : null };
}

function nextId(stones) {
  const max = stones.reduce((m, s) => Math.max(m, Number(/^s(\d+)$/.exec(s.id)?.[1] ?? 0)), 0);
  return `s${max + 1}`;
}

/**
 * 動作：
 * add{shape}、select{id}、move{dx,dy}、moveTo{x,y}、resize{by}、rotate{by}、moss、remove、clear、sand{sand}、style{style}、scene{scene}、frame{frame}。
 * scene 只換「境」（晨光、細雨、初雪），石、砂紋、風格都不動。
 * style 只換畫法與顏色，石的位置、大小、角度、苔與砂紋都不動。
 * move／moveTo／resize／rotate／moss／remove 都作用在選中的那組石；可帶 id 指定另一組。
 * 不合法的動作回傳原本的狀態（同一個物件），呼叫端可以用這個判斷有沒有變。
 */
export function reduce(state, action) {
  const id = action.id ?? state.selected;
  const target = state.stones.find((s) => s.id === id);
  const patch = (change) => ({ ...state, selected: id, stones: state.stones.map((s) => (s.id === id ? { ...s, ...change(s) } : s)) });
  switch (action.type) {
    case 'add': {
      if (!STONE_SHAPES[action.shape] || state.stones.length >= MAX_STONES) return state;
      const [x, y] = freeSpot(state.stones);
      const stone = { id: nextId(state.stones), shape: action.shape, x, y, size: SIZE.initial, angle: 0, moss: false };
      return { ...state, stones: [...state.stones, stone], selected: stone.id };
    }
    case 'select':
      if (action.id === null) return state.selected === null ? state : { ...state, selected: null };
      return target && state.selected !== id ? { ...state, selected: id } : state;
    case 'move':
      return target ? patch((s) => place(s.x + (action.dx ?? 0), s.y + (action.dy ?? 0))) : state;
    case 'moveTo':
      return target && Number.isFinite(action.x) && Number.isFinite(action.y) ? patch(() => place(action.x, action.y)) : state;
    case 'resize':
      return target ? patch((s) => ({ size: clamp(s.size + (action.by ?? 0), SIZE.min, SIZE.max) })) : state;
    case 'rotate':
      return target ? patch((s) => ({ angle: turn(s.angle + (action.by ?? 0)) })) : state;
    case 'moss':
      return target ? patch((s) => ({ moss: !s.moss })) : state;
    case 'remove':
      return target ? { ...state, stones: state.stones.filter((s) => s.id !== id), selected: null } : state;
    case 'clear':
      return state.stones.length ? { ...state, stones: [], selected: null } : state;
    case 'sand':
      return SANDS[action.sand] && action.sand !== state.sand ? { ...state, sand: action.sand } : state;
    case 'style':
      return knownStyle(action.style) && action.style !== state.style ? { ...state, style: action.style } : state;
    case 'frame':
      return knownFrame(action.frame) && action.frame !== state.frame ? { ...state, frame: action.frame } : state;
    case 'scene':
      return knownScene(action.scene) && action.scene !== state.scene ? { ...state, scene: action.scene } : state;
    default:
      return state;
  }
}

/** 這一方庭的砂紋路徑。直紋與波紋鋪滿整片（剪紙與淡墨的線比較疏）；繞石則每組石外圍三圈。 */
export function ownSandPaths(state) {
  const count = Math.round((20 * sandStroke(state.style ?? DEFAULT_STYLE).count) / 8) + 1;
  const span = { x1: MARGIN, x2: CANVAS.w - MARGIN, y: 50, gap: 620 / (count - 1), count };
  if (state.sand === 'lines') return linePaths(span);
  if (state.sand === 'waves') return wavePaths({ ...span, amp: 7, period: 92 });
  if (state.sand === 'rings') {
    return state.stones.flatMap((s) => ringPaths({ cx: s.x, cy: s.y, rx: s.size * 0.8, count: 3, gap: Math.max(10, s.size * 0.14) }));
  }
  return [];
}

/** 給螢幕報讀與狀態列用的一句話。 */
export function describeStone(stone) {
  const shape = STONE_SHAPES[stone.shape]?.label ?? '石';
  return `${shape}${stone.moss ? '（有苔）' : ''}，位置 ${stone.x}、${stone.y}，大小 ${stone.size}，角度 ${stone.angle} 度`;
}
