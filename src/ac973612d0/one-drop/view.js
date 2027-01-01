import { h, view } from '../ui/dom.js';
import { mirrorBlocks } from '../views/mirror.js';
import { paint } from './scene.js';

// 只讀這個版本隨附的作品與樣式。展讀不插入使用者內容。
async function load(file) {
  const response = await fetch(new URL(file, import.meta.url));
  if (!response.ok) throw new Error('作品暫時無法載入');
  return response.text();
}

// 隔開作品的紙色、版面與 SVG 定義。離開單篇時一併釋放繪圖和全域監聽。
class OneDrop extends HTMLElement {
  connectedCallback() {
    const root = this.shadowRoot;
    const panel = root.querySelector('dialog');
    const read = root.querySelector('#read');
    read.onclick = () => {
      panel.showModal();
      this.toggleAttribute('reading', true);
      root.querySelector('.scroll').scrollTop = 0;
    };
    for (const button of root.querySelectorAll('.return')) button.onclick = () => panel.close();
    panel.onclick = (event) => {
      if (event.target === panel) panel.close();
    };
    panel.onclose = () => {
      this.removeAttribute('reading');
      if (this.isConnected) read.focus({ preventScroll: true });
    };
    const image = root.querySelector('.ceramic');
    const start = () => {
      if (!this.isConnected) return;
      this.stopPainting = paint(root);
      this.setAttribute('ready', '');
    };
    // 圖檔未載入時仍可看清單的靜畫與完整展讀。
    const fallback = () => {
      const picture = root.querySelector('.painting');
      picture.replaceChildren(h('img', { class: 'still', src: 'assets/one-drop/cover.webp', alt: '' }));
      picture.setAttribute('aria-label', '清水懸在青釉碗上方，水面映著竹葉。');
      this.setAttribute('ready', '');
    };
    if (image.complete) {
      if (image.naturalWidth) start();
      else fallback();
    } else {
      image.onload = start;
      image.onerror = fallback;
    }
  }

  disconnectedCallback() {
    this.stopPainting?.();
    this.shadowRoot.querySelector('dialog[open]')?.close();
  }
}

customElements.define('one-drop-work', OneDrop);

export async function oneDrop() {
  const [html, css] = await Promise.all([load('./work.html'), load('./work.css')]);
  const work = h('one-drop-work');
  const root = work.attachShadow({ mode: 'open' });
  root.append(h('style', null, css), document.createRange().createContextualFragment(html));
  root.querySelector('article details').after(...mirrorBlocks('page', 'one-drop', ''));
  return view('one-drop', '一滴，與留白', work);
}
