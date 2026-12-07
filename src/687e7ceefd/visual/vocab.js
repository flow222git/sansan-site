// 參參的共用意象詞彙（Visual DNA，Issue #12）。全站只有這一份：
// 禪室的景、化境的意象、隨意逛逛的示意圖都用這裡的鍵。
// 鍵一經建立不再更改；名稱是 Claude Code 的占位，由點點審定。
// 純資料，瀏覽器與測試共用。

/** kind：nature 是自然意象，abstract 是抽象符號。 */
export const MOTIFS = {
  stone: { label: '石', kind: 'nature' },
  water: { label: '水', kind: 'nature' },
  moon: { label: '月', kind: 'nature' },
  mountain: { label: '山', kind: 'nature' },
  cloud: { label: '雲', kind: 'nature' },
  bamboo: { label: '竹', kind: 'nature' },
  leaf: { label: '葉', kind: 'nature' },
  tea: { label: '茶', kind: 'nature' },
  window: { label: '窗', kind: 'nature' },
  circle: { label: '圓', kind: 'abstract' },
  empty: { label: '空', kind: 'abstract' },
};
export const MOTIF_KEYS = Object.keys(MOTIFS);
export const isMotif = (key) => typeof key === 'string' && Object.hasOwn(MOTIFS, key);

/** 種子：0 到 2³²−1 的整數。其他值一律不接受。 */
export const isSeed = (seed) => Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff;

/** 可重現的亂數（mulberry32）：同一個種子永遠得到同一串數字。 */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 把一段文字（例如節點的 id）變成種子：同一段文字永遠得到同一個種子（FNV-1a）。 */
export function seedFrom(text) {
  let hash = 0x811c9dc5;
  for (const ch of String(text)) {
    hash ^= ch.codePointAt(0);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}
