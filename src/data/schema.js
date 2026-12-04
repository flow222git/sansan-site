// 資料契約：節點類型、審查狀態、關聯語義與驗證。
// 純邏輯，瀏覽器與 Node（測試、索引與匯入工具）共用。

export const NODE_TYPES = {
  concept: { dir: 'concepts', label: '概念', hall: '藏經閣' },
  text: { dir: 'texts', label: '典籍', hall: '藏經閣' },
  master: { dir: 'masters', label: '人物', hall: '祖師堂' },
  koan: { dir: 'koans', label: '公案', hall: '公案林' },
  poem: { dir: 'poems', label: '詩偈', hall: '詩文亭' },
  painting: { dir: 'paintings', label: '禪畫', hall: '墨境' },
  culture: { dir: 'culture', label: '文化', hall: '墨境' },
  practice: { dir: 'practices', label: '修習', hall: '禪修堂' },
};

export const REVIEW_STATUS = {
  draft: '草稿・未查核',
  draft_pending_primary_check: '草稿・待原典查核',
  needs_review: '待審查',
  verified: '已查核',
};

// 有方向、有語義的關聯。label 用於「由此出發」，inverse 用於「指向此處」。
// symmetric 的類型不分方向，兩端互指時只顯示一次。
export const EDGE_TYPES = {
  teacher_of: { label: '弟子', inverse: '師承' },
  authored_by: { label: '作者', inverse: '作品' },
  appears_in: { label: '出現於', inverse: '收錄' },
  illustrates: { label: '呈現', inverse: '見於' },
  responds_to: { label: '回應', inverse: '引出' },
  contrasts_with: { label: '對照', inverse: '對照', symmetric: true },
  // 尚未標明語義的一般關聯。點點種子資料的 related 皆屬此類。
  associated_with: { label: '相關', inverse: '相關', symmetric: true, generic: true },
};

export const FACETS = ['禪理', '禪語', '禪文', '禪象', '禪境', '禪行', '禪身', '禪觀'];
export const DEPTHS = ['short', 'medium', 'deep'];
export const CITATION_TYPES = ['quote', 'paraphrase'];
export const PROVENANCE = ['diandian-seed-0.1', 'claude-demo'];

// ID 一經建立不再更改。點點的種子 ID（例如 chan、koan-mu）原樣沿用，不強制類型前綴。
const ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const isText = (v) => typeof v === 'string' && v.trim().length > 0;
const isId = (v) => isText(v) && ID_PATTERN.test(v);
const optionalText = (v) => v == null || isText(v);

export function validateRelations(relations, where, errors) {
  if (!Array.isArray(relations)) return errors.push(`${where}: relations 必須是陣列`);
  for (const r of relations) {
    if (!EDGE_TYPES[r?.type]) errors.push(`${where}: 未知關聯類型 ${r?.type}`);
    if (!isText(r?.target)) errors.push(`${where}: 關聯缺少 target`);
  }
}

export function validateNode(node) {
  const errors = [];
  const where = node?.id ?? '(無 id)';
  if (!isId(node?.id)) errors.push(`${where}: id 格式不符`);
  if (!NODE_TYPES[node?.type]) errors.push(`${where}: 未知類型 ${node?.type}`);
  for (const key of ['title', 'summary', 'inquiry']) {
    if (!isText(node?.[key])) errors.push(`${where}: 缺少 ${key}`);
  }
  if (!REVIEW_STATUS[node?.reviewStatus]) errors.push(`${where}: reviewStatus 不合法`);
  if (node?.original !== null && !isText(node?.original?.text)) {
    errors.push(`${where}: original 需為 null 或含 text`);
  }
  for (const depth of DEPTHS) {
    if (typeof node?.reading?.[depth] !== 'string') errors.push(`${where}: reading.${depth} 需為字串`);
  }
  if (!isText(node?.reading?.short)) errors.push(`${where}: reading.short 不可空白`);
  if (node?.outline != null && !isText(node.outline.prompt)) errors.push(`${where}: outline 需含 prompt`);
  if (!optionalText(node?.readingNote)) errors.push(`${where}: readingNote 需為文字`);
  if (!Array.isArray(node?.sources)) errors.push(`${where}: sources 必須是陣列`);
  else {
    for (const s of node.sources) {
      if (!isText(s?.work)) errors.push(`${where}: 來源缺少 work`);
      if (!CITATION_TYPES.includes(s?.citationType)) errors.push(`${where}: 來源 citationType 不合法`);
    }
    // 已查核的節點必須有可追溯來源與查核日期。
    if (node.reviewStatus === 'verified') {
      if (!node.sources.length || node.sources.some((s) => !isText(s.checkedAt))) {
        errors.push(`${where}: verified 節點的每個來源都需要 checkedAt`);
      }
    }
  }
  if (!Array.isArray(node?.interpretations)) errors.push(`${where}: interpretations 必須是陣列`);
  if (!Array.isArray(node?.assets)) errors.push(`${where}: assets 必須是陣列`);
  for (const f of node?.facets ?? []) {
    if (!FACETS.includes(f)) errors.push(`${where}: 未知面向 ${f}`);
  }
  for (const p of node?.provenance ?? []) {
    if (!PROVENANCE.includes(p)) errors.push(`${where}: 未知出處標記 ${p}`);
  }
  for (const a of node?.aliases ?? []) {
    if (!isId(a)) errors.push(`${where}: 別名格式不符 ${a}`);
  }
  validateRelations(node?.relations, where, errors);
  return errors;
}

export function validateHero(hero) {
  const errors = [];
  const where = hero?.id ?? '(無 id)';
  if (!isText(hero?.id) || !/^hero-\d{2}-[a-z0-9-]+$/.test(hero.id)) errors.push(`${where}: id 格式不符`);
  for (const key of ['title', 'asset', 'inquiry', 'primaryNode']) {
    if (!isText(hero?.[key])) errors.push(`${where}: 缺少 ${key}`);
  }
  if (hero?.quote !== null && !isText(hero?.quote)) errors.push(`${where}: quote 需為 null 或文字`);
  if (hero?.quote && !isText(hero?.attribution)) errors.push(`${where}: 有 quote 就必須有 attribution`);
  if (!Array.isArray(hero?.related)) errors.push(`${where}: related 必須是陣列`);
  if (!REVIEW_STATUS[hero?.reviewStatus]) errors.push(`${where}: reviewStatus 不合法`);
  return errors;
}

export function validatePath(p) {
  const errors = [];
  const where = p?.id ?? '(無 id)';
  if (!isId(p?.id)) errors.push(`${where}: id 格式不符`);
  if (!isText(p?.title)) errors.push(`${where}: 缺少 title`);
  for (const key of ['question', 'summary']) {
    if (!optionalText(p?.[key])) errors.push(`${where}: ${key} 需為文字或 null`);
  }
  if (!Array.isArray(p?.steps) || p.steps.length < 5 || p.steps.length > 10) {
    errors.push(`${where}: 禪徑需串聯 5–10 個節點`);
  } else {
    for (const s of p.steps) {
      if (!isText(s?.node)) errors.push(`${where}: 步驟缺少 node`);
      if (!optionalText(s?.note)) errors.push(`${where}: 步驟的 note 需為文字或 null`);
    }
  }
  if (!REVIEW_STATUS[p?.reviewStatus]) errors.push(`${where}: reviewStatus 不合法`);
  return errors;
}
