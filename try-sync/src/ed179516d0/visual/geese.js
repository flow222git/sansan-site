// 〈雁過長空〉。原圖與網頁共用同一套筆畫。圖上的數值都是 1600 × 1000 畫幅內的座標。
// 由遠至近。後三欄是休止時的肩角、腕角和扇翅週期的起點，讓每隻雁各有姿態。
const formation = [
  // x,   y, 比例, 側傾, 肩, 腕, 節拍
  [952, 177, .74,  3, -17,  17, 2.0],
  [828, 204, .78, -4,  16,   1, 3.3],
  [1072, 231, .76, 5, -27,   4,  .9],
  [697, 256, .83, -2, -30,  -2, 1.1],
  [1223, 249, .82, 4,  -8,  11, 4.8],
  [570, 280, .87,  2,  -9,   6, 5.3],
  [421, 322, .95, -5,  17,  10, 1.6],
  [288, 375, .96,  1, -36,  12,  .6],
  [132, 405, 1.1, -4, -27,  20, 2.3],
];

// 近翼壓在胸前，遠翼在身後。肩到腕是覆羽與次級飛羽，腕外的長羽跟著腕關節轉。
function wing(near, shoulder, wrist) {
  const wash = near ? '#4a4640' : '#615e57';
  const ink = near ? '#292925' : '#3c3c36';
  return `<g transform="${near ? 'translate(1 -3) scale(.60 1) rotate(-7)' : 'translate(2 -4) scale(-.99 .95) rotate(6)'}">
    <g class="goose-arm" transform="rotate(${shoulder})">
      <path fill="${wash}" d="M-3 -1Q4 -7 15 -8C21 -9 29 -11 34 -7L34 6Q31 10 27 9Q25 11 21 10Q18 12 15 10Q11 12 7 9L-3 3Z"/>
      <path fill="${ink}" d="M1 4Q18 8 33 2L34 6Q31 10 27 9L26 6L26 10Q23 11 21 10L20 7L20 10Q17 12 15 10L14 8L14 11Q7 10 1 4Z"/>
      <path fill="#b1aa97" opacity=".65" d="M3 -3Q11 -8 26 -8L16 -5L20 -5Q10 -3 8 -2L11 -4Z M8 3Q21 6 31 1Q23 7 8 3Z"/>
      <g transform="translate(30 -2)">
        <g class="goose-hand" transform="rotate(${wrist})">
          <path fill="${ink}" d="M-5 -5C8 -11 23 -5 38 -1Q34 0 21 -2Q33 2 41 4Q38 6 20 2Q31 7 38 9Q35 11 17 6Q25 11 32 13Q27 15 14 9L25 15Q20 16 9 11Q4 14 -3 9Z"/>
          <path fill="${wash}" d="M-6 -4Q0 -10 15 -5L26 -4L10 -3L17 0L8 -1L13 4L6 2L8 6L-4 7Z"/>
          <path fill="#a29b87" opacity=".6" d="M-3 -6Q4 -8 12 -5L3 -5L8 -3L-3 -4Z M-2 6L7 4L2 6Z"/>
        </g>
      </g>
    </g>
  </g>`;
}

const body = `<path fill="#292b29" d="M-12 0L-30 2L-26 4L-30 5L-25 7L-27 8L-11 9Z"/>
  <path fill="#d5cdbc" d="M-22 2L-8 -2L-10 8L-20 9Z"/>
  <path fill="#6d675d" d="M-20 3C-14 -6 -3 -9 7 -6Q12 -5 16 -2C12 6 -2 11 -12 8Z"/>
  <path fill="#33332e" d="M-20 3Q-14 -5 -4 -6L4 -2L-10 2L-7 2Z"/>
  <path fill="#ccc2ac" d="M-15 4Q-3 8 11 0Q2 11 -15 4Z"/>
  <path fill="#282926" d="M3 -6C16 -4 22 -6 32 -8C35 -13 43 -12 43 -6C42 -3 37 -3 33 -4C25 -4 17 2 7 2Z"/>
  <path fill="#e4dac6" d="M35 -8Q38 -5 42 -7Q40 -3 34 -5Z"/>
  <path fill="#986448" d="M42 -8Q48 -8 51 -5L43 -5Z"/>
  <circle cx="39" cy="-8.5" r=".75" fill="#e4d6ab"/>`;

function goose([x, y, scale, bank, shoulder, wrist, phase], index, moving) {
  // 飛行週期略有差別，負延遲只在網頁使用。靜態圖不含動畫或腳本。
  const timing = moving ? ` style="--beat:${(6.6 + (index * 7 % 9) * .14).toFixed(2)}s;--phase:-${phase}s"` : '';
  return `<g transform="translate(${x} ${y}) scale(${scale}) rotate(${bank})" opacity="${(.76 + .027 * index).toFixed(3)}">
    <g class="goose"${timing}>
      ${wing(false, shoulder, wrist)}
      <g transform="scale(1.24 1.12)">${body}</g>
      ${wing(true, shoulder, wrist)}
    </g>
  </g>`;
}

// 水紋留出斷筆，長短、墨色和遠近不同。近水走得略快，遠處幾乎不動。
const streaks = [
  [[120, 636, 168], [553, 656, 196], [824, 619, 110], [1058, 682, 154], [361, 736, 109]],
  [[252, 684, 221], [616, 730, 160], [882, 810, 282], [101, 838, 170], [1267, 827, 182]],
  [[396, 783, 201], [961, 709, 125], [209, 913, 228], [742, 878, 137], [1093, 949, 262]],
];

function water() {
  return streaks.map((band, i) => `<g class="water-line water-line--${i}" opacity=".65">
    ${band.map(([x, y, width], k) => `<g transform="translate(${x} ${y}) scale(${width / 100} ${((y - 420) / 315).toFixed(2)})">
      <path fill="#687f81" opacity=".52" d="M0 1Q22 -2 37 0L53 1Q30 3 0 1M60 1Q74 -1 92 2Z"/>
      <path fill="#faf4e2" d="M6 -1Q27 -5 64 -1Q40 -1 33 0ZM67 0Q80 -2 100 0L74 1Z${(k + i) % 2 ? 'M23 8Q45 5 57 8Z' : ''}"/>
    </g>`).join('')}
  </g>`).join('\n');
}

function flock(moving) {
  return `<g class="geese-flight">${formation.map((bird, i) => goose(bird, i, moving)).join('\n')}</g>`;
}

export function geeseInk() {
  return `<g id="lake-strokes">${water()}</g>
<g id="geese">${flock(false)}</g>`;
}

export function geeseLayer() {
  return `<svg class="geese-scene" viewBox="0 0 1600 1000" aria-hidden="true">${water()}${flock(true)}</svg>`;
}
