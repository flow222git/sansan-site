// 禪室的景：純黑白、大片留白、每一景只有一個主要的意象。
// 由使用者自己手動換；程式不會依對談內容換景，也不自動輪播。
// 石與砂紋用點點的素材（src/garden/atlas.js）；月、茶、窗是 Claude Code 畫的占位，等點點的獨立素材。
// 輸出是 { tag, attrs, children? } 的樹，由頁面用 DOM 建出來。純函式，瀏覽器與測試共用。
import { sandArt, stoneArt } from '../garden/atlas.js';

export const SCENE_BOX = { w: 600, h: 400 };
const INK = '#111';
const PAPER = '#fff';
const el = (tag, attrs, children) => ({ tag, attrs, ...(children ? { children } : {}) });
const line = (d, width = 2) => el('path', { d, fill: 'none', stroke: INK, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });

/**
 * 景。motif 是它在「化境」意象詞彙裡對應的詞（沒有對應的是 null）：
 * 從禪室進化境時，會先幫使用者勾上他自己選的這一景，僅此而已。
 */
export const SCENES = {
  stone: {
    label: '石',
    alt: '一塊伏石，下面兩道砂線',
    motif: 'stone',
    marks: () => [
      el('g', { transform: 'translate(190 120) scale(2.2)' }, stoneArt('woodcut', 'low').map((b) => el('g', { transform: b.transform }, [b.rock, ...b.cut]))),
      line('M150 318H450'),
      line('M210 338H390', 1.6),
    ],
  },
  sand: {
    label: '砂紋',
    alt: '一圈一圈的砂紋，中間是空的',
    motif: 'water',
    marks: () => [el('g', { transform: 'translate(300 205) scale(2.5) translate(-100 -55)' }, sandArt('woodcut', 'rings').rake)],
  },
  moon: {
    label: '月',
    alt: '一輪月，下面一道斷開的橫線',
    motif: 'moon',
    marks: () => [el('circle', { cx: 372, cy: 150, r: 66, fill: PAPER, stroke: INK, 'stroke-width': 5 }), line('M120 300H300M330 300H480')],
  },
  tea: {
    label: '茶',
    alt: '一只茶碗，一縷熱氣',
    motif: null,
    marks: () => [
      el('path', { d: 'M228 222Q232 316 300 316Q368 316 372 222Z', fill: INK }),
      el('ellipse', { cx: 300, cy: 222, rx: 72, ry: 13, fill: PAPER, stroke: INK, 'stroke-width': 4 }),
      el('path', { d: 'M276 316H324V328H276Z', fill: INK }),
      line('M300 190Q286 168 300 148T298 106', 2.2),
      line('M170 342H430', 1.6),
    ],
  },
  window: {
    label: '窗',
    alt: '一扇圓窗，窗外一枝',
    motif: 'circle',
    marks: () => [
      el('circle', { cx: 300, cy: 200, r: 124, fill: PAPER, stroke: INK, 'stroke-width': 10 }),
      line('M222 262Q286 236 330 176', 3),
      line('M300 212L338 214M282 232L268 200', 2),
    ],
  },
};
export const SCENE_IDS = Object.keys(SCENES);
export const DEFAULT_SCENE = 'stone';

export const sceneOrDefault = (id) => (typeof id === 'string' && Object.hasOwn(SCENES, id) ? id : DEFAULT_SCENE);

/** 手動換景：照固定的順序換到下一景，最後一景之後回到第一景。 */
export function nextScene(id) {
  return SCENE_IDS[(SCENE_IDS.indexOf(sceneOrDefault(id)) + 1) % SCENE_IDS.length];
}

/** 一景的全部元素：白紙，加上那一個意象。 */
export function sceneMarks(id) {
  return [el('rect', { width: SCENE_BOX.w, height: SCENE_BOX.h, fill: PAPER }), ...SCENES[sceneOrDefault(id)].marks()];
}
