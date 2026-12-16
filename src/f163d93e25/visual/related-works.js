// 「有據的相關作品」：只沿資料裡寫明的關聯（edge）去找，而且對方要有自己的版畫。
// 不用標籤、不用同類型的鄰近、不為了串連而湊；找不到就是空的。純函式，瀏覽器與測試共用。
import { visualForNode } from './for-node.js';

export const MAX_RELATED_WORKS = 6;

/** 這個節點有沒有自己的圖（檔案素材：版畫，或館藏作品的館方影像）；有的話回傳 visualForNode 的結果，否則 null。 */
export function ownArt(visuals, entry) {
  const visual = visualForNode(visuals, entry, { dedicatedOnly: true });
  return ['illustration', 'museum'].includes(visual?.asset.category) && visual.asset.source.type === 'file' ? visual : null;
}

/**
 * related：repository.getRelated() 的結果（[{ label, node }]）。
 * 回傳 [{ node, label, visual }]：同一個節點只列一次（取排在前面、較具體的那條關聯）。
 */
export function relatedWorks(visuals, related, { max = MAX_RELATED_WORKS } = {}) {
  const seen = new Set();
  const works = [];
  for (const r of related) {
    if (works.length >= max) break;
    if (!r?.node || r.node.stub || seen.has(r.node.id)) continue;
    const visual = ownArt(visuals, r.node);
    if (!visual) continue;
    seen.add(r.node.id);
    works.push({ node: r.node, label: r.label, visual });
  }
  return works;
}
