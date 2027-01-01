// 畫與故事的單篇閱讀頁。說書稿是參參當代改寫，原文與稿件分開。
import { href } from '../router.js';
import { h, notFound, view } from '../ui/dom.js';
import { enlarge } from '../ui/viewer.js';
import { angleSpread } from './angle.js';
import { mirrorBlocks } from './mirror.js';
import { readingTools } from './reading.js';
import { usableWorks, workFrame, workOriginal } from './work-piece.js';
import { angleFor } from '../reading/angles.js';
import { stories } from '../reading/tales.js';

export { stories };

export async function story(ctx, route) {
  const told = stories.find(s => s.id === route.params.id);
  if (!told) return notFound();
  // 能換角度的頁面可以有自己的短版；聊聊與寫筆記用的也是眼前這一版
  const angle = angleFor(told.id);
  const entry = { ...told, paragraphs: angle?.faces[0].paragraphs ?? told.paragraphs };
  const works = usableWorks(await ctx.visuals());
  const work = works.find(w => w.id === entry.work);
  if (!work) return notFound();
  const title = work.name;
  const item = { ...entry, title, intro: work.copy?.story?.join(' ') };
  const link = delta => {
    const other = stories[(stories.indexOf(told) + delta + stories.length) % stories.length];
    const art = works.find(w => w.id === other.work);
    if (!art) return null;
    return h('a', { href: href('story/' + other.id), rel: delta < 0 ? 'prev' : 'next' },
      h('img', { src: art.file, alt: '', width: 80, height: 50 }),
      h('span', null, delta < 0 ? '← ' : '', art.name, delta > 0 ? ' →' : ''));
  };
  const tools = readingTools(ctx, 'story', item, { show: false });
  return view('story', title,
    angle ? angleSpread({ angle, entry, title, work, tools }) : spread({ entry, title, work, tools }),
    h('nav', { class: 'story-more', 'aria-label': '其他故事' }, link(-1), h('a', { href: href('koans', { work: work.id }) }, '畫與故事'), link(1)));
}

/** 一般的單篇：左邊一幅畫，右邊故事，原文與映照收在下面。 */
function spread({ entry, title, work, tools }) {
  const figure = h('figure', { class: 'story-art' });
  const frame = workFrame(work, { onError: () => figure.replaceChildren(h('p', { class: 'muted' }, work.alt)) });
  figure.append(enlarge(frame, work.file, work.alt));
  return h('article', { class: 'story-spread', 'data-no-phrase': '' },
    figure,
    h('div', { class: 'story-page' },
      h('h1', null, title),
      h('div', { class: 'story-telling' }, entry.paragraphs.map(p => h('p', null, p))),
      tools,
      workOriginal(work),
      mirrorBlocks('work', work.id),
    ));
}
