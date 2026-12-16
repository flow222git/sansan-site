// 主圖上的一點動靜（決策 E84；賽門 2026-12-07：「也讓主圖有些動態」）。規矩沿用景裡的小動靜（E75）：
// - 不動底下的圖。墨跡主圖每重畫一次要幾十到一百多毫秒，動畫做在圖裡會很卡；所以圖保持靜止，動的東西另外疊一層。
// - 一張圖一個主要的動作，很小、很淡：熱氣、水上的光、落葉、船邊的水紋。器物、圓相、柿子不動。
// - 只動位置與淡入淡出；次數有限，大約三分鐘後就靜下來；「減少動態」時整層不出現。
// - 怎麼動寫在樣式裡（src/styles/main.css「主圖上的動靜」）。這裡是純資料，沒有計時器。
//
// 座標和主圖一樣是 1600×900。位置寫在形狀裡，動畫只管相對的移動。
const INK = '#2a2925';
const stroke = (cls, d, w, o) => `<path class="hm hm--${cls}" d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round"/>`;
const shape = (cls, d, o) => `<path class="hm hm--${cls}" d="${d}" fill="${INK}" fill-opacity="${o}"/>`;

export const HERO_MOTION = {
  // 茶：兩縷熱氣往上散
  'asset-hero-02-tea': stroke('steam', 'M772 402q-26 -44 0 -86q24 -40 0 -78', 10, 0.13) + stroke('steam hm--late', 'M828 394q22 -34 0 -66q-20 -30 0 -58', 8, 0.1),
  // 月：水面上斷續的光
  'asset-hero-03-moon': stroke('glint', 'M600 752h150', 5, 0.3) + stroke('glint hm--late', 'M830 806h110', 4, 0.26) + stroke('glint hm--later', 'M690 836h80', 3, 0.22),
  // 竹：一片葉子落下
  'asset-hero-07-bamboo': shape('fall', 'M600 330q20 -22 46 -3q-23 22 -46 3z', 0.62),
  // 舟：船邊的水紋
  'asset-hero-09-boat': stroke('ripple', 'M930 662h110', 3, 0.3) + stroke('ripple hm--late', 'M1064 694h90', 2.5, 0.24) + stroke('ripple hm--later', 'M904 730h70', 2, 0.2),
};

/** 這張主圖有沒有動靜。 */
export const hasHeroMotion = (assetId) => Object.hasOwn(HERO_MOTION, assetId);

/**
 * 疊在主圖上的一層（HTML 字串）；沒有動靜的圖回傳空字串。
 * focusX 是主圖裁切的水平焦點（和圖的 object-position 一樣），圖被裁成別的比例時這一層才對得上。
 */
export function heroMotionLayer(assetId, focusX = 50) {
  if (!hasHeroMotion(assetId)) return '';
  const x = Number.isFinite(Number(focusX)) ? Number(focusX) : 50;
  return `<div class="hero-motion" aria-hidden="true" style="left:${x}%;transform:translateX(-${x}%)"><svg viewBox="0 0 1600 900" focusable="false">${HERO_MOTION[assetId]}</svg></div>`;
}
