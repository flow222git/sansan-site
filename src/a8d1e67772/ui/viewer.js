import { h } from './dom.js';

// 靜態細看。公案用完整原圖，不把分層動畫中的局部底稿放大。館方影像保持原比例。
function show(trigger, src, alt) {
  const status = h('p', { class: 'viewer__status muted', role: 'status' });
  const canvas = h('div', { class: 'viewer__canvas', tabindex: '0' }, status);
  const zoom = h('button', { class: 'btn', type: 'button', disabled: true, onClick: () => {
    const large = canvas.toggleAttribute('data-zoom');
    zoom.textContent = large ? '看全圖' : '放大';
    canvas.scrollLeft = (canvas.scrollWidth - canvas.clientWidth) / 2;
    canvas.scrollTop = (canvas.scrollHeight - canvas.clientHeight) / 2;
  } }, '放大');
  const retry = h('button', { class: 'btn', type: 'button', hidden: true, onClick: load }, '再試一次');
  const close = h('button', { class: 'btn', type: 'button', autofocus: true, onClick: () => dialog.close() }, '關閉');
  const dialog = h('dialog', { class: 'viewer', 'aria-label': '細看作品',
    onClose: () => {
      dialog.remove();
      trigger.focus({ preventScroll: true });
    },
  }, canvas, h('div', { class: 'btn-row' }, zoom, retry, close));

  // 一次只讀一張，成功後才放進畫面。慢速或離線時也能隨時關閉。
  function load() {
    if (!retry.hidden) close.focus({ preventScroll: true });
    retry.hidden = true;
    zoom.hidden = false;
    status.textContent = '正在載入大圖…';
    const img = h('img', { alt, fetchpriority: 'high',
      onLoad: () => {
        if (!dialog.open) return;
        img.style.setProperty('--aspect', img.naturalWidth / img.naturalHeight);
        canvas.replaceChildren(img);
        zoom.disabled = false;
      },
      onError: () => {
        if (!dialog.open) return;
        status.textContent = '大圖暫時讀不出來。';
        zoom.hidden = true;
        retry.hidden = false;
      },
    });
    img.src = src;
  }

  trigger.closest('.view').append(dialog);
  dialog.showModal();
  load();
}

// src、alt 可以是函式：會換圖的作品，點下去才知道現在是哪一張。
const read = (v) => typeof v === 'function' ? v() : v;
export function enlarge(frame, src, alt) {
  const trigger = h('button', { type: 'button', class: 'enlarge', 'aria-label': `放大觀看：${read(alt)}`,
    'aria-haspopup': 'dialog', onClick: () => show(trigger, read(src), read(alt)),
  }, frame);
  return trigger;
}
