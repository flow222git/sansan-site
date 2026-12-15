// 來路（點點 2026-12-07 回覆，Issue #15）：卡片與賞畫要記得是從哪裡進來的，主導覽亮哪一格跟著來路走。
// - 從「場」進來：網址帶 from=visit，亮「場」。
// - 從展覽或禪徑進來：網址帶 path，維持「念」。
// - 沒有來路（直接開連結）：寺院、庭園、館藏預設「場」，其他（公案、詩、概念…）維持「念」。
// 卡片與賞畫互跳時把來路帶著走。同一張卡只有一個 ID，不因來路分成兩張。
// 網址裡只有固定的字（from=visit）或展覽的固定 ID，沒有訪客輸入的東西。
import { href } from '../router.js';

const VISIT_TYPES = new Set(['temple', 'garden', 'artwork']);

/** 要帶到下一個連結的來路；沒有就回傳 undefined。 */
export function carry(query) {
  if (query?.from === 'visit') return { from: 'visit' };
  if (query?.path) return { path: query.path };
  return undefined;
}

/** 這張卡（或這幅畫）的頁面，主導覽亮哪一格：'temples'（場）或 'paths'（念）。 */
export function cardNav(query, node) {
  if (query?.from === 'visit') return 'temples';
  if (query?.path) return 'paths';
  return VISIT_TYPES.has(node?.type) ? 'temples' : 'paths';
}

/** 從場頁連出去的卡片連結都帶這個。 */
export const FROM_VISIT = { from: 'visit' };

// 直接開卡片或賞畫連結，沒有站內上一頁時仍有出口。
export function parentPage(query, node) {
  if (query?.path && /^[a-z0-9-]+$/.test(query.path)) return href(`path/${query.path}`);
  const lists = { temple: 'temples/list', garden: 'temples/gardens', artwork: 'temples/works' };
  return href(lists[node?.type] ?? (query?.from === 'visit' ? 'temples' : 'paths'));
}

export function goBack(ctx, query, node) {
  if (ctx.canGoBack) history.back();
  else location.replace(parentPage(query, node));
}
