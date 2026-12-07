// 坐看時庭外的景片（決策 E89）：竹林、遠山、松、矮籬、日輪、木地板、土牆的紋。
// 每一張都是畫在 canvas 上的平面圖，像紙戲台的景片一樣立在庭的後面；只用平塗與線，沒有漸層。
// 原創、程式產生（Claude 的暫代圖，正式的圖待點點）。固定種子，每次畫出來都一樣。
// 這一檔只碰 canvas 2D，不帶 three.js。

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

/** 竹林。thin：遠的一層，只有細稈與少量的葉，看起來淡（黑白風格不能用灰）。 */
export function bamboo({ color, count = 44, thin = false, seed = 3 }) {
  const w = 2048;
  const h = 768;
  const { canvas, c } = sheet(w, h);
  const rand = rng(seed);
  c.strokeStyle = color;
  c.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    const x0 = ((i + rand()) / count) * w;
    const lean = (rand() - 0.5) * 0.16;
    const top = h * (0.04 + rand() * 0.3);
    const width = (thin ? 3 : 6) + rand() * (thin ? 3 : 7);
    // 稈：一節一節，節與節之間留一道縫
    let y = h;
    while (y > top) {
      const len = 70 + rand() * 60;
      const y2 = Math.max(top, y - len);
      const xa = x0 + (h - y) * lean;
      const xb = x0 + (h - y2) * lean;
      c.lineWidth = width * (0.55 + 0.45 * (y / h));
      c.beginPath();
      c.moveTo(xa, y - 4);
      c.lineTo(xb, y2 + 4);
      c.stroke();
      y = y2;
    }
    // 葉：稈頂往下垂的幾撮
    const tx = x0 + (h - top) * lean;
    const tufts = thin ? 3 : 6;
    for (let k = 0; k < tufts; k += 1) {
      const lx = tx + (rand() - 0.5) * 150;
      const ly = top + rand() * 190;
      for (let j = 0; j < (thin ? 3 : 5); j += 1) {
        const a = Math.PI * (0.25 + rand() * 0.5);
        const len = 28 + rand() * 34;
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
 * 山。mode：'fill' 平塗；'hatch' 斜刻線（黑白風格的中景）；'line' 只有稜線（最遠的一層）。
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

/** 牆外露出來的一株松：幹與幾片葉團。leaf 是葉的顏色，cut 是葉團上的刻線。 */
export function pine({ color, leaf = color, cut = null, seed = 9 }) {
  const w = 512;
  const h = 640;
  const { canvas, c } = sheet(w, h);
  const rand = rng(seed);
  const side = rand() < 0.5 ? 1 : -1;
  c.strokeStyle = color;
  c.lineWidth = 26;
  c.beginPath();
  c.moveTo(w / 2, h);
  c.bezierCurveTo(w / 2 + side * 60, h * 0.7, w / 2 - side * 70, h * 0.45, w / 2 + side * 20, h * 0.16);
  c.stroke();
  const pads = [[0.5 + side * 0.04, 0.14, 0.2], [0.5 - side * 0.2, 0.3, 0.26], [0.5 + side * 0.2, 0.42, 0.24], [0.5 - side * 0.12, 0.56, 0.2]];
  for (const [px, py, pr] of pads) {
    const cx = px * w;
    const cy = py * h;
    const rx = pr * w;
    const ry = rx * 0.34;
    c.fillStyle = leaf;
    c.beginPath();
    for (let i = 0; i <= 12; i += 1) {
      const t = Math.PI * (1 - i / 12);
      const bump = 1 + 0.16 * Math.sin(i * 2.3 + rand() * 2);
      c[i ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * rx, cy - Math.sin(t) * ry * bump);
    }
    c.lineTo(cx + rx * 0.7, cy + ry * 0.4);
    c.lineTo(cx - rx * 0.65, cy + ry * 0.45);
    c.closePath();
    c.fill();
    if (cut) {
      c.strokeStyle = cut;
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(cx - rx * 0.6, cy - ry * 0.1);
      c.quadraticCurveTo(cx, cy - ry * 0.6, cx + rx * 0.55, cy - ry * 0.05);
      c.stroke();
    }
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

/** 緣側的木地板：一條一條的板縫，偶爾一道木紋。重複鋪。 */
export function planks({ base, line }) {
  const { canvas, c } = sheet(1024, 1024);
  c.scale(2, 2);
  const rand = rng(21);
  c.fillStyle = base;
  c.fillRect(0, 0, 512, 512);
  c.strokeStyle = line;
  for (let y = 0; y < 512; y += 128) {
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(0, y + 2);
    c.lineTo(512, y + 2);
    c.stroke();
    c.lineWidth = 1.5;
    for (let k = 0; k < 3; k += 1) {
      const gx = rand() * 380;
      const gy = y + 24 + rand() * 84;
      c.beginPath();
      c.moveTo(gx, gy);
      c.quadraticCurveTo(gx + 60, gy + (rand() - 0.5) * 12, gx + 90 + rand() * 40, gy);
      c.stroke();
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
  return canvas;
}
