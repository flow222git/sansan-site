// 公開內容的讀取層。畫面只透過這裡取資料，不直接碰檔案路徑；
// 日後改成 API 或分片索引時，只需要換這一層。
import { guide } from '../reading/guide.js';
import { EDGE_TYPES, edgeLabel } from './schema.js';

export function createRepository({ fetchJson, base = 'data/' }) {
  let indexPromise;
  const nodeCache = new Map();

  function prepare(index) {
    // 清單優先顯示白話導讀，搜尋也保留舊摘要裡的詞。
    const descriptions = new Map(index.nodes.map(n => [n.id, n.summary]));
    index = { ...index, descriptions, nodes: index.nodes.map(n => guide[n.id] ? { ...n, summary: guide[n.id] } : n) };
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

  // 讀失敗不留著，下次再讀
  const load = () => (indexPromise ??= fetchJson(`${base}index.json`).then(prepare).catch((error) => { indexPromise = null; throw error; }));

  return {
    async listNodes({ type, query } = {}) {
      const { nodes, descriptions } = await load();
      const q = query?.trim().toLowerCase();
      return nodes.filter(
        (n) =>
          (!type || n.type === type) &&
          (!q || `${n.title}${n.summary}${descriptions.get(n.id)}`.toLowerCase().includes(q)),
      );
    },

    /**
     * 寺院清單。country、region、school 為篩選條件（school 傳 '' 代表「宗派待補」）；
     * query 比對名稱、摘要、地區、城市與宗派。塔頭可用 parentOf 取得所屬本山。
     */
    async listTemples({ country, region, school, query } = {}) {
      const { nodes, descriptions } = await load();
      const q = query?.trim().toLowerCase();
      return nodes.filter((n) => {
        const t = n.temple;
        if (!t) return false;
        if (country && t.country !== country) return false;
        if (region && t.region !== region) return false;
        if (school != null && (t.school ?? '') !== school) return false;
        return !q || [n.title, n.summary, descriptions.get(n.id), t.region, t.city, t.school].filter(Boolean).join(' ').toLowerCase().includes(q);
      });
    },

    /** 寺院的篩選選項：實際出現過的國家、地區、宗派，以及各自的數量。 */
    async templeFacets() {
      const { nodes } = await load();
      const count = (pick) => {
        const m = new Map();
        for (const n of nodes) if (n.temple) m.set(pick(n.temple), (m.get(pick(n.temple)) ?? 0) + 1);
        return [...m].map(([value, n]) => ({ value, count: n }));
      };
      return {
        countries: count((t) => t.country),
        regions: count((t) => t.region ?? '').filter((r) => r.value),
        schools: count((t) => t.school ?? ''),
      };
    },

    /** 庭園清單，附所在寺院（索引層資料）。style 為篩選條件，例如 'karesansui'。 */
    async listGardens({ style } = {}) {
      const { nodes, out, byId } = await load();
      return nodes
        .filter((n) => n.garden && (!style || n.garden.style === style))
        .map((n) => {
          const e = (out.get(n.id) ?? []).find((x) => x.type === 'garden_of');
          return { ...n, at: e ? byId.get(e.to) ?? null : null };
        });
    },

    /** 塔頭所屬的本山（索引層資料）；不是塔頭則為 null。 */
    async parentOf(id) {
      const { out, byId } = await load();
      const e = (out.get(id) ?? []).find((x) => x.type === 'subtemple_of');
      return e ? byId.get(e.to) ?? null : null;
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
     * 同一對節點兩個方向說的是同一件事時只列一次（語義不同則都保留）；
     * 已有具體語義時，不再重複列出一般的「相關」。
     */
    async getRelated(id) {
      const { byId, out, inc } = await load();
      const seen = new Set();
      const result = [];
      const add = (direction, type, otherId) => {
        // 以「畫面上會顯示的那句話」去重：對稱類型互指、或 A teaches B 與 B taught_by A，都只列一次。
        const key = `${edgeLabel(type, direction)}:${otherId}`;
        const other = byId.get(otherId);
        if (!other || otherId === id || seen.has(key)) return;
        seen.add(key);
        result.push({ direction, type, label: edgeLabel(type, direction), node: other });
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
