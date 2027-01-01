import { edge } from './geometry.js';
import { stateAt, radius, end, low, highWater } from './water.js';
export function paint(root) {
  const $ = (selector) => root.querySelector(selector);
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  const water = $('#water').getContext('2d'),
    bead = $('#bead'),
    splash = $('#splash').getContext('2d');
  const { max, min, sin, cos, sqrt, PI, exp, abs, floor, round } = Math,
    tau = 2 * PI;
  const clamp = (n) => max(0, min(1, n)),
    ease = (x) => x * x * (3 - 2 * x);
  // Projection of the inside of the thrown bowl. The near lip hides the water.
  const lip = new Path2D();
  lip.moveTo(145, 160);
  lip.lineTo(815, 160);
  for (let i = edge.length - 1; i >= 0; i--) if (edge[i]) lip.lineTo(120.5 + i, edge[i] + 0.35);
  lip.closePath();

  water.setTransform(1.8, 0, 0, 1.8, -160 * 1.8, -200 * 1.8);
  splash.setTransform(2, 0, 0, 2, -780, -200);
  const size = water.canvas.clientWidth < 450 ? 640 : 960,
    high = Math.round(size * 0.39);
  const field = document.createElement('canvas');
  field.width = size;
  field.height = high;
  const ctx = field.getContext('2d', { willReadFrequently: true });
  let seed = 2840;
  const rnd = () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296;
  function stops(g, st) {
    for (let [pos, color] of st) g.addColorStop(pos, color);
    return g;
  }
  function sky() {
    const c = ctx;
    c.save();
    c.scale(size / 600, high / 233);
    c.translate(300, 116);
    let g = stops(c.createLinearGradient(-55, -116, 21, 116), [
      [0, '#789c96'],
      [0.27, '#94b7ad'],
      [0.55, '#b8cfc1'],
      [0.77, '#d7dbbd'],
      [1, '#769e97'],
    ]);
    c.fillStyle = g;
    c.fillRect(-302, -120, 604, 240);
    function light(x, y, w, h, ink) {
      c.save();
      c.translate(x, y);
      c.scale(w, h);
      c.fillStyle = stops(c.createRadialGradient(0, 0, 0, 0, 0, 1), [
        [0, ink],
        [1, 'rgba(239,241,215,0)'],
      ]);
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    }
    light(-97, -37, 199, 111, '#fffdea');
    light(-169, -14, 82, 89, '#fffee5ac');
    light(14, 53, 97, 59, '#dee8df93');
    c.save();
    c.scale(1, 0.388);
    c.fillStyle = stops(c.createRadialGradient(11, 33, 44, 1, -1, 300), [
      [0, '#9cb7ae00'],
      [0.59, '#3f787309'],
      [0.85, '#2248462b'],
      [0.964, '#183c3b5c'],
      [1, '#173b3776'],
    ]);
    c.fillRect(-302, -305, 604, 610);
    c.restore();
    c.fillStyle = stops(c.createLinearGradient(-282, 0, 274, 0), [
      [0, '#173a3655'],
      [0.4, '#fcfff800'],
      [0.76, '#b8d6d310'],
      [1, '#f3ffef73'],
    ]);
    c.fillRect(-302, -120, 604, 244);
    c.save();
    c.filter = 'blur(2.8px)';
    c.globalAlpha = 0.18;
    c.strokeStyle = '#374b42';
    c.fillStyle = '#345348';
    for (let j = 0; j < 3; j++) {
      const x = 311 - j * 17,
        y = -84 + j * 45,
        L = 143 + rnd() * 120;
      c.lineWidth = 1.45;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x - L * 0.49, y + 22, x - L, y + 28);
      c.stroke();
      for (let i = 0; i < 12; i++) {
        const u = rnd(),
          v = y + u * 33;
        c.save();
        c.translate(x - u * L, v);
        c.rotate(rnd() * 0.73 - 0.41);
        c.scale(rnd() * 0.6 + 0.5, i % 2 === 0 ? 1 : -1);
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(-22, -21, -68, -25);
        c.quadraticCurveTo(-45, -7, 0, 0);
        c.fill();
        c.restore();
      }
    }
    c.restore();
    for (let k = 0; k < 220; k++) {
      let x = -93 + 140 * (rnd() + rnd() - 1),
        y = -44 + 57 * (rnd() + rnd() - 1);
      c.fillStyle = 'rgba(255,255,235,' + (0.09 + 0.56 * rnd()) + ')';
      c.beginPath();
      c.ellipse(x, y, 0.4 + rnd() ** 6 * 8, 0.16 + rnd() ** 6 * 0.85, -0.02, 0, tau);
      c.fill();
    }
    c.restore();
  }
  sky();
  const environment = ctx.getImageData(0, 0, size, high).data,
    pixels = ctx.createImageData(size, high);
  const N = size * high,
    len = new Uint16Array(N),
    fac = new Float32Array(N),
    grain = new Int8Array(N);
  const span = 640,
    slopes = new Float32Array(span + 1);
  for (let k = 0; k < N; k++) {
    const x = (((k % size) + 0.5) / size) * 2 - 1,
      y = ((floor(k / size) + 0.5) / high) * 2 - 1,
      r = sqrt(x * x + y * y);
    len[k] = min(span, round(r * span));
    fac[k] = (-0.45 * x - 0.87 * y) / (r + 0.003);
    grain[k] = round((rnd() + rnd() - 1) * 7);
  }

  let depth = low,
    resting = true,
    hits = [],
    incipient = 1;
  function waves(t) {
    for (let i = 0; i <= span; i++) {
      let r = i / span,
        q = 0;
      if (resting) {
        let dx = r - 0.235;
        q =
          0.74 * exp(-(dx * dx) * 42) * sin(dx * 52) +
          0.27 * exp(-((dx - 0.223) ** 2) * 100) * sin((dx - 0.008) * 47);
        q *= incipient;
      } else
        for (let n = 0; n < hits.length; n++) {
          let s = t - hits[n];
          if (s < 0 || s > 3.3) continue;
          let center = s * 0.675,
            u = r - center;
          let bump = exp(-34 * (u + 0.064) * (u + 0.064));
          let packet =
            bump * sin(50 * u + 2 * s) * ease(clamp(s * 13)) + 0.86 * exp(-187 * u * u) * sin(29 * u);
          if (center > 0.82) {
            let v = r - (2 - center);
            packet -= 0.34 * exp(-17 * v * v) * sin(47 * v - 1.5 * s);
          }
          q += packet * 1.42 * exp(-0.71 * s) * clamp((3.3 - s) * 1.6);
        }
      slopes[i] = min(1.2, max(-1.2, q)) * clamp(i / 21) * clamp((span - i) / 34);
    }
  }
  function paintWater(t) {
    waves(t);
    const px = pixels.data,
      sample = environment;
    for (let k = 0; k < N; k++) {
      let r = len[k],
        s = slopes[r],
        id = k << 2;
      if (r >= span) {
        px[id + 3] = 0;
        continue;
      }
      let f = fac[k],
        u = s * f,
        v = s * s,
        hot = max(0, u - 0.15),
        glimmer = hot * hot * 152 + u * 74 - 15 * v + grain[k];
      let dest = k + round(u * 29 + v * 1.9) * size;
      if (dest >= N || dest < 0) dest = k;
      dest <<= 2;
      px[id] = sample[dest] + glimmer;
      px[id + 1] = sample[dest + 1] + glimmer * 0.93;
      px[id + 2] = sample[dest + 2] + glimmer * 0.87 + v * 4;
      px[id + 3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
    const center = 335 + depth * 293.1,
      R = radius(depth),
      B = R * 0.388;
    const c = water;
    c.clearRect(160, 200, 640, 280);
    c.save();
    c.clip(lip);
    c.translate(480, center);
    c.beginPath();
    c.ellipse(0, 0, R, B, 0, 0, tau);
    c.lineWidth = 2.5;
    c.strokeStyle = 'rgba(45,65,54,.48)';
    c.stroke();
    c.clip();
    c.fillStyle = '#78988a';
    c.fillRect(-R, -B, 2 * R, 2 * B);
    c.drawImage(field, -R, -B, 2 * R, 2 * B);
    c.strokeStyle = stops(c.createLinearGradient(-R, 0, R, 0), [
      [0, '#e6f6e394'],
      [0.21, '#ffffff97'],
      [0.43, '#dceec949'],
      [0.69, '#fbffe7bc'],
      [1, '#d9ebe1'],
    ]);
    c.lineWidth = 2.45;
    c.beginPath();
    c.ellipse(0, 0, R - 1.05, B - 1.02, 0, PI, 2 * PI);
    c.stroke();
    c.strokeStyle = '#d9e8d9a2';
    c.lineWidth = 0.88;
    c.beginPath();
    c.ellipse(0, 0, R - 5, B - 3, 0.001, PI * 1.2, PI * 1.36);
    c.stroke();
    c.beginPath();
    c.ellipse(0, 0, R - 3.5, B - 3.8, 0, PI * 1.59, PI * 1.81);
    c.stroke();
    c.restore();
  }
  function jet(t) {
    const c = splash;
    c.clearRect(390, 100, 180, 360);
    c.save();
    c.translate(480, 335 + depth * 293.1);
    for (const began of hits) {
      const age = t - began;
      if (age < 0 || age > 0.82) continue;
      const v = clamp((age - 0.038) / 0.405),
        rise = sin(v * PI) ** 1.4 * 34;
      const gl = stops(c.createLinearGradient(-13, 0, 14, 0), [
        [0, '#7c979088'],
        [0.34, '#eff8e9'],
        [0.62, '#c1d7ce'],
        [0.84, '#4a7773'],
        [1, '#bdd3ca77'],
      ]);
      c.fillStyle = gl;
      c.strokeStyle = '#57766f77';
      c.lineWidth = 0.78;
      if (rise > 0.1) {
        let w = 7.2 - 4.4 * v;
        c.beginPath();
        c.moveTo(-26, 0);
        c.bezierCurveTo(-5, -rise * 0.08, -w, -rise * 0.66, -w, -rise);
        c.bezierCurveTo(-w, -rise - w, w, -rise - w, w, -rise);
        c.bezierCurveTo(w, -rise * 0.68, 7, -rise * 0.1, 26, 0);
        c.quadraticCurveTo(0, 5, -26, 0);
        c.fill();
        c.stroke();
      }
      function bubble(x, y, r) {
        let g = stops(c.createRadialGradient(x - 0.4 * r, y - 0.5 * r, 0, x, y, r), [
          [0, '#fffffd'],
          [0.35, '#c6d9d4'],
          [0.81, '#49635f'],
          [1, '#f7ffff'],
        ]);
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(x, y, r, r * 1.14, 0, 0, tau);
        c.fill();
      }
      if (age > 0.2 && age < 0.63) {
        let k = (age - 0.2) / 0.43;
        bubble(0.8, -34 * (1 - k) - 153 * k * (1 - k), 5.1);
      }
      for (let n = 0; n < 6; n++) {
        let z = age / (0.245 + 0.022 * n);
        if (z <= 1)
          bubble(
            (n % 2 ? -1 : 1) * (13 + (n + 1) * 8 * z),
            -(98 + 38 * cos(n * 6.9)) * z * (1 - z) - 4 * sin(n),
            1.3 + n * 0.19,
          );
      }
    }
    c.restore();
  }
  function position(node, y, sx, sy, alpha) {
    node.style.transform = 'translateY(' + ((y - 159) * 100) / 90 + '%) scale(' + sx + ',' + sy + ')';
    node.style.opacity = alpha;
  }

  // 滴水時間與水位由同一條時間軸決定，切到別的分頁時才暫停。
  function render(t) {
    const state = stateAt(t);
    ({ depth, resting, hits, incipient } = state);
    const d = state.drop;
    if (d) position(bead, d.y, d.sx, d.sy, d.alpha);
    else position(bead, 159, 0, 0, 0);
    paintWater(t);
    jet(t);
  }
  let lastPaint = -Infinity,
    frame = 0,
    elapsed = 0,
    epoch = null;
  function tick(ms) {
    frame = 0;
    if (document.hidden || reduce.matches) return;
    if (epoch === null) epoch = ms - elapsed * 1000;
    elapsed = min(end, max(0, (ms - epoch) / 1000));
    if (ms - lastPaint > 30 || elapsed === end) {
      render(elapsed);
      lastPaint = ms;
    }
    if (elapsed < end) frame = requestAnimationFrame(tick);
  }
  function resume() {
    cancelAnimationFrame(frame);
    epoch = null;
    if (reduce.matches) {
      depth = highWater;
      hits = [];
      resting = true;
      incipient = 0.75;
      position(bead, 159, 0, 0, 0);
      paintWater(0);
      jet(0);
      return;
    }
    if (document.hidden) return;
    render(elapsed);
    if (elapsed < end) frame = requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange', resume);
  if (reduce.addEventListener) reduce.addEventListener('change', resume);
  else reduce.addListener(resume);

  resume();
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange', resume);
    if (reduce.removeEventListener) reduce.removeEventListener('change', resume);
    else reduce.removeListener(resume);
  };
}
