// 一件公案作品與它的故事（決策 E98）。公案卡頁與「公案六作」那一頁共用。
// 圖是參參原創（程式繪製）；故事是參參據禪籍的轉述（點點 2026-12-07 交付），不是原典引文，畫面上各自標明。
// 圖上的動靜另外疊一層（src/visual/story-motion.js）：一般作品自己停、沒有按鈕；坐一會兒的十六幅一直動（決策 E104）。圖讀不出來時整塊圖拿掉。
import { readingTools } from './reading.js';
import { enlarge } from '../ui/viewer.js';
import { h } from '../ui/dom.js';
import { workClothLayer, workMotionLayer, workPartLayer } from '../visual/story-motion.js';

const FILE = /^assets\/works\/[a-z0-9-]+\.svg$/;

/** 清單裡可以上頁面的作品（檔名不合規矩的不要）。 */
export const usableWorks = (visuals) => (visuals?.works ?? []).filter((w) => FILE.test(w.file ?? ''));

/**
 * 一幅作品的圖框：底圖、要動的那一塊（幡或重畫的部分）、疊層。作品頁與坐一會兒共用（決策 E104）。
 * 有那一塊時底圖用拿掉那一塊的 baseFile（減少動態時那一塊還在，只是不動）；讀不到圖時呼叫 onError。
 */
export function workFrame(work, { onError, lazy } = {}) {
  const cloth = workClothLayer(work.motion);
  const part = workPartLayer(work);
  const layered = cloth || part;
  const src = layered && FILE.test(work.baseFile ?? '') ? work.baseFile : work.file;
  const frame = h('div', { class: `card-page__work-frame${work.motion?.shout ? ' card-page__work-frame--shout' : ''}` }, h('img', { src, alt: work.alt, width: work.size?.[0], height: work.size?.[1], loading: lazy ? 'lazy' : undefined, decoding: 'async', onError }));
  if (src !== work.file) frame.insertAdjacentHTML?.('beforeend', layered);
  frame.insertAdjacentHTML?.('beforeend', workMotionLayer(work.motion));
  return frame;
}

export function workPiece(work, { heading = null, ctx = null } = {}) {
  const figure = h('figure', { class: 'card-page__work' });
  const frame = workFrame(work, { onError: () => figure.remove(), lazy: Boolean(heading) });
  figure.append(enlarge(frame, work.file, work.alt), h('figcaption', { class: 'small muted' }, [work.label ?? '參參原創', work.captionNote].filter(Boolean).join('・')));
  const copy = work.copy;
  const hasStory = Array.isArray(copy?.story) && copy.story.length > 0;
  if (!hasStory && !heading) return figure;
  return h(
    'section',
    { class: 'work-piece', 'aria-label': heading ? undefined : '作品與故事' },
    heading,
    figure,
    heading && readingTools(ctx, 'work', work),
    hasStory && h('details', { class: 'work-piece__more', open: !ctx?.notes && !!heading },
      h('summary', null, '讀故事'),
      h('div', { class: 'work-piece__story' }, copy.story.map((para) => h('p', null, String(para)))),
      h('p', { class: 'work-piece__credit small muted' }, copy.credit ?? '參參轉述')),
    copy?.more && h('details', { class: 'work-piece__more' }, h('summary', null, '再讀一層'), h('p', null, String(copy.more)), copy.sourceNote && h('p', { class: 'small muted' }, `來源狀態：${copy.sourceNote}`)),
  );
}
