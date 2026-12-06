// 立體的觀庭（決策 E77；賽門 2026-12-06：「做進正式的觀」）。
// 只有按下「觀」才會載入這個檔（連同 three.js，src/vendor/three，MIT 授權）；載不到或開不了 WebGL，造庭頁就留在平面的觀庭。
// 石是點點交付的立體石形六式（stones3d.json，和 docs/design-reference/garden-3d-stones/stones.json 同一份）。
// 砂紋用的是和平面同一組路徑。沒有一直跑的迴圈：轉動或視窗大小改變時才重畫一次。
import * as THREE from '../vendor/three/three.module.min.js';
import { sandStroke } from './atlas.js';
import { CANVAS } from './compose.js';
import { ownSandAround, ownSandPaths } from './own.js';

const W = CANVAS.w;
const D = CANVAS.h; // 畫布的高，在立體裡是庭的深
const SHAPES = ['tall', 'low', 'pair', 'triad', 'lean', 'scatter'];
const TURN = { across: 0, slant: -24, down: 90 };
/** 有框時從窗裡看出去：庭大約佔畫面的寬、高比例。窄的窗會裁掉庭的兩邊，像真的從門裡看。 */
const OPENING = { round: [0.95, 0.9], square: [0.85, 0.8], shoji: [0.82, 0.9], long: [0.84, 0.32] };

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
const smooth = (lo, hi, v) => { const x = Math.max(0, Math.min(1, (v - lo) / (hi - lo))); return x * x * (3 - 2 * x); };

/** 顏色：像真的庭（石色、砂色、土牆），不跟平面的版畫風格走；境只調明暗與乾濕。 */
function palette(scene) {
  const base = { ground: '#e7e0cf', groove: '#a79d86', stone: '#7d7a72', wall: '#b39a76', moss: '#66763f', sky: '#e9e4d8' };
  if (scene === 'rain') return { ...base, ground: mix(base.ground, '#6f6c62', 0.28), stone: mix(base.stone, '#101010', 0.35), sky: mix(base.sky, '#8d8f8c', 0.45) };
  if (scene === 'snow') return { ...base, ground: mix(base.ground, '#ffffff', 0.7), groove: mix(base.groove, '#ffffff', 0.35), sky: mix(base.sky, '#ffffff', 0.5) };
  return base;
}

/** 砂：把和平面一樣的砂紋路徑畫到貼圖上；另一張灰階當凹凸。 */
function sandCanvases(garden, colors) {
  const K = 2;
  const make = () => Object.assign(document.createElement('canvas'), { width: W * K, height: D * K });
  const around = ownSandAround(garden);
  const lines = ownSandPaths(garden);
  const turn = garden.sand === 'lines' || garden.sand === 'waves' ? TURN[garden.direction] ?? 0 : 0;
  const weight = sandStroke(garden.style).weight;

  function strokes(stroke, width, blur) {
    const layer = make();
    const c = layer.getContext('2d');
    c.scale(K, K);
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.lineCap = 'round';
    if (blur) c.filter = `blur(${blur}px)`;
    c.save();
    c.translate(W / 2, D / 2); c.rotate((turn * Math.PI) / 180); c.translate(-W / 2, -D / 2);
    for (const d of lines) c.stroke(new Path2D(d));
    c.restore();
    // 遇石繞開：石邊讓出一塊，再畫上圈
    c.save();
    c.filter = 'none';
    c.globalCompositeOperation = 'destination-out';
    for (const hole of around.holes) { c.beginPath(); c.ellipse(hole.cx, hole.cy, hole.rx, hole.ry, 0, 0, Math.PI * 2); c.fill(); }
    c.restore();
    for (const d of around.rings) c.stroke(new Path2D(d));
    return layer;
  }

  const colour = make();
  const cc = colour.getContext('2d');
  cc.fillStyle = colors.ground;
  cc.fillRect(0, 0, colour.width, colour.height);
  // 一點點顆粒，砂才不會像塑膠。用固定的數列，每次畫出來都一樣。
  const grain = cc.getImageData(0, 0, colour.width, colour.height);
  let seed = 7;
  for (let i = 0; i < grain.data.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const n = ((seed >>> 24) / 255 - 0.5) * 14;
    grain.data[i] += n; grain.data[i + 1] += n; grain.data[i + 2] += n;
  }
  cc.putImageData(grain, 0, 0);
  cc.globalAlpha = 0.55;
  cc.drawImage(strokes(colors.groove, weight * 1.6, 0), 0, 0);
  cc.globalAlpha = 1;

  const bump = make();
  const bc = bump.getContext('2d');
  bc.fillStyle = '#9a9a9a';
  bc.fillRect(0, 0, bump.width, bump.height);
  bc.drawImage(strokes('#fff', weight * 5.5, 2.2), 0, 0); // 溝的兩側堆高一點
  bc.drawImage(strokes('#111', weight * 2.6, 1.2), 0, 0); // 溝
  return { colour, bump };
}

/** 一塊石的網格。顏色寫在頂點上：平常是石色；初雪時，朝上而且夠高的地方連成一片白。 */
function partGeometry(part, stoneColor, snow) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(part.vertices.flat(), 3));
  geo.setIndex(part.triangles.flat());
  geo.computeVertexNormals();
  const normal = geo.attributes.normal;
  const stone = new THREE.Color(stoneColor);
  const white = new THREE.Color('#eeeeea');
  const colors = new Float32Array(part.vertices.length * 3);
  const top = Math.max(...part.vertices.map((v) => v[1])) || 1;
  part.vertices.forEach((v, i) => {
    const cover = snow ? smooth(0.35, 0.75, normal.getY(i)) * smooth(0.3, 0.6, v[1] / top) : 0;
    const c = stone.clone().lerp(white, cover);
    colors.set([c.r, c.g, c.b], i * 3);
  });
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

/** 整座庭的場景。sideways：直拿的手機從庭的短邊看進去，靠近鏡頭那一側的牆不蓋。 */
function buildScene(garden, stones, renderer, sideways) {
  const disposables = [];
  const keep = (x) => { disposables.push(x); return x; };
  const colors = palette(garden.scene);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(colors.sky);
  scene.fog = new THREE.Fog(colors.sky, 1500, 3600);

  // 光：晨光低而暖，影子長；雨天沒有明顯的影；其他是高一點的日光
  const morning = garden.scene === 'morning';
  const rain = garden.scene === 'rain';
  const sun = new THREE.DirectionalLight(morning ? '#ffd9a8' : '#fff6e6', rain ? 0.5 : morning ? 2.6 : 2.2);
  sun.position.set(...(morning ? [-820, 430, -300] : [-520, 900, 360]));
  sun.castShadow = !rain;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -760, right: 760, top: 620, bottom: -620, near: 50, far: 2600 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 1.5;
  scene.add(sun, new THREE.HemisphereLight('#ffffff', morning ? '#c9b89a' : '#bdb7a8', rain ? 1.9 : morning ? 0.75 : 1.15));

  // 砂
  const maps = sandCanvases(garden, colors);
  const colourMap = keep(new THREE.CanvasTexture(maps.colour));
  colourMap.colorSpace = THREE.SRGBColorSpace;
  colourMap.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const bumpMap = keep(new THREE.CanvasTexture(maps.bump));
  bumpMap.anisotropy = colourMap.anisotropy;
  const ground = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(W, D)),
    keep(new THREE.MeshStandardMaterial({ map: colourMap, bumpMap, bumpScale: 5, roughness: rain ? 0.55 : 1, metalness: 0 })),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // 庭外：一圈邊石、矮牆、外面的地
  const flat = (color) => keep(new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }));
  const box = (w, h, d, x, y, z, material) => {
    const m = new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, d)), material);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; scene.add(m);
  };
  const edge = flat(mix(colors.stone, colors.ground, 0.45));
  box(W + 56, 8, 28, 0, 2, -D / 2 - 14, edge); box(W + 56, 8, 28, 0, 2, D / 2 + 14, edge);
  box(28, 8, D, -W / 2 - 14, 2, 0, edge); box(28, 8, D, W / 2 + 14, 2, 0, edge);
  const wall = flat(colors.wall);
  const roof = flat(mix(colors.stone, '#000000', 0.25));
  const wallH = 120;
  box(W + 220, wallH, 26, 0, wallH / 2, -D / 2 - 96, wall); box(W + 260, 12, 64, 0, wallH + 6, -D / 2 - 96, roof);
  box(26, wallH, D + 200, -W / 2 - 110, wallH / 2, 0, wall); box(64, 12, D + 240, -W / 2 - 110, wallH + 6, 0, roof);
  if (sideways) {
    box(W + 220, wallH, 26, 0, wallH / 2, D / 2 + 96, wall); box(W + 260, 12, 64, 0, wallH + 6, D / 2 + 96, roof);
  } else {
    box(26, wallH, D + 200, W / 2 + 110, wallH / 2, 0, wall); box(64, 12, D + 240, W / 2 + 110, wallH + 6, 0, roof);
  }
  const outside = new THREE.Mesh(keep(new THREE.PlaneGeometry(9000, 9000)), flat(mix(colors.ground, colors.wall, 0.25)));
  outside.rotation.x = -Math.PI / 2; outside.position.y = -1; outside.receiveShadow = true; scene.add(outside);

  // 石與苔。網格座標已經含每塊石在石組裡的位置與方向；這裡只套石組的位置、角度與大小。
  const mossMat = flat(garden.scene === 'snow' ? mix(colors.moss, '#ffffff', 0.6) : colors.moss);
  for (const st of garden.stones) {
    const group = new THREE.Group();
    group.position.set(st.x - W / 2, 0, st.y - D / 2);
    group.rotation.y = (-st.angle * Math.PI) / 180;
    group.scale.setScalar(st.size / 100);
    for (const part of stones.groups[st.shape]?.parts ?? []) {
      const material = keep(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, metalness: part.material?.metalness ?? 0, roughness: rain ? part.material?.roughnessWet ?? 0.58 : part.material?.roughnessDry ?? 0.9 }));
      const rock = new THREE.Mesh(keep(partGeometry(part, colors.stone, garden.scene === 'snow')), material);
      rock.castShadow = true; rock.receiveShadow = true;
      group.add(rock);
    }
    scene.add(group);
    if (st.moss) { // 苔不放進縮放過的石組裡，大小才不會乘兩次
      const moss = new THREE.Mesh(keep(new THREE.CircleGeometry(1, 20)), mossMat);
      moss.rotation.x = -Math.PI / 2; moss.scale.set(st.size * 0.62, st.size * 0.46, 1); moss.position.set(st.x - W / 2, 1.2, st.y - D / 2); moss.receiveShadow = true;
      scene.add(moss);
    }
  }
  return { scene, dispose: () => { for (const d of disposables) d.dispose(); } };
}

/**
 * 在 host 裡放一張立體的庭。garden 是造庭頁的狀態（石、砂紋、境、框）。
 * 回傳 { canvas, turn(水平, 仰角), dispose() }。開不了就丟出錯誤，由呼叫的人退回平面。
 */
export async function openGarden3d(host, garden) {
  const stones = await stoneAtlas();
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const canvas = renderer.domElement;
  canvas.className = 'own__3d';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '立體的庭。拖曳或用方向鍵可以轉著看。');
  host.prepend(canvas);

  const camera = new THREE.PerspectiveCamera(32, 16 / 10, 10, 14000);
  const framed = Object.hasOwn(OPENING, garden.frame);
  const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => [(x * W) / 2, 0, (z * D) / 2]);
  const view = { az: 0, el: 24, base: 0 };
  let built = null;
  let sideways = null;
  let closed = false;

  function place() {
    const [fitX, fitY] = framed ? OPENING[garden.frame] : [sideways ? 0.92 : 0.78, sideways ? 0.8 : 0.74];
    const target = new THREE.Vector3(0, 12, 0);
    const el = (view.el * Math.PI) / 180;
    const az = (view.az * Math.PI) / 180;
    const dir = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    let r = 1500;
    const point = new THREE.Vector3();
    // 退到整座庭剛好放得進畫面（有框時是放進框的開口）
    for (let i = 0; i < 5; i += 1) {
      camera.position.copy(target).addScaledVector(dir, r);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      let over = 0;
      for (const c of corners) {
        point.set(...c).project(camera);
        over = Math.max(over, Math.abs(point.x) / fitX, Math.abs(point.y) / fitY);
      }
      r = Math.max(500, Math.min(6000, r * over));
    }
    camera.position.copy(target).addScaledVector(dir, r);
    camera.lookAt(target);
    built.scene.fog.near = r * 1.15;
    built.scene.fog.far = r * 2.8 + 1200;
  }

  function render() {
    if (closed) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    // 直拿的手機（沒有框時）：從庭的短邊看進去，庭才不會只剩一小條
    const side = !framed && w / h < 0.85;
    if (side !== sideways) {
      sideways = side;
      built?.dispose();
      built = buildScene(garden, stones, renderer, sideways);
      Object.assign(view, sideways ? { az: 90, el: 32, base: 90 } : { az: 0, el: framed ? 16 : 24, base: 0 });
    }
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = sideways ? 44 : 32;
    camera.updateProjectionMatrix();
    place();
    renderer.render(built.scene, camera);
  }

  function turn(az, el) {
    const reach = 42; // 再轉過去，旁邊的牆會擋住庭
    view.az = Math.max(view.base - reach, Math.min(view.base + reach, view.az + az));
    view.el = Math.max(8, Math.min(85, view.el + el));
    render();
  }

  // 拖曳轉著看。直拿手機又有框時，整個庭是轉了九十度鋪的，手指的方向要跟著換。
  let drag = null;
  const quarter = () => { try { return Math.abs(new DOMMatrix(getComputedStyle(canvas.parentElement).transform).b) > 0.5; } catch { return false; } };
  const onDown = (e) => { drag = { x: e.clientX, y: e.clientY, quarter: quarter() }; canvas.setPointerCapture?.(e.pointerId); };
  const onMove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    if (drag.quarter) turn(-dy * 0.25, -dx * 0.2);
    else turn(-dx * 0.25, dy * 0.2);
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
