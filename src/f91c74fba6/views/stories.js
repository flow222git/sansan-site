// 畫與故事的單篇閱讀頁。說書稿是參參當代改寫，原文與稿件分開。
import { href } from '../router.js';
import { h, notFound, view } from '../ui/dom.js';
import { enlarge } from '../ui/viewer.js';
import { readingTools } from './reading.js';
import { usableWorks, workFrame, workOriginal } from './work-piece.js';
import { stories } from '../reading/tales.js';

export { stories };

export async function story(ctx, route) {
  const entry = stories.find(s => s.id === route.params.id);
  if (!entry) return notFound();
  const works = usableWorks(await ctx.visuals());
  const work = works.find(w => w.id === entry.work);
  if (!work) return notFound();
  const title = work.name;
  const item = { ...entry, title, intro: work.copy?.story?.join(' ') };
  const figure = h('figure', { class: 'story-art' });
  const frame = workFrame(work, { onError: () => figure.replaceChildren(h('p', { class: 'muted' }, work.alt)) });
  figure.append(enlarge(frame, work.file, work.alt),
    h('figcaption', null, '參參繪圖・故事為當代改寫'));
  const link = delta => {
    const other = stories[(stories.indexOf(entry) + delta + stories.length) % stories.length];
    const art = works.find(w => w.id === other.work);
    if (!art) return null;
    return h('a', { href: href('story/' + other.id), rel: delta < 0 ? 'prev' : 'next' },
      h('img', { src: art.file, alt: '', width: 80, height: 50 }),
      h('span', null, delta < 0 ? '← ' : '', art.name, delta > 0 ? ' →' : ''));
  };
  return view('story', title + '・阿仍說故事',
    h('article', { class: 'story-spread', 'data-no-phrase': '' },
      figure,
      h('div', { class: 'story-page' },
        h('header', null, h('p', { class: 'story-byline' }, '阿仍說故事'), h('h1', null, title)),
        h('div', { class: 'story-telling' }, entry.paragraphs.map(p => h('p', null, p))),
        readingTools(ctx, 'story', item, { show: false }),
        workOriginal(work),
      )),
    h('nav', { class: 'story-more', 'aria-label': '阿仍的其他故事' }, link(-1), h('a', { href: href('koans', { work: work.id }) }, '畫與故事'), link(1)));
}
