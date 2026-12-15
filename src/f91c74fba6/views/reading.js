import { h } from '../ui/dom.js';
import { ASK, DISCUSS, SUMMARIZE, noteDraft, readingSession, readingSource } from '../reading/session.js';
import { actionButton, editNote, sheet } from './notes.js';
import { TRIAL_COPY } from '../zen/genzen-trial.js';

export function readingTools(ctx, kind, item, { show = true, extra } = {}) {
  const source = readingSource(kind, item);
  const ask = ctx?.notes && ctx.genzenTrial?.engine && actionButton('聊聊', () => discuss(ctx, ask, source));
  const write = ctx?.notes && actionButton('寫筆記', () => editNote(ctx, write, source));
  write?.setAttribute('data-write', '');
  for (const b of [ask, write]) b?.setAttribute('aria-haspopup', 'dialog');
  return h('div', { class: 'reading-invite', 'data-reading': source.id },
    show && source.plain && h('div', { 'data-no-phrase': '' },
      source.narrated && h('p', { class: 'story-byline' }, '阿仍說故事'),
      h('div', { class: 'story-telling reading-invite__plain' },
        source.plain.split('\n\n').map(p => h('p', null, p)))),
    (write || extra) && h('div', { class: 'read-row', role: 'group', 'aria-label': source.title + '的討論與筆記' },
      ask, write, extra));
}

function discuss(ctx, trigger, source) {
  const { session, excerpt, limit, dispose } = readingSession(ctx.genzenTrial.engine, source);
  const text = h('textarea', { rows: 2, maxlength: limit, 'aria-label': '想聊的話', placeholder: '哪一句讓你停下來了？' });
  const log = h('div', { class: 'read-log', role: 'log', 'aria-live': 'polite', 'aria-label': '這次討論' });
  const status = h('p', { class: 'small', role: 'status' });
  const help = h('div', { class: 'small', role: 'note' });
  const send = h('button', { type: 'submit', class: 'btn btn--primary' }, '同意並送出');
  const consent = h('div', { class: 'read-consent small muted' },
    h('p', null, '阿仍是 AI，解讀可能有誤。送出時，這篇的節選和本次對話會經 Cloudflare 傳給 Anthropic 的 Claude。Cloudflare 會用網路位址限制次數。請避開個資。'),
    h('details', null, h('summary', null, '查看會送出的篇章文字'), h('p', { class: 'notebook__text' }, excerpt)));
  const note = actionButton('整理成筆記', () => editNote(ctx, note, source, noteDraft(source, session.messages)));
  const pick = (prompt) => {
    if (text.value.trim() && ![ASK, DISCUSS, SUMMARIZE, source.prompt].includes(text.value) && !window.confirm('用建議的問法替換輸入框裡的文字嗎？')) return;
    text.value = prompt;
    text.focus();
  };
  const summary = actionButton('請阿仍總結', () => pick(SUMMARIZE));
  const suggested = source.prompt && actionButton(source.prompt, () => pick(source.prompt));
  const prompts = h('div', { class: 'read-row read-prompts', 'data-suggested': !!suggested },
    suggested, actionButton('用白話解釋', () => pick(ASK)), actionButton('換個角度聊', () => pick(DISCUSS)), summary);
  const form = h('form', { class: 'read-compose', onSubmit }, prompts, text, consent,
    h('div', { class: 'read-row' }, send, note));
  const body = h('div', { class: 'read-sheet__body' },
    h('h3', null, source.title),
    log, help, status, form,
    h('p', { class: 'small muted' }, '討論只留在這個視窗。整理筆記在本機進行，只有你確認儲存的文字會留下。'));
  const dialog = sheet(trigger, '聊聊', body, {
    leave: () => !(text.value.trim() || session.busy) || window.confirm('關閉後，未完成的提問會消失。確定關閉嗎？'),
    dispose,
  });
  function sync() {
    const { busy, full, messages } = session;
    text.readOnly = busy;
    text.hidden = send.hidden = full;
    send.disabled = note.disabled = busy;
    consent.hidden = session.consented;
    send.textContent = busy ? '回覆中…' : session.consented ? '送出' : '同意並送出';
    send.setAttribute('aria-busy', String(busy));
    if (suggested) suggested.hidden = messages.length > 0;
    summary.hidden = !messages.length || messages.at(-2)?.content === SUMMARIZE;
    prompts.hidden = busy || full;
    help.replaceChildren(...session.help.map(line => h('p', null, line)));
    if (full) status.textContent = '已聊滿八個來回。可以在這裡整理筆記，或關閉後另開一次討論。';
  }
  async function onSubmit(e) {
    e.preventDefault();
    const question = text.value.trim();
    if (session.busy || session.full) return;
    if (!question || question.length > limit) {
      status.textContent = !question ? '寫下問題，或選上面的問法。' : '這一則最多可以寫 ' + limit + ' 字。';
      text.focus(); return;
    }
    session.agree();
    const pending = session.say(question);
    status.textContent = TRIAL_COPY.waiting;
    sync();
    send.scrollIntoView?.({ block: 'nearest' });
    const result = await pending;
    if (!dialog.open || result.reason === 'restarted') return;
    status.textContent = result.ok ? '' : result.error || '這次沒有送出，請再試一次。';
    sync();
    if (!result.ok) return;
    text.value = '';
    const answer = h('div', { class: 'read-log__reply', tabindex: '-1' },
      h('small', null, '阿仍 · AI'), h('p', null, session.messages.at(-1).content));
    log.append(h('div', null, h('small', null, '你'), h('p', null, question)), answer);
    answer.focus({ preventScroll: true });
    answer.scrollIntoView({ block: 'start' });
  }
  sync();
}
