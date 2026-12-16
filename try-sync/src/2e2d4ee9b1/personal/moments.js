// 拾禪：自己拾起的片刻（一張照片、幾個字，或兩者）。
// 私人資料：只存在這台裝置的瀏覽器裡（IndexedDB），不進 data/、不進 Git、不上傳、不送給 AI。
// 照片比收藏清單大得多，放不進 localStorage，所以另用一個 adapter；
// 介面只有 all / put / delete / clear 四個 async 方法，日後要同步時換掉 adapter 即可。

export const MAX_TEXT = 2000;
/** 照片存檔前縮到長邊不超過這個像素數。 */
export const MAX_EDGE = 1600;
/** 選進來的原始檔上限；超過就請使用者換一張。 */
export const MAX_FILE_BYTES = 30 * 1024 * 1024;

/** 等比例縮小到長邊不超過 max；本來就比較小的不放大。尺寸不合理時回傳 null。 */
export function fitWithin(width, height, max = MAX_EDGE) {
  if (!(width > 0 && height > 0 && max > 0)) return null;
  const k = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)) };
}

export class MemoryMomentAdapter {
  name = 'memory';
  #map = new Map();
  async all() {
    return [...this.#map.values()];
  }
  async put(record) {
    this.#map.set(record.id, record);
  }
  async delete(id) {
    this.#map.delete(id);
  }
  async clear() {
    this.#map.clear();
  }
}

/** 瀏覽器的 IndexedDB。照片以 Blob 直接存放。 */
export class IndexedDbMomentAdapter {
  name = 'indexedDB';
  #db;
  constructor(db) {
    this.#db = db;
  }
  /** 開啟資料庫；瀏覽器不允許（例如某些無痕模式）時會丟出錯誤，由呼叫端改用 MemoryMomentAdapter。 */
  static open(idb, name = 'sansan-moments') {
    return new Promise((resolve, reject) => {
      const req = idb.open(name, 1);
      req.onupgradeneeded = () => req.result.createObjectStore('moments', { keyPath: 'id' });
      req.onsuccess = () => resolve(new IndexedDbMomentAdapter(req.result));
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('blocked'));
    });
  }
  #run(mode, work) {
    return new Promise((resolve, reject) => {
      const tx = this.#db.transaction('moments', mode);
      const req = work(tx.objectStore('moments'));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }
  all() {
    return this.#run('readonly', (s) => s.getAll());
  }
  async put(record) {
    await this.#run('readwrite', (s) => s.put(record));
  }
  async delete(id) {
    await this.#run('readwrite', (s) => s.delete(id));
  }
  async clear() {
    await this.#run('readwrite', (s) => s.clear());
  }
}

const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v ?? '');
let counter = 0;
const defaultId = () => `m-${Date.now().toString(36)}-${(counter += 1).toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function createMoments(adapter, { now = () => new Date().toISOString(), makeId = defaultId } = {}) {
  /** 新的在前。 */
  async function list() {
    return (await adapter.all()).sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
  }
  return {
    adapterName: adapter.name,
    persistent: adapter.name !== 'memory',
    list,
    async count() {
      return (await adapter.all()).length;
    },
    /**
     * 拾起一則。照片與文字至少要有一樣。
     * photo：已經縮小、重新存檔過的圖（Blob）；pickedOn：YYYY-MM-DD 或 null；
     * nodeId：在哪一張卡（例如某座寺院）旁邊拾的，可沒有。
     */
    async add({ text = '', photo = null, pickedOn = null, nodeId = null } = {}) {
      const clean = String(text ?? '').trim().slice(0, MAX_TEXT);
      if (!clean && !photo) throw new Error('請至少留下一張照片或幾個字。');
      const record = {
        id: makeId(),
        text: clean,
        photo: photo ?? null,
        pickedOn: isDate(pickedOn) ? pickedOn : null,
        nodeId: typeof nodeId === 'string' && /^[a-z0-9-]+$/.test(nodeId) ? nodeId : null,
        createdAt: now(),
      };
      await adapter.put(record);
      return record;
    },
    async remove(id) {
      await adapter.delete(id);
    },
    async clearAll() {
      await adapter.clear();
    },
    /** 匯出（使用者自己帶走）。encodePhoto 把照片轉成可以放進 JSON 的字串；沒給就只標記有照片。 */
    async exportAll({ encodePhoto } = {}) {
      const out = [];
      for (const m of await list()) {
        out.push({ ...m, photo: m.photo ? (encodePhoto ? await encodePhoto(m.photo) : '[photo]') : null });
      }
      return out;
    },
  };
}
