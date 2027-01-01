// 共用素材契約與登錄表（Visual DNA，Issue #12）。
// 全站的圖像——檔案（主圖、之後點點交付的插畫）與程式畫的（庭園素材、意象示意、禪室的景）——
// 都整理成同一種紀錄，頁面只認紀錄，不認檔名：素材與內容節點分開，換素材不必改頁面程式。
// 欄位說明與登錄方式見 docs/VISUAL_DNA.md。純資料與純函式，瀏覽器與測試共用。
import { SAND_MODULES, STONE_KEYS, STYLES, isMonochrome, sandArt, stoneArt, SAND_BOX, STONE_BOX } from '../garden/atlas.js';
import { STONE_SHAPES } from '../garden/shapes.js';
import { SCENES, SCENE_BOX, SCENE_IDS, sceneMarks } from '../zen/scenes.js';
import { el } from './marks.js';
import { VISUAL_BOX, motifAlt, motifMarks } from './motifs.js';
import { MOTIF_KEYS, isMotif } from './vocab.js';

export const CATEGORIES = { hero: '主圖', stone: '石組', sand: '砂紋', motif: '意象示意', scene: '禪室的景', illustration: '插畫', museum: '館藏影像' };
/** 館方提供的原作影像：照原樣完整顯示，不疊紙紋、不裁切、不上動畫。 */
export const isMuseum = (asset) => asset?.category === 'museum';
/** final：正式素材。placeholder：暫用的示意，畫面上要標明，等正式素材替換。 */
export const STATUSES = { final: '正式', placeholder: '暫用示意' };
const SAND_LABELS = { rings: '繞石', lines: '直紋', waves: '波紋' };
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const FILE = /^assets\/[A-Za-z0-9/_-]+\.(svg|webp|png|jpg)$/;

/**
 * 把一筆素材整理成契約的樣子；不合格回傳 null。
 * 接受既有清單（assets/heroes/manifest.json、garden-atlas 的 manifest）的欄位名稱，不必重寫舊清單：
 * file → source、author／source／aiGenerated → provenance、placeholder → status、focus 沿用。
 */
/** 臨摹圖的固定標示。 */
export const TRACE_LABEL = '參參臨摹，不是原作影像';

export function normalizeAsset(raw, defaults = {}) {
  const a = { ...defaults, ...raw };
  if (typeof a.id !== 'string' || !ID.test(a.id)) return null;
  if (!Object.hasOwn(CATEGORIES, a.category)) return null;
  if (typeof a.alt !== 'string' || !a.alt.trim()) return null;
  if (typeof a.license !== 'string' || !a.license.trim()) return null;
  const source = typeof a.file === 'string' ? { type: 'file', path: a.file } : a.generator ? { type: 'generator', name: a.generator.name, key: a.generator.key ?? null } : null;
  if (!source) return null;
  if (source.type === 'file' && (!FILE.test(source.path) || source.path.includes('..'))) return null;
  if (source.type === 'generator' && !Object.hasOwn(GENERATORS, source.name)) return null;
  const author = a.provenance?.author ?? a.author;
  if (typeof author !== 'string' || !author.trim()) return null;
  const status = a.status ?? (a.placeholder ? 'placeholder' : 'final');
  if (!Object.hasOwn(STATUSES, status)) return null;
  const style = a.style ?? null;
  if (style !== null && !Object.hasOwn(STYLES, style)) return null;
  const focus = a.focus ?? { x: 50, y: 50 };
  const inRange = (v) => Number.isFinite(v) && v >= 0 && v <= 100;
  if (!inRange(focus.x) || !inRange(focus.y)) return null;
  return {
    id: a.id,
    category: a.category,
    motifs: [...new Set((Array.isArray(a.motifs) ? a.motifs : []).filter(isMotif))],
    style,
    source,
    alt: a.alt.trim(),
    provenance: { author: author.trim(), origin: String(a.provenance?.origin ?? a.source ?? '').trim(), aiGenerated: Boolean(a.provenance?.aiGenerated ?? a.aiGenerated) },
    license: a.license.trim(),
    status,
    focus: { x: focus.x, y: focus.y },
    // 館藏影像才有：原圖的寬高（照比例顯示用）與館方要求保留的 credit。
    ...(Number.isInteger(a.size?.w) && Number.isInteger(a.size?.h) && a.size.w > 0 && a.size.h > 0 && { size: { w: a.size.w, h: a.size.h } }),
    ...(typeof a.credit === 'string' && a.credit.trim() && { credit: a.credit.trim() }),
    // 不是館方拍的（舊圖錄的圖版）：畫面上不叫「館方影像」。只認這一種寫法。
    ...(a.category === 'museum' && a.imageLabel === '舊圖錄圖版' && { imageLabel: a.imageLabel }),
    // 參參臨摹（館藏清單裡的插畫，賽門 2026-12-09）：畫面上一定標「參參臨摹，不是原作影像」。
    ...(a.category === 'illustration' && a.label === TRACE_LABEL && { label: TRACE_LABEL }),
  };
}

/** 程式畫的素材：名稱 → { box, marks(key, { seed }) }。 */
export const GENERATORS = {
  stone: {
    box: { w: STONE_BOX, h: STONE_BOX },
    marks: (key, { style }) => stoneArt(style, key)?.map((b) => el('g', { transform: b.transform }, [b.rock, ...b.cut, ...b.grain])) ?? null,
  },
  sand: { box: SAND_BOX, marks: (key, { style }) => { const art = sandArt(style, key); return art ? [...art.rake, ...art.grain] : null; } },
  motif: { box: VISUAL_BOX, marks: (key, { style, seed }) => motifMarks(key, { style, seed }) },
  scene: { box: SCENE_BOX, marks: (key) => (Object.hasOwn(SCENES, key) ? sceneMarks(key) : null) },
};

const DOT = { author: '點點（Codex）', source: '參參專案原創參數化 SVG', license: '參參專案內部使用', aiGenerated: true };
// 意象示意與禪室的景：點點的手刻向量路徑（Issue #11 交付，src/visual/handcut-motifs.js），還在審查中，所以仍標暫用。
const HANDCUT = { author: '點點（Codex）', license: '參參專案內部使用', aiGenerated: true, placeholder: true };

/** 程式裡內建的素材：點點的庭園素材（36 石、18 砂紋），以及點點的手刻意象示意與禪室的景（審查中）。 */
export function builtinAssets() {
  const raw = [];
  for (const style of Object.keys(STYLES)) {
    for (const key of STONE_KEYS) {
      raw.push({ ...DOT, id: `stone-${style}-${key}`, category: 'stone', style, motifs: ['stone'], alt: `${STYLES[style].label}・${STONE_SHAPES[key].label}`, generator: { name: 'stone', key } });
    }
  }
  for (const style of Object.keys(STYLES)) {
    for (const key of SAND_MODULES) {
      raw.push({ ...DOT, id: `sand-${style}-${key}`, category: 'sand', style, motifs: ['water'], alt: `${STYLES[style].label}・${SAND_LABELS[key]}`, generator: { name: 'sand', key } });
    }
  }
  for (const key of MOTIF_KEYS) {
    raw.push({ ...HANDCUT, id: `motif-${key}`, category: 'motif', style: 'woodcut', motifs: [key], alt: motifAlt(key), source: 'src/visual/motifs.js', generator: { name: 'motif', key } });
  }
  for (const key of SCENE_IDS) {
    raw.push({ ...HANDCUT, id: `zen-scene-${key}`, category: 'scene', style: 'woodcut', motifs: [SCENES[key].visual], alt: SCENES[key].alt, source: 'src/zen/scenes.js', generator: { name: 'scene', key } });
  }
  return raw.map((a) => normalizeAsset(a));
}

/** 主圖清單（assets/heroes/manifest.json）的素材。 */
export const heroAssets = (manifest) => (manifest?.assets ?? []).map((a) => normalizeAsset(a, { category: 'hero' })).filter(Boolean);

/**
 * 登錄表。extra 是另外登錄的素材（主圖、assets/visual/manifest.json 裡點點交付的檔案）；
 * id 重複時後登錄的蓋掉先前的——所以正式素材用同一個 id 就能替換占位。
 */
export function createRegistry(extra = []) {
  const byId = new Map();
  for (const asset of [...builtinAssets(), ...extra]) if (asset) byId.set(asset.id, asset);
  const all = () => [...byId.values()];
  const find = ({ category, motif, style, status } = {}) =>
    all().filter((a) => (!category || a.category === category) && (!motif || a.motifs.includes(motif)) && (!style || a.style === style) && (!status || a.status === status));

  /**
   * 替一組意象找一張圖：依序看每個意象，先找正式的插畫，再找暫用的意象示意。
   * 找不到任何一個意象時用「空」。回傳 { asset, motif }。
   */
  function resolve(motifs = []) {
    const wanted = [...motifs.filter(isMotif), 'empty'];
    for (const status of ['final', 'placeholder']) {
      for (const motif of wanted) {
        const hit = find({ category: 'illustration', motif, status })[0] ?? (status === 'placeholder' ? byId.get(`motif-${motif}`) : null);
        if (hit) return { asset: hit, motif };
      }
    }
    return { asset: byId.get('motif-empty'), motif: 'empty' };
  }

  /** 覆蓋統計：各類有幾件、正式與暫用各幾件；每個意象有沒有圖、是不是正式的。 */
  function coverage() {
    const categories = {};
    for (const a of all()) {
      categories[a.category] ??= { total: 0, final: 0, placeholder: 0 };
      categories[a.category].total += 1;
      categories[a.category][a.status] += 1;
    }
    const motifs = Object.fromEntries(MOTIF_KEYS.map((key) => [key, resolve([key]).asset.status]));
    return { total: all().length, categories, motifs };
  }

  return { all, get: (id) => byId.get(id) ?? null, find, resolve, coverage };
}

/** 程式畫的素材畫出來：{ box, marks }；檔案素材或不認得的回傳 null。 */
export function renderAsset(asset, { seed = null } = {}) {
  if (asset?.source.type !== 'generator') return null;
  const generator = GENERATORS[asset.source.name];
  const marks = generator.marks(asset.source.key, { style: asset.style ?? 'woodcut', seed });
  return marks ? { box: generator.box, marks } : null;
}

export { isMonochrome };
