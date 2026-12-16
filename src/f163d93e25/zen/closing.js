// 禪室的「收束」（Issue #13）：使用者按下「今日至此」時，從當次對談收成一句話與一件作品。
// 這一檔是資料契約與檢查，前端與後端共用：
// - sanitizeClosing：任何來源（本機規則、日後的模型）的收束都先過這一關。
//   模型說「這是使用者說過的」必須在對談裡找得到原文，找不到就不算（不假稱使用者說過）。
// - localClosing：本機示範用的規則。只做字詞比對，不是理解；畫面上要明標。
// 對談只在記憶體裡經過這裡，不寫入任何地方。純函式，瀏覽器與測試共用。
import { CONTRASTS, MAX_MOTIFS, MAX_THEME, MOTIFS, MOVEMENTS, SPACINGS, TEXTURES } from '../art/brief.js';
import { CLOSERS, MAX_LINE, MAX_LINES, MOTIF_LINES } from '../art/engine.js';
import { isSeed, seedFrom } from '../visual/vocab.js';

/** 媒介由收束的一方決定，使用者不必選。none：只結束，不成作品。 */
export const MEDIUMS = { poem: '一詩', print: '一畫', garden: '一庭', 'poem-print': '詩與畫', none: '不成作品' };
export const MAX_CLOSING_LINE = 80;
export const MAX_QUOTE = 30;
export const MAX_EVIDENCE = 3;
export const MAX_MESSAGES = 80;
export const MAX_MESSAGE_CHARS = 2000;

/** 自傷與危機相關的字詞：出現時照護優先，不把對談做成作品。 */
export const CARE_PATTERN = /想死|自殺|輕生|活不下去|傷害自己|自殘|撐不下去|崩潰/;
/** 使用者表示想告一段落。只看字面，不看輪數，也不猜情緒。 */
const STOP_PATTERN = /先這樣|到這裡|到這邊|就這樣吧|謝謝|晚安|再見|掰掰|該走了|下次再|改天再/;
export const wantsToStop = (text) => typeof text === 'string' && STOP_PATTERN.test(text);

const has = (table, key) => typeof key === 'string' && Object.hasOwn(table, key);
const clean = (value, max) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const squash = (value) => String(value ?? '').replace(/\s+/g, ' ');

/** 對談是否合乎格式（給後端與引擎在送出前檢查）。 */
export function validMessages(messages) {
  return (
    Array.isArray(messages) &&
    messages.length > 0 &&
    messages.length <= MAX_MESSAGES &&
    messages.every((m) => m && (m.role === 'user' || m.role === 'master') && typeof m.content === 'string' && m.content.length <= MAX_MESSAGE_CHARS)
  );
}

/** 這一場對談是否該照護優先：使用者的話出現危機字詞，或先前的回覆已經是照護回覆。 */
export const needsCare = (messages) => messages.some((m) => (m.role === 'user' && CARE_PATTERN.test(m.content)) || (m.role === 'master' && m.notice === 'care'));

/**
 * 把一份收束整理成合法的資料；不合格回傳 null。
 * evidence：[{ index, quote }]，index 是對談裡第幾則，quote 必須真的出現在那一則使用者的話裡，否則丟掉。
 * imagery：'dialogue' 表示意象來自對談（至少要有一則查得到的 evidence），否則一律是 'created'（創作，不是原話）。
 */
export function sanitizeClosing(raw, messages) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(messages)) return null;
  const closingLine = clean(raw.closingLine, MAX_CLOSING_LINE);
  if (!closingLine) return null;
  const care = raw.care === true;
  const medium = care ? 'none' : raw.medium;
  if (!has(MEDIUMS, medium)) return null;

  const evidence = [];
  for (const item of Array.isArray(raw.evidence) ? raw.evidence : []) {
    const quote = clean(item?.quote, MAX_QUOTE);
    const source = Number.isInteger(item?.index) ? messages[item.index] : null;
    if (quote && source?.role === 'user' && squash(source.content).includes(quote) && evidence.length < MAX_EVIDENCE) evidence.push({ index: item.index, quote });
  }
  const motifs = [...new Set((Array.isArray(raw.motifs) ? raw.motifs : []).filter((m) => has(MOTIFS, m)))].slice(0, MAX_MOTIFS);

  let poem = null;
  if (medium === 'poem' || medium === 'poem-print') {
    const lines = (Array.isArray(raw.poem) ? raw.poem : []).filter((l) => typeof l === 'string').map((l) => clean(l, MAX_LINE)).filter(Boolean).slice(0, MAX_LINES);
    if (!lines.length) return null;
    poem = lines;
  }
  const theme = clean(raw.theme, MAX_THEME);
  return {
    closingLine,
    theme,
    evidence,
    medium,
    poem,
    motifs,
    imagery: raw.imagery === 'dialogue' && evidence.length > 0 ? 'dialogue' : 'created',
    movement: has(MOVEMENTS, raw.movement) ? raw.movement : 'still',
    spacing: has(SPACINGS, raw.spacing) ? raw.spacing : 'open',
    texture: has(TEXTURES, raw.texture) ? raw.texture : 'woodcut',
    contrast: has(CONTRASTS, raw.contrast) ? raw.contrast : 'soft',
    seed: isSeed(raw.seed) ? raw.seed : seedFrom(`${closingLine}|${theme}|${motifs.join()}`),
    unresolved: raw.unresolved === true,
    care,
  };
}

/** 收束 → 創作引擎用的摘要（內部用，不要求使用者填）。 */
export const closingBrief = (closing) => ({
  theme: closing.theme,
  motifs: closing.motifs,
  movement: closing.movement,
  spacing: closing.spacing,
  texture: closing.texture,
  contrast: closing.contrast,
  note: '',
});

// ---- 本機示範的規則。字面出現的意象算「來自對談」；聯想到的意象算「創作」。
const LITERAL = {
  water: /水|河|海|雨|浪|溪|湖/,
  stone: /石|岩/,
  moon: /月亮|月光|明月|滿月|月色/,
  mountain: /山/,
  cloud: /雲/,
  bamboo: /竹/,
  leaf: /葉|花|樹/,
  tea: /茶/,
  window: /窗/,
  circle: /圓|圈/,
  empty: /空/,
};
const ASSOCIATED = {
  stone: /很重|好重|壓著|壓力|卡住|扛/,
  water: /握|抓不住|放不下|哭|淚|流走/,
  cloud: /很亂|好亂|心煩|想太多|靜不下來/,
  leaf: /失去|離開|變了|結束|過去了/,
  moon: /睡不著|失眠|半夜|夜裡/,
  circle: /重複|一直|循環|又來|老是/,
  mountain: /目標|很遠|爬/,
  tea: /很累|好累|休息|慢一點|吃飯/,
  window: /等待|在等|看著|外面/,
  empty: /不知道|茫然|算了|沒有意義/,
  bamboo: /硬撐|堅持|撐著/,
};
const TURN = /但是|可是|卻|原來|後來|其實|結果/;
const FLOW = /流|走|動|趕|跑|變/;
const STRONG = /！|!|非常|受不了|太|很/;
const UNRESOLVED = /[？?]\s*$|不知道|怎麼辦|為什麼|還是不/;

/** 包含那個字詞的一小段話（以標點斷開），最多 MAX_QUOTE 個字。 */
function fragment(content, pattern) {
  const pieces = squash(content).split(/[。！？!?，,；;、]/).map((p) => p.trim()).filter(Boolean);
  const piece = pattern ? pieces.find((p) => pattern.test(p)) : pieces[pieces.length - 1];
  return (piece ?? '').slice(0, MAX_QUOTE);
}

function findMotifs(users, table) {
  const found = [];
  // 後面說的先看：收束時離使用者最近的那幾句話最要緊。
  for (const message of [...users].reverse()) {
    for (const [motif, pattern] of Object.entries(table)) {
      if (found.length < 2 && pattern.test(message.content) && !found.some((f) => f.motif === motif)) {
        found.push({ motif, index: message.index, quote: fragment(message.content, pattern) });
      }
    }
  }
  return found;
}

/**
 * 本機示範的收束：依字詞比對從對談裡取主題與意象。不是 AI 的理解，也不評估任何人的狀態。
 * 同一場對談永遠得到同一份收束；對談不同，主題、意象、媒介與種子都跟著不同。
 * 沒有使用者的話時回傳 null。
 */
export function localClosing(messages) {
  if (!validMessages(messages)) return null;
  const users = messages.map((m, index) => ({ ...m, index })).filter((m) => m.role === 'user' && m.content.trim());
  if (!users.length) return null;
  if (needsCare(messages)) {
    return sanitizeClosing({ care: true, closingLine: '今天先到這裡。這些話不必變成什麼，先照顧好自己；身邊信任的人和專業的協助，比這裡更要緊。' }, messages);
  }
  const last = users[users.length - 1];
  const said = users.map((m) => m.content).join('\n');
  const literal = findMotifs(users, LITERAL);
  const found = literal.length ? literal : findMotifs(users, ASSOCIATED);
  const motifs = found.map((f) => f.motif);
  // 告別的話（「謝謝，先這樣」）不當主題：往前找一句不是告別的。
  const about = [...users].reverse().find((m) => !wantsToStop(m.content)) ?? last;
  const theme = (found[0]?.quote || fragment(about.content, null)).slice(0, MAX_THEME);
  const evidence = found.length ? found.map(({ index, quote }) => ({ index, quote })) : theme ? [{ index: about.index, quote: theme }] : [];
  const unresolved = UNRESOLVED.test(about.content);
  const movement = TURN.test(said) ? 'turn' : FLOW.test(said) ? 'flow' : 'still';
  const seed = seedFrom(said);

  let medium = 'none';
  if (theme) medium = motifs.length ? (literal.length && motifs.includes('stone') ? 'garden' : 'poem-print') : 'poem';
  const middle = motifs.length ? MOTIF_LINES[motifs[0]][seed % 2] : null;
  const ending = unresolved ? '這一問，先放著' : CLOSERS[movement][seed % 2];
  const closingLine = !theme
    ? '今天先到這裡。'
    : unresolved
      ? `「${theme}」——這一問還在。不急著答，先放在這裡。`
      : wantsToStop(last.content)
        ? `今天說到「${theme}」。就停在這裡，也好。`
        : `你說「${theme}」。這一念，留在這裡。`;

  return sanitizeClosing(
    {
      closingLine,
      theme,
      evidence,
      medium,
      poem: [`「${theme.slice(0, 18)}」`, middle, ending].filter(Boolean),
      motifs,
      imagery: literal.length ? 'dialogue' : 'created',
      movement,
      spacing: said.length < 40 ? 'open' : said.length < 160 ? 'balanced' : 'dense',
      texture: motifs.some((m) => m === 'water' || m === 'cloud') ? 'line' : motifs.some((m) => m === 'stone' || m === 'mountain') ? 'woodcut' : 'grain',
      contrast: STRONG.test(said) ? 'strong' : 'soft',
      seed,
      unresolved,
    },
    messages,
  );
}
