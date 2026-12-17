// 同步一輪：把本機與雲端的個人資料對齊。不管登入、不管畫面，只做搬運。
// adapter：個人儲存的底層（get / set / remove / keys）；momentAdapter：拾禪（all / put / delete）。
// baseStore：記上一次同步完的樣子（get() / set(obj)）；photo：照片與 base64 的轉換（瀏覽器才有）。
import { baseOf, flatten, mergeFlat, mergeIds, skipKey, unflatten } from './merge.js';

/** 每人最多同步幾則帶照片的片刻；每張照片上傳前壓到多大以內。 */
export const MAX_CLOUD_PHOTOS = 200;
export const MAX_PHOTO_BYTES = 700 * 1024;

export async function syncOnce({ adapter, momentAdapter, cloud, baseStore, photo }) {
  const report = { pushed: 0, pulled: 0, photosUp: 0, photosDown: 0, failed: 0, photoLimit: false, localChanged: false };
  const base = (await baseStore.get()) ?? {};

  // ---- 收藏、足跡、作品、庭 ----
  const records = {};
  for (const key of await adapter.keys()) if (!skipKey(key)) records[key] = await adapter.get(key);
  const local = flatten(records);
  const remote = new Map((await cloud.listItems()).map((r) => [r.id, { key: r.id, value: r.value, time: r.time, ord: 0 }]));
  const { merged, push, drop, localChanged } = mergeFlat(local, remote, base.items ?? {});

  if (localChanged) {
    const next = unflatten(merged);
    for (const [key, record] of Object.entries(next)) {
      if (JSON.stringify(records[key]?.value) !== JSON.stringify(record.value)) {
        await adapter.set(key, { value: record.value, updatedAt: record.updatedAt || records[key]?.updatedAt || '' });
        report.pulled += 1;
      }
    }
    for (const key of Object.keys(records)) {
      if (!(key in next)) {
        await adapter.remove(key);
        report.pulled += 1;
      }
    }
    report.localChanged = true;
  }

  const notDone = [];
  for (const id of push) {
    const entry = merged.get(id);
    try {
      await cloud.putItem(id, entry.value, entry.time);
      report.pushed += 1;
    } catch {
      notDone.push(id);
      report.failed += 1;
    }
  }
  const keepInBase = {};
  for (const id of drop) {
    try {
      await cloud.deleteItem(id);
      report.pushed += 1;
    } catch {
      keepInBase[id] = base.items?.[id];
      report.failed += 1;
    }
  }
  const items = { ...baseOf(merged, notDone), ...keepInBase };
  for (const id of notDone) if (base.items?.[id] !== undefined) items[id] = base.items[id];

  // ---- 拾禪的片刻（含照片）----
  const mine = await momentAdapter.all();
  const theirs = await cloud.listMoments();
  const plan = mergeIds(mine.map((m) => m.id), theirs.map((m) => m.id), base.moments ?? []);
  const synced = new Set(mine.map((m) => m.id).filter((id) => theirs.some((t) => t.id === id)));

  for (const id of plan.removeLocal) {
    await momentAdapter.delete(id);
    report.localChanged = true;
  }
  for (const id of plan.removeRemote) {
    try {
      await cloud.deleteMoment(id);
    } catch {
      synced.add(id); // 留在 base，下次再刪
      report.failed += 1;
    }
  }
  let room = MAX_CLOUD_PHOTOS - theirs.length + plan.removeRemote.length;
  for (const id of plan.upload) {
    const { photo: blob, ...meta } = mine.find((m) => m.id === id);
    if (room <= 0) {
      report.photoLimit = true;
      continue;
    }
    try {
      const packed = blob ? await photo.encode(blob, MAX_PHOTO_BYTES) : null;
      await cloud.putMoment(id, meta, packed?.data ?? null, packed?.type);
      synced.add(id);
      room -= 1;
      report.photosUp += 1;
    } catch {
      report.failed += 1;
    }
  }
  for (const id of plan.download) {
    try {
      const got = await cloud.getMoment(id);
      if (!got) continue;
      await momentAdapter.put({ ...got.meta, id, photo: got.photo ? await photo.decode(got.photo, got.type) : null });
      synced.add(id);
      report.photosDown += 1;
      report.localChanged = true;
    } catch {
      report.failed += 1;
    }
  }

  await baseStore.set({ items, moments: [...synced] });
  return report;
}
