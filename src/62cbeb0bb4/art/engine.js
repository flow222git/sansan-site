// 化境的創作引擎（ArtworkEngine）。
//
// 畫面只呼叫 engine.generate({ mode, creativeBrief, seed })，不知道背後是本機示範還是日後的後端。
// 目前只有本機示範：用種子與使用者選的意象，從固定的詞句與構圖規則排出作品。
// 它不讀對談、不理解對談、不連網路，也不評估任何人的狀態。
//
// 回傳的作品是「資料」不是標記：詩是幾行字，畫是一串構圖參數，庭是一方庭的狀態；
// 一律經過 sanitizeWork 才會畫出來或存起來，所以日後換成後端，也不會有任意的 SVG 或 HTML 進到頁面。
// 契約見 docs/AI_ZEN_MASTER.md「化境」。
import { STONE_KEYS } from '../garden/atlas.js';
import { CANVAS } from '../garden/compose.js';
import { sanitize as sanitizeGarden } from '../garden/own.js';
import { CONTRASTS, MODES, TEXTURES, isSeed, rng, sanitizeBrief } from './brief.js';

export const PRINT = { w: 600, h: 800 };
export const MAX_LINES = 8;
export const MAX_LINE = 40;
export const MAX_ITEMS = 40;

// ---- 詩：現代擬寫的示範短句（Claude Code 寫的占位文字，等點點的創作規則）。不是任何禪師的話。
export const MOTIF_LINES = {
  stone: ['石不說話', '一塊石，坐在那裡'],
  circle: ['一筆畫圓，留一個口', '圓還沒合上'],
  water: ['水往低處去', '水紋過了，砂還在'],
  moon: ['抬頭，月已經在那裡', '月在水裡，也在天上'],
  mountain: ['山不動，雲自己走', '遠山只有一條線'],
  cloud: ['雲來了，又散了', '雲沒有要去哪裡'],
  bamboo: ['風過竹林，竹不留聲', '一節一節，都是空的'],
  empty: ['留一塊白，不填', '什麼都沒有的地方，最寬'],
  leaf: ['一片葉子，落下來了', '葉落的時候，沒有聲音'],
  tea: ['茶還是熱的', '一碗茶，端起來，放下'],
  window: ['窗開著，外面有一枝', '從窗裡看出去，還是那一枝'],
};
export const CLOSERS = {
  still: ['坐一會兒', '此刻，就這樣'],
  flow: ['讓它過去', '走到哪裡，算哪裡'],
  turn: ['轉個身，再看一次', '回頭，原來在這裡'],
};
const BRIDGES = ['不急', '慢慢來', '就這樣看著'];

const pick = (random, list) => list[Math.floor(random() * list.length)];
const between = (random, lo, hi) => lo + random() * (hi - lo);
const round = (v) => Math.round(v);

function makePoem(brief, random) {
  const motifs = brief.motifs.length ? brief.motifs : ['empty'];
  const lines = motifs.map((m) => pick(random, MOTIF_LINES[m]));
  if (brief.spacing === 'dense' && lines.length < 3) lines.push(pick(random, BRIDGES));
  lines.push(pick(random, CLOSERS[brief.movement]));
  return { lines };
}

// ---- 畫：黑白抽象版畫的構圖參數。畫法在 src/art/print.js。
export const EMBLEM_MOTIFS = ['leaf', 'tea', 'window'];
const COUNT = { open: 1, balanced: 2, dense: 3 };

function makePrint(brief, random) {
  const n = COUNT[brief.spacing];
  const items = [];
  // 主體的位置跟著「靜、流、轉」：靜在中下、流沿對角、轉繞著中心。
  const anchor = (i, total) => {
    if (brief.movement === 'flow') {
      const t = total === 1 ? 0.5 : i / (total - 1);
      return { x: 150 + t * 300 + between(random, -20, 20), y: 600 - t * 300 + between(random, -20, 20) };
    }
    if (brief.movement === 'turn') {
      const a = (i / total) * Math.PI * 2 + random() * 0.8;
      return { x: 300 + Math.cos(a) * 130, y: 420 + Math.sin(a) * 150 };
    }
    return { x: 300 + (i - (total - 1) / 2) * 150 + between(random, -15, 15), y: 520 + between(random, -20, 20) };
  };
  for (const motif of brief.motifs) {
    if (motif === 'stone') {
      for (let i = 0; i < n; i += 1) {
        const p = anchor(i, n);
        items.push({ kind: 'stone', shape: pick(random, STONE_KEYS), x: round(p.x), y: round(p.y), size: round(between(random, 150, 230) - i * 30), angle: round(between(random, -20, 20)) });
      }
    } else if (motif === 'circle') {
      const p = brief.movement === 'still' ? { x: 300, y: 360 } : anchor(0, 1);
      items.push({ kind: 'ring', x: round(p.x), y: round(Math.min(p.y, 460)), r: round(between(random, 120, 180)), width: round(between(random, 10, 22)), gap: Number(between(random, 0.04, 0.16).toFixed(2)), angle: round(between(random, 0, 360)) });
    } else if (motif === 'water') {
      items.push({ kind: 'waves', y: round(between(random, 600, 660)), count: n * 2 + 1, gap: round(between(random, 14, 20)), amp: brief.movement === 'still' ? 2 : brief.movement === 'flow' ? round(between(random, 8, 13)) : round(between(random, 4, 7)) });
    } else if (motif === 'moon') {
      items.push({ kind: 'disc', x: round(between(random, 380, 500)), y: round(between(random, 110, 210)), r: round(between(random, 32, 58)) });
    } else if (motif === 'mountain') {
      for (let i = 0; i < n; i += 1) {
        items.push({ kind: 'ridge', x: round(between(random, 60, 300) + i * 90), y: round(between(random, 540, 600)), w: round(between(random, 200, 320)), h: round(between(random, 110, 220) - i * 25) });
      }
    } else if (motif === 'cloud') {
      for (let i = 0; i < n; i += 1) {
        items.push({ kind: 'cloud', x: round(between(random, 70, 300)), y: round(between(random, 110, 260) + i * 46), w: round(between(random, 180, 300)), count: 2 + (i % 2) });
      }
    } else if (motif === 'bamboo') {
      const left = random() < 0.5;
      for (let i = 0; i < n + 1; i += 1) {
        items.push({ kind: 'bamboo', x: round((left ? 80 : 420) + i * between(random, 30, 48)), y: round(between(random, 90, 160)), h: round(between(random, 420, 560)), width: round(between(random, 5, 10)) });
      }
    }
  }
  // 葉、茶、窗：用全站共用的意象畫法（src/visual/motifs.js），一個意象一個。
  const emblems = brief.motifs.filter((m) => EMBLEM_MOTIFS.includes(m));
  emblems.forEach((motif, i) => {
    const p = anchor(i, emblems.length);
    items.push({ kind: 'emblem', motif, x: round(p.x), y: round(Math.min(p.y, 520)), size: round(between(random, 380, 480)) });
  });
  // 只選「空」或什麼都沒選：只留一條短短的地平線。
  if (items.length === 0) {
    const x = round(between(random, 180, 300));
    items.push({ kind: 'line', x1: x, y1: 610, x2: x + round(between(random, 90, 200)), y2: 610 });
  }
  return { texture: brief.texture, contrast: brief.contrast, items };
}

// ---- 庭：一方庭的狀態（和「我的一方庭」同一套資料），石不互相遮疊。
const STONES = { open: 3, balanced: 5, dense: 7 };
const SAND = { still: 'lines', flow: 'waves', turn: 'rings' };
const STYLE = { line: 'engraving', grain: 'wash', woodcut: 'woodcut' };

function makeGarden(brief, random) {
  const total = STONES[brief.spacing];
  const stones = [];
  const target = (i) => {
    if (brief.movement === 'flow') {
      const t = total === 1 ? 0.5 : i / (total - 1);
      return [180 + t * 640, 560 - t * 400];
    }
    if (brief.movement === 'turn') {
      const a = (i / total) * Math.PI * 2 + 0.6;
      return [500 + Math.cos(a) * 300, 360 + Math.sin(a) * 200];
    }
    return [150 + ((i + 0.5) / total) * 700, 360 + (i % 2 ? 90 : -70)];
  };
  for (let i = 0; i < total; i += 1) {
    const size = i === 0 ? round(between(random, 9, 11)) * 20 : round(between(random, 4, 7)) * 20;
    const [tx, ty] = target(i);
    let spot = null;
    // 在目標附近找一個不壓到別組石的位置；找不到就把範圍放寬。
    for (let attempt = 0; attempt < 60 && !spot; attempt += 1) {
      const spread = 30 + attempt * 6;
      const x = round(Math.min(CANVAS.w - 110, Math.max(110, tx + between(random, -spread, spread))));
      const y = round(Math.min(CANVAS.h - 110, Math.max(110, ty + between(random, -spread, spread))));
      if (stones.every((s) => Math.hypot(s.x - x, s.y - y) >= (s.size + size) * 0.5)) spot = { x, y };
    }
    if (!spot) continue;
    stones.push({ id: `s${stones.length + 1}`, shape: pick(random, STONE_KEYS), ...spot, size, angle: (round(between(random, -2, 2)) * 15 + 360) % 360, moss: brief.motifs.includes('bamboo') && random() < 0.4 });
  }
  const plain = brief.motifs.includes('empty') && brief.spacing === 'open';
  return { garden: sanitizeGarden({ style: STYLE[brief.texture], sand: plain ? 'plain' : SAND[brief.movement], stones }) };
}

const MAKERS = { poem: makePoem, print: makePrint, garden: makeGarden };

// ---- 檢查：任何來源的作品（本機產生的、存檔讀回來的、日後後端回傳的）都先過這一關。
const num = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null);
const ITEM_FIELDS = {
  stone: { x: [0, 600], y: [0, 800], size: [40, 320], angle: [-180, 180] },
  ring: { x: [0, 600], y: [0, 800], r: [20, 260], width: [2, 40], gap: [0, 0.5], angle: [0, 360] },
  disc: { x: [0, 600], y: [0, 800], r: [6, 160] },
  waves: { y: [60, 760], count: [1, 12], gap: [6, 40], amp: [0, 24] },
  ridge: { x: [-100, 600], y: [100, 780], w: [60, 600], h: [30, 400] },
  cloud: { x: [0, 600], y: [40, 760], w: [60, 520], count: [1, 5] },
  bamboo: { x: [20, 580], y: [20, 700], h: [80, 760], width: [2, 16] },
  line: { x1: [0, 600], y1: [0, 800], x2: [0, 600], y2: [0, 800] },
  emblem: { x: [0, 600], y: [0, 800], size: [120, 600] },
};

function sanitizeItem(raw) {
  if (!raw || typeof raw !== 'object' || !Object.hasOwn(ITEM_FIELDS, raw.kind)) return null;
  const item = { kind: raw.kind };
  if (raw.kind === 'stone') {
    if (!STONE_KEYS.includes(raw.shape)) return null;
    item.shape = raw.shape;
  }
  if (raw.kind === 'emblem') {
    if (!EMBLEM_MOTIFS.includes(raw.motif)) return null;
    item.motif = raw.motif;
  }
  for (const [field, [lo, hi]] of Object.entries(ITEM_FIELDS[raw.kind])) {
    const value = num(raw[field], lo, hi);
    if (value == null) return null;
    item[field] = value;
  }
  return item;
}

/** 把一件作品整理成合法的資料；不合法回傳 null。 */
export function sanitizeWork(mode, raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (mode === 'poem') {
    const lines = (Array.isArray(raw.lines) ? raw.lines : [])
      .filter((l) => typeof l === 'string')
      .map((l) => l.replace(/\s+/g, ' ').trim().slice(0, MAX_LINE))
      .filter(Boolean)
      .slice(0, MAX_LINES);
    return lines.length ? { lines } : null;
  }
  if (mode === 'print') {
    if (!Object.hasOwn(TEXTURES, raw.texture ?? '') || !Object.hasOwn(CONTRASTS, raw.contrast ?? '')) return null;
    const items = (Array.isArray(raw.items) ? raw.items : []).slice(0, MAX_ITEMS).map(sanitizeItem).filter(Boolean);
    return items.length ? { texture: raw.texture, contrast: raw.contrast, items } : null;
  }
  if (mode === 'garden') {
    const garden = sanitizeGarden(raw.garden);
    return garden.stones.length ? { garden: { ...garden, selected: null } } : null;
  }
  return null;
}

/** 把詩的文字（使用者可能改過）拆回一行一行。 */
export const poemFromText = (text) => sanitizeWork('poem', { lines: String(text ?? '').split(/\r?\n/) });

/**
 * 本機示範引擎。
 * generate({ mode, creativeBrief, seed }) → { mode, seed, brief, work, isDemo, source }
 * 同一組 mode、摘要與種子，永遠得到同一件作品。模式或種子不合法時丟出錯誤。
 */
export function createLocalArtEngine() {
  return {
    id: 'local',
    isDemo: true,
    async generate({ mode, creativeBrief, seed } = {}) {
      if (!Object.hasOwn(MODES, mode ?? '')) throw new Error('不認得的創作方式。');
      if (!isSeed(seed)) throw new Error('種子不合法。');
      const brief = sanitizeBrief(creativeBrief);
      const work = sanitizeWork(mode, MAKERS[mode](brief, rng(seed)));
      if (!work) throw new Error('這一次沒有排出東西，換一境試試。');
      return { mode, seed, brief, work, isDemo: true, source: '參參現代創作・本機示範' };
    },
  };
}

export function createArtEngine() {
  return createLocalArtEngine();
}

/** 一個新的種子（換一境用）。 */
export const freshSeed = (random = Math.random) => Math.floor(random() * 4294967296) >>> 0;
