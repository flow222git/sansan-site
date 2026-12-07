// 一件公案作品與它的故事（決策 E98）。公案卡頁與「公案六作」那一頁共用。
// 圖是參參原創（程式繪製）；故事是參參據禪籍的轉述（點點 2026-12-07 交付），不是原典引文，畫面上各自標明。
// 圖上的一點動靜另外疊一層，自己停、沒有按鈕（src/visual/story-motion.js）；圖讀不出來時整塊圖拿掉。
import { h } from '../ui/dom.js';
import { workClothLayer, workMotionLayer } from '../visual/story-motion.js';

const FILE = /^assets\/works\/[a-z0-9-]+\.svg$/;

/** 清單裡可以上頁面的作品（檔名不合規矩的不要）。 */
export const usableWorks = (visuals) => (visuals?.works ?? []).filter((w) => FILE.test(w.file ?? ''));

export function workPiece(work, { heading = null } = {}) {
  const figure = h('figure', { class: 'card-page__work' });
  // 幡整片飄的那一件：底圖用不畫幡的那一張，幡另外疊（減少動態時幡還在，只是不動）
  const cloth = workClothLayer(work.motion);
  const src = cloth && FILE.test(work.baseFile ?? '') ? work.baseFile : work.file;
  const frame = h('div', { class: `card-page__work-frame${work.motion?.shout ? ' card-page__work-frame--shout' : ''}` }, h('img', { src, alt: work.alt, width: work.size?.[0], height: work.size?.[1], loading: heading ? 'lazy' : undefined, decoding: 'async', onError: () => figure.remove() }));
  if (src !== work.file) frame.insertAdjacentHTML?.('beforeend', cloth);
  frame.insertAdjacentHTML?.('beforeend', workMotionLayer(work.motion));
  figure.append(frame, h('figcaption', { class: 'small muted' }, [work.label ?? '參參原創', work.captionNote].filter(Boolean).join('・')));
  const copy = work.copy;
  const hasStory = Array.isArray(copy?.story) && copy.story.length > 0;
  if (!hasStory && !heading) return figure;
  return h(
    'section',
    { class: 'work-piece', 'aria-label': heading ? undefined : '作品與故事' },
    heading,
    figure,
    hasStory && h('div', { class: 'work-piece__story' }, copy.story.map((para) => h('p', null, String(para)))),
    hasStory && h('p', { class: 'work-piece__credit small muted' }, copy.credit ?? '參參轉述'),
    copy?.more && h('details', { class: 'work-piece__more' }, h('summary', null, '再讀一層'), h('p', null, String(copy.more)), copy.sourceNote && h('p', { class: 'small muted' }, `來源狀態：${copy.sourceNote}`)),
  );
}
