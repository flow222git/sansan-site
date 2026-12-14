// 意象的本地示意畫法：每個意象一張，畫在 600×400 的紙上，一張只有一個意象、大片留白。
// 一般石、砂紋意象沿用庭園素材。禪室景與其餘意象採用手刻路徑。
// 同樣的意象、風格與種子，永遠畫出同一張；沒有給種子時畫的是標準樣子。
// 純函式，瀏覽器與測試共用。
import { DEFAULT_STYLE, SAND_MODULES, STONE_KEYS, STYLES, sandArt, stoneArt } from '../garden/atlas.js';
import { el } from './marks.js';
import { drawHandcutMotif } from './handcut-motifs.js';
import { MOTIFS, isMotif, isSeed, rng } from './vocab.js';

export const VISUAL_BOX = { w: 600, h: 400 };
export const styleOrDefault = (style) => (typeof style === 'string' && Object.hasOwn(STYLES, style) ? style : DEFAULT_STYLE);

/** 變化：有種子就照種子取值，沒有種子一律回傳標準值。取值的順序固定，所以結果可重現。 */
function vary(seed) {
  const random = isSeed(seed) ? rng(seed) : null;
  return {
    pick: (list, standard) => (random ? list[Math.floor(random() * list.length)] : standard),
    between: (min, max, standard) => (random ? Math.round(min + random() * (max - min)) : standard),
  };
}

const DRAW = {
  stone({ style, v }) {
    const shape = v.pick(STONE_KEYS, 'low');
    const dx = v.between(-40, 40, 0);
    return [
      el('g', { transform: `translate(${190 + dx} 120) scale(2.2)` }, stoneArt(style, shape).map((b) => el('g', { transform: b.transform }, [b.rock, ...b.cut]))),
      this.line(`M${150 + dx} 318H${450 + dx}`),
      this.line(`M${210 + dx} 338H${390 + dx}`, 1.6),
    ];
  },
  water({ style, v }) {
    return [el('g', { transform: 'translate(300 205) scale(2.5) translate(-100 -55)' }, sandArt(style, v.pick(SAND_MODULES, 'rings')).rake)];
  },
};

/**
 * 一張意象示意圖的全部元素：紙，加上那一個意象。
 * style 是庭園素材的風格（預設黑白木版）；seed 給了就有可重現的變化。
 * 不認得的意象回傳 null。
 */
export function motifMarks(motif, { style, seed = null, scene = false } = {}) {
  if (!isMotif(motif)) return null;
  const name = styleOrDefault(style);
  const { ink, paper } = STYLES[name];
  const line = (d, width = 2) => el('path', { d, fill: 'none', stroke: ink, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const v = vary(seed);
  // 有種子時，整個意象在紙上的位置略有不同、可能左右相反：同一個意象用在不同的卡上，各自是不同的一張。
  const shift = isSeed(seed) ? { x: v.between(-24, 24, 0), y: v.between(-12, 12, 0), mirror: v.pick([false, true], false) } : null;
  const drawingKey = scene && motif === 'stone' ? 'zenStone' : scene && motif === 'water' ? 'zenSand' : motif;
  const drawn = drawHandcutMotif(drawingKey, {ink,paper}) ?? DRAW[motif].call({ line }, { style: name, v });
  const placed = shift ? [el('g', { transform: shift.mirror ? `translate(${VISUAL_BOX.w + shift.x} ${shift.y}) scale(-1 1)` : `translate(${shift.x} ${shift.y})` }, drawn)] : drawn;
  return [el('rect', { width: VISUAL_BOX.w, height: VISUAL_BOX.h, fill: paper }), ...placed];
}

/** 示意圖的替代文字。 */
export const motifAlt = (motif) => (isMotif(motif) ? `示意圖：${MOTIFS[motif].label}` : '');
