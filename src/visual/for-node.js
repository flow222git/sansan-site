// 替一個內容節點找一張圖（隨意逛逛的相遇卡用，Issue #11）。
// 節點不直接指向檔案：先對到意象（assets/visual/node-map.json），再由登錄表找圖。
// 所以點點補上正式圖、或改對應，都只動清單，不必改頁面程式。
// 純函式，瀏覽器與測試共用。
import { createRegistry, heroAssets, normalizeAsset, renderAsset } from './registry.js';
import { MOTIFS, isMotif, seedFrom } from './vocab.js';

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** 整理對應表：不認得的意象、格式不對的 id 一律丟掉。 */
export function normalizeNodeMap(raw) {
  const motifs = (list) => [...new Set((Array.isArray(list) ? list : []).filter(isMotif))];
  const nodes = {};
  for (const [id, value] of Object.entries(raw?.nodes ?? {})) {
    if (!ID.test(id)) continue;
    const asset = typeof value?.asset === 'string' && ID.test(value.asset) ? value.asset : null;
    const list = motifs(value?.motifs);
    if (asset || list.length) nodes[id] = { motifs: list, asset };
  }
  const types = {};
  for (const [type, list] of Object.entries(raw?.types ?? {})) {
    if (motifs(list).length) types[type] = motifs(list);
  }
  return { nodes, types };
}

/** 一個節點的意象（依序嘗試）：個別指定的優先；否則依類型，由節點 id 固定取一個；都沒有就是「空」。 */
export function motifsForNode(nodeMap, entry) {
  const own = Object.hasOwn(nodeMap.nodes, entry.id) ? nodeMap.nodes[entry.id].motifs : [];
  if (own.length) return own;
  const pool = Object.hasOwn(nodeMap.types, entry.type) ? nodeMap.types[entry.type] : [];
  return pool.length ? [pool[seedFrom(entry.id) % pool.length]] : ['empty'];
}

/**
 * 一個節點的圖。回傳：
 * - asset：登錄表裡的素材紀錄
 * - picture：{ box, marks }（程式畫的）或 null（檔案素材，用 asset.source.path）
 * - alt、placeholder（是不是暫用示意）、motif、seed
 * 同一個節點永遠得到同一張；不同節點的種子不同，所以同一個意象也各自不同。
 */
export function visualForNode({ registry, nodeMap }, entry) {
  const seed = seedFrom(entry.id);
  const named = Object.hasOwn(nodeMap.nodes, entry.id) ? registry.get(nodeMap.nodes[entry.id].asset ?? '') : null;
  const { asset, motif } = named ? { asset: named, motif: named.motifs[0] ?? null } : registry.resolve(motifsForNode(nodeMap, entry));
  const picture = renderAsset(asset, { seed });
  const placeholder = asset.status !== 'final';
  // 示意圖的替代文字說的是意象，不是這張卡的人物或寺院：不把示意當成史實。
  const alt = asset.category === 'motif' && motif ? `${MOTIFS[motif].label}（示意圖，暫用）` : `${asset.alt}${placeholder ? '（暫用）' : ''}`;
  return { asset, picture, alt, placeholder, motif, seed };
}

/** 從清單組出登錄表與對應表。任何一份讀不到或格式不對，就只用內建的素材，頁面照常。 */
export function buildVisuals({ heroes = null, delivered = null, nodeMap = null } = {}) {
  const extra = [...heroAssets(heroes), ...(Array.isArray(delivered?.assets) ? delivered.assets : []).map((a) => normalizeAsset(a)).filter(Boolean)];
  return { registry: createRegistry(extra), nodeMap: normalizeNodeMap(nodeMap) };
}
