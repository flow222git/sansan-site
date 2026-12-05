// 入庭用的石形與砂紋元件。全部是程式畫出來的占位素材，不是正式美術；
// 正式的版畫素材到位後，換掉這一檔的內容即可，構圖與互動不用動。
// 純資料與純函式，瀏覽器與測試共用。

/**
 * 石形：畫在 100×100 的方格裡，底邊在 y=90。
 * rocks 是石的輪廓（遠觀只有線，走近才填墨）；cuts 是刻線（填墨後以留白呈現）。
 */
export const STONE_SHAPES = {
  tall: {
    label: '立石',
    rocks: ['M38 90 L31 60 L36 28 L50 9 L62 23 L68 56 L64 90 Z'],
    cuts: ['M50 12 L46 42 L52 72', 'M58 30 L60 58'],
  },
  low: {
    label: '伏石',
    rocks: ['M8 90 L14 68 L34 56 L62 54 L86 66 L94 90 Z'],
    cuts: ['M22 70 L44 62 L70 64', 'M52 76 L80 78'],
  },
  pair: {
    label: '二石',
    rocks: ['M20 90 L17 58 L27 31 L41 21 L51 41 L53 90 Z', 'M60 90 L62 71 L76 63 L90 73 L92 90 Z'],
    cuts: ['M38 26 L34 54 L40 78', 'M68 72 L82 76'],
  },
  triad: {
    label: '三石',
    rocks: [
      'M36 90 L34 50 L44 19 L56 15 L64 45 L66 90 Z',
      'M8 90 L10 71 L22 61 L32 71 L32 90 Z',
      'M70 90 L72 65 L84 59 L94 75 L94 90 Z',
    ],
    cuts: ['M50 20 L47 50 L53 76', 'M14 74 L26 72', 'M78 68 L88 78'],
  },
  lean: {
    label: '斜石',
    rocks: ['M20 90 L30 51 L58 17 L74 25 L70 61 L80 90 Z'],
    cuts: ['M60 22 L44 52 L42 78', 'M66 42 L62 70'],
  },
  scatter: {
    label: '散石',
    rocks: ['M6 90 L10 75 L24 69 L36 79 L38 90 Z', 'M44 90 L46 67 L60 59 L72 71 L72 90 Z', 'M78 90 L80 81 L90 77 L96 85 L96 90 Z'],
    cuts: ['M14 78 L28 80', 'M52 68 L64 74'],
  },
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
