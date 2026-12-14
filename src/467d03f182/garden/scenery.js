// 坐看時庭外的景片（決策 E89）：竹林、遠山、松、矮籬、日輪、木地板、土牆的紋、線刻用的排線。
// 每一張都是畫在 canvas 上的平面圖，像紙戲台的景片一樣立在庭的後面；只用平塗與線，沒有漸層。
// 原創、程式產生（Claude 的暫代圖，正式的圖待點點）。固定種子，每次畫出來都一樣。
// 這一檔只碰 canvas 2D，不帶 three.js。顏色全部由呼叫的人給。

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sheet(w, h) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const c = canvas.getContext('2d');
  c.lineCap = 'round';
  c.lineJoin = 'round';
  return { canvas, c };
}

/**
 * 竹林：一叢一叢的，叢與叢之間留空（看得到天與牆）。clumps 是幾叢。
 * thin：只有細稈與少量的葉，看起來淡（遠的一層；黑白風格不能用灰，線刻也用這個）。
 */
export function bamboo({ color, clumps = 5, thin = false, seed = 3 }) {
  const w = 2048;
  const h = 768;
  const { canvas, c } = sheet(w, h);
  const rand = rng(seed);
  c.strokeStyle = color;
  c.fillStyle = color;
  // 每叢的位置大致平均，但左右挪一點；每叢三到六稈，稈與稈不等距、不等高
  const stalks = [];
  for (let g = 0; g < clumps; g += 1) {
    const centre = ((g + 0.5 + (rand() - 0.5) * 0.7) / clumps) * w;
    const count = 3 + Math.floor(rand() * 4);
    for (let i = 0; i < count; i += 1) stalks.push(centre + (rand() - 0.5) * (thin ? 190 : 150) * (0.5 + i * 0.25));
  }
  for (const x0 of stalks) {
    const lean = (rand() - 0.5) * 0.2;
    const top = h * (0.05 + rand() * 0.38);
    const width = (thin ? 3 : 7) + rand() * (thin ? 3 : 7);
    // 稈：一節一節，節與節之間留一道縫
    let y = h;
    while (y > top) {
      const len = 70 + rand() * 60;
      const y2 = Math.max(top, y - len);
      c.lineWidth = width * (0.55 + 0.45 * (y / h));
      c.beginPath();
      c.moveTo(x0 + (h - y) * lean, y - 4);
      c.lineTo(x0 + (h - y2) * lean, y2 + 4);
      c.stroke();
      y = y2;
    }
    // 葉：稈頂往下垂的幾撮
    const tx = x0 + (h - top) * lean;
    const tufts = thin ? 2 : 4 + Math.floor(rand() * 3);
    for (let k = 0; k < tufts; k += 1) {
      const lx = tx + (rand() - 0.5) * 170;
      const ly = top + rand() * 210;
      for (let j = 0; j < (thin ? 3 : 5); j += 1) {
        const a = Math.PI * (0.25 + rand() * 0.5);
        const len = 30 + rand() * 40;
        const ex = lx + Math.cos(a) * len * (rand() < 0.5 ? 1 : -1);
        const ey = ly + Math.sin(a) * len;
        c.beginPath();
        c.moveTo(lx, ly);
        c.quadraticCurveTo((lx + ex) / 2 + 7, (ly + ey) / 2 - 5, ex, ey);
        c.quadraticCurveTo((lx + ex) / 2 - 5, (ly + ey) / 2 + 6, lx, ly);
        c.fill();
      }
    }
  }
  return canvas;
}

/**
 * 山。mode：'fill' 平塗；'hatch' 斜刻線；'line' 只有稜線（最遠的一層）。
 * cut：平塗的山上幾道留白的刻線，用這個顏色。
 */
export function hills({ color, mode = 'fill', cut = null, seed = 5, rise = 0.6 }) {
  const w = 2048;
  const h = 512;
  const { canvas, c } = sheet(w, h);
  const rand = rng(seed);
  const p = [rand() * 6, rand() * 6, rand() * 6];
  const ridge = (x) => {
    const t = x / w;
    const y = 0.5 + 0.28 * Math.sin(t * 5.1 + p[0]) + 0.14 * Math.sin(t * 11.3 + p[1]) + 0.05 * Math.sin(t * 29 + p[2]);
    return h * (1 - rise * Math.max(0.08, y));
  };
  const trace = () => {
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w; x += 16) c.lineTo(x, ridge(x));
    c.lineTo(w, h);
    c.closePath();
  };
  c.strokeStyle = color;
  c.fillStyle = color;
  if (mode === 'fill') {
    trace();
    c.fill();
    if (cut) {
      c.strokeStyle = cut;
      c.lineWidth = 4;
      for (let i = 0; i < 9; i += 1) {
        const x = rand() * w;
        const y = ridge(x) + 18;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + 30, y + 60, x + 14 + rand() * 60, y + 120 + rand() * 70);
        c.stroke();
      }
    }
  } else {
    if (mode === 'hatch') {
      c.save();
      trace();
      c.clip();
      c.lineWidth = 3;
      for (let x = -h; x < w; x += 15) {
        c.beginPath();
        c.moveTo(x, h);
        c.lineTo(x + h * 0.8, 0);
        c.stroke();
      }
      c.restore();
    }
    c.lineWidth = 5;
    c.beginPath();
    for (let x = 0; x <= w; x += 16) c[x ? 'lineTo' : 'moveTo'](x, ridge(x));
    c.stroke();
  }
  return canvas;
}

/**
 * 牆外露出來的一株松：主幹斜出去再回頭，側枝長短不一，葉團大小、高低都不一樣，中間留空。
 * leaf 是葉的顏色，cut 是葉團上的刻線；outline 有給時葉團是這個顏色的面加墨線（線刻）。
 */
export function pine({ color, leaf = color, cut = null, outline = null, seed = 9 }) {
  const w = 640;
  const h = 640;
  const { canvas, c } = sheet(w, h);
  const rand = rng(seed);
  const side = rand() < 0.5 ? 1 : -1;
  const X = (v) => w / 2 + side * v * w;
  const Y = (v) => v * h;
  c.strokeStyle = color;
  const limb = (points, from, to) => {
    for (let i = 0; i < points.length - 1; i += 1) {
      c.lineWidth = from + ((to - from) * i) / (points.length - 1);
      c.beginPath();
      c.moveTo(X(points[i][0]), Y(points[i][1]));
      c.lineTo(X(points[i + 1][0]), Y(points[i + 1][1]));
      c.stroke();
    }
  };
  limb([[0.02, 1], [0.08, 0.78], [-0.04, 0.58], [-0.16, 0.42], [-0.1, 0.2]], 30, 9);
  limb([[-0.02, 0.6], [0.16, 0.52], [0.33, 0.46]], 12, 5);
  limb([[-0.15, 0.43], [-0.3, 0.37]], 9, 5);
  limb([[-0.11, 0.3], [0.04, 0.27]], 7, 4);
  // 葉團：[中心 x, 中心 y, 半寬]，四片都不一樣大
  const pads = [[-0.1, 0.17, 0.22 + rand() * 0.04], [0.34, 0.44, 0.15 + rand() * 0.03], [-0.33, 0.35, 0.13 + rand() * 0.03], [0.07, 0.26, 0.1]];
  for (const [px, py, pr] of pads) {
    const cx = X(px);
    const cy = Y(py);
    const rx = pr * w;
    const ry = rx * (0.3 + rand() * 0.12);
    c.beginPath();
    for (let i = 0; i <= 12; i += 1) {
      const t = Math.PI * (1 - i / 12);
      const bump = 1 + 0.2 * Math.sin(i * 2.3 + rand() * 3);
      c[i ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * rx, cy - Math.sin(t) * ry * bump);
    }
    c.lineTo(cx + rx * 0.72, cy + ry * 0.42);
    c.lineTo(cx - rx * 0.6, cy + ry * 0.5);
    c.closePath();
    c.fillStyle = outline ?? leaf;
    c.fill();
    if (outline) {
      c.strokeStyle = color;
      c.lineWidth = 5;
      c.stroke();
    }
    if (cut || outline) {
      c.strokeStyle = outline ? color : cut;
      c.lineWidth = outline ? 3 : 5;
      c.beginPath();
      c.moveTo(cx - rx * 0.6, cy - ry * 0.1);
      c.quadraticCurveTo(cx, cy - ry * 0.6, cx + rx * 0.5, cy - ry * 0.05);
      c.stroke();
    }
    c.strokeStyle = color;
  }
  return canvas;
}

/** 一排修成圓的矮籬。 */
export function shrubs({ color, cut = null, seed = 11 }) {
  const w = 2048;
  const h = 192;
  const { canvas, c } = sheet(w, h);
  const rand = rng(seed);
  let x = -40;
  while (x < w) {
    const r = 70 + rand() * 90;
    const top = h * (0.12 + rand() * 0.4);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x, h);
    c.bezierCurveTo(x, top, x + r * 2, top, x + r * 2, h);
    c.fill();
    if (cut) {
      c.strokeStyle = cut;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(x + r * 0.5, h * 0.75);
      c.quadraticCurveTo(x + r, top + 26, x + r * 1.5, h * 0.72);
      c.stroke();
    }
    x += r * (1.3 + rand() * 0.5);
  }
  return canvas;
}

/** 低低的日輪。ring 為真：只有一圈墨線（黑白風格）。 */
export function sun({ color, ring = false }) {
  const { canvas, c } = sheet(256, 256);
  c.beginPath();
  c.arc(128, 128, 112, 0, Math.PI * 2);
  if (ring) {
    c.strokeStyle = color;
    c.lineWidth = 9;
    c.stroke();
  } else {
    c.fillStyle = color;
    c.fill();
  }
  return canvas;
}

/**
 * 緣側的木地板：板是朝庭鋪的，所以板縫是直的（往遠處收）；每塊板一兩道順著板走的木理，偶爾一道接縫。重複鋪。
 * 一張是四塊板寬。
 */
export function planks({ base, line }) {
  const { canvas, c } = sheet(1024, 1024);
  const rand = rng(21);
  c.fillStyle = base;
  c.fillRect(0, 0, 1024, 1024);
  c.strokeStyle = line;
  c.lineCap = 'butt';
  for (let x = 0; x < 1024; x += 256) {
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(x + 4, 0);
    c.lineTo(x + 4, 1024);
    c.stroke();
    // 木理：順著板走的長線，很細，一塊板一兩道
    c.lineWidth = 2;
    for (let k = 0; k < 1 + Math.floor(rand() * 2); k += 1) {
      const gx = x + 50 + rand() * 160;
      const from = rand() * 500;
      c.beginPath();
      c.moveTo(gx, from);
      c.bezierCurveTo(gx + 6, from + 150, gx - 6, from + 300, gx + 2, from + 380 + rand() * 120);
      c.stroke();
    }
    // 細木理：更細、更多，長短不一
    c.lineWidth = 0.9;
    for (let k = 0; k < 7; k += 1) {
      const gx = x + 22 + rand() * 220;
      const from = rand() * 900;
      const len = 90 + rand() * 260;
      c.beginPath();
      c.moveTo(gx, from);
      c.bezierCurveTo(gx + 3, from + len * 0.3, gx - 3, from + len * 0.7, gx + 1, from + len);
      c.stroke();
    }
    // 節眼：一兩圈小橢圓，木理繞著它走
    if (rand() < 0.7) {
      const kx = x + 60 + rand() * 140;
      const ky = 80 + rand() * 860;
      c.lineWidth = 1.2;
      for (const r of [5, 10, 16]) {
        c.beginPath();
        c.ellipse(kx, ky, r * 0.55, r * 1.5, 0, 0, Math.PI * 2);
        c.stroke();
      }
      c.fillStyle = line;
      c.beginPath();
      c.ellipse(kx, ky, 1.6, 3.4, 0, 0, Math.PI * 2);
      c.fill();
    }
    // 接縫：這塊板在這裡接下一塊
    if (rand() < 0.6) {
      const jy = 120 + rand() * 780;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(x + 4, jy);
      c.lineTo(x + 260, jy);
      c.stroke();
      // 接縫兩邊的釘頭
      c.fillStyle = line;
      for (const [nx, ny] of [[40, -16], [222, -16], [40, 16], [222, 16]]) {
        c.beginPath();
        c.arc(x + nx, jy + ny, 3.2, 0, Math.PI * 2);
        c.fill();
      }
    }
  }
  return canvas;
}

/** 土牆：幾道版築的層線。重複鋪。 */
export function strata({ base, line }) {
  const { canvas, c } = sheet(512, 256);
  const rand = rng(33);
  c.fillStyle = base;
  c.fillRect(0, 0, 512, 256);
  c.strokeStyle = line;
  c.lineWidth = 2.5;
  for (const y of [52, 116, 178, 232]) {
    c.setLineDash([120 + rand() * 90, 14 + rand() * 20, 60 + rand() * 50, 10]);
    c.lineDashOffset = rand() * 200;
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(512, y);
    c.stroke();
  }
  // 土裡的細砂（點）與稻草（短筆）
  c.setLineDash([]);
  c.fillStyle = line;
  for (let i = 0; i < 260; i += 1) c.fillRect(rand() * 512, rand() * 256, 1.4, 1.1);
  c.lineWidth = 1;
  for (let i = 0; i < 70; i += 1) {
    const x = rand() * 500;
    const y = rand() * 250;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 5 + rand() * 9, y + (rand() - 0.5) * 3);
    c.stroke();
  }
  return canvas;
}

/** 牆頂的一排瓦當：一張是一個圓瓦頭，圓裡一圈、中間一點；瓦與瓦之間一道縫。重複鋪。 */
export function tiles({ base, line }) {
  const { canvas, c } = sheet(104, 48);
  c.fillStyle = base;
  c.fillRect(0, 0, 104, 48);
  c.strokeStyle = line;
  c.fillStyle = line;
  c.lineWidth = 3;
  c.beginPath();
  c.arc(52, 24, 17, 0, Math.PI * 2);
  c.stroke();
  c.lineWidth = 2;
  c.beginPath();
  c.arc(52, 24, 9, 0, Math.PI * 2);
  c.stroke();
  c.beginPath();
  c.arc(52, 24, 3, 0, Math.PI * 2);
  c.fill();
  c.fillRect(0, 0, 2.5, 48);
  return canvas;
}

/** 線刻的排線：斜線，period 越小越密（越暗）。接得起來，重複鋪。 */
export function hatch({ base, line, period = 16 }) {
  const size = 64;
  const { canvas, c } = sheet(size, size);
  c.fillStyle = base;
  c.fillRect(0, 0, size, size);
  c.strokeStyle = line;
  c.lineCap = 'butt';
  c.lineWidth = 2.2;
  for (let i = 0; i <= size * 2; i += period) {
    c.beginPath();
    c.moveTo(i, 0);
    c.lineTo(i - size, size);
    c.stroke();
  }
  return canvas;
}
