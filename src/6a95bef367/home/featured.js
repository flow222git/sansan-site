// 本期策展：首頁第一眼固定是哪一組主圖、帶哪一條禪徑。
// 資料在 data/guide/featured.json，點點可以直接改；這裡只判斷「現在有沒有效」。

export const FEATURED_DATA = 'data/guide/featured.json';

/** 以本地時間取 YYYY-MM-DD，和資料檔的日期直接比字串。 */
export function localDay(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * 這一期在 today 是否有效，以及對應的主圖。
 * 只在日期內（含頭含尾）、且主圖在可顯示的名單裡才回傳；其餘一律 null，首頁就回到隨機。
 */
export function activeFeatured(featured, heroes, today = localDay()) {
  if (!featured?.hero) return null;
  if (featured.from && today < featured.from) return null;
  if (featured.until && today > featured.until) return null;
  const hero = heroes.find((h) => h.id === featured.hero);
  return hero ? { hero, path: featured.path ?? null } : null;
}

/** 參頁十二展的櫥窗順序（data/guide/exhibits.json，點點可以直接改）。 */
export const EXHIBITS_DATA = 'data/guide/exhibits.json';

/** 照 order 排；沒列到的照原本的先後排在後面。order 不是陣列就原樣回傳。 */
export function inOrder(exhibits, order) {
  if (!Array.isArray(order)) return exhibits;
  const at = (p) => { const i = order.indexOf(p.id); return i < 0 ? order.length : i; };
  return exhibits.map((p, i) => [p, i]).sort((a, b) => at(a[0]) - at(b[0]) || a[1] - b[1]).map(([p]) => p);
}
