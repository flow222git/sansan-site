// 公開內容的讀取層。畫面只透過這裡取資料，不直接碰檔案路徑；
// 日後改成 API 或分片索引時，只需要換這一層。
import { EDGE_TYPES } from './schema.js';

export function createRepository({ fetchJson, base = 'data/' }) {
  let indexPromise;
  const nodeCache = new Map();

  function prepare(index) {
    const byId = new Map(index.nodes.map((n) => [n.id, n]));
    const out = new Map();
    const inc = new Map();
    const push = (map, key, value) => {
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(value);
    };
    for (const e of index.edges) {
      push(out, e.from, e);
      push(inc, e.to, e);
    }
    // 舊 ID（別名）也找得到現行的卡。
    const resolve = (id) => byId.get(id) ?? byId.get(index.aliases?.[id]) ?? null;
    return { ...index, byId, out, inc, resolve };
  }

  const load = () => (indexPromise ??= fetchJson(`${base}index.json`).then(prepare));

  return {
    async listNodes({ type, query } = {}) {
      const { nodes } = await load();
      const q = query?.trim().toLowerCase();
      return nodes.filter(
        (n) =>
          (!type || n.type === type) &&
          (!q || `${n.title}${n.summary}`.toLowerCase().includes(q)),
      );
    },

    /** 索引層的輕量資料（標題、摘要、類型）；找不到的 id 會被略過。 */
    async entries(ids) {
      const { resolve } = await load();
      return ids.map(resolve).filter(Boolean);
    },

    /** 完整節點，開啟卡片時才載入。接受現行 ID 或別名。 */
    async getNode(id) {
      const entry = (await load()).resolve(id);
      if (!entry) return null;
      if (!nodeCache.has(entry.id)) nodeCache.set(entry.id, fetchJson(`${base}${entry.file}`));
      return nodeCache.get(entry.id);
    },

    /**
     * 雙向關聯：direction 為 out（由此出發）或 in（指向此處）。
     * 對稱類型兩端互指時只列一次；同一對節點已有具體語義時，不再重複列出一般的「相關」。
     */
    async getRelated(id) {
      const { byId, out, inc } = await load();
      const seen = new Set();
      const result = [];
      const add = (direction, type, otherId) => {
        const key = EDGE_TYPES[type]?.symmetric ? `${type}:${otherId}` : `${type}:${otherId}:${direction}`;
        const other = byId.get(otherId);
        if (!other || otherId === id || seen.has(key)) return;
        seen.add(key);
        result.push({ direction, type, node: other });
      };
      for (const e of out.get(id) ?? []) add('out', e.type, e.to);
      for (const e of inc.get(id) ?? []) add('in', e.type, e.from);
      const specific = new Set(result.filter((r) => !EDGE_TYPES[r.type]?.generic).map((r) => r.node.id));
      return result
        .filter((r) => !EDGE_TYPES[r.type]?.generic || !specific.has(r.node.id))
        .sort((a, b) => Number(!!EDGE_TYPES[a.type]?.generic) - Number(!!EDGE_TYPES[b.type]?.generic));
    },

    async heroes() {
      return (await load()).heroes;
    },
    async paths() {
      return (await load()).paths;
    },
    async getPath(id) {
      return (await load()).paths.find((p) => p.id === id) ?? null;
    },
    async asset(id) {
      return (await load()).assets[id] ?? null;
    },
    /** 圖譜、統計用：全部關聯。 */
    async edges() {
      return (await load()).edges;
    },
  };
}
