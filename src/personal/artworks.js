// 化境集：使用者自己決定收下來的作品（詩、畫、庭）。
// 私人資料：和收藏放在同一個個人儲存裡（只在這台裝置），會跟著山房的「匯出一份」與「全部刪除」。
// 只存作品本身與使用者選的意象；不存對談內容。
import { sanitizeBrief, isSeed, MODES } from '../art/brief.js';
import { sanitizeWork } from '../art/engine.js';

const KEY = 'artworks';
export const MAX_ARTWORKS = 60;
export const MAX_TITLE = 30;
export const MAX_ROLE = 30;
export const SOURCE = '參參現代創作';

const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v ?? '');
const text = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
let counter = 0;
const defaultId = () => `a-${Date.now().toString(36)}-${(counter += 1).toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** 把一筆存檔整理成合法的紀錄；作品本身不合法就整筆丟掉。 */
export function sanitizeArtwork(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !/^[a-z0-9-]{1,60}$/.test(raw.id)) return null;
  if (!Object.hasOwn(MODES, raw.mode ?? '')) return null;
  const work = sanitizeWork(raw.mode, raw.work);
  if (!work) return null;
  const brief = sanitizeBrief(raw.brief);
  return {
    id: raw.id,
    mode: raw.mode,
    title: text(raw.title, MAX_TITLE),
    madeOn: isDate(raw.madeOn) ? raw.madeOn : null,
    role: text(raw.role, MAX_ROLE),
    note: brief.note,
    brief,
    seed: isSeed(raw.seed) ? raw.seed : null,
    work,
    source: SOURCE,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt.slice(0, 40) : '',
  };
}

export function createArtworks(store, { now = () => new Date().toISOString(), makeId = defaultId } = {}) {
  /** 新的在前。壞掉的紀錄不顯示。 */
  async function list() {
    const raw = await store.get(KEY, []);
    return (Array.isArray(raw) ? raw : []).map(sanitizeArtwork).filter(Boolean);
  }
  return {
    list,
    async count() {
      return (await list()).length;
    },
    /** 收下一件。title、madeOn、role 都可以不給。 */
    async add({ mode, work, brief, seed = null, title = '', madeOn = null, role = '' } = {}) {
      const record = sanitizeArtwork({ id: makeId(), mode, work, brief, seed, title, madeOn, role, createdAt: now() });
      if (!record) throw new Error('這件作品沒辦法收下來。');
      const all = await list();
      if (all.length >= MAX_ARTWORKS) throw new Error(`化境集最多收 ${MAX_ARTWORKS} 件，請先放下幾件。`);
      await store.set(KEY, [record, ...all]);
      return record;
    },
    async remove(id) {
      const all = await list();
      await store.set(KEY, all.filter((a) => a.id !== id));
    },
    async clearAll() {
      await store.remove(KEY);
    },
  };
}
