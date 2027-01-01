// 進站第一則的畫：周遭有許多事，六顆石頭一直都在。注意力落在哪一顆，那顆就靠近、長成一樣東西，其他的退遠變淡，整張構圖跟著換；
// 不看了，六顆回到原位，還是石頭（賽門 2027-01-01，決策 E116）。石形與疏密照賽門附的圖。只動位置、線條與透明度，沒有計時器。

export const WIDTH = 365, HEIGHT = 305;

/** 六顆石頭。pts 是輪廓（各石半寬 100，往上是負的）；lines 是看著它時多畫的那幾筆，不畫臉，不畫細節。 */
export const STONES = [
  { id: 'a', is: '牛', pts: [[-100, -16], [-41, -59], [46, -73], [74, -45], [100, 2], [60, 73], [-25, 73], [-84, 40]],
    lines: ['M-60 -45 C-98 -58 -108 -98 -88 -132 C-86 -104 -64 -80 -32 -61', 'M73 -48 C108 -62 118 -102 96 -138 C96 -108 74 -88 38 -72', 'M-84 -28 C-104 -44 -132 -42 -146 -26 C-130 -12 -110 -8 -98 -11', 'M85 -25 C106 -40 134 -38 148 -23 C134 -8 114 -2 101 -2'] },
  { id: 'b', is: '鳥', pts: [[-100, -26], [-34, -83], [60, -83], [100, -37], [20, 83], [-83, 60], [-100, 14]],
    lines: ['M92 -48 L138 -33 L90 -19', 'M-58 -14 C-28 -32 20 -24 46 12 C14 34 -32 32 -58 -14', 'M-98 8 L-152 36 L-142 54 L-86 50', 'M-22 74 L-25 112', 'M-42 115 L-10 110', 'M10 81 L9 117', 'M-7 121 L25 116'] },
  { id: 'c', is: '一碗飯', smooth: true, pts: [[-100, -6], [-48, -58], [66, -64], [100, -16], [62, 54], [-38, 68]],
    lines: ['M-99 -12 C-50 8 50 6 100 -16', 'M-36 68 L-32 94 L42 92 L46 62'] },
  { id: 'd', is: '打坐的人', pts: [[-100, 2], [-15, -90], [92, -52], [100, -13], [42, 71], [-35, 90], [-92, 60]],
    lines: ['M36 -122 C36 -102 20 -87 1 -87 C-18 -87 -34 -102 -34 -122 C-34 -142 -18 -157 1 -157 C20 -157 36 -142 36 -122', 'M-8 -87 C0 -64 14 -46 40 -36', 'M-97 12 C-62 12 -42 46 0 50 C44 46 62 2 97 -10'] },
  { id: 'e', is: '山', pts: [[-100, 5], [-71, -44], [32, -81], [51, -68], [100, 44], [79, 62], [1, 81], [-90, 36]],
    lines: ['M-32 -58 C-22 -40 -12 -36 -2 -50 C8 -32 20 -30 30 -46 C40 -28 52 -24 70 -28', 'M-148 34 C-106 28 -56 38 0 32 S 104 26 148 34', 'M-60 104 C-30 99 10 108 52 103'] },
  { id: 'f', is: '葉子', smooth: true, pts: [[-102, 24], [-44, -56], [70, -82], [100, -44], [44, 52], [-50, 80]],
    lines: ['M-84 62 C-34 22 30 -26 84 -66', 'M-80 62 C-100 78 -114 92 -124 112', 'M-34 24 L-40 -18', 'M8 -8 L4 -48', 'M-20 14 L28 26', 'M20 -18 L62 -8'] },
];

/** 七張構圖，每顆石頭的 [x, y, 半寬]。home 是原位；其餘各以那一顆為主，其他五顆讓到旁邊，但都在。 */
export const VIEWS = {
  home: { a: [106, 72, 46], b: [240, 102, 39], c: [46, 166, 22], d: [134, 198, 32], e: [222, 232, 44], f: [326, 226, 23] },
  a: { a: [168, 172, 92], b: [322, 78, 24], c: [26, 226, 13], d: [82, 262, 20], e: [232, 272, 27], f: [326, 230, 14] },
  b: { a: [60, 50, 27], b: [190, 136, 90], c: [24, 116, 13], d: [56, 236, 21], e: [272, 268, 27], f: [338, 200, 14] },
  c: { a: [104, 46, 28], b: [236, 58, 25], c: [148, 166, 88], d: [288, 164, 21], e: [292, 254, 28], f: [344, 206, 14] },
  d: { a: [52, 62, 27], b: [290, 62, 24], c: [34, 196, 13], d: [168, 182, 88], e: [312, 236, 27], f: [338, 158, 14] },
  e: { a: [122, 46, 27], b: [254, 62, 22], c: [30, 130, 13], d: [82, 110, 20], e: [190, 190, 98], f: [334, 112, 14] },
  f: { a: [58, 62, 28], b: [168, 42, 23], c: [26, 148, 13], d: [52, 218, 21], e: [300, 260, 27], f: [204, 150, 96] },
};

// 一回 12 秒走完三句：看兩顆（可以這樣想）、全部回到原位（只是這樣）、就停在那裡（這樣就好）。三回看完六顆，再從頭。
export const TURN = 12;
export const TURNS = [['d', 'e'], ['c', 'a'], ['f', 'b']];
export const ROUND = TURN * TURNS.length;
const LOOK = [.3, 3.9]; // 一回裡第幾秒開始看這兩顆
const GO = 1.25; // 靠近或退遠要幾秒
const DRAW = .85, WIPE = 3.35; // 開始看之後第幾秒畫那幾筆、第幾秒擦掉
const BACK = 7.5, STAY = 9.7; // 第幾秒回到原位、第幾秒換成「這樣就好」
const LINE = { home: 1.1, near: 1.55, far: .8 }, FAR = .5; // 近的線深而粗，遠的細而淡

const share = (whole) => (t) => (t / whole * 100).toFixed(2) + '%';
const inTurn = share(TURN), inRound = share(ROUND);
const fix = (v) => +v.toFixed(1);
const near = (list, i) => list[(i + list.length) % list.length];

// 有稜角的石：直邊，角磨圓。小的兩顆是滑的。
function outline({ pts, smooth }) {
  if (smooth) return `M${pts[0]}` + pts.map((b, i) => {
    const a = near(pts, i - 1), c = near(pts, i + 1), d = near(pts, i + 2);
    return 'C' + [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, ...c].map(fix).join(' ');
  }).join('') + 'Z';
  return pts.map((b, i) => {
    const toward = (q) => { const far = Math.hypot(q[0] - b[0], q[1] - b[1]), cut = Math.min(20, far * .36) / far; return [0, 1].map((k) => fix(b[k] + (q[k] - b[k]) * cut)).join(' '); };
    return `${i ? 'L' : 'M'}${toward(near(pts, i - 1))} Q${b.join(' ')} ${toward(near(pts, i + 1))}`;
  }).join('') + 'Z';
}
// 筆畫的長度，只要不比真的短就好（沿控制點量）
const reach = (d) => { const n = d.match(/-?[\d.]+/g).map(Number); let sum = 0; for (let i = 2; i < n.length; i += 2) sum += Math.hypot(n[i] - n[i - 2], n[i + 1] - n[i - 1]); return Math.ceil(sum * 1.06) + 1; };

function pose(id, view) {
  const [x, y, half] = VIEWS[view][id], how = view === 'home' ? 'home' : view === id ? 'near' : 'far';
  return `transform:translate(${x}px,${y}px) scale(${half / 100});stroke-width:${fix(LINE[how] / half * 100)};opacity:${how === 'far' ? FAR : 1}`;
}
/** 一輪裡依序走過的構圖：[第幾秒, 哪一張]。 */
export const walk = [[0, 'home'], ...TURNS.flatMap((pair, t) => {
  const at = (s) => t * TURN + s;
  return [...pair.flatMap((view, k) => [[at(LOOK[k]), k ? pair[k - 1] : 'home'], [at(LOOK[k] + GO), view]]), [at(BACK), pair.at(-1)], [at(BACK + GO), 'home']];
}), [ROUND, 'home']];

const pens = STONES.flatMap(({ id, lines }) => {
  const t = TURNS.findIndex((pair) => pair.includes(id)), from = t * TURN + LOOK[TURNS[t].indexOf(id)];
  return lines.map((d, j) => ({ id, d, name: `see-${id}-${j}`, long: reach(d), on: from + DRAW + j * .11, off: from + WIPE }));
});

const UP = 'translateY(-.12em)', DOWN = 'translateY(.14em)';
/** 動畫的影格。say-1、say-2、say-3 是三句話的後半句，輪流出現。 */
export const frames = [
  ...STONES.map(({ id }) => `@keyframes stone-${id} { ${walk.map(([t, view]) => `${inRound(t)} { ${pose(id, view)} }`).join(' ')} }`),
  ...pens.map(({ name, long, on, off }) => `@keyframes ${name} { 0%, ${inRound(on)} { stroke-dashoffset: ${long}; } ${inRound(on + .6)}, ${inRound(off)} { stroke-dashoffset: 0; } ${inRound(off + .4)}, 100% { stroke-dashoffset: ${long}; } }`),
  `@keyframes say-1 { 0%, ${inTurn(BACK - .1)} { opacity: 1; transform: none; } ${inTurn(BACK + .35)} { opacity: 0; transform: ${UP}; } ${inTurn(TURN - .45)} { opacity: 0; transform: ${DOWN}; } 100% { opacity: 1; transform: none; } }`,
  `@keyframes say-2 { 0%, ${inTurn(BACK + .3)} { opacity: 0; transform: ${DOWN}; } ${inTurn(BACK + .95)}, ${inTurn(STAY - .2)} { opacity: 1; transform: none; } ${inTurn(STAY + .25)}, 100% { opacity: 0; transform: ${UP}; } }`,
  `@keyframes say-3 { 0%, ${inTurn(STAY + .15)} { opacity: 0; transform: ${DOWN}; } ${inTurn(STAY + .8)}, ${inTurn(TURN - .9)} { opacity: 1; transform: none; } ${inTurn(TURN - .45)}, 100% { opacity: 0; transform: ${UP}; } }`,
].join('\n');

const move = (name, seconds) => `--move:${name} ${seconds}s ease-in-out infinite`;
/** 第 i 句後半句的動法（從 0 數）。 */
export const sayMove = (i) => move(`say-${i + 1}`, TURN);

export const ALT = `六顆鉛筆畫的石頭，大小不一，都在原來的地方。看著其中一顆，它就靠近，成了${TURNS.flat().map((id) => STONES.find((s) => s.id === id).is).join('、')}，其他幾顆退遠變淡；不看了，還是六顆石頭。`;
/** 石頭的 SVG。靜止時六顆都在原位；動畫由 .first__move 的 --move 帶起來（樣式在 main.css「進站第一則」）。 */
export const stonesSvg = `<svg class="first__stones" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${ALT}" focusable="false">
<filter id="first-pencil" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="6" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="s"/><feTurbulence type="fractalNoise" baseFrequency="1" numOctaves="2" seed="3" result="g"/><feColorMatrix in="g" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.4 0 0 0 -.24" result="t"/><feComposite in="s" in2="t" operator="in"/></filter>
<g class="first__pencil" filter="url(#first-pencil)">${STONES.map((s) => `<g class="first__move" style="${pose(s.id, 'home')};${move(`stone-${s.id}`, ROUND)}"><path d="${outline(s)}"/><path opacity=".22" transform="rotate(1) scale(.99)" d="${outline(s)}"/>${pens.filter((p) => p.id === s.id).map(({ name, d, long }) => `<path class="first__move" style="${move(name, ROUND)}" stroke-dasharray="${long}" stroke-dashoffset="${long}" d="${d}"/>`).join('')}</g>`).join('')}</g></svg>`;
