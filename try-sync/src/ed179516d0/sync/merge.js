// 跨裝置同步的合併規則（純函式，不碰網路與儲存）。
//
// 個人資料攤平成一筆一筆的「項目」再比對：清單（收藏、足跡…）裡每一項各自一筆，其餘的鍵整個算一筆。
// 每次同步完，記下當時每一筆的指紋（base）。下次同步用「本機、雲端、上次」三方比對：
//   只有一邊有、上次也沒有 → 新增的，留下；上次有、現在一邊沒了 → 那一邊刪掉的，另一邊跟著刪
//   （除非另一邊在那之後又改過，就留下改過的）；兩邊都改過 → 時間晚的為準。
// 所以第一次登入（沒有 base）時兩邊的資料都會留下。

/** 清單型的鍵：time 是每一項用來排序、比新舊的欄位；limit 是清單上限。 */
export const LISTS = {
  readingNotes: { time: 'updatedAt' },
  favorites: { time: 'addedAt' },
  history: { time: 'visitedAt', limit: 50 },
  footprints: { time: 'updatedAt' },
  artworks: { time: 'createdAt', limit: 60 },
  myGardenAlbum: { time: null },
};

/** 不同步的鍵：偏好與同意紀錄留在各自的裝置。 */
export const skipKey = (key) => key.startsWith('pref:');

/** 內容指紋：只用來判斷「有沒有變」，不是安全用途。 */
export function hash(value) {
  const s = JSON.stringify(value) ?? '';
  let a = 5381;
  let b = 52711;
  for (let i = 0; i < s.length; i += 1) {
    const c = s.charCodeAt(i);
    a = ((a * 33) ^ c) >>> 0;
    b = ((b * 31) + c) >>> 0;
  }
  return `${s.length.toString(36)}-${a.toString(36)}-${b.toString(36)}`;
}

const SEP = '~';
const itemId = (item) => (item && typeof item.id === 'string' && item.id ? item.id : `h-${hash(item)}`);

/** records：{ 鍵: { value, updatedAt } } → Map(項目 id → { key, value, time, ord })。 */
export function flatten(records) {
  const flat = new Map();
  for (const [key, record] of Object.entries(records)) {
    if (skipKey(key) || !record) continue;
    const list = LISTS[key];
    if (list && Array.isArray(record.value)) {
      record.value.forEach((item, ord) => {
        if (item === null || typeof item !== 'object') return;
        const time = (list.time && typeof item[list.time] === 'string' ? item[list.time] : '') || '';
        flat.set(`${key}${SEP}${itemId(item)}`, { key, value: item, time, ord });
      });
    } else if (!list) {
      flat.set(key, { key, value: record.value, time: record.updatedAt ?? '', ord: 0 });
    }
  }
  return flat;
}

/** 項目 id 屬於哪個鍵。 */
export function keyOf(id) {
  const i = id.indexOf(SEP);
  const head = i < 0 ? id : id.slice(0, i);
  return i >= 0 && LISTS[head] ? head : id;
}

/** Map(項目) → { 鍵: { value, updatedAt } }。清單照時間新的在前；沒有時間欄位的照原本順序。 */
export function unflatten(flat) {
  const lists = new Map();
  const out = {};
  for (const [id, entry] of flat) {
    const key = keyOf(id);
    if (LISTS[key]) {
      if (!lists.has(key)) lists.set(key, []);
      lists.get(key).push(entry);
    } else {
      out[key] = { value: entry.value, updatedAt: entry.time || '' };
    }
  }
  for (const [key, entries] of lists) {
    const { time, limit } = LISTS[key];
    entries.sort((a, b) => (time && a.time !== b.time ? (a.time < b.time ? 1 : -1) : a.ord - b.ord));
    const kept = limit ? entries.slice(0, limit) : entries;
    out[key] = { value: kept.map((e) => e.value), updatedAt: kept.reduce((m, e) => (e.time > m ? e.time : m), '') };
  }
  return out;
}

/**
 * 三方合併。local／remote：Map(id → { key, value, time, ord })；base：{ id: 指紋 }。
 * 回傳 merged（合併後的全部項目）、push（要寫到雲端的 id）、drop（要從雲端刪掉的 id）、
 * localChanged（本機的內容是否因此改變）。
 */
export function mergeFlat(local, remote, base = {}) {
  const merged = new Map();
  const push = [];
  const drop = [];
  let localChanged = false;
  const ids = new Set([...local.keys(), ...remote.keys()]);
  let tail = local.size;
  for (const id of ids) {
    const l = local.get(id);
    const r = remote.get(id);
    const b = base[id];
    const lh = l ? hash(l.value) : null;
    const rh = r ? hash(r.value) : null;
    if (l && r) {
      if (lh === rh) merged.set(id, l);
      else if (b !== undefined && lh === b) { merged.set(id, { ...r, ord: l.ord }); localChanged = true; }
      else if (b !== undefined && rh === b) { merged.set(id, l); push.push(id); }
      else if (l.time > r.time) { merged.set(id, l); push.push(id); }
      else { merged.set(id, { ...r, ord: l.ord }); localChanged = true; }
    } else if (l) {
      // 雲端沒有：上次有、本機之後沒改過 → 是別台刪的，本機跟著刪；否則是本機新增或改過的，推上去。
      if (b !== undefined && lh === b) localChanged = true;
      else { merged.set(id, l); push.push(id); }
    } else {
      // 本機沒有：上次有、雲端之後沒改過 → 是本機刪的，雲端跟著刪；否則是別台新增或改過的，拉下來。
      if (b !== undefined && rh === b) drop.push(id);
      else { merged.set(id, { ...r, ord: (tail += 1) }); localChanged = true; }
    }
  }
  return { merged, push, drop, localChanged };
}

/** 合併後的指紋表，存起來當下一次的 base。skip：這次沒寫成功的 id，不記，下次再試。 */
export function baseOf(merged, skip = []) {
  const out = {};
  const skipped = new Set(skip);
  for (const [id, entry] of merged) if (!skipped.has(id)) out[id] = hash(entry.value);
  return out;
}

/**
 * 拾禪的片刻不會被修改，只有新增與刪除，所以只比 id。
 * 回傳 upload（本機有、要傳上去）、download（雲端有、要拉下來）、removeLocal、removeRemote。
 */
export function mergeIds(localIds, remoteIds, baseIds = []) {
  const L = new Set(localIds);
  const R = new Set(remoteIds);
  const B = new Set(baseIds);
  const upload = [];
  const download = [];
  const removeLocal = [];
  const removeRemote = [];
  for (const id of L) if (!R.has(id)) (B.has(id) ? removeLocal : upload).push(id);
  for (const id of R) if (!L.has(id)) (B.has(id) ? removeRemote : download).push(id);
  return { upload, download, removeLocal, removeRemote };
}
