// 隨意逛逛的「相遇」：從索引裡挑一批混合媒介的節點。純邏輯，瀏覽器與測試共用。
// 不碰網路、不碰儲存；亂數由外部注入，方便測試。

/** 只有候選名稱、還沒有介紹內容的節點（索引標 stub）不拿來當相遇。 */
export const eligible = (nodes) => nodes.filter((n) => !n.stub);

function shuffle(list, random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 挑一批相遇。
 * - 同一批的 ID 不重複。
 * - seen 是這次瀏覽已經出現過的 ID：還有沒看過的就先用沒看過的；
 *   沒看過的不夠一批時，用看過的補滿，並從這一批重新開始記。
 * - 各類型輪流取，所以候選裡有幾種媒介，一批就盡量涵蓋幾種。
 * 回傳 { ids, seen }；seen 是更新後的紀錄，交給呼叫端保存。
 */
export function pickBatch(candidates, { size = 10, seen = [], random = Math.random } = {}) {
  const all = eligible(candidates);
  if (!all.length) return { ids: [], seen: [] };
  const known = new Set(all.map((n) => n.id));
  const seenSet = new Set(seen.filter((id) => known.has(id)));
  const fresh = all.filter((n) => !seenSet.has(n.id));
  const want = Math.min(size, all.length);

  const mixed = (pool, count) => {
    const groups = new Map();
    for (const n of shuffle(pool, random)) groups.set(n.type, [...(groups.get(n.type) ?? []), n]);
    const queues = shuffle([...groups.values()], random);
    const out = [];
    while (out.length < count && queues.some((q) => q.length)) {
      for (const q of queues) {
        if (q.length && out.length < count) out.push(q.shift());
      }
    }
    return out;
  };

  let picked = mixed(fresh, want);
  let nextSeen;
  if (picked.length < want) {
    // 沒看過的不夠了：用看過的補滿，紀錄從這一批重新開始。
    const taken = new Set(picked.map((n) => n.id));
    picked = [...picked, ...mixed(all.filter((n) => !taken.has(n.id)), want - picked.length)];
    nextSeen = picked.map((n) => n.id);
  } else {
    nextSeen = [...seenSet, ...picked.map((n) => n.id)];
  }
  // 排列時避免同類型連在一起（做得到的範圍內）。
  return { ids: spread(picked).map((n) => n.id), seen: nextSeen };
}

/** 盡量不讓同類型相鄰；做不到就維持原順序。 */
function spread(items) {
  const rest = [...items];
  const out = [];
  while (rest.length) {
    const last = out[out.length - 1]?.type;
    const i = rest.findIndex((n) => n.type !== last);
    out.push(...rest.splice(i < 0 ? 0 : i, 1));
  }
  return out;
}

/**
 * 替一批相遇安排版型，讓畫面不是一整排同樣的卡片。
 * features：[{ image, quote, inquiry }]（布林值，代表這個節點有沒有圖、原文、參究問題）。
 * 版型：image 大圖、quote 短句留白、inquiry 參究問題、plain 標題與摘要。
 * 圖最多 maxImages 張（目前都是占位圖，不讓畫面變成一堆占位框）。
 */
export function assignLayouts(features, { maxImages = 2 } = {}) {
  const ORDERS = [
    ['image', 'quote', 'inquiry'],
    ['inquiry', 'quote', 'image'],
    ['quote', 'image', 'inquiry'],
    [],
  ];
  let images = 0;
  let previous = null;
  return features.map((f, i) => {
    const order = ORDERS[i % ORDERS.length];
    const usable = order.filter((k) => f[k] && (k !== 'image' || images < maxImages));
    // 和前一張不同的版型優先。
    const layout = usable.find((k) => k !== previous) ?? usable[0] ?? 'plain';
    if (layout === 'image') images += 1;
    previous = layout;
    return layout;
  });
}

/**
 * 卡片頁的「隨處再參」：從這張卡再往哪裡去。
 * 優先用知識圖譜裡真正的關聯（edge）；沒有才用同類型的節點，並標明那只是策展上的鄰近。
 * related：[{ label, node }]；sameType：索引節點。回傳最多 count 筆 { node, reason, label }。
 */
export function nextEncounters({ id, related = [], sameType = [], count = 2, random = Math.random } = {}) {
  const out = [];
  const used = new Set([id]);
  for (const r of shuffle(related.filter((x) => !x.node.stub), random)) {
    if (out.length >= count) break;
    if (used.has(r.node.id)) continue;
    used.add(r.node.id);
    out.push({ node: r.node, reason: 'edge', label: r.label });
  }
  for (const n of shuffle(eligible(sameType), random)) {
    if (out.length >= count) break;
    if (used.has(n.id)) continue;
    used.add(n.id);
    out.push({ node: n, reason: 'same-type', label: null });
  }
  return out;
}
