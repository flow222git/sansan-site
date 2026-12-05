// 石組的名稱，以及砂紋的幾何（同心、直線、波紋）。
// 石與砂紋的畫法在 src/garden/atlas.js（點點的原創素材）；這裡只有名稱與鋪砂紋用的線。
// 純資料與純函式，瀏覽器與測試共用。

/** 石組：鍵與名稱。畫法見 atlas.js 的 stoneArt。 */
export const STONE_SHAPES = {
  tall: { label: '立石' },
  low: { label: '伏石' },
  pair: { label: '二石' },
  triad: { label: '三石' },
  lean: { label: '斜石' },
  scatter: { label: '散石' },
};

const n = (v) => Math.round(v * 10) / 10;

/** 同心砂紋：壓扁的圓（地面的透視），由外往內。 */
export function ringPaths({ cx, cy, rx, count, gap, squash = 0.6 }) {
  return Array.from({ length: count }, (_, i) => {
    const r = rx - i * gap;
    const ry = n(r * squash);
    return `M${n(cx - r)} ${n(cy)} A${n(r)} ${ry} 0 1 0 ${n(cx + r)} ${n(cy)} A${n(r)} ${ry} 0 1 0 ${n(cx - r)} ${n(cy)}`;
  });
}

/** 直線砂紋：平行的橫線。 */
export function linePaths({ x1, x2, y, count, gap }) {
  return Array.from({ length: count }, (_, i) => `M${n(x1)} ${n(y + i * gap)} L${n(x2)} ${n(y + i * gap)}`);
}

/** 波紋砂紋：平行的起伏線。 */
export function wavePaths({ x1, x2, y, count, gap, amp = 6, period = 80 }) {
  return Array.from({ length: count }, (_, i) => {
    const yy = y + i * gap;
    let d = `M${n(x1)} ${n(yy)}`;
    let up = i % 2 === 0;
    for (let x = x1; x < x2 - 0.01; x += period / 2) {
      const end = Math.min(x + period / 2, x2);
      d += ` Q${n((x + end) / 2)} ${n(yy + (up ? -amp : amp))} ${n(end)} ${n(yy)}`;
      up = !up;
    }
    return d;
  });
}

export const SAND_KINDS = { rings: ringPaths, lines: linePaths, waves: wavePaths };

/** 砂紋占的範圍（用來估算留白比例；線本身很細，這是保守的算法）。 */
export function sandArea(sand) {
  if (sand.kind === 'rings') return Math.PI * sand.rx * sand.rx * (sand.squash ?? 0.6);
  return (sand.x2 - sand.x1) * sand.count * sand.gap;
}
