import { h } from '../ui/dom.js';
import { href } from '../router.js';
import { backToReading } from '../personal/notes.js';

export const actionButton = (text, click, main = false) => h('button',
  { type: 'button', class: main ? 'btn btn--primary' : 'btn btn--plain', onClick: click }, text);

export function sheet(trigger, title, content, { leave = () => true, dispose } = {}) {
  function close() { if (leave()) dialog.close(); }
  const done = actionButton('關閉', close);
  const dialog = h('dialog', { class: 'read-sheet', 'aria-label': title, 'data-no-phrase': '',
    onCancel(e) { e.preventDefault(); close(); },
    onClose() { dispose?.(); dialog.remove(); if (trigger.isConnected) trigger.focus({ preventScroll: true }); },
  }, h('div', { class: 'read-sheet__bar' }, h('h2', null, title), done), content);
  trigger.closest('.view').append(dialog);
  dialog.showModal();
  return dialog;
}

export function editNote(ctx, trigger, source, draft = '', previous = null, onSave) {
  const input = h('textarea', { rows: 8, placeholder: '我原先以為……讀到這裡，我想到……', 'aria-label': '筆記內容' });
  input.value = draft;
  const insert = !draft && !previous && source.plain && actionButton(source.narrated ? '帶入故事' : '帶入白話導讀', () => {
    input.value = source.plain + '\n\n' + input.value;
    insert.remove();
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  });
  if (insert) insert.classList.add('read-insert');
  const status = h('p', { class: 'small', role: 'status' });
  const save = actionButton(previous ? '儲存修改' : '存到我的筆記', async () => {
    if (!input.value.trim()) { status.textContent = '先寫下想留下的話。'; input.focus(); return; }
    save.disabled = true;
    try {
      await ctx.notes.save(source, input.value, previous);
    } catch (e) {
      status.textContent = e.message?.startsWith('筆記') ? e.message : '沒能存下。請先複製文字，檢查瀏覽器的儲存空間。';
      save.disabled = false;
      return;
    }
    saved = true;
    body.replaceChildren(h('p', { role: 'status' }, ctx.store.persistent ? '已存到山房的「我的筆記」。' : '暫存在這個分頁，重新整理或關閉後會消失。'),
      h('div', { class: 'read-row' }, actionButton('回到剛才', () => dialog.close(), true),
        !previous && h('a', { href: href('hut', { at: 'notes' }) }, '看我的筆記')));
    body.querySelector('button').focus();
    onSave?.();
  }, true);
  let saved = false;
  const body = h('div', { class: 'read-sheet__body' },
    h('h3', null, source.title),
    h('p', { class: 'small muted' }, draft && !previous ? '這是可修改的草稿，請留下你認同的部分。' : '留一句給以後的自己。'),
    insert || null, input,
    h('p', { class: 'small muted' }, ctx.store.persistent
      ? (ctx.sync?.signedIn ? '存在這個瀏覽器，並同步到你登入的帳號；不會傳給阿仍。共用此裝置的人可能看見，山房匯出也會包含筆記。' : '只存在這個瀏覽器，不會傳給阿仍。共用此裝置的人可能看見，山房匯出也會包含筆記。')
      : '這個瀏覽器無法長期儲存。重新整理前，請先複製或到山房匯出。'),
    status, h('div', { class: 'read-row' }, save, actionButton('取消', () => askClose())));
  function leave() {
    if (saved) return true;
    if (save.disabled) return false;
    return input.value === draft || window.confirm('這次修改還沒存。要放棄修改嗎？');
  }
  const dialog = sheet(trigger, previous ? '修改筆記' : '寫筆記', body, { leave });
  function askClose() { if (leave()) dialog.close(); }
  if (!draft) input.focus();
}

export async function notebook(ctx, atNotes) {
  if (!ctx.notes) return null;
  const heading = h('h2', { class: 'section-title', tabindex: '-1', 'data-return-focus': atNotes ? '' : null }, '我的筆記');
  const list = h('ul', { class: 'notebook', role: 'list', 'data-no-phrase': '' });
  const filter = h('input', { type: 'search', 'aria-label': '搜尋我的筆記', placeholder: '找篇名或筆記裡的字', onInput: draw });
  const status = h('p', { role: 'status', class: 'small muted' });
  let notes = [];
  function draw() {
    const q = (filter.value || '').trim().toLowerCase();
    const items = notes.filter(n => (n.source.title + ' ' + n.text).toLowerCase().includes(q));
    filter.hidden = !notes.length;
    status.textContent = !notes.length ? '讀到想留下的話，按「寫筆記」。和阿仍聊過，也可以整理成一則筆記。' : !items.length ? '找不到符合的筆記。' : '';
    list.replaceChildren(...items.map(n => {
      const link = backToReading(n.source);
      const edit = actionButton('修改', () => editNote(ctx, edit, n.source, n.text, n, refresh));
      const remove = actionButton('刪除', async () => {
        if (!window.confirm('刪除這則「' + n.source.title + '」筆記？刪除後無法復原。')) return;
        try { await ctx.notes.remove(n); await refresh(); heading.focus(); }
        catch { status.textContent = '未能刪除，請重新整理後再試。'; }
      });
      return h('li', null, h('div', { class: 'notebook__title' },
        h('h3', null, link ? h('a', { href: link }, n.source.title) : n.source.title),
        h('time', { class: 'small muted', datetime: n.updatedAt }, new Date(n.updatedAt).toLocaleDateString('zh-TW'))),
        h('p', { class: 'notebook__text' }, n.text), h('div', { class: 'read-row' }, edit, remove));
    }));
  }
  async function refresh() {
    try { notes = await ctx.notes.list(); draw(); }
    catch { status.textContent = '筆記暫時讀不出來。'; }
  }
  await refresh();
  return h('section', { class: 'notebook-wrap' }, heading, filter, status, list);
}
