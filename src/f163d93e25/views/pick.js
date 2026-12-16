// 拾禪：把路上看到的、想到的拾起來。一張照片、幾個字，或兩者。
// 私人資料：預設只存在這台裝置的瀏覽器裡；登入後由 src/sync 同步到使用者自己的帳號（決策 E115）。
// 這一頁本身不連網路、不把內容交給禪師對談。
import { href } from '../router.js';
import { h, view } from '../ui/dom.js';
import { MAX_EDGE, MAX_FILE_BYTES, MAX_TEXT, fitWithin } from '../personal/moments.js';

// 顯示照片用的暫時網址；換頁重畫時釋放上一批。
let liveUrls = [];
function photoUrl(blob) {
  const url = URL.createObjectURL(blob);
  liveUrls.push(url);
  return url;
}

const today = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/** 把選進來的照片縮小、重新存成 JPEG。重新存檔後，原檔附帶的拍攝地點等資訊不會留下。 */
async function shrink(file) {
  const bitmap = await createImageBitmap(file);
  const size = fitWithin(bitmap.width, bitmap.height, MAX_EDGE);
  if (!size) throw new Error('bad size');
  const canvas = h('canvas', { width: size.width, height: size.height });
  canvas.getContext('2d').drawImage(bitmap, 0, 0, size.width, size.height);
  bitmap.close?.();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  if (!blob) throw new Error('encode failed');
  return blob;
}

export async function pick(ctx, route) {
  for (const url of liveUrls) URL.revokeObjectURL(url);
  liveUrls = [];

  const moments = await ctx.moments.list();
  const [at] = route.query.at ? await ctx.repo.entries([route.query.at]) : [];
  const linked = new Map((await ctx.repo.entries(moments.map((m) => m.nodeId).filter(Boolean))).map((e) => [e.id, e]));

  // ---- 拾起一則
  let photo = null;
  let selection = 0;
  const status = h('p', { class: 'small pick__status', role: 'status' });
  const preview = h('img', { class: 'pick__preview', alt: '準備拾起的照片', hidden: true });
  const file = h('input', { id: 'pick-photo', type: 'file', accept: 'image/*' });
  const removePhoto = h('button', { class: 'btn', type: 'button', hidden: true }, '不放照片');
  const text = h('textarea', { id: 'pick-text', rows: 4, maxlength: MAX_TEXT });
  const date = h('input', { id: 'pick-date', type: 'date', value: today(), max: today() });
  const submit = h('button', { class: 'btn btn--primary', type: 'submit' }, '拾起來');

  function setPhoto(blob) {
    if (preview.src) {
      URL.revokeObjectURL(preview.src);
      liveUrls = liveUrls.filter((url) => url !== preview.src);
    }
    photo = blob;
    preview.hidden = !blob;
    removePhoto.hidden = !blob;
    if (blob) preview.src = photoUrl(blob);
    else {
      preview.removeAttribute('src');
      file.value = '';
    }
  }
  file.addEventListener('change', async () => {
    // 手機大圖可能後選先完成，只有最後一次選取可以更新預覽和儲存狀態。
    const token = ++selection;
    const chosen = file.files?.[0];
    submit.disabled = false;
    status.textContent = '';
    if (!chosen) return setPhoto(null);
    if (!chosen.type.startsWith('image/')) {
      setPhoto(null);
      status.textContent = '這不是圖片檔。';
      return;
    }
    if (chosen.size > MAX_FILE_BYTES) {
      setPhoto(null);
      status.textContent = '這張照片太大了，請換一張小一點的。';
      return;
    }
    submit.disabled = true;
    preview.hidden = true;
    removePhoto.hidden = false;
    status.textContent = '正在處理照片…';
    try {
      const blob = await shrink(chosen);
      if (token !== selection || !file.isConnected) return;
      setPhoto(blob);
      status.textContent = '';
    } catch {
      if (token !== selection) return;
      setPhoto(null);
      status.textContent = '這張照片讀不出來，請換一張。';
    } finally {
      if (token === selection) submit.disabled = false;
    }
  });
  removePhoto.addEventListener('click', () => {
    selection += 1;
    setPhoto(null);
    status.textContent = '';
    submit.disabled = false;
  });

  const form = h(
    'form',
    { class: 'pick__form', 'aria-label': '拾起一則' },
    h('div', { class: 'field' }, h('label', { for: 'pick-photo' }, '照片（可不放）'), file, preview, removePhoto),
    h('div', { class: 'field' }, h('label', { for: 'pick-text' }, '幾個字（可不寫）'), text),
    h('div', { class: 'field' }, h('label', { for: 'pick-date' }, '哪一天'), date),
    at && h('p', { class: 'small muted' }, '拾於：', h('a', { href: href(`card/${at.id}`) }, at.title)),
    h('div', { class: 'btn-row' }, submit),
    status,
  );
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submit.disabled) return;
    submit.disabled = file.disabled = removePhoto.disabled = true;
    try {
      await ctx.moments.add({ text: text.value, photo, pickedOn: date.value, nodeId: at?.id ?? null });
      ctx.rerender();
    } catch (error) {
      // 沒有內容，或瀏覽器的儲存空間不夠。
      status.textContent = /至少/.test(error?.message ?? '') ? error.message : '存不進去：這個瀏覽器的儲存空間可能不夠，或不允許儲存。';
      submit.disabled = file.disabled = removePhoto.disabled = false;
    }
  });

  // ---- 拾得的
  const items = moments.map((m) => {
    const node = m.nodeId ? linked.get(m.nodeId) : null;
    const firstLine = m.text.split('\n')[0].slice(0, 40);
    return h(
      'li',
      { class: 'pick__item' },
      m.photo && h('img', { class: 'pick__photo', src: photoUrl(m.photo), alt: firstLine ? `自己拍的照片：${firstLine}` : '自己拍的照片', loading: 'lazy' }),
      m.text && h('p', { class: 'pick__text' }, m.text),
      h(
        'p',
        { class: 'small muted pick__meta' },
        m.pickedOn && h('time', { datetime: m.pickedOn }, m.pickedOn),
        node && h('a', { href: href(`card/${node.id}`) }, `拾於・${node.title}`),
        h(
          'button',
          {
            class: 'btn',
            type: 'button',
            'aria-label': `刪除這一則${firstLine ? `：${firstLine}` : ''}`,
            onClick: async () => {
              if (!window.confirm('要刪除這一則嗎？這個動作無法復原。')) return;
              await ctx.moments.remove(m.id);
              ctx.rerender();
            },
          },
          '刪除',
        ),
      ),
    );
  });

  return view(
    'pick',
    '拾起此刻',
    h('p', { class: 'eyebrow' }, '山房'),
    h('h1', { class: 'page-title' }, '拾起此刻'),
    h('p', { class: 'lede' }, '路上看到的、想到的，留一張照片或幾個字。'),
    h('p', { class: 'pick__private' }, h('span', { class: 'badge' }, ctx.sync?.signedIn ? '私人・已同步到你的帳號' : '私人・只在這台裝置'), h('span', { class: 'small muted' }, ctx.sync?.signedIn ? '只有登入你帳號的裝置看得到，不會交給禪師對談。' : '沒有上傳，也不會交給禪師對談。')),
    !ctx.moments.persistent && h('p', { class: 'notice' }, '這個瀏覽器目前不允許儲存，拾起的片刻在關閉頁面後不會留下。'),
    form,
    h('h2', { class: 'section-title' }, `拾起的${moments.length ? `（${moments.length}）` : ''}`),
    items.length ? h('ul', { class: 'pick__list' }, items) : h('p', { class: 'muted' }, '還沒有拾起什麼。'),
    h(
      'p',
      { class: 'small muted prose pick__note' },
      `照片存下來之前會縮小到長邊 ${MAX_EDGE} 像素並重新存檔，原檔附帶的拍攝地點等資訊不會留下。換一台裝置或清除瀏覽器資料就看不到；要帶走或全部刪除，到`,
      h('a', { href: href('hut') }, '山房'),
      '。',
    ),
  );
}
