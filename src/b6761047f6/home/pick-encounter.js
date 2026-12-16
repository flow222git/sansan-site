// 首頁的輪播池與挑選（決策 E109）：主圖 14 張＋插畫 56 幅，進來後隨機輪播五幅，避開最近看過的。
// 最近看過的只存在這台裝置（prefs），不上傳。

export const RECENT_MAX = 20;
export const SHOW_COUNT = 5;

/** 池：主圖照舊；插畫只收有那一句（copy.line）的。每一項是 { kind, id, hero | work }。 */
export function homePool(heroes, works) {
  return [
    ...heroes.map((hero) => ({ kind: 'hero', id: hero.id, hero })),
    ...works.filter((work) => typeof work.copy?.line === 'string' && work.copy.line.trim()).map((work) => ({ kind: 'work', id: work.id, work })),
  ];
}

/** 讀最近看過的 id（新的在前）；只有舊的 lastHeroId 時把它當成最近一筆。 */
export function readRecent(recent, lastHeroId) {
  if (Array.isArray(recent)) return recent.filter((x) => typeof x === 'string').slice(0, RECENT_MAX);
  return typeof lastHeroId === 'string' ? [lastHeroId] : [];
}

/** 把剛看過的放到最前面，去掉重複，最多留 RECENT_MAX 筆。 */
export function pushRecent(recent, id) {
  return [id, ...recent.filter((x) => x !== id)].slice(0, RECENT_MAX);
}

/**
 * 挑 n 幅，彼此不重複。先從沒在最近名單裡的挑；不夠時才從最近名單裡最舊的補。
 * 池比 n 小時有幾幅就回幾幅。
 */
export function pickSequence(pool, recent, n = SHOW_COUNT, random = Math.random) {
  const seen = new Set(recent);
  const fresh = shuffle(pool.filter((x) => !seen.has(x.id)), random);
  if (fresh.length >= n) return fresh.slice(0, n);
  const oldestFirst = [...recent].reverse();
  const refill = oldestFirst.map((id) => pool.find((x) => x.id === id)).filter(Boolean);
  return [...fresh, ...refill].slice(0, n);
}

function shuffle(list, random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
