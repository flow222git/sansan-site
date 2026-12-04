// 一入一境：每次進入首頁選一組圖文，避免與上次相同。

/** 正式發布只用已查核組合；原型階段可允許草稿（畫面上會標示）。 */
export function eligibleHeroes(heroes, { allowDraft = false } = {}) {
  return heroes.filter((h) => allowDraft || h.reviewStatus === 'verified');
}

/** 只有一組時無從避免重複，直接回傳該組。 */
export function pickHero(heroes, excludeId, random = Math.random) {
  if (!heroes.length) return null;
  const pool = heroes.length > 1 ? heroes.filter((h) => h.id !== excludeId) : heroes;
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
}
