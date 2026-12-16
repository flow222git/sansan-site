// 禪室的景：純黑白、大片留白、每一景只有一個主要的意象。
// 由使用者自己手動換；程式不會依對談內容換景，也不自動輪播。
// 畫法來自全站共用的意象（src/visual/motifs.js）。
// 輸出是 { tag, attrs, children? } 的樹，由頁面用 DOM 建出來。純函式，瀏覽器與測試共用。
import { VISUAL_BOX, motifMarks } from '../visual/motifs.js';

export const SCENE_BOX = VISUAL_BOX;

/**
 * 景。visual 是它在共用意象詞彙（src/visual/vocab.js）裡的鍵。
 * motif 是它在「化境」可選意象裡對應的詞（沒有對應的是 null）：
 * 從禪室進化境時，會先幫使用者勾上他自己選的這一景，僅此而已。
 */
export const SCENES = {
  stone: { label: '石', alt: '伏石側面有疏密不同的刻痕，砂地留下近淺遠深的痕線', visual: 'stone', motif: 'stone' },
  sand: { label: '砂紋', alt: '砂紋由近處斜入，繞過中央空處，再從右側舒展', visual: 'water', motif: 'water' },
  moon: { label: '月', alt: '白月浮在微微缺刻的暗色夜幕，近處有擦過岸邊的水光', visual: 'moon', motif: 'moon' },
  tea: { label: '茶', alt: '厚沿粗陶碗偏坐在桌影中，碗腹有刀痕，熱氣斷續上升', visual: 'tea', motif: null },
  window: { label: '窗', alt: '暗牆的一扇略偏心圓窗，枝影從窗緣橫過', visual: 'window', motif: 'circle' },
  // 賽門 2026-12-08：「幫我做一個山在有無間」
  mountain: { label: '山在有無間', alt: '山的稜線，雲氣從山腰橫過', visual: 'mountain', motif: 'mountain' },
};
export const SCENE_IDS = Object.keys(SCENES);
export const DEFAULT_SCENE = 'stone';

export const sceneOrDefault = (id) => (typeof id === 'string' && Object.hasOwn(SCENES, id) ? id : DEFAULT_SCENE);

/** 手動換景：照固定的順序換到下一景，最後一景之後回到第一景。 */
export function nextScene(id) {
  return SCENE_IDS[(SCENE_IDS.indexOf(sceneOrDefault(id)) + 1) % SCENE_IDS.length];
}

/** 一景的全部元素：白紙，加上那一個意象。一律是黑白木版、標準樣子（不帶種子）。 */
export function sceneMarks(id) {
  return motifMarks(SCENES[sceneOrDefault(id)].visual, { style: 'woodcut', scene: true });
}
