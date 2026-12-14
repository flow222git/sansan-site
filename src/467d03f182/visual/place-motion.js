// 寺院與庭園的圖上的一點動靜（賽門 2026-12-07：「寺廟或是地點的部分也可以加入小動態，像是光影變化或是小生物，不一定要動得很明顯」）。
// 規矩沿用景裡的小動靜（E75）與主圖上的動靜（E84）：
// - 不動點點的圖。動的東西另外疊一層，圖本身是靜的。
// - 一張圖只有一樣，很小、很淡：遠處的鳥、一片落葉、一隻蜻蜓、一隻蝴蝶、慢慢移過的一片光影。
// - 哪一樣由這張圖登錄的意象決定（assets/visual 的登錄表），不是逐張手擺的：形狀只放在不必知道構圖也說得過去的位置
//   （鳥在上方、落葉由上而下、光影整片移過）。黑的經過黑的地方自然看不見。
// - 只動位置與淡入淡出；次數有限，大約三分鐘後靜下來；「減少動態」時整層不出現。
// - 館方提供的原作影像不上動畫（點點 2026-12-07 訪第一批整合稿 4.2）；只有寺院與庭園的示意圖有。
// - 怎麼動寫在樣式裡（src/styles/main.css「寺院與庭園的圖上的動靜」）。這裡是純資料，沒有計時器。
//
// 座標和示意圖一樣是 600×400。
const INK = '#111';
const line = (cls, d, w = 2) => `<path class="pm pm--${cls}" d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (cls, d) => `<path class="pm pm--${cls}" d="${d}" fill="${INK}"/>`;

export const PLACE_MOTION = {
  // 遠處一隻鳥飛過上方
  bird: line('bird', 'M-8 0q4 -5.5 8 0q4 -5.5 8 0', 1.8),
  // 一片葉子落下
  leaf: fill('leaf', 'M0 0q6 -7 14 -1q-7 7 -14 1z'),
  // 一隻蜻蜓：飛一段、停一下
  dragonfly: line('dragonfly', 'M-9 0h18M2 0l-7 -6M2 0l-7 6M5 0l5 -6M5 0l5 6', 1.3),
  // 一隻蝴蝶低低地繞過
  butterfly: fill('butterfly', 'M0 0l-7 -6q-2 5 1 7zM0 0l7 -6q2 5 -1 7zM0 0l-4 5q2 2 4 -1zM0 0l4 5q-2 2 -4 -1z'),
  // 一片很淡的影子慢慢移過（雲過去時的光影）
  shade:
    '<defs><linearGradient id="pm-shade"><stop offset="0" stop-color="#111" stop-opacity="0"/><stop offset="0.5" stop-color="#111" stop-opacity="0.14"/><stop offset="1" stop-color="#111" stop-opacity="0"/></linearGradient></defs>' +
    '<path class="pm pm--shade" d="M60 -20h260l-60 440h-260z" fill="url(#pm-shade)"/>',
};

/** 淡版的光影（點點 2026-12-07：保留 14% 作樣本，再比一個約 6–8% 的淡版）。動法一樣，只有濃淡不同。 */
const SHADE_SOFT = PLACE_MOTION.shade.replaceAll('pm-shade"', 'pm-shade-soft"').replace('url(#pm-shade)', 'url(#pm-shade-soft)').replace('stop-opacity="0.14"', 'stop-opacity="0.07"');

/**
 * 逐圖的設定（點點 2026-12-07，Issue #15：位置要逐圖配，先做三張；沒有適合的空間就 kind: null，不放）。
 * 沒有列在這裡的圖用下面的通用對應（MOTION_BY_MOTIF）——那只是還沒逐圖看過的預設，**不算配好了**。
 *   shift：整條路徑平移 [x, y]（600×400 的座標）。
 *   to：鳥飛到哪裡就淡出 [x, y]（不要從建築前面穿過去）。
 *   soft：光影用淡版。
 */
export const PLACE_SET = {
  // 龍安寺石庭：蝴蝶往下移到石群下方的砂上，不從石上穿過
  'garden-ryoanji-hojo': { kind: 'butterfly', shift: [0, 40] },
  // 中台禪寺：鳥從左邊飛來，到塔的左側就淡出，不穿過建築
  'temple-chungtai': { kind: 'bird', to: [232, 70] },
  // 齋明寺：光影，14% 的樣本
  'temple-zhaiming': { kind: 'shade' },
  // 龍源院：光影的淡版（7%），和齋明寺對照著看
  'temple-ryogenin': { kind: 'shade', soft: true },
};

/** 意象對應到哪一樣動靜。照登錄的順序取第一個對得上的。 */
export const MOTION_BY_MOTIF = {
  mountain: 'bird',
  cloud: 'bird',
  empty: 'bird',
  leaf: 'leaf',
  bamboo: 'leaf',
  water: 'dragonfly',
  moon: 'dragonfly',
  stone: 'butterfly',
  window: 'shade',
  circle: 'shade',
  tea: 'shade',
};

const PLACE_TYPES = new Set(['temple', 'garden']);

/** 這張圖是不是逐圖看過、配過的。 */
export const isPlaced = (id) => typeof id === 'string' && Object.hasOwn(PLACE_SET, id);

/** 這張卡的圖用哪一樣動靜；不是寺院或庭園的示意圖就沒有（null）。 */
export function placeMotionKind(node, visual) {
  if (!PLACE_TYPES.has(node?.type) || !visual || visual.museum || visual.asset?.category !== 'illustration') return null;
  if (isPlaced(node.id)) return PLACE_SET[node.id].kind;
  const motif = (visual.asset.motifs ?? []).find((m) => Object.hasOwn(MOTION_BY_MOTIF, m));
  return motif ? MOTION_BY_MOTIF[motif] : null;
}

/** 疊在圖上的一層（HTML 字串）；沒有動靜的回傳空字串。 */
export function placeMotionLayer(node, visual) {
  const kind = placeMotionKind(node, visual);
  if (!kind) return '';
  const set = isPlaced(node.id) ? PLACE_SET[node.id] : {};
  const shape = kind === 'shade' && set.soft ? SHADE_SOFT : PLACE_MOTION[kind];
  const [dx, dy] = set.shift ?? [0, 0];
  const inner = dx || dy ? `<g transform="translate(${Number(dx)} ${Number(dy)})">${shape}</g>` : shape;
  const style = set.to ? ` style="--pm-to-x:${Number(set.to[0])}px;--pm-to-y:${Number(set.to[1])}px"` : '';
  return `<span class="place-motion" aria-hidden="true"${style}><svg viewBox="0 0 600 400" preserveAspectRatio="none" focusable="false">${inner}</svg></span>`;
}
