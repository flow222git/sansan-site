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

// ── 有手感的砂紋（決策 E85）──────────────────────────────────────────
// 砂紋是耙出來的：一耙有幾根齒，同一耙的幾條線一起晃（所以彼此平行），耙與耙之間略有錯開；
// 手會抖、力道有輕重，所以線不是筆直的，溝的另一邊還有一道淺淺的砂脊。
// 全部是算出來的形狀，沒有濾鏡（拖石頭時整片砂要重畫，濾鏡會卡）；同樣的庭每次畫出來都一樣。

/** 一耙幾根齒。 */
export const TINES = 5;
const TAU = Math.PI * 2;
const hash = (k) => {
  let t = Math.imul((k | 0) ^ 0x9e3779b9, 2654435761) >>> 0;
  t ^= t >>> 15;
  t = Math.imul(t, 2246822519) >>> 0;
  t ^= t >>> 13;
  return (t >>> 0) / 4294967296;
};
/** 第 pass 耙、第 row 條線，在 x 的地方偏多少：前兩項整耙一起晃，最後一項是每根齒自己的一點抖。 */
const wobble = (pass, row, x) =>
  1.5 * Math.sin(x / 173 + hash(pass * 3 + 1) * TAU) + 0.7 * Math.sin(x / 59 + hash(pass * 3 + 2) * TAU) + 0.22 * Math.sin(x / 31 + row * 1.7) + (hash(pass * 3 + 3) - 0.5) * 2.4;

/** 把一串點連成順的線（每兩點的中點相接）。 */
function smooth(points) {
  let d = `M${n(points[0][0])} ${n(points[0][1])}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const [x, y] = points[i];
    const [nx, ny] = points[i + 1];
    d += ` Q${n(x)} ${n(y)} ${n((x + nx) / 2)} ${n((y + ny) / 2)}`;
  }
  const [lx, ly] = points[points.length - 1];
  return `${d} L${n(lx)} ${n(ly)}`;
}

/**
 * 手耙的直紋或波紋。span 和 linePaths／wavePaths 一樣；wave 給 { amp, period } 就是波紋。
 * 回傳 { main, ridge, rows }：main 是溝，ridge 是溝旁那道淺淺的砂脊，rows 是每條線的編號（給斷筆的錯位用）。
 * 線的編號照它在庭裡的位置算，所以鋪滿螢幕（線變多）時，畫布裡的線不會變樣。
 */
export function handRakePaths({ x1, x2, y, count, gap }, { wave = null } = {}) {
  const step = wave ? wave.period / 8 : 48;
  const main = [];
  const ridge = [];
  const rows = [];
  for (let i = 0; i < count; i += 1) {
    const yy = y + i * gap;
    const row = Math.round(yy / gap);
    const pass = Math.floor(row / TINES);
    const amp = wave ? (wave.amp / 2) * (0.86 + 0.28 * hash(pass * 3 + 5)) : 0;
    const flip = row % 2 === 0 ? -1 : 1;
    const points = [];
    for (let x = x1; ; x += step) {
      const xx = Math.min(x, x2);
      points.push([xx, yy + wobble(pass, row, xx) + (wave ? flip * amp * Math.sin(((xx - x1) / wave.period) * TAU) : 0)]);
      if (xx >= x2) break;
    }
    main.push(smooth(points));
    ridge.push(smooth(points.map(([px, py]) => [px, py + gap * 0.085 + 0.9])));
    rows.push(row);
  }
  return { main, ridge, rows };
}

/** 手耙的同心紋：每一圈略有起伏，起筆與收筆之間留一點沒接上的縫。seed 讓每組石的圈不一樣。 */
export function handRingPaths({ cx, cy, rx, count, gap, squash = 0.6 }, seed = 0) {
  return Array.from({ length: count }, (_, i) => {
    const r = rx - i * gap;
    const k = seed * 7 + i;
    const start = hash(k * 3 + 1) * TAU;
    const p = hash(k * 3 + 2) * TAU;
    const points = Array.from({ length: 41 }, (_, j) => {
      const a = start + (j / 40) * (TAU - 0.16);
      const rr = r * (1 + 0.013 * Math.sin(3 * a + p) + 0.006 * Math.sin(7 * a + p * 2));
      return [cx + rr * Math.cos(a), cy + rr * squash * Math.sin(a)];
    });
    return smooth(points);
  });
}

export const SAND_KINDS = { rings: ringPaths, lines: linePaths, waves: wavePaths };

/** 砂紋占的範圍（用來估算留白比例；線本身很細，這是保守的算法）。 */
export function sandArea(sand) {
  if (sand.kind === 'rings') return Math.PI * sand.rx * sand.rx * (sand.squash ?? 0.6);
  return (sand.x2 - sand.x1) * sand.count * sand.gap;
}
