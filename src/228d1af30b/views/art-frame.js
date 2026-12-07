// 一張圖外面那一層，和 img 的寬高。
// 版畫與示意圖疊手做紙的紙紋（.paper，決策 E88）。
// 館藏作品的館方影像不疊：保留原色、方向、比例、裝裱與完整邊緣，不裁切、不上動畫（點點 2026-12-07 訪第一批整合稿 4.2）。
import { h } from '../ui/dom.js';

/** 包住 img 的那一層。tag 預設 span；extra 是另外要加的 class。 */
export function artFrame(visual, child, { tag = 'span', extra = '', attrs = {} } = {}) {
  const kind = visual.museum ? 'museum-image' : 'paper';
  return h(tag, { ...attrs, class: [extra, kind].filter(Boolean).join(' ') }, child);
}

/** img 的 width／height：館方影像用原圖的尺寸（照比例），其他用版畫固定的 3:2。 */
export function artSize(visual, fallback = { w: 600, h: 400 }) {
  const { w, h: height } = visual.asset.size ?? fallback;
  return { width: String(w), height: String(height) };
}
