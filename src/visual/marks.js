// 圖像的共用格式：{ tag, attrs, children? } 的樹（mark）。
// 所有程式畫的圖（庭園素材、意象、禪室的景、化境的畫）都輸出這個格式，
// 頁面用 src/ui/svg.js 以 DOM 建出來，不經過任何字串標記。
// 純函式，瀏覽器與測試共用。

export const el = (tag, attrs, children) => ({ tag, attrs, ...(children ? { children } : {}) });

/** 攤平成一串元素（含子元素）。 */
export function flatten(marks) {
  return [marks].flat(Infinity).filter(Boolean).flatMap((mark) => [mark, ...flatten(mark.children ?? [])]);
}

const SAFE_TAGS = new Set(['g', 'path', 'circle', 'ellipse', 'rect', 'line']);
const SAFE_ATTRS = new Set([
  'd', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'opacity', 'transform',
  'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'width', 'height',
]);

/**
 * 檢查一張圖只用了安全的元素與屬性（沒有文字、連結、腳本、外部資源、濾鏡）。
 * colors：允許出現的顏色（fill 與 stroke），不給就不檢查顏色。
 * 回傳問題清單；空陣列表示沒有問題。
 */
export function checkMarks(marks, { colors = null } = {}) {
  const problems = [];
  const allowed = colors && new Set([...colors, 'none']);
  for (const mark of flatten(marks)) {
    if (!SAFE_TAGS.has(mark.tag)) problems.push(`不允許的元素 ${mark.tag}`);
    for (const [key, value] of Object.entries(mark.attrs ?? {})) {
      if (!SAFE_ATTRS.has(key)) problems.push(`不允許的屬性 ${key}`);
      if (/url\(|javascript:|[<>"]/i.test(String(value))) problems.push(`不允許的值 ${key}`);
      if (allowed && (key === 'fill' || key === 'stroke') && !allowed.has(value)) problems.push(`不在色盤裡的顏色 ${key}=${value}`);
    }
  }
  return problems;
}

/** 寫成 SVG 字串：只給測試、工具與匯出用；頁面一律用 DOM。 */
export function toSvgString(marks, { w, h }) {
  const one = (mark) => {
    const attrs = Object.entries(mark.attrs ?? {}).map(([key, value]) => ` ${key}="${value}"`).join('');
    const children = [mark.children ?? []].flat(Infinity).filter(Boolean);
    return children.length ? `<${mark.tag}${attrs}>${children.map(one).join('')}</${mark.tag}>` : `<${mark.tag}${attrs}/>`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${[marks].flat(Infinity).filter(Boolean).map(one).join('')}</svg>`;
}
