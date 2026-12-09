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
  // 尋禪／禪的足跡：寺院也是知識圖譜的節點，和人物、公案用同一套關聯，不另立資料庫。
  temple: { dir: 'temples', label: '寺院', hall: '寺院與庭園' },
  // 庭園（枯山水等）也是節點，以 garden_of 連到所在的寺院。
  garden: { dir: 'gardens', label: '庭園', hall: '寺院與庭園' },
  // 館藏作品（訪第一批，Issue #15）：博物館典藏的繪畫、書法、器物。是哪一種寫在 node.artwork.kind，不把茶碗叫成禪畫。
  artwork: { dir: 'artworks', label: '館藏', hall: '寺院與庭園' },
};

export const REVIEW_STATUS = {
  draft: '草稿・未查核',
  draft_pending_primary_check: '草稿・待原典查核',
  needs_review: '待審查',
  verified: '已查核',
};

// 有方向、有語義的關聯。label 用於「由此出發」，inverse 用於「指向此處」。
// symmetric 的類型不分方向。同一對節點若兩個方向的邊顯示成同一句話（對稱類型互指，
// 或 teaches／taught_by 這種互為反向的類型），畫面只列一次。
export const EDGE_TYPES = {
  teacher_of: { label: '弟子', inverse: '師承' },
  authored_by: { label: '作者', inverse: '作品' },
  appears_in: { label: '出現於', inverse: '收錄' },
  illustrates: { label: '呈現', inverse: '見於' },
  responds_to: { label: '回應', inverse: '引出' },
  contrasts_with: { label: '對照', inverse: '對照', symmetric: true },
  // 點點 v0.2 新增的語義（research/seed/0.2/data/relation-types.json；名稱需與該檔一致，測試會比對）。
  // 這些是策展／知識索引，不等於歷史因果或教義同一，見 research/seed/0.2/docs/RELATIONS.md。
  has_theme: { label: '思想主題', inverse: '所屬思想脈絡' },
  exemplified_by: { label: '可由此例觀察', inverse: '例示' },
  lineage_related_to: { label: '傳統法脈關聯（非直接師承）', inverse: '傳統法脈關聯（非直接師承）', symmetric: true },
  teaches: { label: '闡述／提倡', inverse: '見於其教說' },
  taught_by: { label: '見於其教說', inverse: '闡述／提倡' },
  complementary_to: { label: '相互參照', inverse: '相互參照', symmetric: true },
  in_tension_with: { label: '思想辨析', inverse: '思想辨析', symmetric: true },
  questioned_in: { label: '在此被提問', inverse: '提出此問題' },
  questions: { label: '提出此問題', inverse: '在此被提問' },
  features: { label: '公案人物', inverse: '相關公案' },
  featured_in: { label: '相關公案', inverse: '公案人物' },
  practice_basis_for: { label: '修習素材', inverse: '取材於' },
  based_on: { label: '取材於', inverse: '修習素材' },
  curated_with: { label: '策展延伸（非教義等同）', inverse: '策展延伸（非教義等同）', symmetric: true },
  // 寺院（尋禪）。塔頭與本山、寺院與祖師、故事與發生地。
  subtemple_of: { label: '所屬本山', inverse: '塔頭' },
  garden_of: { label: '所在寺院', inverse: '庭園' },
  founded_by: { label: '開山／創建', inverse: '所創寺院' },
  resided_at: { label: '曾駐錫', inverse: '曾駐祖師' },
  located_at: { label: '發生地', inverse: '相關故事' },
  // 尚未標明語義的一般關聯。
  associated_with: { label: '相關', inverse: '相關', symmetric: true, generic: true },
};

export const FACETS = ['禪理', '禪語', '禪文', '禪象', '禪境', '禪行', '禪身', '禪觀'];
export const DEPTHS = ['short', 'medium', 'deep'];
export const CITATION_TYPES = ['quote', 'paraphrase'];
export const PROVENANCE = ['diandian-seed-0.1', 'diandian-seed-0.2', 'claude-demo', 'curation-candidate', 'claude-candidate', 'claude-draft', 'diandian-brief'];

// ---- 庭園（type: garden）的專屬欄位，放在 node.garden ----
export const GARDEN_STYLES = { karesansui: '枯山水', pond: '池泉庭園', other: '其他' };
/** 庭園的構成元素（描述看得到的東西，不是寓意）。需要新的元素時先加在這裡。 */
export const GARDEN_ELEMENTS = {
  stones: '石組',
  sand: '砂紋',
  moss: '苔',
  void: '餘白',
  'dry-waterfall': '枯瀧',
  'dry-stream': '枯流',
  'borrowed-scenery': '借景',
};

// ---- 館藏作品（type: artwork）的專屬欄位，放在 node.artwork ----
// book：後人刻版印行的書畫集，不是親筆，分開標。
// 第四批起（賽門 2026-12-09：「只要跟禪相關的類別，都可以納入」）：雕塑、版畫、織品、法器。茶道具、硯等仍是器物。
export const ARTWORK_KINDS = { painting: '繪畫', calligraphy: '書法', object: '器物', book: '刻本', sculpture: '雕塑', print: '版畫', textile: '織品', ritual: '法器' };
/** 文物的主題標籤（篩選用）。只用這一組，不臨時自創，免得標籤越長越亂。 */
export const ARTWORK_TAGS = ['祖師', '達磨', '布袋', '寒山拾得', '十牛', '圓相', '公案', '山水', '花鳥', '墨蹟', '茶', '坐禪', '羅漢', '觀音', '黃檗', '五山', '宋元禪畫'];
/**
 * 文物與生活的七個方向（決策 E111，研究底稿：點點〈108 件文物生命策展盤點〉2026-12-09）。
 * 是參參的當代策展提案，不是宗門的分類；每件只掛一個主方向，用來篩選。名字之後可以改，id 不改。
 */
export const ARTWORK_LIFE_THEMES = {
  daily: { name: '日用與行持', question: '平常生活就是可以實踐的地方，不必先離開生活。' },
  seeing: { name: '知見與鬆動', question: '有些作品不給答案，而是讓提問與觀看的方式鬆動一點。' },
  sensing: { name: '感知與留白', question: '從筆墨、時間、聲音與空白，重新看見事物。' },
  practice: { name: '行持與求道', question: '修行的持續、轉折、迷失與回來；不美化苦行。' },
  lineage: { name: '傳承與關係', question: '禪怎麼在師徒、群體與跨文化的往來中傳下來。' },
  form: { name: '形貌與真實', question: '不把價值鎖在體面、完美或唯一正確的樣子。' },
  compassion: { name: '慈悲與共處', question: '看見別人的苦與不同，也不把慈悲誤當成無限承擔。' },
};
/** 館藏不等於正在展出。展出狀態只記館方頁面在查核那一天寫的，畫面上要連日期一起說。 */
export const DISPLAY_STATUS = { not_on_view: '未展出' };

// ---- 寺院（type: temple）的專屬欄位，放在 node.temple ----
export const COUNTRIES = { tw: '台灣', jp: '日本' };
// 座標的精確度：site 為寺院本身；approximate 為約略位置；city 只到城市。
export const COORDINATE_PRECISION = { site: '寺院位置', approximate: '約略位置', city: '僅到城市' };
export const FEATURE_KINDS = { garden: '庭園', architecture: '建築', art: '藝術', practice: '禪修活動' };

// 敘述的性質。寺院的歷史常混著寺方說法、學術研究與傳說，必須分開標示。任何類型的節點都可以用。
export const ACCOUNT_KINDS = {
  temple_statement: '寺院自述',
  historical_research: '歷史研究',
  legend: '傳說',
  curatorial: '策展詮釋',
};
/** 算作「故事」的敘述（尋禪的故事入口列出這些）。 */
export const STORY_KINDS = ['legend', 'historical_research', 'temple_statement'];

// 來源的查核範圍（點點 v0.2）。有 checkedAt 只代表做過這個範圍內的查核，
// 不代表整張卡或原典已全部驗證；卡片是否已查核只看 reviewStatus。
export const VERIFICATION_SCOPES = {
  secondary_context_only: '僅對照二手資料的脈絡',
  selected_passages_parallel_text: '僅對照部分段落（版本對讀）',
  selected_passage_text_only: '僅核對指定段落文字（單一版本）',
  bibliographic_record_only: '僅保留書目紀錄（未回讀原文）',
  collection_and_case_locator_only: '僅確認所屬集與則數',
  primary_locator_pending: '原典位置待核',
  // 台灣八寺（Issue #3）：只對過檢索時看得到的網頁段落，沒有讀完全文，也沒有回到原始史料。
  web_excerpt_only: '僅核對檢索可見的網頁段落（未讀全文）',
  // 只放連結的館藏：只對過官方頁面上的著錄（名稱、作者、年代、媒材、典藏），影像未開放授權。
  official_page_record_only: '僅核對官方頁面的著錄',
  // 館藏作品：只對過館方的作品頁、開放資料與影像權利；作品的藝術史解說沒有查。
  museum_record_and_image_rights_only: '僅核對館方著錄與圖像權利',
};

/** 關聯在畫面上的名稱：由此出發用 label，指向此處用 inverse。 */
export const edgeLabel = (type, direction) => EDGE_TYPES[type]?.[direction === 'out' ? 'label' : 'inverse'] ?? type;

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
  // 寺院與庭園不一定有參究問題；其他類型必填。
  for (const key of ['temple', 'garden'].includes(node?.type) ? ['title', 'summary'] : ['title', 'summary', 'inquiry']) {
    if (!isText(node?.[key])) errors.push(`${where}: 缺少 ${key}`);
  }
  if (!optionalText(node?.inquiry)) errors.push(`${where}: inquiry 需為文字或 null`);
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
      if (s?.verificationScope != null && !Object.hasOwn(VERIFICATION_SCOPES, s.verificationScope)) {
        errors.push(`${where}: 未知的查核範圍 ${s.verificationScope}`);
      }
      if (s?.checkedAt && !Object.hasOwn(VERIFICATION_SCOPES, s.verificationScope)) {
        errors.push(`${where}: 有 checkedAt 的來源必須標明合法的 verificationScope`);
      }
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
  validateAccounts(node?.accounts, where, errors);
  if (node?.type === 'temple') validateTemple(node.temple, where, errors);
  else if (node?.temple != null) errors.push(`${where}: 只有寺院節點可以有 temple 欄位`);
  if (node?.type === 'garden') validateGarden(node.garden, where, errors);
  else if (node?.garden != null) errors.push(`${where}: 只有庭園節點可以有 garden 欄位`);
  if (node?.type === 'artwork') {
    validateArtwork(node.artwork, where, errors);
    // 影像沒有開放授權的，不能掛館方影像；唯一例外是參參自己的臨摹（artwork.trace），且只能掛那一張。
    if (node.artwork?.linkOnly === true && node.assets?.length) {
      const t = node.artwork.trace;
      if (!(t && node.assets.length === 1 && node.assets[0] === t.asset)) errors.push(`${where}: 只放連結的作品不能有圖（臨摹要寫在 artwork.trace）`);
    }
  }
  else if (node?.artwork != null) errors.push(`${where}: 只有館藏作品節點可以有 artwork 欄位`);
  validateRelations(node?.relations, where, errors);
  return errors;
}

const isHttpUrl = (v) => isText(v) && /^https?:\/\/\S+$/.test(v);
const isDate = (v) => isText(v) && /^\d{4}-\d{2}-\d{2}$/.test(v);

export function validateAccounts(accounts, where, errors) {
  if (accounts == null) return;
  if (!Array.isArray(accounts)) return errors.push(`${where}: accounts 必須是陣列`);
  for (const a of accounts) {
    if (!ACCOUNT_KINDS[a?.kind]) errors.push(`${where}: 敘述的性質不合法 ${a?.kind}`);
    if (!isText(a?.text)) errors.push(`${where}: 敘述缺少 text`);
    if (!optionalText(a?.title) || !optionalText(a?.source)) errors.push(`${where}: 敘述的 title、source 需為文字`);
    // 寺院自述與歷史研究必須說得出是誰說的；傳說與策展詮釋可以沒有出處，但畫面會標明性質。
    if (['temple_statement', 'historical_research'].includes(a?.kind) && !isText(a?.source)) {
      errors.push(`${where}: 「${ACCOUNT_KINDS[a.kind]}」必須註明出處（source）`);
    }
  }
}

export function validateArtwork(a, where, errors) {
  if (a == null || typeof a !== 'object') return errors.push(`${where}: 館藏作品節點需要 artwork 欄位`);
  if (!ARTWORK_KINDS[a.kind]) errors.push(`${where}: artwork.kind 不合法 ${a.kind}`);
  // 著錄要追得回去：作者、年代、媒材、典藏單位、館方頁面、credit 都必填。館藏編號有就寫；寺院收藏的國寶，官方登錄常沒有編號，留空。
  // 只放連結的（linkOnly）沒有圖，也就沒有影像授權與 credit；館藏編號官方頁面沒寫就留空。為什麼不放圖寫在 imageNote。
  if (a.linkOnly != null && a.linkOnly !== true) errors.push(`${where}: artwork.linkOnly 只能是 true 或不寫`);
  const linkOnly = a.linkOnly === true;
  for (const key of linkOnly ? ['artist', 'date', 'medium', 'institution', 'imageNote'] : ['artist', 'date', 'medium', 'institution', 'credit', 'license']) {
    if (!isText(a[key])) errors.push(`${where}: artwork 缺少 ${key}`);
  }
  for (const key of linkOnly ? ['url'] : ['url', 'licenseUrl', 'policyUrl']) if (!isHttpUrl(a[key])) errors.push(`${where}: artwork.${key} 需為網址`);
  if (linkOnly && [a.license, a.licenseUrl, a.policyUrl, a.credit].some((v) => v != null)) errors.push(`${where}: 只放連結的作品不能有影像授權欄位`);
  for (const key of ['artistOfficial', 'titleOfficial', 'imageNote', 'objectNumber', 'designation', 'policyLabel']) if (!optionalText(a[key])) errors.push(`${where}: artwork.${key} 需為文字或 null`);
  if (a.order != null && !Number.isInteger(a.order)) errors.push(`${where}: artwork.order 需為整數`);
  if (a.tags != null && !(Array.isArray(a.tags) && a.tags.every((t) => ARTWORK_TAGS.includes(t)))) errors.push(`${where}: artwork.tags 只能用既定的主題標籤`);
  // 臨摹（賽門 2026-12-09：「非常具代表性的作品沒有開放授權，就臨摹再設定超連結出去」）：只給只放連結的名品；要說明是參參臨摹、不是原作影像。
  if (a.trace != null) {
    if (!linkOnly) errors.push(`${where}: 只有只放連結的作品可以有臨摹`);
    if (!isText(a.trace?.asset) || !isText(a.trace?.note)) errors.push(`${where}: artwork.trace 需有 asset 與 note`);
  }
  // 與生活（E111）：參參的當代詮釋，一個主方向、一段詮釋、一個做不做都可以的小動作。
  if (a.life != null && !(ARTWORK_LIFE_THEMES[a.life.theme] && isText(a.life.text) && isText(a.life.takeHome))) errors.push(`${where}: artwork.life 需有合法的 theme、text 與 takeHome`);
  // 展出狀態會變：有寫就必須帶查核日期。
  if (a.display != null && !(DISPLAY_STATUS[a.display.status] && isDate(a.display.checkedAt))) errors.push(`${where}: artwork.display 需有合法的 status 與查核日期`);
}

export function validateGarden(g, where, errors) {
  if (g == null || typeof g !== 'object') return errors.push(`${where}: 庭園節點需要 garden 欄位`);
  if (!GARDEN_STYLES[g.style]) errors.push(`${where}: garden.style 不合法 ${g.style}`);
  // 作庭者與年代常有爭議：只放文字，是寺方說法、研究還是傳說，寫在 accounts 裡標明性質。
  // 平面構成（layout）描述看得到的配置；觀看引導（viewing）是參參的策展文字，畫面上會標明。
  for (const key of ['designer', 'period', 'layout', 'viewing']) {
    if (!optionalText(g[key])) errors.push(`${where}: garden.${key} 需為文字或 null`);
  }
  if (g.elements != null) {
    if (!Array.isArray(g.elements)) errors.push(`${where}: garden.elements 必須是陣列`);
    else {
      for (const e of g.elements) if (!GARDEN_ELEMENTS[e]) errors.push(`${where}: garden.elements 不合法 ${e}`);
      if (new Set(g.elements).size !== g.elements.length) errors.push(`${where}: garden.elements 有重複`);
    }
  }
}

export function validateTemple(t, where, errors) {
  if (t == null || typeof t !== 'object') return errors.push(`${where}: 寺院節點需要 temple 欄位`);
  if (!COUNTRIES[t.country]) errors.push(`${where}: temple.country 不合法 ${t.country}`);
  for (const key of ['region', 'city', 'school', 'lineage', 'mountainName']) {
    if (!optionalText(t[key])) errors.push(`${where}: temple.${key} 需為文字或 null`);
  }
  if (t.founded != null) {
    if (!isText(t.founded.text)) errors.push(`${where}: temple.founded 需含 text`);
    if (t.founded.year != null && !Number.isInteger(t.founded.year)) errors.push(`${where}: temple.founded.year 需為整數`);
  }
  if (t.coordinates != null) {
    const { lat, lng, precision, verified, source } = t.coordinates;
    if (!(typeof lat === 'number' && lat >= -90 && lat <= 90)) errors.push(`${where}: 緯度不合法`);
    if (!(typeof lng === 'number' && lng >= -180 && lng <= 180)) errors.push(`${where}: 經度不合法`);
    if (!COORDINATE_PRECISION[precision]) errors.push(`${where}: 座標精確度不合法 ${precision}`);
    if (typeof verified !== 'boolean') errors.push(`${where}: 座標需標明 verified（true／false）`);
    if (!isText(source)) errors.push(`${where}: 座標需註明來源`);
  }
  if (t.officialUrl != null && !isHttpUrl(t.officialUrl)) errors.push(`${where}: temple.officialUrl 需為網址`);
  if (t.officialUrlCheckedAt != null && !isDate(t.officialUrlCheckedAt)) errors.push(`${where}: officialUrlCheckedAt 需為 YYYY-MM-DD`);
  // 開放時間與預約條件會變動，不可臆造：有填就必須有來源網址與查核日期。
  const v = t.visit;
  if (v != null) {
    for (const key of ['hours', 'reservation', 'note']) {
      if (!optionalText(v[key])) errors.push(`${where}: temple.visit.${key} 需為文字或 null`);
    }
    if ((isText(v.hours) || isText(v.reservation)) && !(isHttpUrl(v.sourceUrl) && isDate(v.checkedAt))) {
      errors.push(`${where}: 填寫開放時間或預約條件時，必須附上來源網址（sourceUrl）與查核日期（checkedAt）`);
    }
  }
  for (const f of t.features ?? []) {
    if (!FEATURE_KINDS[f?.kind]) errors.push(`${where}: 特色的類別不合法 ${f?.kind}`);
    if (!isText(f?.text)) errors.push(`${where}: 特色缺少 text`);
  }
  if (t.features != null && !Array.isArray(t.features)) errors.push(`${where}: temple.features 必須是陣列`);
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
  // 策展（有 exhibit 的禪徑）不講站序，3 件就可以成展；一般禪徑仍是 5–10 站。
  const min = p?.exhibit ? 3 : 5;
  if (!Array.isArray(p?.steps) || p.steps.length < min || p.steps.length > 10) {
    errors.push(`${where}: 禪徑需串聯 ${min}–10 個節點`);
  } else {
    for (const s of p.steps) {
      if (!isText(s?.node)) errors.push(`${where}: 步驟缺少 node`);
      if (!optionalText(s?.note)) errors.push(`${where}: 步驟的 note 需為文字或 null`);
    }
  }
  if (!REVIEW_STATUS[p?.reviewStatus]) errors.push(`${where}: reviewStatus 不合法`);
  // 可選的策展欄位：封面圖（已登錄的素材 id）、一句主題文字、可進入的既有體驗、線下的邀請。
  if (p?.exhibit != null) {
    const x = p.exhibit;
    if (!isText(x.cover)) errors.push(`${where}: exhibit.cover 需為素材 id`);
    if (!isText(x.line)) errors.push(`${where}: exhibit.line 需為文字`);
    if (!optionalText(x.offline)) errors.push(`${where}: exhibit.offline 需為文字或 null`);
    if (!optionalText(x.question)) errors.push(`${where}: exhibit.question 需為文字或 null`);
    if (x.story != null) {
      const st = x.story;
      if (!isText(st.title)) errors.push(`${where}: exhibit.story.title 需為文字`);
      if (!isText(st.label)) errors.push(`${where}: exhibit.story.label 需標明是誰寫的（例如「參參當代創作」）`);
      if (!Array.isArray(st.body) || st.body.length === 0 || !st.body.every(isText)) errors.push(`${where}: exhibit.story.body 需為一段一段的文字`);
      for (const key of ['image', 'alt', 'draftNote']) if (!optionalText(st[key])) errors.push(`${where}: exhibit.story.${key} 需為文字或 null`);
      if (isText(st.image) && !isText(st.alt)) errors.push(`${where}: exhibit.story 有主圖時要有 alt`);
      const spot = (v) => v == null || (Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number' && n >= 0 && n <= 100));
      if (st.motion != null && !(spot(st.motion.steam) && spot(st.motion.leaf))) errors.push(`${where}: exhibit.story.motion 的位置是 [x%, y%]`);
    }
    if (x.experiences != null && (!Array.isArray(x.experiences) || !x.experiences.every((e) => EXHIBIT_EXPERIENCES.includes(e?.to) && isText(e?.text)))) {
      errors.push(`${where}: exhibit.experiences 只能指向 ${EXHIBIT_EXPERIENCES.join('、')}`);
    }
  }
  return errors;
}

/** 策展裡可以「進去坐坐」的既有體驗（路由名稱）。 */
export const EXHIBIT_EXPERIENCES = ['garden', 'master', 'wander', 'temples', 'rest'];
