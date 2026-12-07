// 我的一方庭：自己擺石、選砂紋與苔。純邏輯（狀態與動作），瀏覽器與測試共用。
// 沒有分數、沒有完成度、沒有對錯的判定；這只是擺石頭。
import { DEFAULT_STYLE, STYLES, sandStroke } from './atlas.js';
import { DEFAULT_SCENE, knownScene } from './atmosphere.js';
import { DEFAULT_FRAME, knownFrame } from './frames.js';
import { CANVAS } from './compose.js';
import { STONE_SHAPES, handRakePaths, handRingPaths, linePaths, ringPaths, wavePaths } from './shapes.js';

export const MAX_STONES = 12;
export const SIZE = { min: 60, max: 260, step: 20, initial: 130 };
export const ANGLE_STEP = 15;
export const MOVE = { step: 10, big: 40 };
export const MARGIN = 40;
export const SANDS = { plain: '素砂', lines: '直紋', waves: '波紋', rings: '繞石' };
/** 砂紋的疏密（決策 E67）：線與線的距離乘上這個倍數；繞石則是圈數。 */
export const SAND_DENSITIES = { loose: '疏', mid: '中', dense: '密' };
const DENSITY = { loose: { gap: 1.6, rings: 2 }, mid: { gap: 1, rings: 3 }, dense: { gap: 0.6, rings: 5 } };
/** 砂紋的方向：整片砂紋繞著庭的中心轉幾度。繞石的圈沒有方向。 */
export const SAND_DIRECTIONS = { across: '橫', slant: '斜', down: '縱' };
const TURN = { across: 0, slant: -24, down: 90 };
const known = (table, key) => typeof key === 'string' && Object.hasOwn(table, key);

/** 存檔的版本。1（沒有這個欄位的舊檔）：風格、砂紋、石。2：多了境，後來又多了框（選填）。舊檔照樣讀得進來，境與框都當作「無」。 */
export const GARDEN_VERSION = 2;
export const emptyGarden = () => ({ style: DEFAULT_STYLE, sand: 'lines', density: 'mid', direction: 'across', scene: DEFAULT_SCENE, frame: DEFAULT_FRAME, stones: [], selected: null });
/** 要存起來的部分（選中哪一組不存）。 */
export const toSaved = (state) => ({ version: GARDEN_VERSION, style: state.style, sand: state.sand, scene: state.scene, frame: state.frame, density: state.density, direction: state.direction, stones: state.stones });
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
  return { style: knownStyle(raw.style) ? raw.style : base.style, sand: known(SANDS, raw.sand) ? raw.sand : base.sand, density: known(SAND_DENSITIES, raw.density) ? raw.density : base.density, direction: known(SAND_DIRECTIONS, raw.direction) ? raw.direction : base.direction, scene: knownScene(raw.scene) ? raw.scene : base.scene, frame: knownFrame(raw.frame) ? raw.frame : base.frame, stones, selected: seen.has(raw.selected) ? raw.selected : null };
}

function nextId(stones) {
  const max = stones.reduce((m, s) => Math.max(m, Number(/^s(\d+)$/.exec(s.id)?.[1] ?? 0)), 0);
  return `s${max + 1}`;
}

/**
 * 動作：
 * add{shape}、select{id}、move{dx,dy}、moveTo{x,y}、resize{by}、rotate{by}、moss、remove、clear、sand{sand}、density{density}、direction{direction}、style{style}、scene{scene}、frame{frame}。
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
    case 'density':
      return known(SAND_DENSITIES, action.density) && action.density !== state.density ? { ...state, density: action.density } : state;
    case 'direction':
      return known(SAND_DIRECTIONS, action.direction) && action.direction !== state.direction ? { ...state, direction: action.direction } : state;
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

const ringsOf = (s, density) => ({ cx: s.x, cy: s.y, rx: s.size * 0.8, count: density.rings, gap: Math.max(10, (s.size * 0.14) / Math.sqrt(density.rings / 3)) });
const SQUASH = 0.6; // 和 ringPaths 的壓扁比例一樣

/**
 * 遇石繞開（決策 E68）：直紋與波紋流到石邊就停，石的外圍是幾圈同心紋。
 * rings 是那些圈；holes 是每組石外圍要把直紋讓出來的橢圓（比最外一圈大一點，線才不會碰到圈）。
 * 素砂沒有線、繞石本來就只有圈，這兩種回傳空的。圈不跟著砂紋的方向轉（石沒有轉）。
 */
export function ownSandAround(state) {
  if (state.sand !== 'lines' && state.sand !== 'waves') return { rings: [], holes: [] };
  const density = DENSITY[state.density] ?? DENSITY.mid;
  const each = state.stones.map((s) => ringsOf(s, density));
  return {
    rings: each.flatMap((r) => ringPaths(r)),
    holes: each.map((r) => ({ cx: r.cx, cy: r.cy, rx: Math.round(r.rx + r.gap * 0.6), ry: Math.round((r.rx + r.gap * 0.6) * SQUASH) })),
  };
}

/**
 * 觀庭的視角（決策 E87）：俯看是原本的樣子；坐看、近看是把同一座庭往後傾，像坐在緣側看出去。
 * tilt 是往後傾幾度。庭還是同一張畫（砂紋、境都一樣），只有石頭會「立起來」——
 * 地面往後傾了，石若跟著躺平就不像石了，所以照傾的角度把它拉高回來（standFor）。
 */
export const VIEWPOINTS = { top: { label: '俯看', tilt: 0 }, sit: { label: '坐看', tilt: 50 }, near: { label: '近看', tilt: 63 } };
export const knownViewpoint = (key) => typeof key === 'string' && Object.hasOwn(VIEWPOINTS, key);
export function nextViewpoint(key) {
  const keys = Object.keys(VIEWPOINTS);
  return keys[(keys.indexOf(knownViewpoint(key) ? key : 'top') + 1) % keys.length];
}
/** 這個視角下，石要拉高幾倍才像立著的。 */
export const standFor = (key) => Math.round(100 / Math.cos(((VIEWPOINTS[knownViewpoint(key) ? key : 'top'].tilt) * Math.PI) / 180)) / 100;

/** 觀庭滿螢幕時，砂往畫布外面多鋪多遠（畫布座標）。夠蓋住很寬或很高的螢幕。 */
export const BLEED = 1600;

/** 砂紋那一層要不要轉：橫的不轉；斜與縱繞著庭的中心轉。素砂與繞石沒有方向。 */
export function ownSandTransform(state) {
  const deg = TURN[state.direction] ?? 0;
  return deg && (state.sand === 'lines' || state.sand === 'waves') ? `rotate(${deg} ${CANVAS.w / 2} ${CANVAS.h / 2})` : null;
}

/**
 * 這一方庭的砂紋路徑。直紋與波紋鋪滿整片（剪紙與淡墨的線比較疏）；繞石則每組石外圍幾圈。
 * 疏密改線距（繞石改圈數）。轉了方向的時候線畫得比畫布長、比畫布多，轉過去四個角才不會空。
 * bleed 為真（觀庭滿螢幕，決策 E73）：線照同樣的間距一直鋪到畫布外面，螢幕比庭寬或高的地方也是砂。
 */
export function ownSandPaths(state, { bleed = false } = {}) {
  const density = DENSITY[state.density] ?? DENSITY.mid;
  if (state.sand === 'rings') return state.stones.flatMap((s) => ringPaths(ringsOf(s, density)));
  const span = ownSandSpan(state, { bleed });
  if (!span) return [];
  return state.sand === 'lines' ? linePaths(span) : wavePaths({ ...span, ...WAVE });
}

const WAVE = { amp: 7, period: 92 };

/** 直紋與波紋鋪在哪裡、幾條、隔多遠；素砂與繞石沒有（回傳 null）。 */
function ownSandSpan(state, { bleed = false } = {}) {
  const density = DENSITY[state.density] ?? DENSITY.mid;
  if (state.sand !== 'lines' && state.sand !== 'waves') return null;
  const base = Math.round((20 * sandStroke(state.style ?? DEFAULT_STYLE).count) / 8);
  const count = Math.max(2, Math.round(base / density.gap)) + 1;
  const gap = 620 / (count - 1);
  let span = { x1: MARGIN, x2: CANVAS.w - MARGIN, y: 50, gap, count };
  if (ownSandTransform(state)) {
    const reach = Math.ceil((bleed ? BLEED + 660 : 660) / gap); // 對角線的一半再多一點
    const side = bleed ? BLEED + 160 : 160;
    span = { x1: -side, x2: CANVAS.w + side, y: CANVAS.h / 2 - reach * gap, gap, count: reach * 2 + 1 };
  } else if (bleed) {
    const more = Math.ceil(BLEED / gap);
    span = { x1: -BLEED, x2: CANVAS.w + BLEED, y: 50 - more * gap, gap, count: count + more * 2 };
  }
  return span;
}

/**
 * 有手感的砂紋（決策 E85）：位置、條數、疏密、方向都和 ownSandPaths 一樣，只是線是手耙的——
 * 一耙幾條一起晃、耙與耙略錯開、溝旁有一道淺淺的砂脊，石邊的圈也略有起伏。
 * 回傳 { main, ridge, rows, rings }；rings 是石邊（遇石繞開）或繞石的圈。畫面用這個；立體與輸出仍用 ownSandPaths。
 */
export function ownSandHand(state, { bleed = false } = {}) {
  const density = DENSITY[state.density] ?? DENSITY.mid;
  const none = { main: [], ridge: [], rows: [] };
  if (!SANDS[state.sand] || state.sand === 'plain') return { ...none, rings: [] };
  const rings = state.stones.flatMap((s) => handRingPaths(ringsOf(s, density), Math.round(s.x * 7 + s.y * 13)));
  const span = ownSandSpan(state, { bleed });
  if (!span) return { ...none, rings };
  const key = `${state.sand}|${state.density}|${state.direction}|${state.style}|${bleed}`;
  if (!rakeCache.has(key)) {
    if (rakeCache.size > 40) rakeCache.clear();
    rakeCache.set(key, handRakePaths(span, { wave: state.sand === 'waves' ? WAVE : null }));
  }
  return { ...rakeCache.get(key), rings };
}
const rakeCache = new Map();

/** 給螢幕報讀與狀態列用的一句話。 */
export function describeStone(stone) {
  const shape = STONE_SHAPES[stone.shape]?.label ?? '石';
  return `${shape}${stone.moss ? '（有苔）' : ''}，位置 ${stone.x}、${stone.y}，大小 ${stone.size}，角度 ${stone.angle} 度`;
}
