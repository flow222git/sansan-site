// 坐一會兒也可以看畫（賽門 2026-12-07：「現在做了很多畫，坐一會兒應該可以拿一些顯示」）。
// 從「畫與故事」裡挑幾幅靜的，接在原本五個黑白的景後面；一樣由使用者自己在「境」裡挑，不自動輪播。
// 挑哪幾幅是 Claude Code 的草稿（畫面靜、留白多、沒有喝與棒的那幾幅），待點點看。只認這份名單與作品清單裡都有的。
// 純邏輯，瀏覽器與測試共用。
import { DEFAULT_SCENE, SCENE_IDS } from './scenes.js';

export const SIT_WORKS = ['work-03-cypress', 'work-01-zhaozhou-tea', 'work-14-mountain-is-mountain', 'work-08-xiangyan-bamboo', 'work-18-zhaozhou-bowl', 'work-15-oxherding-seeking', 'work-25-oxherding-riding-home', 'work-27-oxherding-both-forgotten', 'work-28-oxherding-return-to-source', 'work-32-thousand-rivers-moon', 'work-39-stone', 'work-36-one-lamp', 'work-40-snow-night', 'work-43-tea-zen', 'work-50-one-flower', 'work-57-wabi-bowl'];

/** 可以坐著看的畫：名單上有、清單裡也有的，照名單的順序。 */
export const sitWorks = (works) => SIT_WORKS.map((id) => (works ?? []).find((w) => w?.id === id)).filter(Boolean);

/** 換景的順序：五個景，再接著畫。 */
export const sitOrder = (works) => [...SCENE_IDS, ...sitWorks(works).map((w) => w.id)];

/** 記住的那一個還在不在；不在就回到預設的景。 */
export const sitOrDefault = (id, works) => (typeof id === 'string' && sitOrder(works).includes(id) ? id : DEFAULT_SCENE);

/** 下一個；最後一幅之後回到第一景。 */
export function nextSit(id, works) {
  const order = sitOrder(works);
  return order[(order.indexOf(sitOrDefault(id, works)) + 1) % order.length];
}
