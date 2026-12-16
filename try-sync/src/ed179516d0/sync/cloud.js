// 雲端那一頭：直接呼叫 Firestore 的 REST API，不載入資料庫的 SDK。
// 每位使用者的資料都在 sansan_users/{uid}/ 底下；資料庫規則限定只有本人能讀寫。
//   items/{項目 id}   v：內容（JSON 字串）、t：時間
//   moments/{片刻 id} m：文字等欄位（JSON 字串）、p：照片（位元組）、pt：照片格式

const enc = encodeURIComponent;

export function createCloud({ projectId, uid, getToken, fetch = globalThis.fetch }) {
  const root = `https://firestore.googleapis.com/v1/projects/${enc(projectId)}/databases/(default)/documents/sansan_users/${enc(uid)}`;

  async function call(method, url, body) {
    const res = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${await getToken()}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 404 && method !== 'PATCH') return null;
    if (!res.ok) {
      const err = new Error(`雲端回應 ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return res.status === 204 ? null : res.json();
  }

  const idOf = (doc) => doc.name.slice(doc.name.lastIndexOf('/') + 1);
  const parse = (s) => {
    try {
      return JSON.parse(s);
    } catch {
      return undefined;
    }
  };

  /** 列出一個集合的全部文件；mask：只取哪些欄位（不取照片時用）。 */
  async function listAll(collection, mask = []) {
    const docs = [];
    let pageToken = '';
    do {
      const q = new URLSearchParams({ pageSize: '300' });
      for (const m of mask) q.append('mask.fieldPaths', m);
      if (pageToken) q.set('pageToken', pageToken);
      const page = (await call('GET', `${root}/${collection}?${q}`)) ?? {};
      docs.push(...(page.documents ?? []));
      pageToken = page.nextPageToken ?? '';
    } while (pageToken);
    return docs;
  }

  return {
    /** → [{ id, value, time }]；內容壞掉的跳過。 */
    async listItems() {
      const out = [];
      for (const doc of await listAll('items')) {
        const value = parse(doc.fields?.v?.stringValue ?? '');
        if (value !== undefined) out.push({ id: idOf(doc), value, time: doc.fields?.t?.stringValue ?? '' });
      }
      return out;
    },
    putItem: (id, value, time) =>
      call('PATCH', `${root}/items/${enc(id)}`, { fields: { v: { stringValue: JSON.stringify(value) }, t: { stringValue: time ?? '' } } }),
    deleteItem: (id) => call('DELETE', `${root}/items/${enc(id)}`),

    /** → [{ id, meta }]，不含照片。 */
    async listMoments() {
      const out = [];
      for (const doc of await listAll('moments', ['m'])) {
        const meta = parse(doc.fields?.m?.stringValue ?? '');
        if (meta && typeof meta === 'object') out.push({ id: idOf(doc), meta });
      }
      return out;
    },
    /** → { meta, photo: base64 或 null, type } 或 null（已不存在）。 */
    async getMoment(id) {
      const doc = await call('GET', `${root}/moments/${enc(id)}`);
      const meta = doc && parse(doc.fields?.m?.stringValue ?? '');
      if (!meta || typeof meta !== 'object') return null;
      return { meta, photo: doc.fields?.p?.bytesValue ?? null, type: doc.fields?.pt?.stringValue ?? 'image/jpeg' };
    },
    putMoment: (id, meta, photo, type) =>
      call('PATCH', `${root}/moments/${enc(id)}`, {
        fields: { m: { stringValue: JSON.stringify(meta) }, ...(photo ? { p: { bytesValue: photo }, pt: { stringValue: type || 'image/jpeg' } } : {}) },
      }),
    deleteMoment: (id) => call('DELETE', `${root}/moments/${enc(id)}`),

    /** 刪掉雲端上這位使用者的全部資料。回傳刪了幾筆。 */
    async deleteAll() {
      let n = 0;
      for (const collection of ['items', 'moments']) {
        for (const doc of await listAll(collection, collection === 'moments' ? ['m'] : ['t'])) {
          await call('DELETE', `${root}/${collection}/${enc(idOf(doc))}`);
          n += 1;
        }
      }
      return n;
    },
  };
}
