// 庭園素材（點點原創，AI 生成的參數化向量）：六種風格的石組與砂紋。
// 原稿、清單與產生器在 docs/design-reference/garden-atlas/（不進公開站）；
// 這一檔是照同一套參數編譯成執行用的資料，測試會逐檔比對兩邊畫出來的東西一模一樣。
// 素材要改時：點點改原稿與產生器，這裡跟著改到測試通過。
// 純資料與純函式，瀏覽器與測試共用。

/** 風格：紙色、墨色、砂紋色、細節色。前三種只有黑與白。 */
export const STYLES = {
  woodcut: { label: '木版刻白', paper: '#fff', ink: '#111', sand: '#111', detail: '#fff' },
  engraving: { label: '黑白線刻', paper: '#fff', ink: '#111', sand: '#111', detail: '#fff' },
  papercut: { label: '黑白剪紙', paper: '#fff', ink: '#111', sand: '#111', detail: '#fff' },
  indigo: { label: '靛青拓印', paper: '#f6f2e6', ink: '#1d3240', sand: '#455f6e', detail: '#d6e2dc' },
  ochre: { label: '苔赭拼紙', paper: '#f6eedc', ink: '#344139', sand: '#79633e', detail: '#e1bb78' },
  wash: { label: '淡墨疊染', paper: '#fbf8ef', ink: '#344541', sand: '#64746a', detail: '#c7d2c1' },
};
export const DEFAULT_STYLE = 'woodcut';
/** 入庭三種構圖各用一種黑白風格。 */
export const ENTRY_STYLES = { drift: 'engraving', slant: 'woodcut', round: 'papercut' };
/** 苔的顏色：黑白風格用墨點，有色的風格用苔青。 */
export const MOSS = '#789078';
export const isMonochrome = (style) => STYLES[style]?.paper === '#fff';

/** 石組：每塊石是 [中心 x, 中心 y, 半寬, 半高, 旋轉, 種子]，畫在 100×100 的方格裡。 */
const BODIES = {
  tall: [[49, 56, 28, 36, -8, 1]],
  low: [[50, 60, 40, 21, 8, 2]],
  pair: [[37, 49, 25, 31, -14, 3], [74, 69, 15, 14, 13, 4]],
  triad: [[48, 47, 22, 29, -12, 5], [19, 69, 12, 15, 8, 6], [80, 69, 14, 18, 23, 7]],
  lean: [[51, 54, 23, 35, 38, 8]],
  scatter: [[22, 66, 14, 12, -11, 9], [52, 55, 18, 19, 21, 10], [79, 73, 13, 10, -12, 11]],
};
export const STONE_KEYS = Object.keys(BODIES);
export const SAND_MODULES = ['lines', 'waves', 'rings'];
export const STONE_BOX = 100;
export const SAND_BOX = { w: 200, h: 110 };

const number = (value) => Number(value.toFixed(2));
const range = (count) => Array.from({ length: count }, (_, index) => index);
const polygon = (points) => 'M' + points.map((pair) => pair.join(' ')).join('L') + 'Z';
const el = (tag, attrs) => ({ tag, attrs });
const path = (d, attrs) => el('path', { d, ...attrs });
const stroke = (color, width) => ({ fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });

function geology(seed) {
  return range(11).map((index) => {
    const angle = (index / 11) * Math.PI * 2;
    const radius = 0.84 + 0.13 * Math.sin(index * 3.17 + seed) + 0.065 * Math.cos(index * 1.8 - seed);
    return [number(Math.cos(angle) * radius * 100), number(Math.sin(angle) * radius * 100)];
  });
}

function marks(style, seed) {
  const { ink, sand, detail } = STYLES[style];
  const outline = geology(seed);
  const rock = path(polygon(outline), style === 'engraving' ? { fill: 'white', stroke: ink, 'stroke-width': 6 } : { fill: ink });
  const edge = outline[seed % 6].map((value) => number(value * 0.83));
  const crack = `M${edge.join(' ')} Q-12 -24 3 -8 T40 31`;
  const cuts = {
    woodcut: () => [path(crack, stroke(detail, 5)), path('M-40 46L-8 17L12 12', stroke(detail, 2.5))],
    engraving: () =>
      range(9).map((index) => {
        const y = -48 + index * 12;
        const reach = 66 - Math.abs(y) * 0.53;
        return path(`M${number(-reach)} ${y}q${number(reach * 0.75)} ${7 - (index % 4)} ${number(reach * 1.83)} -3`, stroke(ink, index % 3 === 0 ? 4.5 : 2.5));
      }),
    papercut: () => [path('M-66 15L-10 -42 48 -38 12 -11 -9 15Z', { fill: detail })],
    indigo: () => [path(crack, stroke(detail, 4)), path('M-47 30q13 -9 31 -10', stroke(detail, 2))],
    ochre: () => [path('M-56 6L-19 -56 43 -45 55 -7 11 17Z', { fill: detail }), path('M-48 20L-2 25 45 2 38 36 -9 48Z', { fill: MOSS })],
    wash: () => [
      path('M-63 12Q-63 -40 -17 -56T64 -10Q56 12 20 25T-63 12Z', { fill: detail, opacity: '.48' }),
      path('M-45 34Q-24 -7 14 -2T63 26Q46 59 3 61T-45 34Z', { fill: sand, opacity: '.55' }),
    ],
  };
  const grain = range(style === 'papercut' ? 3 : 17).map((index) => {
    const angle = index * 2.39996 + seed;
    const radius = 14 + ((index * 19 + seed * 7) % 51);
    const x = number(Math.cos(angle) * radius);
    const y = number(Math.sin(angle) * radius);
    const color = style === 'engraving' ? ink : detail;
    if (style === 'woodcut' || style === 'indigo') return path(`M${x} ${y}l${4 + (index % 6)} ${-3 - (index % 4)}`, stroke(color, 1.8));
    return el('circle', { cx: x, cy: y, r: 1.3 + (index % 4) * 0.34, fill: color });
  });
  return { rock, cut: cuts[style](), grain };
}

const cache = new Map();
const memo = (key, make) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
};

/**
 * 一組石的圖層。每塊石有自己的 transform（位置、旋轉、壓扁），圖層都畫在那個群組裡：
 * - outline：遠觀用，紙色的面加墨線。
 * - rock：石面。cut：刻面或層線。grain：近看才有的細刻。
 * 不認得的風格或石形回傳 null。
 */
export function stoneArt(style, shape) {
  if (!STYLES[style] || !BODIES[shape]) return null;
  return memo(`stone:${style}:${shape}`, () =>
    BODIES[shape].map(([x, y, rx, ry, rotation, seed]) => ({
      transform: `translate(${x} ${y}) rotate(${rotation}) scale(${rx / 100} ${ry / 100})`,
      outline: path(polygon(geology(seed)), { fill: STYLES[style].paper, stroke: STYLES[style].ink, 'stroke-width': 6 }),
      ...marks(style, seed),
    })),
  );
}

/** 砂紋模組：rake 是耙線，grain 是砂粒。畫在 200×110 的方格裡，中心 100,55。 */
export function sandArt(style, mode) {
  if (!STYLES[style] || !SAND_MODULES.includes(mode)) return null;
  return memo(`sand:${style}:${mode}`, () => {
    const { sand } = STYLES[style];
    const { count, weight } = sandStroke(style);
    const rake = range(count).map((index) => {
      if (mode === 'rings') {
        const rx = 29 + index * 9;
        const ry = 14 + index * 4.55;
        const contour = range(64).map((step) => {
          const angle = (step * Math.PI) / 32;
          return [number(100 + Math.cos(angle) * (rx + 2 * Math.sin(angle * 3))), number(55 + Math.sin(angle) * (ry + 1.8 * Math.cos(angle * 2)))];
        });
        return path(polygon(contour), stroke(sand, weight));
      }
      const y = 24 + index * 8.5;
      const rise = mode === 'waves' ? 9 + (index % 3) : 2 + (index % 2);
      return path(`M6 ${y}Q41 ${y + rise} 76 ${y - 2}T130 ${y + rise}T194 ${y - 6}`, stroke(sand, weight));
    });
    const grain = range(14).map((index) => el('circle', { cx: 13 + ((index * 37) % 174), cy: 18 + ((index * 13) % 74), r: '.65', fill: sand, opacity: '.46' }));
    return { rake, grain };
  });
}

/** 各風格耙線的條數（模組裡）與粗細；剪紙與淡墨的線比較疏。 */
export function sandStroke(style) {
  return {
    count: style === 'papercut' ? 4 : style === 'wash' ? 5 : 8,
    weight: style === 'ochre' ? 1.55 : style === 'engraving' ? 1.12 : 1.35,
  };
}

/** 剪紙風格的框景（1000×720 的畫布上），其他風格沒有。 */
export function frameArt(style) {
  if (style !== 'papercut') return [];
  return [path('M69 555V110H160M927 167v444h-92', stroke(STYLES[style].ink, 4))];
}

/** 把一個元素寫成 SVG 字串（測試拿來和原稿比對；頁面用 DOM，不用這個）。 */
export function toMarkup({ tag, attrs }) {
  const { d, ...rest } = attrs;
  const pairs = Object.entries(d == null ? rest : { d, ...rest }).map(([key, value]) => `${key}="${value}"`);
  return `<${tag} ${pairs.join(' ')}/>`;
}
