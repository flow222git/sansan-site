// 每則筆記只留讀者確認過的文字和公開內容的定位。從不收整段對話或網頁網址。
import { href } from '../router.js';

const KEY = 'readingNotes';
const kinds = new Set(['story', 'work', 'hero', 'card', 'path', 'master', 'paths', 'koans']);
const valid = (source) => kinds.has(source?.kind) && /^[a-z0-9-]+$/.test(source.id)
  && typeof source.title === 'string' && !!source.title.trim();

export function backToReading(source) {
  if (!valid(source)) return null;
  const { kind, id } = source;
  if (kind === 'work') return href('koans', { work: id });
  if (kind === 'hero') return href('', { hero: id });
  if (kind === 'card' || kind === 'path' || kind === 'story') return href(kind + '/' + id);
  return href(kind);
}

export function createNotes(store, { now = () => new Date().toISOString(), makeId = () => crypto.randomUUID() } = {}) {
  async function list() {
    const items = await store.get(KEY, []);
    if (!Array.isArray(items)) throw new Error('筆記暫時讀不出來。');
    return items;
  }
  async function save(source, text, previous) {
    if (!valid(source) || !text.trim()) throw new Error('請寫下想留下的話。');
    const items = await list();
    const before = items.find(n => n.id === previous?.id);
    if (previous && (!before || previous.updatedAt !== before.updatedAt)) throw new Error('筆記已在別處改過，請先複製文字再重新整理。');
    const { kind, id, title } = source;
    const date = now();
    const note = { id: before?.id ?? makeId(), source: { kind, id, title }, text: text.trim(),
      createdAt: before?.createdAt ?? date, updatedAt: date };
    await store.set(KEY, [note, ...items.filter(n => n.id !== note.id)]);
    return note;
  }
  async function remove(note) {
    const items = await list();
    if (!items.some(n => n.id === note.id && n.updatedAt === note.updatedAt)) throw new Error('筆記已有變動，請重新整理。');
    const rest = items.filter(n => n.id !== note.id);
    if (rest.length) await store.set(KEY, rest);
    else await store.remove(KEY);
  }
  return { list, save, remove };
}
