// 故事主圖上的一點動靜（點點 2026-12-07，Issue #15「一盞茶」樣本：杯中茶煙、窗邊葉片；人物、桌椅、杯子不動）。
// 規矩沿用寺院圖上的小動靜（src/visual/place-motion.js）：
// - 不動點點的圖。動的東西另外疊一層。
// - 只動位置與淡入淡出；次數有限，約三分鐘後靜下來；沒有暫停鍵（賽門 2026-12-07：「自己停，不加按鈕」）。
// - 「減少動態」與列印時整層不出現（樣式在 src/styles/main.css「一幅圖、一個故事」）。
// - 眨眼與呼吸要動到人物，這裡不做；要做得由點點給分層。
// 位置是 [x%, y%]，相對於圖框，所以圖是什麼比例都可以。這裡是純資料，沒有計時器。
import { geeseLayer } from './geese.js';

const INK = '#111';

const STEAM = `<svg class="sm sm--steam" viewBox="0 0 20 60" preserveAspectRatio="none" style="left:%X%;top:%Y%"><path d="M10 60q-4 -10 0 -20t0 -20t0 -18" fill="none" stroke="${INK}" stroke-width="1.1" stroke-linecap="round"/></svg>`;
const LEAF = `<svg class="sm sm--leaf" viewBox="0 0 16 10" style="left:%X%;top:%Y%"><path d="M0 5q5 -7 16 0q-11 7 -16 0z" fill="${INK}"/></svg>`;

const at = (svg, [x, y], dx = 0) => svg.replace('%X', String(x + dx)).replace('%Y', String(y));
const ok = (v) => Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number' && n >= 0 && n <= 100);

// 幡整片飄（賽門 2026-12-07：「幡請整個飄動」）：圖不能變形，所以公開用的那張圖不畫幡（-base），幡另外疊一層、整片擺動，幡尾再多擺一點。
// 這一層不是可有可無的動靜而是畫的一部分：減少動態與列印時照樣在，只是不動。所以不放在 .story-motion 裡。
// 形狀與顏色照 tools/make-koan-works.mjs 的〈風幡心動〉，只給這一件用。
const CLOTH = 'M204 120C380 80 500 220 640 240S860 300 940 460C1000 580 940 660 1000 760C940 744 880 700 852 636C800 500 720 440 600 416S360 380 208 300Z';
export function workClothLayer(motion) {
  if (motion?.cloth !== true) return '';
  return `<span class="work-cloth" aria-hidden="true"><svg viewBox="0 0 1600 1000" preserveAspectRatio="none"><defs><filter id="sm-cloth-r" x="-8%" y="-8%" width="116%" height="116%"><feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="71" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="12"/></filter><clipPath id="sm-cloth-clip"><path d="${CLOTH}"/></clipPath></defs><g class="wc wc--cloth" filter="url(#sm-cloth-r)"><path d="${CLOTH}" fill="#284766"/><g clip-path="url(#sm-cloth-clip)" fill="none" stroke-linecap="round"><path d="M208 208C380 192 500 300 640 324S840 400 904 560" stroke="#1b3148" stroke-width="22" opacity=".6"/><path d="M420 150C470 230 470 320 440 390" stroke="#1b3148" stroke-width="14" opacity=".5"/><path d="M700 260C760 340 770 420 740 470" stroke="#1b3148" stroke-width="14" opacity=".5"/><path d="M230 150C380 130 500 250 640 270S850 330 920 470" stroke="#6f8ba6" stroke-width="7" opacity=".55"/><path d="M880 540C930 620 900 680 950 740" stroke="#6f8ba6" stroke-width="6" opacity=".45"/></g><path class="wc wc--tail" d="M1000 760C1040 792 1088 788 1112 752C1080 760 1044 744 1020 712Z" fill="#284766"/></g></svg></span>`;
}

const HEX = /^#[0-9a-f]{6}$/;
const tone = (svg, color) => (HEX.test(color ?? '') ? svg.replaceAll(INK, color) : svg);
const SNOW = `<svg class="sm sm--snow" viewBox="0 0 10 10" style="left:%X%;top:%Y%"><circle cx="5" cy="5" r="4" fill="${INK}"/></svg>`;
const FLUTTER = `<svg class="sm sm--flutter" viewBox="0 0 112 80" style="left:%X%;top:%Y%"><path d="M0 48C40 80 88 76 112 40C80 48 44 32 20 0Z" fill="${INK}"/></svg>`;
// 一喝（賽門 2026-12-07：「一喝動態可以大，搭配故事的大叫一聲感覺」）：
// 一道朱色從筆頭沿著那一筆衝出去、馬上散掉，同時一把朱點跟著飛；然後靜十來秒，再一聲。
// 形狀照〈臨濟一喝〉那一筆的走向（左下到右上）寫死，只給這一件用。
const SURGE = `<svg class="sm sm--surge" viewBox="0 0 1600 1000" preserveAspectRatio="none" style="left:0%;top:0%;transform-origin:%X% %Y%"><path transform="rotate(-22 800 500)" d="M-60 520C260 400 620 620 960 480S1500 440 1720 500" fill="none" stroke="${INK}" stroke-width="280" stroke-linecap="round"/></svg>`;
const SPARK = `<svg class="sm sm--shout" viewBox="0 0 10 10" style="left:%X%;top:%Y%"><circle cx="5" cy="5" r="4.5" fill="${INK}"/></svg>`;
// 炭火、香頭的微光（賽門 2026-12-07：「該有的動態也請發展」）：一團糊開的光，慢慢明暗；顏色用作品自己的。
const GLOW = `<svg class="sm sm--glow" viewBox="0 0 10 10" style="left:%X%;top:%Y%"><circle cx="5" cy="5" r="4" fill="${INK}"/></svg>`;
// 水紋：從手邊一圈一圈散開。
const RIPPLE = `<svg class="sm sm--ripple" viewBox="0 0 40 14" style="left:%X%;top:%Y%"><ellipse cx="20" cy="7" rx="18" ry="6" fill="none" stroke="${INK}" stroke-width=".9"/></svg>`;
const DUST = `<svg class="sm sm--dust" viewBox="0 0 10 10" style="left:%X%;top:%Y%"><circle cx="5" cy="5" r="4" fill="${INK}"/></svg>`;

// ---- 坐一會兒的十六幅一直動（決策 E104）。形狀寫死，位置、數量、顏色由清單給。
// 霧：一道很寬的淡帶，橫著慢慢漂；從畫面左邊外面一直延伸到右邊外面。
const MIST = `<svg class="sm sm--mist" viewBox="0 0 400 40" preserveAspectRatio="none" style="left:-20%;top:%Y%;width:140%;height:12%;margin-top:-6%"><ellipse cx="200" cy="20" rx="196" ry="16" fill="${INK}" opacity="%O"/></svg>`;
// 水面閃：一小段橫的亮線，明暗與左右輕晃。
const SHIMMER = `<svg class="sm sm--shimmer" viewBox="0 0 30 4" style="left:%X%;top:%Y%"><rect x="0" y="1" width="30" height="2" rx="1" fill="${INK}"/></svg>`;
// 水滴：從缽底落下去，落到一半淡掉。
const DRIP = `<svg class="sm sm--drip" viewBox="0 0 10 14" style="left:%X%;top:%Y%"><path d="M5 0C7 5 9 8 9 10a4 4 0 0 1 -8 0C1 8 3 5 5 0Z" fill="${INK}"/></svg>`;
// 聲紋：一圈一圈從擊竹的地方散開。
const RINGS = `<svg class="sm sm--rings" viewBox="0 0 40 40" style="left:%X%;top:%Y%"><circle cx="20" cy="20" r="18" fill="none" stroke="${INK}" stroke-width=".8"/></svg>`;
// 遠鳥：一個小小的 V，慢慢往右飛、稍微上下。
const BIRD = `<svg class="sm sm--bird" viewBox="0 0 44 16" style="left:%X%;top:%Y%"><path d="M0 14Q11 0 22 14Q33 0 44 14" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></svg>`;
// 光：一團很淡的光，從 from 慢慢移到 to 再回來。邊緣用 CSS 的靜態 blur 糊開（同一頁可能有好幾幅，不用帶 id 的漸層，免得 id 撞在一起）。
const LIGHT = `<svg class="sm sm--light" viewBox="0 0 10 10" style="left:%X%;top:%Y%"><circle cx="5" cy="5" r="4" fill="${INK}"/></svg>`;
// 一呼一吸：一圈很淡的橢圓，極慢地漲縮。
const BREATHE = `<svg class="sm sm--breathe" viewBox="0 0 40 20" style="left:%X%;top:%Y%"><ellipse cx="20" cy="10" rx="19" ry="9" fill="none" stroke="${INK}" stroke-width=".4"/></svg>`;
const r2 = (v) => Math.round(v * 100) / 100;

/**
 * 疊在公案作品上的那一層（決策 E98；賽門 2026-12-07：「請作微動態並上線」）。規矩和上面一樣。
 * motion：{ steam: [x, y], glow: [[x, y, 大小%], …], ripple: [[x, y], …], leaves: [[x, y, 角度], …], dust: [x, y], snow: [[x, y], …], flutter: [x, y], shout: [x, y]（筆頭）, mist: [[y, 濃淡], …], shimmer: [[x, y], …], drip: [x, y], rings: [x, y], birds: [[x, y], …], light: { from, to, size }, breathe: [x, y, 大小%], sway（重畫那一塊，見 workPartLayer）, loop（一直動）, tone: { steam, glow, ripple, leaf, dust, snow, flutter, shout } }，都可以沒有。
 * 茶氣預設是墨色，深色的畫可以用 tone.steam 換成淺色；葉子、磚屑（或筆尾的朱點）、雪、幡尾用作品自己的顏色。形狀是這裡寫死的，沒有卡片或訪客的文字。
 * 幡尾（flutter）是照著圖上的幡尾再疊一片，繞著接點輕輕擺，停下來時和圖上的那一片重合。
 */
export function workMotionLayer(motion) {
  const parts = [];
  if (ok(motion?.steam)) parts.push(tone(at(STEAM, motion.steam, -1), motion.tone?.steam), tone(at(STEAM, motion.steam, 1.5), motion.tone?.steam));
  (Array.isArray(motion?.glow) ? motion.glow : []).slice(0, 4).forEach((spot, i) => {
    if (!ok(spot?.slice?.(0, 2))) return;
    const size = typeof spot[2] === 'number' && spot[2] > 0 && spot[2] <= 20 ? spot[2] : 4;
    parts.push(tone(at(GLOW, spot), motion.tone?.glow).replace('style="', `style="width:${size}%;margin:-${size / 2}% 0 0 -${size / 2}%;animation-delay:${(1 + i * 1.7).toFixed(1)}s;`));
  });
  (Array.isArray(motion?.ripple) ? motion.ripple : []).slice(0, 2).forEach((spot, i) => {
    if (!ok(spot)) return;
    for (const k of [0, 1]) parts.push(tone(at(RIPPLE, spot), motion.tone?.ripple).replace('style="', `style="animation-delay:${(1.5 + i * 1.2 + k * 3).toFixed(1)}s;`));
  });
  for (const leaf of (Array.isArray(motion?.leaves) ? motion.leaves : []).slice(0, 4)) {
    if (!ok(leaf?.slice?.(0, 2))) continue;
    const turn = typeof leaf[2] === 'number' && Math.abs(leaf[2]) <= 180 ? leaf[2] : 0;
    parts.push(tone(at(LEAF, leaf), motion.tone?.leaf).replace('<path', `<path transform="rotate(${turn} 0 5)"`));
  }
  // 落葉：從枝上掉下來，邊落邊轉，各自錯開（賽門 2026-12-07：「樹葉沒有掉落」）
  (Array.isArray(motion?.fall) ? motion.fall : []).slice(0, 6).forEach((spot, i) => {
    if (ok(spot)) parts.push(tone(at(LEAF, spot), motion.tone?.leaf).replace('sm--leaf', 'sm--fall').replace('style="', `style="animation-delay:${(1 + i * 2.3).toFixed(1)}s;`));
  });
  if (ok(motion?.dust)) for (const [dx, dy] of [[0, 0], [2.5, -2], [-1.5, -3.5], [4.5, -5], [1, -7]]) parts.push(tone(at(DUST, [motion.dust[0], motion.dust[1] + dy], dx), motion.tone?.dust));
  if (ok(motion?.shout)) {
    const [hx, hy] = motion.shout;
    parts.push(tone(at(SURGE, motion.shout), motion.tone?.shout));
    for (let i = 0; i < 20; i++) {
      const t = i / 19;
      const jitter = (((i * 37) % 11) - 5) * 0.9;
      const spot = [Math.min(100, Math.round((hx + t * 45 + jitter * 0.3) * 10) / 10), Math.max(0, Math.round((hy - t * 29 + jitter) * 10) / 10)];
      parts.push(tone(at(SPARK, spot), motion.tone?.shout).replace('style="', `style="width:${(1.2 + (i % 5) * 0.6).toFixed(2)}%;animation-delay:${(1.5 + (i % 5) * 0.05).toFixed(2)}s;`));
    }
  }
  // 雪：每一點各自慢慢落；錯開的時間寫在各自身上
  (Array.isArray(motion?.snow) ? motion.snow : []).slice(0, 18).forEach((spot, i) => {
    if (ok(spot)) parts.push(tone(at(SNOW, spot), motion.tone?.snow).replace('style="', `style="width:${(0.9 + (i % 3) * 0.35).toFixed(2)}%;animation-delay:${(0.5 + i * 0.55).toFixed(2)}s;`));
  });
  if (ok(motion?.flutter)) parts.push(tone(at(FLUTTER, motion.flutter), motion.tone?.flutter));
  (Array.isArray(motion?.mist) ? motion.mist : []).slice(0, 3).forEach(([y, o] = [], i) => {
    if (!ok([50, y]) || !(o > 0 && o <= 1)) return;
    parts.push(tone(MIST.replace('%Y', String(y)).replace('%O', String(o)), motion.tone?.mist).replace('style="', `style="animation-delay:-${(i * 23).toFixed(0)}s;`));
  });
  (Array.isArray(motion?.shimmer) ? motion.shimmer : []).slice(0, 8).forEach((spot, i) => {
    if (ok(spot)) parts.push(tone(at(SHIMMER, spot), motion.tone?.shimmer).replace('style="', `style="animation-delay:-${(i * 1.9).toFixed(1)}s;`));
  });
  if (ok(motion?.drip)) parts.push(tone(at(DRIP, motion.drip), motion.tone?.drip));
  if (ok(motion?.rings)) for (const k of [0, 1, 2]) parts.push(tone(at(RINGS, motion.rings), motion.tone?.rings).replace('style="', `style="animation-delay:${(k * 3).toFixed(0)}s;`));
  (Array.isArray(motion?.birds) ? motion.birds : []).slice(0, 4).forEach((spot, i) => {
    if (ok(spot)) parts.push(tone(at(BIRD, spot), motion.tone?.birds).replace('style="', `style="animation-delay:-${(i * 17).toFixed(0)}s;`));
  });
  const light = motion?.light;
  if (ok(light?.from) && ok(light?.to) && light.size > 0 && light.size <= 80) {
    const dx = r2(((light.to[0] - light.from[0]) / light.size) * 100);
    const dy = r2(((light.to[1] - light.from[1]) / light.size) * 100);
    parts.push(tone(at(LIGHT, light.from), motion.tone?.light).replace('style="', `style="width:${light.size}%;margin:-${light.size / 2}% 0 0 -${light.size / 2}%;--dx:${dx}%;--dy:${dy}%;`));
  }
  const br = motion?.breathe;
  if (ok(br?.slice?.(0, 2)) && br[2] > 0 && br[2] <= 80) parts.push(tone(at(BREATHE, br), motion.tone?.breathe).replace('style="', `style="width:${br[2]}%;margin:-${br[2] / 4}% 0 0 -${br[2] / 2}%;`));
  const cls = motion?.loop === true ? 'story-motion story-motion--loop' : 'story-motion';
  return parts.length ? `<span class="${cls}" aria-hidden="true">${parts.join('')}</span>` : '';
}

/** 疊在故事主圖上的那一層。沒有給位置就什麼都沒有。 */
export function storyMotionLayer(motion) {
  const parts = [];
  // 茶煙兩縷，一前一後；位置是杯口
  if (ok(motion?.steam)) parts.push(at(STEAM, motion.steam, -1), at(STEAM, motion.steam, 1.5));
  if (ok(motion?.leaf)) parts.push(at(LEAF, motion.leaf));
  return parts.length ? `<span class="story-motion" aria-hidden="true">${parts.join('')}</span>` : '';
}

const PART_FILE = /^assets\/works\/[a-z0-9-]+\.svg$/;
const MODES = ['rotate', 'skew', 'flicker'];
/**
 * 重畫的那一塊（決策 E104）：拆出來的竹、草、牛尾、花枝、火苗、花，疊在底圖上自己擺。
 * 和幡一樣是畫的一部分：減少動態與列印時照樣在、停在原位（樣式 .work-part），所以不放在 .story-motion 裡。
 */
export function workPartLayer(work) {
  if (work?.id === 'work-31-geese-no-trace' && work.baseFile === 'assets/works/work-31-geese-no-trace-base.svg') return geeseLayer();
  const s = work?.motion?.sway;
  if (!PART_FILE.test(work?.partFile ?? '') || !ok(s?.origin) || !MODES.includes(s.mode) || !(Math.abs(s.deg) > 0 && Math.abs(s.deg) <= 12)) return '';
  return `<img class="work-part work-part--${s.mode}" src="${work.partFile}" alt="" aria-hidden="true" style="transform-origin:${s.origin[0]}% ${s.origin[1]}%;--deg:${s.deg}deg">`;
}
