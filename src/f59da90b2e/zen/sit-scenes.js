// 坐一會兒的五個景，換成精繪、會慢慢動的圖（賽門 2026-12-08：「這些圖都必須要很精緻，能有動態就有動態」）。
// 圖由 tools/make-sit-scenes.mjs 產生，放在 assets/sit/；說明文字與 assets/sit/manifest.json 一致（測試會對）。
// 頁面把圖的原文嵌進來（不是 <img>），圖裡 class="sit-m" 那幾層才會照 main.css 慢慢動；
// 縮圖用 <img>，所以是靜的。圖讀不到時，景退回原本的黑白版畫。
// 純資料，瀏覽器與測試共用。
import { SCENE_IDS } from './scenes.js';

export const SIT_SCENES = {
  stone: { file: 'assets/sit/sit-stone.svg', alt: '木刻版畫風的石庭。瓦頂土牆前一方白砂，砂紋一道一道繞過三組石頭，大的兩組立在苔上。雲影慢慢從砂上走過，偶爾一片紅葉從牆頭落下。' },
  sand: { file: 'assets/sit/sit-sand.svg', alt: '木刻版畫風，從上往下看一片耙過的白砂。直紋遇到三座長了苔的石島就繞成一圈一圈；右上角伸進一枝松，輕輕擺。雲影慢慢從砂上走過，一隻蜻蜓停在石島邊，偶爾換個地方。' },
  moon: { file: 'assets/sit/sit-moon.svg', alt: '木刻版畫風的夜湖。遠山三層，越近越深，山上幾棵小杉，山腰一道薄霧。滿月掛在右上，一縷雲慢慢從月前經過；水面上的月影一明一暗，近處的蘆葦輕輕擺。' },
  tea: { file: 'assets/sit/sit-tea.svg', alt: '木刻版畫風的茶室一角。左邊是障子，窗外的竹影映在紙上輕輕晃；土風爐裡的炭火微微亮著，上面坐著一只寬肩的鐵釜。右邊的床之間掛著一幅圓相，蓆上一只黑茶碗盛著點好的抹茶，旁邊是漆棗與茶杓。釜口和碗口的熱氣一縷一縷往上散。' },
  window: { file: 'assets/sit/sit-window.svg', alt: '木刻版畫風，土牆上一扇圓窗。窗外霧裡是竹林，近處三根竹子輕輕擺，偶爾一片竹葉飄落。窗透進來的光落在板上；牆的右邊映著竹葉的影子，窗下一只圓腹小壺插著一枝白椿。' },
  mountain: { file: 'assets/sit/sit-mountain.svg', alt: '水墨淡彩的霧中山林。滿山的樹一點一點堆起來，越遠越淡；近處兩棵老樹，枝幹彎折。雲霧一層一層，有的慢慢飄過，有的慢慢變濃又變淡，山一下看得見、一下隱進霧裡。' },
};

/** 這一景的精繪圖；不是五個景之一就沒有。 */
export const sitScene = (id) => (SCENE_IDS.includes(id) ? SIT_SCENES[id] : null);

/**
 * 把讀到的 SVG 原文變成可以嵌進頁面的元素。只收 <svg> 開頭的圖，拿掉 script、foreignObject 與 on* 屬性，
 * 不合格就回 null（呼叫的一方退回黑白版畫）。parse 由呼叫的一方給（瀏覽器的 DOMParser）。
 */
export function cleanSvg(text, parse) {
  if (typeof text !== 'string' || !/^\s*<svg[\s>]/.test(text)) return null;
  const doc = parse(text);
  const root = doc?.documentElement;
  if (!root || root.nodeName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) return null;
  for (const bad of root.querySelectorAll('script, foreignObject')) bad.remove();
  for (const el of [root, ...root.querySelectorAll('*')]) {
    for (const { name } of [...el.attributes]) if (/^on/i.test(name) || /^(xlink:)?href$/i.test(name) && !/^#/.test(el.getAttribute(name))) el.removeAttribute(name);
  }
  return root;
}
