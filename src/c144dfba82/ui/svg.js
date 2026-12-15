// 以 DOM 建立 SVG 元素。圖像資料的格式見 src/visual/marks.js。
const SVG_NS = 'http://www.w3.org/2000/svg';

export function svg(tag, attrs, ...children) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs ?? {})) if (value != null && value !== false) node.setAttribute(key, value);
  node.append(...children.flat(Infinity).filter(Boolean));
  return node;
}

/** 把一個 mark（{ tag, attrs, children? }）建成 SVG 元素。 */
export const fromMark = (mark) => svg(mark.tag, mark.attrs, [mark.children ?? []].flat(Infinity).filter(Boolean).map(fromMark));
