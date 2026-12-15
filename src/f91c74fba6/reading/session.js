import { createTrialSession, TRIAL_MAX_INPUT } from '../zen/genzen-trial.js';
import { guide } from './guide.js';
import { cardPrompt, narration, workStory } from './tales.js';

export const SUMMARIZE = '請用三句白話總結這次討論。分開寫我的疑問、你提出的讀法，以及還沒釐清的地方。只整理談過的事，別替我下結論。';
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
  const excerpt = shorten([source.title, source.narrated && '【阿仍說故事・當代改寫】',
    source.plain, source.passage && (source.hasQuote ? '【原文選錄】' : '【篇章補充】'), source.passage].filter(Boolean).join('\n'), 400);
  const prefix = '我正在讀參參的這篇內容。請用繁體中文和日常例子回答初讀者，先解釋難詞。區分原文、轉述和可能的讀法，不編引文或出處。\n【篇名、導讀及節選】\n' + excerpt + '\n【我的問題】\n';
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
