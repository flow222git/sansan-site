// 同一份造庭草稿在「息」與化境集之間使用。舊版資料只讀，不回寫。
import { CANVAS } from './compose.js';
import { sanitize } from './own.js';

export const DRAFT = 'myGardenSand';
export const ALBUM = 'myGardenAlbum';

export function fromClassic(raw) {
  const g = sanitize(raw);
  const items = [];
  function add(type, o, scale) {
    const i = items.length + 1;
    items.push({ type, u: o.x / CANVAS.w, v: o.y / CANVAS.h,
      s: Math.min(1.92, Math.max(.36, scale)), a: o.angle, i, seed: i * 133 + 23 });
  }
  for (const o of g.stones) {
    const size = o.size / 140;
    if (o.moss) add('mound', o, size);
    add(({ lantern: 'lamp', basin: 'bowl' })[o.shape] ?? o.shape, o, size);
  }
  return {
    items, strokes: [], mode: 'garden',
    sand: { plain: 'plain', waves: 'wave', rings: 'flow', lines: 'lines' }[g.sand],
    space: { loose: 1.46, mid: 1, dense: .72 }[g.density],
    direction: { across: 0, slant: 32, down: 90 }[g.direction],
    place: { bamboo: 'grove', hills: 'hills', open: 'sea' }[g.setting],
    weather: ['snow', 'rain'].includes(g.scene) ? g.scene : 'calm',
    light: g.scene === 'morning' ? 0 : 1,
    season: g.scene === 'snow' ? 3 : 1,
  };
}

export async function readGarden(store) {
  const [classic, draft, album] = await Promise.all([
    store.get('myGarden'), store.get(DRAFT), store.get(ALBUM, []),
  ]);
  return {
    draft: draft ?? (classic?.stones?.length ? fromClassic(classic) : null),
    album: Array.isArray(album) ? album : [],
    hasClassic: !!classic,
    persistent: store.persistent,
    saveDraft: (garden) => store.set(DRAFT, garden),
    saveAlbum: (books) => store.set(ALBUM, books),
  };
}
