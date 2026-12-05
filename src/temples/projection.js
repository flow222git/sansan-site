// 示意地圖的投影：把經緯度換成畫布座標。純邏輯，瀏覽器與測試共用。
// 這不是真正的地圖（沒有底圖、海岸線或道路），只呈現各點的相對位置。

/**
 * points：[{ id, lat, lng }]。回傳 { width, height, points: [{ id, x, y }] }。
 * 以範圍中心的緯度修正經度的間距，讓東西向與南北向的比例接近實際。
 */
export function project(points, { width = 640, padding = 56, minSpan = 0.04, maxHeight = 720, minHeight = 320 } = {}) {
  const valid = points.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
  if (!valid.length) return { width, height: minHeight, points: [] };
  const lats = valid.map((p) => p.lat);
  const lngs = valid.map((p) => p.lng);
  const midLat = (Math.min(...lats) + Math.max(...lats)) / 2;
  const k = Math.cos((midLat * Math.PI) / 180);
  // 只有一個點或點太近時，給一個最小範圍，避免除以零或把點放到無限大。
  const spanX = Math.max((Math.max(...lngs) - Math.min(...lngs)) * k, minSpan);
  const spanY = Math.max(Math.max(...lats) - Math.min(...lats), minSpan);
  const midLng = (Math.min(...lngs) + Math.max(...lngs)) / 2;
  const inner = width - padding * 2;
  let scale = inner / spanX;
  let height = spanY * scale + padding * 2;
  if (height > maxHeight) {
    scale = (maxHeight - padding * 2) / spanY;
    height = maxHeight;
  }
  height = Math.max(height, minHeight);
  return {
    width,
    height: Math.round(height),
    points: valid.map((p) => ({
      ...p,
      x: Math.round((width / 2 + (p.lng - midLng) * k * scale) * 10) / 10,
      y: Math.round((height / 2 - (p.lat - midLat) * scale) * 10) / 10,
    })),
  };
}

/** 外部地圖連結（OpenStreetMap）。只在使用者點擊時才會連出去，頁面本身不載入任何外部資源。 */
export const externalMapUrl = ({ lat, lng }) =>
  `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;

/**
 * 替每個點安排標籤位置，盡量不互相重疊：先試右邊，再試左邊，都不行就往下挪。
 * 回傳的點多了 label: { x, y, anchor }。字寬以全形字估算。
 */
export function placeLabels(points, { width = 640, charWidth = 16, lineHeight = 20, gap = 11 } = {}) {
  const placed = [];
  const box = (p, side, dy) => {
    const w = [...p.title].length * charWidth;
    const x0 = side === 'right' ? p.x + gap : p.x - gap - w;
    return { x0, x1: x0 + w, y0: p.y + dy - lineHeight * 0.75, y1: p.y + dy + lineHeight * 0.25 };
  };
  const hits = (b) => b.x0 < 0 || b.x1 > width || placed.some((o) => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0);
  return [...points]
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .map((p) => {
      let choice = null;
      for (let step = 0; step < 6 && !choice; step += 1) {
        for (const side of ['right', 'left']) {
          const b = box(p, side, 5 + step * lineHeight);
          if (!hits(b)) {
            choice = { side, b, dy: 5 + step * lineHeight };
            break;
          }
        }
      }
      choice ??= { side: 'right', b: box(p, 'right', 5), dy: 5 };
      placed.push(choice.b);
      return {
        ...p,
        label: { x: choice.side === 'right' ? p.x + gap : p.x - gap, y: p.y + choice.dy, anchor: choice.side === 'right' ? 'start' : 'end' },
      };
    });
}
