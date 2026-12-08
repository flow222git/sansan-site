// 景裡的一點小動靜（決策 E75；賽門 2026-12-06：版畫可以有一點小動態——天氣、光影、生物）。
// 每一景只多一樣很小的東西：飛過的鳥、吹過的葉、過月的雲、茶的熱氣、窗前落下的葉。
// 規矩：
// - 不動點點的畫，只在上面多放一兩個黑色的小形狀；黑的經過黑的地方自然看不見（雲只在月亮上看得到）。
// - 只有黑，沒有灰、沒有透明色塊；動的只有位置與淡入淡出。
// - 怎麼動寫在樣式裡（src/styles/main.css「景裡的小動靜」），次數有限，幾分鐘後就靜下來；換到別的景再回來會重新開始。
// - 「減少動態」時整組不出現。這裡是純資料，沒有計時器，也不看對談。
const el = (tag, attrs) => ({ tag, attrs });
const ink = { fill: '#111' };
const line = { fill: 'none', stroke: '#111', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
const LEAF = 'M0 0q7 -8 16 -1q-8 8 -16 1z';

export const AMBIENT = {
  // 石：一隻鳥從遠處飛過天空
  stone: [el('path', { class: 'amb amb--bird', d: 'M-10 0q5 -7 10 0q5 -7 10 0', ...line })],
  // 砂紋：一片葉子被風吹過
  sand: [el('path', { class: 'amb amb--drift', d: LEAF, ...ink })],
  // 月：一縷雲慢慢經過月亮
  moon: [el('path', { class: 'amb amb--cloud', d: 'M0 0q26 -11 62 -4q34 7 66 -1q-22 13 -64 11q-38 -2 -64 -6z', ...ink })],
  // 茶：兩縷熱氣往上散
  tea: [
    el('path', { class: 'amb amb--steam', d: 'M0 0q-8 -13 0 -25q8 -12 0 -23', ...line }),
    el('path', { class: 'amb amb--steam amb--late', d: 'M0 0q7 -11 0 -21q-7 -10 0 -19', ...line }),
  ],
  // 窗：一片葉子從窗前落下
  window: [el('path', { class: 'amb amb--fall', d: LEAF, ...ink })],
  // 山在有無間：一縷雲從山前經過
  mountain: [el('path', { class: 'amb amb--cloud', d: 'M0 0q26 -11 62 -4q34 7 66 -1q-22 13 -64 11q-38 -2 -64 -6z', ...ink })],
};

/** 一景的小動靜：一個群組，裡面一兩個小形狀。不認得的景回傳空陣列。 */
export function ambientMarks(sceneId) {
  const marks = Object.hasOwn(AMBIENT, sceneId) ? AMBIENT[sceneId] : null;
  return marks ? [{ tag: 'g', attrs: { class: 'zen__ambient', 'aria-hidden': 'true' }, children: marks }] : [];
}
