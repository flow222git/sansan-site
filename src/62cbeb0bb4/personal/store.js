// 個人資料儲存抽象層。
//
// 畫面與功能只認得 PersonalStore；實際存到哪裡由 adapter 決定。
// Phase 1 用 LocalStorageAdapter。日後要跨裝置同步，只需新增一個實作
// 相同四個 async 方法（get / set / remove / keys）的 adapter。
// 每筆紀錄都帶 updatedAt，供未來同步時判斷新舊。
//
// 個人資料只存在使用者的裝置上，不與 data/ 的公開內容混存，也不進 Git。

export class MemoryAdapter {
  name = 'memory';
  #map = new Map();
  async get(key) {
    return this.#map.has(key) ? structuredClone(this.#map.get(key)) : null;
  }
  async set(key, record) {
    this.#map.set(key, structuredClone(record));
  }
  async remove(key) {
    this.#map.delete(key);
  }
  async keys() {
    return [...this.#map.keys()];
  }
}

export class LocalStorageAdapter {
  name = 'localStorage';
  #storage;
  #prefix;
  constructor(storage, prefix = 'sansan:v1:') {
    this.#storage = storage;
    this.#prefix = prefix;
    // 無痕模式或停用儲存時會在這裡丟出錯誤，由呼叫端改用 MemoryAdapter。
    const probe = `${prefix}__probe`;
    storage.setItem(probe, '1');
    storage.removeItem(probe);
  }
  async get(key) {
    const raw = this.#storage.getItem(this.#prefix + key);
    if (raw === null) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  async set(key, record) {
    this.#storage.setItem(this.#prefix + key, JSON.stringify(record));
  }
  async remove(key) {
    this.#storage.removeItem(this.#prefix + key);
  }
  async keys() {
    const keys = [];
    for (let i = 0; i < this.#storage.length; i += 1) {
      const k = this.#storage.key(i);
      if (k.startsWith(this.#prefix)) keys.push(k.slice(this.#prefix.length));
    }
    return keys;
  }
}

export function createPersonalStore(adapter, { now = () => new Date().toISOString() } = {}) {
  return {
    adapterName: adapter.name,
    persistent: adapter.name !== 'memory',
    async get(key, fallback = null) {
      const record = await adapter.get(key);
      return record ? record.value : fallback;
    },
    async set(key, value) {
      await adapter.set(key, { value, updatedAt: now() });
    },
    async remove(key) {
      await adapter.remove(key);
    },
    /** 匯出全部個人資料（使用者可自行帶走）。 */
    async exportAll() {
      const data = {};
      for (const key of await adapter.keys()) data[key] = await adapter.get(key);
      return { app: 'sansan', schemaVersion: 1, exportedAt: now(), data };
    },
    /** 刪除全部個人資料。 */
    async clearAll() {
      for (const key of await adapter.keys()) await adapter.remove(key);
    },
  };
}
