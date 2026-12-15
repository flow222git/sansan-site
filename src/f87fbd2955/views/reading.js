import { h } from '../ui/dom.js';
import { ASK, DISCUSS, SUMMARIZE, noteDraft, readingSession, readingSource } from '../reading/session.js';
import { actionButton, editNote, sheet } from './notes.js';
import { TRIAL_COPY } from '../zen/genzen-trial.js';

export function readingTools(ctx, kind, item, { show = true } = {}) {
  if (!ctx?.notes) return null;
  const source = readingSource(kind, item);
  const write = actionButton('寫筆記', () => editNote(ctx, write, source));
  const ask = actionButton('問阿仍', () => discuss(ctx, ask, source));
  for (const b of [ask, write]) b.setAttribute('aria-haspopup', 'dialog');
  return h('div', { class: 'reading-invite', 'data-reading': source.id },
    show && source.plain && h('p', { class: 'reading-invite__plain' }, source.plain),
    h('div', { class: 'read-row', role: 'group', 'aria-label': source.title + '的討論與筆記' },
      ctx.genzenTrial?.engine && ask, write));
}

function discuss(ctx, trigger, source) {
  const { session, excerpt, limit, dispose } = readingSession(ctx.genzenTrial.engine, source);
  const text = h('textarea', { rows: 2, maxlength: limit, 'aria-label': '想問阿仍的話', placeholder: '哪一句讓你停下來了？' });
  const log = h('div', { class: 'read-log', role: 'log', 'aria-live': 'polite', 'aria-label': '這次討論' });
  const status = h('p', { class: 'small', role: 'status' });
  const help = h('div', { class: 'small', role: 'note' });
  const send = h('button', { type: 'submit', class: 'btn btn--primary' }, '同意並送出');
  const consent = h('div', { class: 'read-consent small muted' },
    h('p', null, '阿仍是 AI，解讀可能有誤。送出時，這篇的節選和本次對話會經 Cloudflare 傳給 Anthropic 的 Claude。Cloudflare 會用網路位址限制次數。請避開個資。'),
    h('details', null, h('summary', null, '查看會送出的篇章文字'), h('p', { class: 'notebook__text' }, excerpt)));
  const note = actionButton('整理成筆記', () => editNote(ctx, note, source, noteDraft(source, session.messages)));
  const pick = (prompt) => {
    if (text.value.trim() && ![ASK, DISCUSS, SUMMARIZE].includes(text.value) && !window.confirm('用建議的問法替換輸入框裡的文字嗎？')) return;
    text.value = prompt;
    text.focus();
  };
  const summary = actionButton('請阿仍總結', () => pick(SUMMARIZE));
  const prompts = h('div', { class: 'read-row read-prompts' },
    actionButton('用白話解釋', () => pick(ASK)), actionButton('換個角度聊', () => pick(DISCUSS)), summary);
  const form = h('form', { class: 'read-compose', onSubmit }, prompts, text, consent,
    h('div', { class: 'read-row' }, send, note));
  const body = h('div', { class: 'read-sheet__body' },
    h('h3', null, source.title), h('p', { class: 'read-context' }, source.plain),
    log, help, status, form,
    h('p', { class: 'small muted' }, '討論只留在這個視窗。整理筆記在本機進行，只有你確認儲存的文字會留下。'));
  const dialog = sheet(trigger, '和阿仍聊聊', body, {
    leave: () => !(text.value.trim() || session.busy) || window.confirm('關閉後，未完成的提問會消失。確定關閉嗎？'),
    dispose,
  });
  function sync() {
    const { busy, full, messages } = session;
    text.readOnly = busy;
    text.hidden = send.hidden = full;
    send.disabled = note.disabled = busy;
    consent.hidden = session.consented;
    send.textContent = session.consented ? '送出' : '同意並送出';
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
