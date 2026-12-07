// 坐看（決策 E89，取代 E77 的寫實立體與 E87 的傾斜視角）：坐在緣側往庭裡看。
// 賽門 2026-12-07：只有幾個視角切換——俯看是原本的平面；坐看是「坐在房子寺廟或走廊往前看，然後可以看上下左右一定範圍」，
// 畫風跟著站上的版畫走，庭裡可以多擺物件，庭外的牆與風景是一組一組的「周遭」。
// 立體只負責空間與透視：所有的面都是平塗（沒有光影計算、沒有漸層），顏色只用該風格的紙、墨、砂、細節四色；
// 黑白三種風格只有黑與白——朝光的面白、背光的面黑，外加一圈墨線。
// 只有換到坐看才會載入這個檔（連同 three.js，src/vendor/three，MIT 授權）；載不到或開不了 WebGL，造庭頁就留在俯看。
// 石是點點交付的立體石形六式（stones3d.json）。石燈籠、松、手水鉢與景片是 Claude 的暫代造形。
// 沒有一直跑的迴圈：轉頭或視窗大小改變時才重畫一次。
import * as THREE from '../vendor/three/three.module.min.js';
import { MOSS, STYLES, isMonochrome, sandStroke } from './atlas.js';
import { CANVAS } from './compose.js';
import { ownSandAround, ownSandHand, ownSandTransform } from './own.js';
import { DEFAULT_SETTING, isProp, knownSetting } from './props.js';
import * as scenery from './scenery.js';

const W = CANVAS.w;
const D = CANVAS.h; // 畫布的高，在立體裡是庭的深；畫布的下緣是靠近緣側的那一邊
const SHAPES = ['tall', 'low', 'pair', 'triad', 'lean', 'scatter'];
/** 庭外到牆的距離（左右、後面）、緣側離庭多遠、緣側的地板高、坐著的眼高、坐的位置。 */
const SIDE = 150;
const BACK = 130;
const FRONT = 26;
const FLOOR = 42;
const EYE = 125;
const SEAT = D / 2 + 230;
/** 可以看的範圍（度）：左右各這麼多、最低、最高、一開始的俯仰。螢幕窄的時候左右會再多一點。 */
export const LOOK = { side: 24, down: -20, up: 7, rest: -6 };
const RAKE_DASH = [340, 6, 520, 9, 210, 5];
const RIDGE_DASH = [60, 14, 130, 22, 36, 30];

let atlas = null;
async function stoneAtlas() {
  if (atlas) return atlas;
  const response = await fetch(new URL('./stones3d.json', import.meta.url));
  if (!response.ok) throw new Error('立體石形讀不到');
  const data = await response.json();
  if (data.schemaVersion !== 1 || SHAPES.some((key) => !data.groups?.[key]?.parts?.length)) throw new Error('立體石形的資料版本或石組不對');
  atlas = data;
  return atlas;
}

const mix = (a, b, t) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;

/** 這座庭用的顏色：全部從風格的四色來。境只把地與石壓深或蓋白。 */
function palette(garden) {
  const style = STYLES[garden.style] ? garden.style : 'woodcut';
  const { paper, ink, sand, detail } = STYLES[style];
  const mono = isMonochrome(style);
  const rain = garden.scene === 'rain';
  const snow = garden.scene === 'snow';
  return {
    mono, paper, ink, sand, detail, rain, snow, morning: garden.scene === 'morning',
    ground: mono ? paper : rain ? mix(paper, ink, 0.08) : snow ? mix(paper, '#e9eef0', 0.55) : paper,
    stone: { lit: mono ? '#ffffff' : rain ? mix(ink, detail, 0.4) : detail, mid: mono ? null : mix(ink, detail, rain ? 0.18 : 0.45), dark: ink },
    leaf: { lit: mono ? '#ffffff' : mix(MOSS, detail, 0.45), mid: mono ? null : MOSS, dark: ink },
    cap: mono ? '#ffffff' : '#fdfdfa',
    moss: mono ? ink : MOSS,
    floor: mono ? '#ffffff' : mix(paper, sand, 0.28),
    wall: mono ? '#ffffff' : mix(paper, sand, 0.34),
    nearHill: mono ? ink : mix(ink, paper, 0.3),
    farHill: mono ? ink : mix(sand, paper, 0.5),
    sun: mono ? ink : '#e3a765',
  };
}

/** 地面：紙色的底、庭外一圈點（苔與碎石）、和平面同一組手耙砂紋、苔、晨光的石影。畫布座標，左上角是 (-SIDE, -BACK)。 */
function groundCanvas(garden, c, K) {
  const cw = W + SIDE * 2;
  const ch = D + BACK + FRONT;
  const make = () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(cw * K), height: Math.round(ch * K) });
    const ctx = canvas.getContext('2d');
    ctx.scale(K, K);
    ctx.translate(SIDE, BACK);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    return { canvas, ctx };
  };
  const { canvas, ctx } = make();
  ctx.fillStyle = c.ground;
  ctx.fillRect(-SIDE, -BACK, cw, ch);

  // 庭外：疏疏的點。固定的數列，每次畫出來都一樣。
  let seed = 11;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  ctx.fillStyle = c.snow ? (c.mono ? c.ink : c.sand) : c.moss;
  for (let i = 0; i < (c.snow ? 260 : 900); i += 1) {
    const x = -SIDE + rand() * cw;
    const y = -BACK + rand() * ch;
    const r = 1.1 + rand() * 1.5;
    if (x > -8 && x < W + 8 && y > -8 && y < D + 8) continue;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 砂紋：另畫一層（遇石要挖開），再蓋上來
  const hand = ownSandHand(garden);
  const around = ownSandAround(garden);
  const weight = sandStroke(garden.style).weight * 1.5; // 斜著看，線要粗一點才不會在遠處消失
  const turn = Number(/rotate\((-?[\d.]+)/.exec(ownSandTransform(garden) ?? '')?.[1] ?? 0);
  const sand = make();
  const sc = sand.ctx;
  sc.strokeStyle = c.sand;
  sc.save();
  sc.beginPath();
  sc.rect(0, 0, W, D);
  sc.clip();
  sc.save();
  sc.translate(W / 2, D / 2); sc.rotate((turn * Math.PI) / 180); sc.translate(-W / 2, -D / 2);
  sc.lineWidth = weight;
  sc.setLineDash(c.snow && c.mono ? [90, 22, 30, 16, 140, 34] : RAKE_DASH);
  hand.main.forEach((d, i) => { sc.lineDashOffset = (hand.rows[i] * 137) % 1090; sc.stroke(new Path2D(d)); });
  sc.lineWidth = weight * 0.45;
  sc.setLineDash(RIDGE_DASH);
  hand.ridge.forEach((d, i) => { sc.lineDashOffset = (hand.rows[i] * 53) % 292; sc.stroke(new Path2D(d)); });
  sc.restore();
  sc.setLineDash([]);
  sc.globalCompositeOperation = 'destination-out';
  for (const hole of around.holes) { sc.beginPath(); sc.ellipse(hole.cx, hole.cy, hole.rx, hole.ry, 0, 0, Math.PI * 2); sc.fill(); }
  sc.globalCompositeOperation = 'source-over';
  sc.lineWidth = weight;
  for (const d of hand.rings) sc.stroke(new Path2D(d));
  sc.restore();
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (c.snow && !c.mono) ctx.globalAlpha = 0.4;
  ctx.drawImage(sand.canvas, 0, 0);
  ctx.restore();

  // 庭的邊：一道墨線
  ctx.strokeStyle = c.ink;
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, W, D);

  for (const st of garden.stones) {
    // 苔：石腳下的一片點
    if (st.moss) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(st.x, st.y + st.size * 0.1, st.size * 0.62, st.size * 0.44, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = c.snow && !c.mono ? mix(MOSS, '#ffffff', 0.5) : c.moss;
      for (let y = st.y - st.size * 0.4; y < st.y + st.size * 0.6; y += 7) {
        for (let x = st.x - st.size * 0.7; x < st.x + st.size * 0.7; x += 7) {
          ctx.beginPath();
          ctx.arc(x + ((y * 3) % 5), y + ((x * 2) % 4), 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    // 晨光：石影往右倒。有色的風格是一片淡墨；黑白風格是斜刻線。
    if (c.morning) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(st.x + st.size * 0.6, st.y + st.size * 0.02, st.size * 0.78, st.size * 0.13, -0.06, 0, Math.PI * 2);
      if (c.mono) {
        ctx.clip();
        ctx.strokeStyle = c.ink;
        ctx.lineWidth = 1.6;
        for (let x = st.x - st.size; x < st.x + st.size * 2; x += 8) {
          ctx.beginPath();
          ctx.moveTo(x, st.y + st.size * 0.3);
          ctx.lineTo(x + st.size * 0.3, st.y - st.size * 0.3);
          ctx.stroke();
        }
      } else {
        ctx.globalAlpha = 0.17;
        ctx.fillStyle = c.ink;
        ctx.fill();
      }
      ctx.restore();
    }
  }
  return canvas;
}

/** 光從哪裡來（世界座標）：左上略偏後，所以石朝人的那一面是暗的、頂與左側是亮的。晨光低而偏左。 */
const LIGHT = new THREE.Vector3(-0.6, 0.75, -0.2).normalize();
const LIGHT_MORNING = new THREE.Vector3(-0.9, 0.4, -0.1).normalize();

/**
 * 把一個形體塗成版畫：每一個三角面依朝向分成亮、中、暗（黑白風格只有亮與暗），整面同一色。
 * yaw 是這個形體在庭裡轉了多少（弧度），光不跟著轉。cap：初雪時朝上的面蓋成這個顏色。
 */
function toon(geometry, yaw, tones, { light = LIGHT, cap = null } = {}) {
  const geo = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  const p = geo.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const d = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const shade = { lit: new THREE.Color(tones.lit), mid: tones.mid ? new THREE.Color(tones.mid) : null, dark: new THREE.Color(tones.dark), cap: cap ? new THREE.Color(cap) : null };
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1).sub(a);
    d.fromBufferAttribute(p, i + 2).sub(a);
    normal.crossVectors(b, d).normalize();
    const tone = (normal.x * cos + normal.z * sin) * light.x + normal.y * light.y + (-normal.x * sin + normal.z * cos) * light.z;
    const color = shade.cap && normal.y > 0.5 ? shade.cap : shade.mid ? (tone > 0.5 ? shade.lit : tone > 0 ? shade.mid : shade.dark) : tone > 0.25 ? shade.lit : shade.dark;
    for (let k = 0; k < 3; k += 1) colors.set([color.r, color.g, color.b], (i + k) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

/** 墨線輪廓：同一個形體放大一圈、只畫背面。t 是線的粗細（形體自己的單位）。 */
function hull(geometry, t) {
  const geo = geometry.clone();
  geo.computeBoundingBox();
  const center = geo.boundingBox.getCenter(new THREE.Vector3());
  const size = geo.boundingBox.getSize(new THREE.Vector3());
  geo.translate(-center.x, -center.y, -center.z);
  geo.scale((size.x + 2 * t) / (size.x || 1), (size.y + 2 * t) / (size.y || 1), (size.z + 2 * t) / (size.z || 1));
  geo.translate(center.x, center.y, center.z);
  return geo;
}

const cyl = (top, bottom, h, sides, y) => new THREE.CylinderGeometry(top, bottom, h, sides).translate(0, y + h / 2, 0);

/** 庭裡的物件：用簡單的形體組起來（100 單位的格子，腳在 y=0）。role 決定怎麼上色。 */
const PROP_PARTS = {
  lantern: () => [
    { role: 'body', geo: cyl(17, 19, 8, 6, 0) },
    { role: 'body', geo: cyl(6.5, 7, 34, 8, 8) },
    { role: 'body', geo: cyl(16, 11, 6, 6, 42) },
    { role: 'body', geo: new THREE.BoxGeometry(20, 18, 20).translate(0, 57, 0) },
    { role: 'body', geo: cyl(3, 27, 14, 6, 66) },
    { role: 'body', geo: cyl(2.5, 4.5, 6, 6, 80) },
    { role: 'body', geo: new THREE.IcosahedronGeometry(4, 0).translate(0, 89, 0) },
    ...[0, 1, 2, 3].map((k) => ({ role: 'window', geo: new THREE.PlaneGeometry(10, 10).translate(0, 57, 10.4).rotateY((k * Math.PI) / 2) })),
  ],
  pine: () => [
    { role: 'trunk', geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [6, 30, 2], [-6, 58, -2], [4, 98, 0]].map((v) => new THREE.Vector3(...v))), 12, 4.5, 6) },
    ...[[-20, 60, 4, 26, 9, 20], [20, 80, -5, 27, 9, 21], [-2, 104, 2, 21, 9, 17], [26, 52, 8, 13, 6, 11]].map(([x, y, z, rx, ry, rz]) => ({ role: 'leaf', geo: new THREE.IcosahedronGeometry(1, 1).scale(rx, ry, rz).translate(x, y, z) })),
  ],
  basin: () => [
    { role: 'body', geo: cyl(34, 24, 34, 10, 0) },
    { role: 'water', geo: new THREE.CircleGeometry(27, 16).rotateX(-Math.PI / 2).translate(0, 34.5, 0) },
  ],
};

/** 整個場景：地、庭裡的石與物件、眼前的緣側與簷、庭外的周遭。 */
function buildScene(garden, stones, renderer) {
  const disposables = [];
  const keep = (x) => { disposables.push(x); return x; };
  const c = palette(garden);
  const setting = knownSetting(garden.setting) ? garden.setting : DEFAULT_SETTING;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(c.paper);
  const anisotropy = renderer.capabilities.getMaxAnisotropy();
  const texture = (canvas, repeat) => {
    const map = keep(new THREE.CanvasTexture(canvas));
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = anisotropy;
    if (repeat) { map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.RepeatWrapping; map.repeat.set(...repeat); }
    return map;
  };
  const flat = (color, more) => keep(new THREE.MeshBasicMaterial({ color, ...more }));
  const inkMat = flat(c.ink);
  const outline = flat(c.ink, { side: THREE.BackSide });
  const edgeLine = keep(new THREE.LineBasicMaterial({ color: c.ink }));
  const cutLine = keep(new THREE.LineBasicMaterial({ color: c.mono ? c.paper : c.detail }));
  const painted = flat('#ffffff', { vertexColors: true });
  const box = (w, h, d, x, y, z, material, edges = false) => {
    const geo = keep(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    if (edges) {
      const lines = new THREE.LineSegments(keep(new THREE.EdgesGeometry(geo)), edgeLine);
      lines.position.copy(mesh.position);
      scene.add(lines);
    }
  };
  /** 一張立著的景片：下緣在 y、寬 w 高 h，面向緣側。 */
  const card = (canvas, w, h, x, y, z) => {
    const mesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h)), flat('#ffffff', { map: texture(canvas), transparent: true, depthWrite: false }));
    mesh.position.set(x, y + h / 2, z);
    scene.add(mesh);
  };

  // ---- 地
  const K = Math.min(3, Math.floor(renderer.capabilities.maxTextureSize / (W + SIDE * 2)), window.innerWidth < 700 ? 2 : 3);
  const ground = new THREE.Mesh(keep(new THREE.PlaneGeometry(W + SIDE * 2, D + BACK + FRONT)), flat('#ffffff', { map: texture(groundCanvas(garden, c, Math.max(1, K))) }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = (FRONT - BACK) / 2;
  scene.add(ground);
  const beyond = new THREE.Mesh(keep(new THREE.PlaneGeometry(14000, 14000)), flat(c.ground));
  beyond.rotation.x = -Math.PI / 2;
  beyond.position.y = -0.8;
  scene.add(beyond);

  // ---- 庭裡的石與物件。石的網格已經含每塊石在石組裡的位置與方向；這裡只套石組的位置、角度與大小。
  const light = c.morning ? LIGHT_MORNING : LIGHT;
  const cap = c.snow ? c.cap : null;
  for (const st of garden.stones) {
    const group = new THREE.Group();
    const k = st.size / 100;
    group.position.set(st.x - W / 2, 0, st.y - D / 2);
    group.rotation.y = (-st.angle * Math.PI) / 180;
    group.scale.setScalar(k);
    const yaw = group.rotation.y;
    const line = 1.5 / k;
    const solid = (geo, tones) => {
      group.add(new THREE.Mesh(keep(toon(geo, yaw, tones, { light, cap })), painted), new THREE.Mesh(keep(hull(geo, line)), outline));
      geo.dispose();
    };
    if (isProp(st.shape)) {
      for (const part of PROP_PARTS[st.shape]()) {
        if (part.role === 'body') solid(part.geo, c.stone);
        else if (part.role === 'leaf') solid(part.geo, c.leaf);
        else group.add(new THREE.Mesh(keep(part.geo), part.role === 'window' ? flat(c.mono ? c.paper : c.detail) : part.role === 'water' ? flat(c.mono ? c.ink : c.sand) : inkMat));
      }
    } else {
      for (const part of stones.groups[st.shape]?.parts ?? []) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(part.vertices.flat(), 3));
        geo.setIndex(part.triangles.flat());
        solid(geo, c.stone);
        // 石上的刻線：點點的資料裡每塊石有幾道，畫成留白的線（略往外推，才不會陷進石面）
        const apex = part.apex ?? [0, 0];
        for (const groove of part.grooves ?? []) {
          const points = groove.map((index) => {
            const [x, y, z] = part.vertices[index];
            return new THREE.Vector3(x + (x - apex[0]) * 0.03, y + 0.6, z + (z - apex[1]) * 0.03);
          });
          group.add(new THREE.Line(keep(new THREE.BufferGeometry().setFromPoints(points)), cutLine));
        }
      }
    }
    scene.add(group);
  }

  // ---- 眼前：緣側的木地板、柱、簷
  const edge = D / 2 + FRONT;
  const span = W + SIDE * 2 + 800;
  box(span, FLOOR, 900, 0, FLOOR / 2, edge + 450, inkMat);
  const boards = new THREE.Mesh(keep(new THREE.PlaneGeometry(span, 900)), flat('#ffffff', { map: texture(scenery.planks({ base: c.floor, line: c.ink }), [span / 420, 900 / 300]) }));
  boards.rotation.x = -Math.PI / 2;
  boards.position.set(0, FLOOR + 0.5, edge + 450);
  scene.add(boards);
  for (const x of [-620, -210, 210, 620]) box(17, 260, 17, x, FLOOR + 130, edge + 12, inkMat);
  box(span, 22, 20, 0, FLOOR + 220, edge + 12, inkMat); // 柱頂的橫木
  box(span, 14, 1100, 0, 239, edge - 180 + 550, inkMat); // 簷：往庭的上方伸出去

  // ---- 庭外的周遭
  const back = -D / 2 - BACK;
  const wallH = 140;
  const wall = (material) => {
    box(W + SIDE * 2 + 20, wallH, 20, 0, wallH / 2, back, material, true);
    box(W + SIDE * 2 + 60, 12, 48, 0, wallH + 6, back, inkMat);
    box(W + SIDE * 2 + 60, 8, 14, 0, wallH + 16, back, inkMat);
    for (const x of [-W / 2 - SIDE, W / 2 + SIDE]) {
      const depth = edge - back;
      box(20, wallH, depth, x, wallH / 2, back + depth / 2, material, true);
      box(48, 12, depth, x, wallH + 6, back + depth / 2, inkMat);
      box(14, 8, depth, x, wallH + 16, back + depth / 2, inkMat);
    }
  };
  if (setting === 'bamboo') {
    wall(flat('#ffffff', { map: texture(scenery.strata({ base: c.wall, line: c.mono ? c.ink : c.sand }), [5, 1]) }));
    card(scenery.bamboo({ color: c.farHill, count: 54, thin: true, seed: 8 }), 2100, 700, 40, 0, back - 230);
    card(scenery.bamboo({ color: c.ink, count: 40, seed: 3 }), 1900, 580, 0, 0, back - 90);
  } else if (setting === 'hills') {
    wall(flat(c.paper));
    card(scenery.hills({ color: c.farHill, mode: c.mono ? 'line' : 'fill', seed: 14, rise: 0.8 }), 6400, 900, 300, 0, back - 2600);
    card(scenery.hills({ color: c.nearHill, mode: c.mono ? 'hatch' : 'fill', cut: c.mono ? null : c.paper, seed: 5, rise: 0.7 }), 4600, 560, -200, 0, back - 1300);
    const leaf = c.mono ? c.ink : mix(MOSS, c.ink, 0.45);
    for (const [x, h, seed] of [[-400, 400, 9], [140, 330, 12], [520, 440, 17]]) card(scenery.pine({ color: c.ink, leaf, cut: c.mono ? c.paper : c.detail, seed }), h * 0.8, h, x, 0, back - 110);
  } else {
    box(9000, 3, 4, 0, 1.5, back - 2300, inkMat); // 遠處的水平線
    card(scenery.hills({ color: c.farHill, mode: c.mono ? 'line' : 'fill', seed: 23, rise: 0.55 }), 7000, 620, -400, 0, back - 2400);
    card(scenery.hills({ color: c.nearHill, mode: c.mono ? 'hatch' : 'fill', cut: c.mono ? null : c.paper, seed: 31, rise: 0.45 }), 3200, 300, 900, 0, back - 1200);
    const leaf = c.mono ? c.ink : mix(MOSS, c.ink, 0.45);
    card(scenery.pine({ color: c.ink, leaf, cut: c.mono ? c.paper : c.detail, seed: 4 }), 330, 420, -560, 0, back - 60);
    card(scenery.pine({ color: c.ink, leaf, cut: c.mono ? c.paper : c.detail, seed: 6 }), 250, 320, 610, 0, back - 160);
    card(scenery.shrubs({ color: c.ink, cut: c.mono ? c.paper : c.detail, seed: 11 }), 1500, 86, 0, 0, back + 40);
  }
  // 晨光：低低的日輪，在最遠的地方
  if (c.morning) card(scenery.sun({ color: c.sun, ring: c.mono }), 420, 420, -1500, 430, back - 3000);

  return { scene, dispose: () => { for (const d of disposables) d.dispose(); } };
}

/**
 * 在 host 裡放一張坐看的庭。garden 是造庭頁的狀態（石與物件、砂紋、風格、境、周遭）。
 * 回傳 { canvas, turn(往右幾度, 往上幾度), render(), dispose() }。開不了就丟出錯誤，由呼叫的人留在俯看。
 */
export async function openGarden3d(host, garden) {
  const stones = await stoneAtlas();
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const canvas = renderer.domElement;
  canvas.className = 'own__3d';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '坐在緣側看這座庭。拖曳或用方向鍵可以上下左右看。');
  host.prepend(canvas);

  const camera = new THREE.PerspectiveCamera(46, 16 / 10, 5, 16000);
  camera.position.set(0, EYE, SEAT);
  camera.rotation.order = 'YXZ';
  const view = { yaw: 0, pitch: LOOK.rest, reach: LOOK.side };
  let built = null;
  let closed = false;

  function render() {
    if (closed) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    built ??= buildScene(garden, stones, renderer);
    renderer.setSize(w, h, false);
    // 橫的畫面：左右看得到 68 度。直拿的手機上下不超過 60 度，左右看到的就少，所以可以轉的範圍多一點。
    const fov = Math.max(34, Math.min(60, (2 * Math.atan(Math.tan((34 * Math.PI) / 180) / (w / h)) * 180) / Math.PI));
    const across = (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * (w / h)) * 180) / Math.PI;
    view.reach = LOOK.side + Math.max(0, (68 - across) / 2);
    view.yaw = Math.max(-view.reach, Math.min(view.reach, view.yaw));
    camera.aspect = w / h;
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.rotation.y = (view.yaw * Math.PI) / 180;
    camera.rotation.x = (view.pitch * Math.PI) / 180;
    renderer.render(built.scene, camera);
  }

  function turn(right, up) {
    view.yaw = Math.max(-view.reach, Math.min(view.reach, view.yaw - right));
    view.pitch = Math.max(LOOK.down, Math.min(LOOK.up, view.pitch + up));
    render();
  }

  // 拖曳：像用手把眼前的景推開。直拿手機又有框時，整個庭是轉了九十度鋪的，手指的方向要跟著換。
  let drag = null;
  const quarter = () => { try { return Math.abs(new DOMMatrix(getComputedStyle(canvas.parentElement).transform).b) > 0.5; } catch { return false; } };
  const onDown = (e) => { drag = { x: e.clientX, y: e.clientY, quarter: quarter() }; canvas.setPointerCapture?.(e.pointerId); };
  const onMove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    if (drag.quarter) turn(-dy * 0.1, -dx * 0.08);
    else turn(-dx * 0.1, dy * 0.08);
  };
  const onUp = () => { drag = null; };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  const watcher = new ResizeObserver(() => render());
  watcher.observe(canvas);

  try {
    render();
  } catch (error) {
    watcher.disconnect(); built?.dispose(); renderer.dispose(); canvas.remove();
    throw error;
  }

  return {
    canvas,
    turn,
    render,
    dispose() {
      if (closed) return;
      closed = true;
      watcher.disconnect();
      built?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
