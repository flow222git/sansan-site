// 境：同一座庭在晨光、細雨、初雪裡的樣子（決策 E65）。純資料與純函式，瀏覽器與測試共用。
// 境只是「怎麼看」：不動石的位置、大小、角度，也不動砂紋與風格。
// 影、雪、濕全部從石的輪廓來，貼著石形；不在整個畫面上套一層顏色當效果。
// 黑白的三種風格只用黑與白（沒有灰、沒有透明度）：影是斜刻線，雪讓砂紋斷續；有色的三種風格才用淡墨與暖色。
import { STYLES, isMonochrome, sandStroke, stoneArt } from './atlas.js';
import { CANVAS } from './compose.js';

export const SCENES = { none: '無', morning: '晨光', rain: '細雨', snow: '初雪' };
export const DEFAULT_SCENE = 'none';
export const knownScene = (scene) => typeof scene === 'string' && Object.hasOwn(SCENES, scene);

/** 雨絲與雪片的數量上限：少，才不遮住庭。 */
export const RAIN_STREAKS = 36;
/** 砂上的水圈幾個。 */
export const RAIN_RIPPLES = 8;
/** 雨絲的遠、中、近：長度、粗細（有色／黑白）、透明度、落一次幾秒。 */
const RAIN_DEPTHS = [
  { len: 22, width: 0.8, mono: 0.6, opacity: 0.34, seconds: 1.75 },
  { len: 40, width: 1.2, mono: 0.9, opacity: 0.48, seconds: 1.4 },
  { len: 62, width: 1.7, mono: 1.2, opacity: 0.6, seconds: 1.1 },
];
export const SNOW_FLAKES = 26;
/** 積雪蓋住石頂多少（以石的半高為單位）。 */
const SNOW_DEPTH = 0.55;
/** 影：光從左上來。把石的輪廓以石腳為軸倒向右下。 */
const SHADOW = 'matrix(1 0 -0.95 -0.36 0 0)';

const n = (v) => Number(v.toFixed(1));
const el = (tag, attrs, children) => (children ? { tag, attrs, children } : { tag, attrs });

// 固定種子：同一座庭每次畫出來都一樣，換境前後才能比較。
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 石腳大約在石心下面多遠（以石的大小為單位）。拉高時以石腳為準，石才不會往下沉。 */
const FOOT = 0.26;
// stand（選填，決策 E87）：換了視角、地面往後傾時，石往上拉高幾倍。影、雪、濕都用這個位置，所以會跟著石。
export const stoneTransform = (st) => `translate(${st.x} ${st.stand > 1 ? n(st.y - (st.stand - 1) * st.size * FOOT) : st.y})${st.stand > 1 ? ` scale(1 ${st.stand})` : ''} rotate(${st.angle}) scale(${st.size / 100}) translate(-50 -50)`;

/** 一組石裡每一塊的輪廓，連同它在畫布上的位置。 */
export function silhouettes(style, st) {
  const rad = (st.angle * Math.PI) / 180;
  return stoneArt(style, st.shape).map((body, i) => {
    const [, bx, by] = /translate\(([\d.-]+) ([\d.-]+)\)/.exec(body.transform).map(Number);
    const ry = Number(/scale\(([\d.]+) ([\d.]+)\)/.exec(body.transform)[2]);
    const k = st.size / 100;
    const dx = (bx - 50) * k;
    const dy = (by - 50) * k;
    return {
      key: `${st.id}-${i}`,
      d: body.outline.attrs.d,
      transform: `${stoneTransform(st)} ${body.transform}`,
      cx: n(st.x + dx * Math.cos(rad) - dy * Math.sin(rad)),
      cy: n(st.y + dx * Math.sin(rad) + dy * Math.cos(rad)),
      halfHeight: n(ry * st.size),
    };
  });
}

/**
 * 這個境要加的圖層。回傳：
 * - defs：遮罩與花紋。
 * - sand：砂紋那一層要改的屬性；dashOffset(i) 是第 i 條線的錯位。
 * - under：石的下面、砂的上面。over：石的上面。front：最前面會動的東西（雨絲、雪片）。
 * 節點是 { tag, attrs, children }；{ stone: id } 表示「在這裡把那組石再畫一次」（雪線以下露出原本的石面）。
 * 不認得的境、沒有石的庭，都回傳空的圖層。
 */
export function atmosphere(state, { uid = 'own' } = {}) {
  const empty = { defs: [], sand: {}, dashOffset: () => null, under: [], over: [], front: [] };
  const scene = knownScene(state.scene) ? state.scene : DEFAULT_SCENE;
  const style = STYLES[state.style] ? state.style : 'woodcut';
  if (scene === 'none') return empty;
  const { paper, ink, sand, detail } = STYLES[style];
  const mono = isMonochrome(style);
  const stones = state.stones ?? [];
  const groups = stones.map((st) => ({ st, bodies: silhouettes(style, st) }));
  const shapes = groups.flatMap((g) => g.bodies);
  const rand = rng(7 + stones.length);
  const out = { ...empty, defs: [], under: [], over: [], front: [] };
  const full = (attrs) => el('rect', { width: CANVAS.w, height: CANVAS.h, ...attrs });

  if (scene === 'morning') {
    out.defs.push(el('pattern', { id: `${uid}-hatch`, width: 9, height: 9, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(38)' }, [el('path', { d: 'M0 4.5H9', stroke: ink, 'stroke-width': 1.5 })]));
    const shadows = shapes.map((sh) => {
      const foot = n(sh.cy + sh.halfHeight * 0.82);
      return el('path', { d: sh.d, transform: `translate(${sh.cx} ${foot}) ${SHADOW} translate(${-sh.cx} ${-foot}) ${sh.transform}`, fill: mono ? `url(#${uid}-hatch)` : ink, stroke: 'none' });
    });
    out.under.push(el('g', mono ? {} : { opacity: 0.17 }, shadows));
    if (!mono) {
      out.defs.push(
        el('linearGradient', { id: `${uid}-dawn`, x1: 0, y1: 0, x2: 1, y2: 0.9 }, [
          el('stop', { offset: 0, 'stop-color': '#f7d9a0', 'stop-opacity': 0.5 }),
          el('stop', { offset: 0.55, 'stop-color': '#f7d9a0', 'stop-opacity': 0.08 }),
          el('stop', { offset: 1, 'stop-color': '#f7d9a0', 'stop-opacity': 0 }),
        ]),
      );
      out.over.push(full({ fill: `url(#${uid}-dawn)` }));
    }
  }

  if (scene === 'rain') {
    if (!mono) out.under.push(full({ fill: ink, opacity: 0.05 }));
    // 遠處的雨霧：上緣（遠的地方）略暗，往近處散開。黑白風格沒有灰，不畫。
    if (!mono) {
      out.defs.push(
        el('linearGradient', { id: `${uid}-haze`, x1: 0, y1: 0, x2: 0, y2: 1 }, [
          el('stop', { offset: 0, 'stop-color': ink, 'stop-opacity': 0.16 }),
          el('stop', { offset: 0.45, 'stop-color': ink, 'stop-opacity': 0.04 }),
          el('stop', { offset: 1, 'stop-color': ink, 'stop-opacity': 0 }),
        ]),
      );
      out.over.push(full({ fill: `url(#${uid}-haze)` }));
    }
    // 砂上的水圈（決策 E86）：雨點落在砂上散開的圈。不蓋住砂紋；每個是兩道沒接上的弧（手畫的圈不會剛好接上）。
    // 靜止時就是這幾個圈；動的時候一圈一圈由小散到大再淡掉（樣式 atmo-ripple）。遠的小、近的大。
    out.under.push(
      el(
        'g',
        { class: 'atmo-ripple', fill: 'none', stroke: sand, 'stroke-width': mono ? 1 : 1.2, 'stroke-linecap': 'round' },
        Array.from({ length: RAIN_RIPPLES }, (_, i) => {
          const y = n(90 + rand() * 540);
          const x = n(90 + rand() * 820);
          const r = (7 + rand() * 9) * (0.6 + (y / CANVAS.h) * 0.8);
          const turn = rand() * 360;
          const arc = (rx, from, sweep) => {
            const ry = rx * 0.42;
            const p = (deg) => `${n(x + rx * Math.cos((deg * Math.PI) / 180))} ${n(y + ry * Math.sin((deg * Math.PI) / 180))}`;
            return `M${p(from)} A${n(rx)} ${n(ry)} 0 ${sweep > 180 ? 1 : 0} 1 ${p(from + sweep)}`;
          };
          return el('path', { d: `${arc(r * 1.9, turn, 250)} ${arc(r, turn + 140, 290)}`, style: `animation-delay:${(i * 0.37).toFixed(2)}s` });
        }),
      ),
    );
    // 濕石：有色的風格把石面壓深一階；每塊石幾道反光。黑白風格的石面不變色，只加反光的刻痕。
    const streak = mono ? (style === 'engraving' ? ink : '#fff') : detail;
    for (const g of groups) {
      out.defs.push(el('clipPath', { id: `${uid}-in-${g.st.id}`, clipPathUnits: 'userSpaceOnUse' }, g.bodies.map((sh) => el('path', { d: sh.d, transform: sh.transform }))));
      out.over.push(
        el('g', { 'clip-path': `url(#${uid}-in-${g.st.id})` }, [
          ...(mono ? [] : g.bodies.map((sh) => el('path', { d: sh.d, transform: sh.transform, fill: ink, opacity: 0.42 }))),
          ...g.bodies.flatMap((sh) =>
            [0, 1, 2].map(() => {
              const x = n(sh.cx + (rand() - 0.5) * sh.halfHeight * 1.1);
              const y = n(sh.cy + (rand() - 0.7) * sh.halfHeight);
              return el('path', { d: `M${x} ${y}l${n(-sh.halfHeight * 0.07)} ${n(sh.halfHeight * 0.36)}`, fill: 'none', stroke: streak, 'stroke-width': mono ? 2.4 : 3, 'stroke-linecap': 'round', ...(mono ? {} : { opacity: 0.75 }) });
            }),
          ),
        ]),
      );
    }
    // 雨絲：稀疏、同一個斜度，分遠、中、近三層——遠的短、細、慢，近的長、粗、快，才有深度。只在「動」的時候畫。
    out.front.push(
      el(
        'g',
        { class: 'atmo-rain', fill: 'none', stroke: mono ? ink : sand, 'stroke-linecap': 'round' },
        Array.from({ length: RAIN_STREAKS }, (_, i) => {
          const depth = RAIN_DEPTHS[i % RAIN_DEPTHS.length];
          const x = Math.round(rand() * 1100 - 40);
          const y = Math.round(rand() * 760 - 60);
          const len = depth.len * (0.8 + rand() * 0.4);
          return el('path', {
            d: `M${x} ${y}l${n(-len * 0.26)} ${n(len)}`,
            'stroke-width': mono ? depth.mono : depth.width,
            ...(mono ? {} : { opacity: depth.opacity }),
            style: `animation-delay:${(-rand() * 1.6).toFixed(2)}s;animation-duration:${(depth.seconds + rand() * 0.2).toFixed(2)}s`,
          });
        }),
      ),
    );
  }

  if (scene === 'snow') {
    if (!mono) out.under.push(full({ fill: '#e9eef0', opacity: 0.55 }));
    // 積雪：整組石先蓋成雪，再把「輪廓往下移」和石重疊的那一塊（石的下半）畫回原本的石面。
    // 留下來的白就是石頂，形狀跟著石走。最後沿石的外緣刻一道細線，雪頂才不會消失在紙上。
    for (const g of groups) {
      out.defs.push(
        el('clipPath', { id: `${uid}-in-${g.st.id}`, clipPathUnits: 'userSpaceOnUse' }, g.bodies.map((sh) => el('path', { d: sh.d, transform: sh.transform }))),
        el('clipPath', { id: `${uid}-low-${g.st.id}`, clipPathUnits: 'userSpaceOnUse' }, g.bodies.map((sh) => el('path', { d: sh.d, transform: `translate(0 ${n(sh.halfHeight * SNOW_DEPTH)}) ${sh.transform}` }))),
      );
      out.over.push(
        el('g', { 'clip-path': `url(#${uid}-in-${g.st.id})` }, [full({ fill: mono ? '#fff' : '#fdfdfa' }), el('g', { 'clip-path': `url(#${uid}-low-${g.st.id})` }, [{ stone: g.st.id }])]),
        ...g.bodies.map((sh) => el('path', { d: sh.d, transform: sh.transform, fill: 'none', stroke: ink, 'stroke-width': mono ? 2.2 : 1.6, 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke' })),
      );
    }
    // 砂紋被雪蓋住一部分：黑白風格把線刻成斷續的（每條錯開），有色的風格把線放淡。
    if (mono) {
      out.sand = { 'stroke-dasharray': '90 22 30 16 140 34', 'stroke-width': n(sandStroke(style).weight * 0.85) };
      out.dashOffset = (i) => (i * 67) % 228;
    } else out.sand = { opacity: 0.32 };
    // 雪片：少量。白紙上畫不出白點，所以是有細邊的小圈。
    out.front.push(
      el(
        'g',
        { class: 'atmo-snow', fill: '#fff', stroke: mono ? ink : sand, 'stroke-width': mono ? 0.9 : 0.6 },
        Array.from({ length: SNOW_FLAKES }, (_, i) => el('circle', { cx: Math.round(rand() * CANVAS.w), cy: Math.round(rand() * CANVAS.h), r: n(2.2 + rand() * 2.6), style: `animation-delay:${(-rand() * 9).toFixed(2)}s;animation-duration:${8 + (i % 6)}s` })),
      ),
    );
  }
  return out;
}
