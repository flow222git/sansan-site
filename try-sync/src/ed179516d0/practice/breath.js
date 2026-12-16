// 觀息三法的方法核心：三口呼吸、數息、身體掃描。
//
// 方法與引導語取自練息場的小憩（flow222git/jte-platform-2026，xiaoqi/index.html 的 MODES：three、count、scan；
// 賽門 2026-12-07 同意共用，見 Issue #15）。這裡只帶方法本身：節奏、步驟、引導語。
// 沒有帶過來的：登入、記錄、統計、提示音、療效說明、感受標籤，以及其他十一種方法。
// 引導語經點點 2026-12-07 校訂（docs/reviews/2026-12-07-round58-63-review.md 的 E1–E3）：少一些對身體感受的假定。
// 點點的整合契約（research/practices/xiaoqi-integration-v0.1.json）：自然呼吸為主，不強迫速度，隨時可以停。
//
// 這個檔只有資料與算術，不碰畫面、計時器或儲存；畫面在 src/views/breath.js。

const COUNT_HINTS = [
  '吸氣時留意呼吸，吐氣時在心裡數一個數。',
  '數到十，再從一開始。',
  '走神了或忘了數到哪，輕輕回到一。',
  '不用追求一直不分心，也不必把每一口數得準。',
];
const NUMERALS = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

export const BREATH_KEYS = ['three', 'count', 'scan'];

export const BREATHS = {
  three: {
    key: 'three',
    title: '三口呼吸',
    line: '留意三口自然的呼吸。',
    care: '照自己的呼吸就好，不必吸得特別深，也不用憋氣。',
    bpm: 5,
    breathsPerStep: 1,
    loop: false,
    next: '下一口',
    steps: [
      { label: '第一口', text: '留意這一口氣進來，又出去。' },
      { label: '第二口', text: '感受身體與椅子、床或地面的接觸。' },
      { label: '第三口', text: '再留意一口氣。接下來想停著，或回到手邊的事，都可以。' },
    ],
  },
  count: {
    key: 'count',
    title: '數息',
    line: '吐氣時，心裡數一個數，數到十再回到一。',
    care: '不用憋氣，也不用加深呼吸。數亂了，從一再開始就好。',
    bpm: 6,
    breathsPerStep: 1,
    loop: true,
    next: '下一口',
    steps: NUMERALS.map((n, i) => ({ label: n, text: COUNT_HINTS[Math.floor(i / 3)] })),
  },
  scan: {
    key: 'scan',
    title: '身體掃描',
    line: '從頭到腳，一處一處留意。',
    care: '坐著、躺著都可以。哪一處不舒服，可以跳過，也可以停。',
    bpm: 5,
    breathsPerStep: 6,
    loop: false,
    next: '下一處',
    steps: [
      { label: '頭頂', text: '留意頭頂。感受清楚或不清楚，都可以。' },
      { label: '臉', text: '留意額頭、臉頰與下巴。' },
      { label: '肩膀', text: '感受肩膀的緊、鬆，或其他感覺。' },
      { label: '胸口', text: '留意胸口的感覺；不想停在這裡，可以往下一處。' },
      { label: '腹部', text: '留意腹部有沒有隨呼吸起伏，不必刻意改變。' },
      { label: '臀與大腿', text: '感受臀部、大腿與支撐面的接觸。' },
      { label: '小腿與腳掌', text: '留意小腿與腳掌，看看有哪些感覺。' },
      { label: '腳趾', text: '留意腳趾，再把注意力放回整個身體。' },
    ],
  },
};

/** 一步佔多少毫秒（跟著節奏時）。 */
export const stepMs = (mode) => (60000 / mode.bpm) * mode.breathsPerStep;

/**
 * 跟著節奏：過了 ms 毫秒，現在是吸還是吐、走到第幾步、做完了沒。
 * size 是 0–1 的漸變（吸時變大、吐時變小），給畫面上的字用。
 */
export function paced(mode, ms) {
  const cycle = 60000 / mode.bpm;
  const elapsed = Math.max(0, ms);
  const t = (elapsed % cycle) / cycle;
  const raw = Math.floor(elapsed / stepMs(mode));
  const done = !mode.loop && raw >= mode.steps.length;
  const step = mode.loop ? raw % mode.steps.length : Math.min(raw, mode.steps.length - 1);
  return { inhale: t < 0.5, step, done, size: 0.5 - 0.5 * Math.cos(2 * Math.PI * t) };
}

/** 照自己的呼吸：按一下往下一步。回傳下一步的位置，或 null（做完了）。 */
export function nextStep(mode, step) {
  if (step + 1 < mode.steps.length) return step + 1;
  return mode.loop ? 0 : null;
}
