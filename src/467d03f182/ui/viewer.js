import { h } from './dom.js';

// 靜態細看。公案用完整原圖，不把分層動畫中的局部底稿放大。館方影像保持原比例。
function show(trigger, src, alt) {
  const img = h('img', { src, alt, onLoad: () => {
    img.style.setProperty('--aspect', img.naturalWidth / img.naturalHeight);
    zoom.disabled = false;
  } });
  const canvas = h('div', { class: 'viewer__canvas', tabindex: '0' }, img);
  const zoom = h('button', { class: 'btn', type: 'button', disabled: true, onClick: () => {
    const large = canvas.toggleAttribute('data-zoom');
    zoom.textContent = large ? '看全圖' : '放大';
    canvas.scrollLeft = (canvas.scrollWidth - canvas.clientWidth) / 2;
    canvas.scrollTop = (canvas.scrollHeight - canvas.clientHeight) / 2;
  } }, '放大');
  const close = h('button', { class: 'btn', type: 'button', autofocus: true, onClick: () => dialog.close() }, '關閉');
  const dialog = h('dialog', { class: 'viewer', 'aria-label': '細看作品',
    onClose: () => {
      dialog.remove();
      trigger.focus({ preventScroll: true });
    },
  }, canvas, h('div', { class: 'btn-row' }, zoom, close));
  trigger.closest('.view').append(dialog);
  dialog.showModal();
}

export function enlarge(frame, src, alt) {
  const trigger = h('button', { type: 'button', class: 'enlarge', 'aria-label': `放大觀看：${alt}`,
    'aria-haspopup': 'dialog', onClick: () => show(trigger, src, alt),
  }, frame);
  return trigger;
}
