// 意象的本地示意畫法：每個意象一張，畫在 600×400 的紙上，一張只有一個意象、大片留白。
// 石與水（砂紋）用點點的庭園素材（src/garden/atlas.js）；其餘是 Claude Code 畫的占位，
// 不是正式插畫，等點點的原創素材替換（登錄方式見 docs/VISUAL_DNA.md）。
// 同樣的意象、風格與種子，永遠畫出同一張；沒有給種子時畫的是標準樣子。
// 純函式，瀏覽器與測試共用。
import { DEFAULT_STYLE, SAND_MODULES, STONE_KEYS, STYLES, sandArt, stoneArt } from '../garden/atlas.js';
import { el } from './marks.js';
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
  moon({ v, ink, paper }) {
    const cx = v.between(200, 400, 372);
    const cy = v.between(120, 170, 150);
    const r = v.between(50, 76, 66);
    const full = v.pick([false, true, false], false);
    return [el('circle', { cx, cy, r, fill: full ? ink : paper, stroke: ink, 'stroke-width': 5 }), this.line('M120 300H300M330 300H480')];
  },
  mountain({ v, ink }) {
    const x = v.between(110, 190, 150);
    const h = v.between(120, 190, 160);
    const w = 300;
    const y = 300;
    const d = `M${x} ${y}L${x + w * 0.28} ${y - h * 0.62}L${x + w * 0.44} ${y - h * 0.5}L${x + w * 0.6} ${y - h}L${x + w * 0.82} ${y - h * 0.4}L${x + w} ${y}Z`;
    return [el('path', { d, fill: ink, stroke: ink, 'stroke-width': 3, 'stroke-linejoin': 'round' }), this.line('M120 322H480', 1.6)];
  },
  cloud({ v }) {
    const x = v.between(130, 220, 170);
    const y = v.between(130, 190, 160);
    return [0, 1, 2].map((i) => {
      const left = x + i * 26;
      const width = 260 - i * 50;
      return this.line(`M${left} ${y + i * 30}H${left + width * 0.45}M${left + width * 0.55} ${y + i * 30}H${left + width}`, 3);
    });
  },
  bamboo({ v }) {
    const count = v.between(2, 3, 2);
    const x = v.between(230, 330, 270);
    return Array.from({ length: count }, (_, i) => {
      const top = 70 + i * 34;
      const part = (330 - top) / 4;
      return this.line(Array.from({ length: 4 }, (_, k) => `M${x + i * 40} ${Math.round(top + k * part + 5)}V${Math.round(top + (k + 1) * part - 5)}`).join(''), 8 - i * 2);
    });
  },
  leaf({ v, ink, paper }) {
    const angle = v.between(-50, 50, 24);
    return [
      el('g', { transform: `rotate(${angle} 300 205)` }, [
        el('path', { d: 'M300 110Q384 190 300 300Q216 190 300 110Z', fill: ink }),
        el('path', { d: 'M300 132V284', fill: 'none', stroke: paper, 'stroke-width': 3, 'stroke-linecap': 'round' }),
      ]),
    ];
  },
  tea({ v, ink, paper }) {
    const dx = v.between(-60, 60, 0);
    return [
      el('g', { transform: `translate(${dx} 0)` }, [
        el('path', { d: 'M228 222Q232 316 300 316Q368 316 372 222Z', fill: ink }),
        el('ellipse', { cx: 300, cy: 222, rx: 72, ry: 13, fill: paper, stroke: ink, 'stroke-width': 4 }),
        el('path', { d: 'M276 316H324V328H276Z', fill: ink }),
        this.line('M300 190Q286 168 300 148T298 106', 2.2),
      ]),
      this.line('M170 342H430', 1.6),
    ];
  },
  window({ v, ink, paper }) {
    const frame = v.pick(['round', 'square'], 'round') === 'round'
      ? el('circle', { cx: 300, cy: 200, r: 124, fill: paper, stroke: ink, 'stroke-width': 10 })
      : el('rect', { x: 186, y: 86, width: 228, height: 228, fill: paper, stroke: ink, 'stroke-width': 10 });
    return [frame, this.line('M222 262Q286 236 330 176', 3), this.line('M300 212L338 214M282 232L268 200', 2)];
  },
  circle({ v, ink }) {
    const r = 118;
    const around = Math.round(2 * Math.PI * r);
    const gap = v.between(30, 90, 52);
    const angle = v.between(0, 359, 300);
    return [el('circle', { cx: 300, cy: 200, r, fill: 'none', stroke: ink, 'stroke-width': 14, 'stroke-linecap': 'round', 'stroke-dasharray': `${around - gap} ${gap}`, transform: `rotate(${angle} 300 200)` })];
  },
  empty({ v }) {
    const x = v.between(200, 340, 262);
    return [this.line(`M${x} 330H${x + 76}`, 2.4)];
  },
};

/**
 * 一張意象示意圖的全部元素：紙，加上那一個意象。
 * style 是庭園素材的風格（預設黑白木版）；seed 給了就有可重現的變化。
 * 不認得的意象回傳 null。
 */
export function motifMarks(motif, { style, seed = null } = {}) {
  if (!isMotif(motif)) return null;
  const name = styleOrDefault(style);
  const { ink, paper } = STYLES[name];
  const line = (d, width = 2) => el('path', { d, fill: 'none', stroke: ink, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const v = vary(seed);
  // 有種子時，整個意象在紙上的位置略有不同、可能左右相反：同一個意象用在不同的卡上，各自是不同的一張。
  const shift = isSeed(seed) ? { x: v.between(-24, 24, 0), y: v.between(-12, 12, 0), mirror: v.pick([false, true], false) } : null;
  const drawn = DRAW[motif].call({ line }, { style: name, ink, paper, v });
  const placed = shift ? [el('g', { transform: shift.mirror ? `translate(${VISUAL_BOX.w + shift.x} ${shift.y}) scale(-1 1)` : `translate(${shift.x} ${shift.y})` }, drawn)] : drawn;
  return [el('rect', { width: VISUAL_BOX.w, height: VISUAL_BOX.h, fill: paper }), ...placed];
}

/** 示意圖的替代文字。 */
export const motifAlt = (motif) => (isMotif(motif) ? `示意圖：${MOTIFS[motif].label}` : '');
