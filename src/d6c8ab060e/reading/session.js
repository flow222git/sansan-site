import { createTrialSession, TRIAL_MAX_INPUT, TRIAL_MAX_MESSAGES } from '../zen/genzen-trial.js';
import { guide } from './guide.js';
import { cardPrompt, narration, workStory } from './tales.js';

export const TONE = '用繁體白話直接回應，讓沒讀過原文的人也懂。可舉生活例子。只在問出處或容易誤認為引文時說明，別編造引文。省去例行免責和勸人放下的結尾。';
export const SUMMARIZE = '請把剛才的對話整理成一則簡短的繁體中文筆記。寫出談到的具體困惑、關鍵想法和貼切的例子。只記談過的內容，保留分歧，不代替我表態。直接寫筆記，不用開場、免責語或追問。';
export const ASK = '這段話在說什麼？請用一個生活中的例子解釋。';
export const DISCUSS = '我想跟你討論這篇。除了這個說法，還可以怎麼看？';

export function readingSource(kind, item) {
  const id = item.id;
  const title = item.name || item.title;
  const entry = kind === 'story' ? item : kind === 'work' ? workStory(id) : null;
  const paragraphs = narration(kind, item);
  const plain = paragraphs?.join('\n\n') ?? guide[kind === 'path' ? 'path/' + id : id] ?? item.plain ?? '';
  const passage = entry?.quote ? entry.origin + '\n' + entry.quote : {
    work: item.copy?.story?.join(' '),
    story: item.intro,
    hero: item.quote || item.inquiry,
    card: item.original?.text || item.summary,
    path: [item.exhibit?.line, item.exhibit?.story?.image && item.exhibit.story.body?.join(' '),
      item.steps?.map(s => guide['path/' + id + '/' + s.node]).join(' ')].filter(Boolean).join('\n'),
  }[kind];
  return { kind, id, title, plain, passage: passage || '', prompt: kind === 'card' ? cardPrompt(id) : entry?.prompt,
    narrated: !!paragraphs, hasQuote: !!(entry?.quote || (kind === 'card' && item.original?.text)) };
}

function shorten(text, max) {
  return text.length <= max ? text : text.slice(0, max - 1).replace(/[\uD800-\uDBFF]$/, '') + '…';
}

// 第一則提問才附上眼前這篇的公開文字。螢幕、求助判斷和筆記仍使用原來的提問。
export function readingSession(engine, source) {
  const excerpt = shorten([source.title, source.narrated && '【故事轉述】',
    source.plain, source.passage && (source.hasQuote ? '【原文選錄】' : '【篇章補充】'), source.passage].filter(Boolean).join('\n'), 400);
  const prefix = TONE + '\n【篇名、導讀及節選】\n' + excerpt + '\n【我的問題】\n';
  const controller = new AbortController();
  const session = createTrialSession({
    reply(messages) {
      const [first, ...rest] = messages;
      return engine.reply([{ ...first, content: prefix + first.content }, ...rest], controller.signal);
    },
  });
  return {
    session, excerpt, limit: TRIAL_MAX_INPUT - prefix.length,
    dispose() { session.restart(); controller.abort(); },
  };
}

// 本機摘要只摘錄談過的句子，讓讀者能對照、刪改。手寫內容從不傳回模型。
export function noteDraft(source, messages = []) {
  if (messages.at(-2)?.content === SUMMARIZE && messages.at(-1)?.role === 'master') {
    return '阿仍整理\n' + messages.at(-1).content.trim();
  }
  const parts = [];
  if (source.plain) parts.push('這篇在談\n' + source.plain);
  const questions = [], responses = [];
  for (const { role, content } of messages) {
    const text = content.trim();
    if (!text || [ASK, DISCUSS, SUMMARIZE, source.prompt].includes(text)) continue;
    if (role === 'user') questions.push(shorten(text, 100));
    else {
      const sentences = text.split(/(?<=[。！？])|\n/).map(s => s.trim()).filter(Boolean);
      const point = sentences.find(s => s.length >= 10 && !s.endsWith('？')) || sentences[0];
      responses.push(shorten(point, 120));
    }
  }
  if (questions.length) parts.push('我提到的事\n' + [...new Set(questions)].join('\n'));
  if (responses.length) parts.push('阿仍的回應摘錄\n' + [...new Set(responses)].join('\n'));
  return parts.join('\n\n');
}

export function conversationEngine(engine) {
  return {
    reply([first, ...rest], signal) {
      const content = TONE + '\n' + first.content;
      return engine.reply([content.length <= TRIAL_MAX_INPUT ? { ...first, content } : first, ...rest], signal);
    },
  };
}

// 整理使用獨立請求，不把摘要插回對話，也不傳送編輯中的文字。
export async function summarizeNotes(engine, turns, signal) {
  if (turns.at(-2)?.content === SUMMARIZE) return turns.at(-1).content.trim();
  const history = turns.slice();
  let prompt = SUMMARIZE;
  if (history.length === TRIAL_MAX_MESSAGES) {
    // 八輪已滿，把首輪濃縮放進整理請求，保留最近七輪。
    const [q, a] = history.splice(0, 2);
    const intro = '先前問：' + shorten(q.content, 220) + '\n先前答：' + shorten(a.content, 420) + '\n';
    prompt = intro + SUMMARIZE;
  }
  const result = await engine.reply([...history, { role: 'user', content: prompt }], signal);
  if (!result.trim()) throw new Error('empty summary');
  return result.trim();
}

export function composeNote(draft, memo) {
  return [draft.trim(), memo.trim() && '我的想法\n' + memo.trim()].filter(Boolean).join('\n\n');
}
