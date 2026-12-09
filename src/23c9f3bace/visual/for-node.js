// 替一個內容節點找一張圖（隨意逛逛的相遇卡用，Issue #11）。
// 對應表（assets/visual/node-map.json）可以替節點指定一張專屬的圖（素材 id），也保留意象作備援；
// 節點不直接指向檔案，一律經過登錄表。
// 所以點點補上正式圖、或改對應，都只動清單，不必改頁面程式。
// 純函式，瀏覽器與測試共用。
import { createRegistry, heroAssets, isMuseum, normalizeAsset, renderAsset, TRACE_LABEL } from './registry.js';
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
 * - alt、placeholder（還不是正式素材：暫用的示意，或審查中的版畫）、motif、seed
 * - site：寺院或庭園的圖。那是對卡文的策展轉譯，不是實景，畫面上要標明
 * - museum：館方提供的原作影像（館藏作品）。照原樣完整顯示，不疊紙紋、不裁切
 * - label：畫面上要標的字（沒有要標的是 null）
 * 同一個節點永遠得到同一張；不同節點的種子不同，所以同一個意象也各自不同。
 */
export function visualForNode({ registry, nodeMap }, entry, { dedicatedOnly = false } = {}) {
  const seed = seedFrom(entry.id);
  const named = Object.hasOwn(nodeMap.nodes, entry.id) ? registry.get(nodeMap.nodes[entry.id].asset ?? '') : null;
  if (dedicatedOnly && !named) return null;
  const { asset, motif } = named ? { asset: named, motif: named.motifs[0] ?? null } : registry.resolve(motifsForNode(nodeMap, entry));
  const picture = renderAsset(asset, { seed });
  const placeholder = asset.status !== 'final';
  const isMotifArt = asset.category === 'motif' && motif;
  const site = entry.type === 'temple' || entry.type === 'garden';
  // 示意圖的替代文字說的是意象，不是這張卡的人物或寺院：不把示意當成史實。
  // 寺院與庭園的圖一律標「策展示意」（素材自己的說明沒寫就補上）。
  const described = site && !isMotifArt && !asset.alt.includes('策展示意') ? `${asset.alt}（策展示意）` : asset.alt;
  // 「暫用」「審查中」的字樣依決策 E74 收起來了；placeholder 仍然回傳，資料沒有變。
  const alt = isMotifArt ? `${MOTIFS[motif].label}（示意圖）` : described;
  const museum = isMuseum(asset);
  const label = museum ? asset.imageLabel ?? '館方影像' : asset.label === TRACE_LABEL ? TRACE_LABEL : site && !isMotifArt ? '策展示意・不是實景' : null;
  return { asset, picture, alt, placeholder, motif, seed, site, museum, label };
}

/** 從清單組出登錄表與對應表。任何一份讀不到或格式不對，就只用內建的素材，頁面照常。 */
export function buildVisuals({ heroes = null, delivered = null, nodeMap = null, museum = null } = {}) {
  const listed = (manifest) => (Array.isArray(manifest?.assets) ? manifest.assets : []);
  // 館藏影像（assets/artworks/manifest.json）：清單裡每一筆自己寫明是哪張卡的圖（node），不必另外改對應表。
  const works = listed(museum).filter((a) => a?.category === 'museum' || (a?.category === 'illustration' && a?.label === TRACE_LABEL));
  const extra = [...heroAssets(heroes), ...[...listed(delivered), ...works].map((a) => normalizeAsset(a)).filter(Boolean)];
  const nodes = { ...Object.fromEntries(works.filter((a) => typeof a.node === 'string').map((a) => [a.node, { asset: a.id }])), ...(nodeMap?.nodes ?? {}) };
  return { registry: createRegistry(extra), nodeMap: normalizeNodeMap({ ...nodeMap, nodes }) };
}
