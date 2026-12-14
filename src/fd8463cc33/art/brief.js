// 化境的「意象摘要」（creativeBrief）：使用者自己選的藝術選項。
// 這些都是畫面與文字的選項，不是情緒或人格的分類；本機示範不會讀對談內容來推測任何事。
// 純資料與純函式，瀏覽器與測試共用。

import { MOTIFS as VOCAB, isSeed, rng } from '../visual/vocab.js';

/** 可以選的意象：全站共用詞彙（src/visual/vocab.js）裡的鍵，名稱也從那裡來（前八個是原本的，葉、茶、窗是 Issue #13 加的）。只能從這裡選，詩、畫、庭都只認得這些詞。 */
const ART_MOTIFS = ['stone', 'circle', 'water', 'moon', 'mountain', 'cloud', 'bamboo', 'empty', 'leaf', 'tea', 'window'];
export const MOTIFS = Object.fromEntries(ART_MOTIFS.map((key) => [key, VOCAB[key].label]));
export const MOVEMENTS = { still: '靜', flow: '流', turn: '轉' };
export const SPACINGS = { open: '疏', balanced: '勻', dense: '密' };
export const TEXTURES = { line: '線', grain: '砂', woodcut: '刻' };
export const CONTRASTS = { soft: '淡', strong: '濃' };
export const MAX_MOTIFS = 3;
export const MAX_THEME = 24;
export const MAX_NOTE = 200;
export const MODES = { poem: '一詩', print: '一畫', garden: '一庭' };

export const defaultBrief = () => ({ theme: '', motifs: ['stone'], movement: 'still', spacing: 'open', texture: 'woodcut', contrast: 'strong', note: '' });

const has = (table, key) => typeof key === 'string' && Object.hasOwn(table, key);
const text = (value, max) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** 把任何輸入整理成合法的摘要：不認得的值換成預設，意象去重、最多三個。 */
export function sanitizeBrief(raw) {
  const base = defaultBrief();
  if (!raw || typeof raw !== 'object') return base;
  const motifs = [...new Set((Array.isArray(raw.motifs) ? raw.motifs : []).filter((m) => has(MOTIFS, m)))].slice(0, MAX_MOTIFS);
  return {
    theme: text(raw.theme, MAX_THEME),
    motifs: Array.isArray(raw.motifs) ? motifs : base.motifs,
    movement: has(MOVEMENTS, raw.movement) ? raw.movement : base.movement,
    spacing: has(SPACINGS, raw.spacing) ? raw.spacing : base.spacing,
    texture: has(TEXTURES, raw.texture) ? raw.texture : base.texture,
    contrast: has(CONTRASTS, raw.contrast) ? raw.contrast : base.contrast,
    note: text(raw.note, MAX_NOTE),
  };
}

// 種子與可重現的亂數搬到全站共用的 src/visual/vocab.js，這裡照原名轉出。
export { isSeed, rng };

/** 用一句話說出這份摘要（給畫面與報讀）。 */
export function describeBrief(brief) {
  const b = sanitizeBrief(brief);
  const motifs = b.motifs.length ? b.motifs.map((m) => MOTIFS[m]).join('、') : '不取意象';
  return `${b.theme ? `「${b.theme}」；` : ''}意象：${motifs}；${MOVEMENTS[b.movement]}、${SPACINGS[b.spacing]}、${TEXTURES[b.texture]}、${CONTRASTS[b.contrast]}`;
}
