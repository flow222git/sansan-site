// 建立在 PersonalStore 之上的個人功能：收藏、走過的路、偏好。

export function createFavorites(store, { now = () => new Date().toISOString() } = {}) {
  const KEY = 'favorites';
  const list = () => store.get(KEY, []);
  return {
    list,
    async has(id) {
      return (await list()).some((f) => f.id === id);
    },
    /** 回傳切換後是否為已收藏。 */
    async toggle(id) {
      const items = await list();
      const exists = items.some((f) => f.id === id);
      const next = exists ? items.filter((f) => f.id !== id) : [{ id, addedAt: now() }, ...items];
      await store.set(KEY, next);
      return !exists;
    },
  };
}

export function createHistory(store, { limit = 50, now = () => new Date().toISOString() } = {}) {
  const KEY = 'history';
  const list = () => store.get(KEY, []);
  return {
    list,
    /** 同一節點重複造訪只保留最近一次，並累計次數（供日後「重逢」使用）。 */
    async record(id) {
      const items = await list();
      const previous = items.find((h) => h.id === id);
      const entry = { id, visitedAt: now(), visits: (previous?.visits ?? 0) + 1 };
      await store.set(KEY, [entry, ...items.filter((h) => h.id !== id)].slice(0, limit));
    },
  };
}

export function createPrefs(store) {
  const key = (name) => `pref:${name}`;
  return {
    get: (name, fallback = null) => store.get(key(name), fallback),
    set: (name, value) => store.set(key(name), value),
  };
}
