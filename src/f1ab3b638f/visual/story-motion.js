// 故事主圖上的一點動靜（點點 2026-12-07，Issue #15「一盞茶」樣本：杯中茶煙、窗邊葉片；人物、桌椅、杯子不動）。
// 規矩沿用寺院圖上的小動靜（src/visual/place-motion.js）：
// - 不動點點的圖。動的東西另外疊一層。
// - 只動位置與淡入淡出；次數有限，約三分鐘後靜下來；沒有暫停鍵（賽門 2026-12-07：「自己停，不加按鈕」）。
// - 「減少動態」與列印時整層不出現（樣式在 src/styles/main.css「一幅圖、一個故事」）。
// - 眨眼與呼吸要動到人物，這裡不做；要做得由點點給分層。
// 位置是 [x%, y%]，相對於圖框，所以圖是什麼比例都可以。這裡是純資料，沒有計時器。
const INK = '#111';

const STEAM = `<svg class="sm sm--steam" viewBox="0 0 20 60" preserveAspectRatio="none" style="left:%X%;top:%Y%"><path d="M10 60q-7 -10 0 -20t0 -20t0 -20" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/></svg>`;
const LEAF = `<svg class="sm sm--leaf" viewBox="0 0 16 10" style="left:%X%;top:%Y%"><path d="M0 5q5 -7 16 0q-11 7 -16 0z" fill="${INK}"/></svg>`;

const at = (svg, [x, y], dx = 0) => svg.replace('%X', String(x + dx)).replace('%Y', String(y));
const ok = (v) => Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number' && n >= 0 && n <= 100);

const HEX = /^#[0-9a-f]{6}$/;
const tone = (svg, color) => (HEX.test(color ?? '') ? svg.replaceAll(INK, color) : svg);
const SNOW = `<svg class="sm sm--snow" viewBox="0 0 10 10" style="left:%X%;top:%Y%"><circle cx="5" cy="5" r="4" fill="${INK}"/></svg>`;
const FLUTTER = `<svg class="sm sm--flutter" viewBox="0 0 112 80" style="left:%X%;top:%Y%"><path d="M0 48C40 80 88 76 112 40C80 48 44 32 20 0Z" fill="${INK}"/></svg>`;
const DUST = `<svg class="sm sm--dust" viewBox="0 0 10 10" style="left:%X%;top:%Y%"><circle cx="5" cy="5" r="4" fill="${INK}"/></svg>`;

/**
 * 疊在公案作品上的那一層（決策 E98；賽門 2026-12-07：「請作微動態並上線」）。規矩和上面一樣。
 * motion：{ steam: [x, y], leaves: [[x, y, 角度], …], dust: [x, y], snow: [[x, y], …], flutter: [x, y], tone: { leaf, dust, snow, flutter } }，都可以沒有。
 * 茶氣是墨色；葉子、磚屑（或筆尾的朱點）、雪、幡尾用作品自己的顏色。形狀是這裡寫死的，沒有卡片或訪客的文字。
 * 幡尾（flutter）是照著圖上的幡尾再疊一片，繞著接點輕輕擺，停下來時和圖上的那一片重合。
 */
export function workMotionLayer(motion) {
  const parts = [];
  if (ok(motion?.steam)) parts.push(at(STEAM, motion.steam, -1), at(STEAM, motion.steam, 1.5));
  for (const leaf of (Array.isArray(motion?.leaves) ? motion.leaves : []).slice(0, 4)) {
    if (!ok(leaf?.slice?.(0, 2))) continue;
    const turn = typeof leaf[2] === 'number' && Math.abs(leaf[2]) <= 180 ? leaf[2] : 0;
    parts.push(tone(at(LEAF, leaf), motion.tone?.leaf).replace('<path', `<path transform="rotate(${turn} 0 5)"`));
  }
  if (ok(motion?.dust)) for (const [dx, dy] of [[0, 0], [2.5, -2], [-1.5, -3.5], [4.5, -5], [1, -7]]) parts.push(tone(at(DUST, [motion.dust[0], motion.dust[1] + dy], dx), motion.tone?.dust));
  // 雪：每一點各自慢慢落；錯開的時間寫在各自身上
  (Array.isArray(motion?.snow) ? motion.snow : []).slice(0, 8).forEach((spot, i) => {
    if (ok(spot)) parts.push(tone(at(SNOW, spot), motion.tone?.snow).replace('style="', `style="animation-delay:${(1 + i * 1.3).toFixed(1)}s;`));
  });
  if (ok(motion?.flutter)) parts.push(tone(at(FLUTTER, motion.flutter), motion.tone?.flutter));
  return parts.length ? `<span class="story-motion" aria-hidden="true">${parts.join('')}</span>` : '';
}

/** 疊在故事主圖上的那一層。沒有給位置就什麼都沒有。 */
export function storyMotionLayer(motion) {
  const parts = [];
  // 茶煙兩縷，一前一後；位置是杯口
  if (ok(motion?.steam)) parts.push(at(STEAM, motion.steam, -1), at(STEAM, motion.steam, 1.5));
  if (ok(motion?.leaf)) parts.push(at(LEAF, motion.leaf));
  return parts.length ? `<span class="story-motion" aria-hidden="true">${parts.join('')}</span>` : '';
}
