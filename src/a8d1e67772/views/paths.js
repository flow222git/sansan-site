// 策展：禪徑與策展合一（Issue #15，參參 2.1）。
// 帶 exhibit 欄位的禪徑是「一展」：圖文優先，不顯示站數、進度或順序，每一件都可以直接進去、回來、離開。
// 其餘舊禪徑保留原本的路由與呈現，列在下方。
import { mirrorBlocks } from './mirror.js';
import { readingTools } from './reading.js';
import { guide } from '../reading/guide.js';
import { EXHIBITS_DATA, inOrder } from '../home/featured.js';
import { enlarge } from '../ui/viewer.js';
import { href } from '../router.js';
import { h, notFound, statusBadge, typeLabel, view } from '../ui/dom.js';
import { countZh, tagCounts } from './koan-works.js';
import { usableWorks } from './work-piece.js';
import { visualForNode } from '../visual/for-node.js';
import { moonWaterLayer } from '../visual/moon-water.js';
import { storyMotionLayer } from '../visual/story-motion.js';

/** 每一展可以進去坐坐的既有體驗，對應到網址。 */
const EXPERIENCE_ROUTES = { garden: 'garden', master: 'master', wander: 'wander', temples: 'temples', rest: 'rest' };

/**
 * 一幅圖、一個故事（點點 2026-12-07，Issue #15「一盞茶」樣本）：展頁的首屏。
 * 故事是當代寫的，標明出處，不假託古人。圖上不疊字；動的只有另外疊上去的茶煙與葉片（src/visual/story-motion.js）。
 * 主圖還沒交付時留一個空的位置，不拿別的圖代替。
 */
function storyBlock(story, image) {
  const frame = image
    ? h('div', { class: 'tale__frame' }, h('img', { src: image.file, alt: story.alt ?? image.alt ?? '', decoding: 'async' }))
    : h('div', { class: 'tale__frame tale__frame--empty' }, h('span', null, '主圖待交付'));
  if (image) frame.insertAdjacentHTML?.('beforeend', storyMotionLayer(story.motion));
  return h(
    'section',
    { class: 'tale', 'aria-labelledby': 'story-title' },
    h('figure', { class: 'tale__figure' }, frame),
    h('h2', { class: 'tale__title', id: 'story-title' }, story.title),
    h('div', { class: 'tale__body' }, story.body.map((para) => h('p', null, para))),
    h('p', { class: 'tale__label' }, story.label, story.draftNote && h('span', null, `（${story.draftNote}）`)),
  );
}

export async function paths(ctx) {
  const all = await ctx.repo.paths();
  // 櫥窗順序是編排，不是次序：畫面不加編號（點點 2026-12-07 審查 D3）
  const exhibits = inOrder(all.filter((p) => p.exhibit), (await ctx.fetchJson(EXHIBITS_DATA).catch(() => null))?.order);
  const others = all.filter((p) => !p.exhibit);
  const covers = await Promise.all(exhibits.map((p) => ctx.repo.asset(p.exhibit.cover)));
  // 畫與故事的主題標籤（賽門 2026-12-07：「參單元標籤選單我沒看到？」——原本入口只是頁尾一行字，標籤在點進去之後才有）
  const works = usableWorks(ctx.visuals ? await ctx.visuals().catch(() => null) : null);
  const themes = tagCounts(works)[0]?.tags ?? [];
  return view(
    'paths',
    '念',
    h(
      'div',
      { class: 'paths-heading' },
      h('h1', { class: 'page-title' }, '念'),
      h('a', { class: 'paths-hut', href: href('hut') },
        h('span', { class: 'small muted' }, '筆記・收藏・足跡'),
        h('span', null, '山房', h('span', { 'aria-hidden': 'true' }, ' →'))),
    ),
    readingTools(ctx, 'paths', { id: 'paths', title: '念' }),
    // 經典並讀有自己的作品頁，不列入公案件數與標籤。
    h(
      'a',
      { class: 'drop-entry', href: href('one-drop') },
      h('img', { src: 'assets/one-drop/cover.webp', alt: '', width: '652', height: '400', decoding: 'async' }),
      h('div', null,
        h('span', { class: 'drop-entry__line' }, '漸盈・不欲盈'),
        h('h2', null, '一滴，與留白'),
        h('p', null, '一個碗，一定要盛滿嗎？'),
      ),
      h('span', { class: 'drop-entry__arrow', 'aria-hidden': 'true' }, '→'),
    ),
    // 畫與故事（決策 E98）：點進主題標籤就能看到該主題的作品。
    h(
      'nav',
      { class: 'exhibits-koans', 'aria-label': '畫與故事' },
      h('p', { class: 'exhibits-koans__head' }, h('a', { href: href('koans') }, '畫與故事'), h('span', { class: 'small muted' }, `　${works.length ? `${countZh(works.length)}件` : ''}，各一幅畫、一段故事`)),
      h('a', { class: 'btn btn--plain', href: href('story/tea') }, '先聽一篇〈吃茶去〉 →'),
      themes.length > 0 && h('div', { class: 'chips exhibits-koans__tags' }, themes.map((t) => h('a', { class: 'btn', href: href('koans', { tag: t.name }) }, t.name, h('small', null, String(t.n))))),
    ),
    h(
      'ul',
      { class: 'exhibits', role: 'list' },
      exhibits.map((p, i) =>
        h(
          'li',
          { class: 'exhibit-card' },
          covers[i] && h('img', { src: covers[i].file, alt: '', loading: i === 0 ? 'eager' : 'lazy', decoding: 'async', style: `object-position:${covers[i].focus?.x ?? 50}% ${covers[i].focus?.y ?? 50}%` }),
          h('h2', null, h('a', { href: href(`path/${p.id}`) }, p.title)),
          h('p', null, guide['path/' + p.id] ?? p.exhibit.line),
        ),
      ),
    ),
    // 參只放展覽（決策 E71）：沒有說明文字，也不再從這裡連去「遇」。遇的網址還在。
    others.length > 0 &&
      h(
        'section',
        { class: 'exhibits-more', 'aria-label': '其他' },
        h('h2', { class: 'section-title' }, '再選一個題目'),
        h('ul', null, others.map((p) => h('li', null, h('a', { href: href(`path/${p.id}`) }, p.title), h('p', { class: 'small muted' }, guide['path/' + p.id] ?? p.summary)))),
      ),
  );
}

export async function path(ctx, route) {
  const p = await ctx.repo.getPath(route.params.id);
  if (!p) return notFound();
  return p.exhibit ? exhibitPage(ctx, p) : trailPage(ctx, p);
}

// 只有水中月單篇取細繪版。清單和首頁沿用原主圖，放大只看靜態全圖。
function exhibitCover(id, cover) {
  const moon = id === 'moon-in-water' && cover.exhibit?.path === id;
  const art = moon ? cover.exhibit : cover;
  const img = h('img', {
    alt: art.alt, decoding: 'async',
    style: `object-position:${art.focus?.x ?? 50}% ${art.focus?.y ?? 50}%`,
    onLoad: moon ? () => img.insertAdjacentHTML('afterend', moonWaterLayer) : null,
    src: art.file,
  });
  const frame = moon ? h('span', { class: 'moon-frame' }, img) : img;
  return h('figure', { class: 'exhibit__cover' }, enlarge(frame, art.file, art.alt));
}

/** 一展：封面、一句話、導讀，然後每一件（圖、名、一行），最後是可以進去坐坐的地方與線下的邀請。 */
async function exhibitPage(ctx, p) {
  const entries = new Map((await ctx.repo.entries(p.steps.map((s) => s.node))).map((e) => [e.id, e]));
  const cover = await ctx.repo.asset(p.exhibit.cover);
  // 故事要有主圖才上頁面（2026-12-07 第七十五輪）：主圖與定稿還沒到，空框與初擬不上線；資料留著，圖一填就出現。
  const story = p.exhibit.story?.image ? p.exhibit.story : null;
  const storyImage = story?.image ? await ctx.repo.asset(story.image) : null;
  const visuals = ctx.visuals ? await ctx.visuals() : null;
  const art = (e) => {
    const v = visuals && visualForNode(visuals, e, { dedicatedOnly: true });
    return v?.asset.source.type === 'file' ? h('img', { src: v.asset.source.path, alt: '', loading: 'lazy', decoding: 'async', width: '88', height: '88' }) : null;
  };
  return view(
    'path',
    p.title,
    h('p', { class: 'btn-row' }, h('a', { class: 'btn btn--plain', href: href('paths') }, '← 念')),
    h('h1', { class: 'page-title' }, p.title),
    !story && cover && exhibitCover(p.id, cover),
    readingTools(ctx, 'path', p),
    h('details', { class: 'story-original' },
      h('summary', null, '看原來的介紹'),
      h('p', { class: 'exhibit__line' }, p.exhibit.line, h('small', null, '參參自撰 ', p.reviewStatus !== 'verified' && statusBadge(p.reviewStatus, { link: true }))),
      story && storyBlock(story, storyImage)),
    mirrorBlocks('path', p.id),
    h(
      'ul',
      { class: 'exhibit__items', role: 'list' },
      p.steps
        .filter((s) => entries.has(s.node) && !entries.get(s.node).stub)
        .map((s) => {
          const e = entries.get(s.node);
          return h(
            'li',
            { class: 'exhibit__item' },
            art(e),
            h('a', { href: href(`card/${e.id}`, { path: p.id }) }, e.title),
            h('span', { class: 'small muted' }, typeLabel(e.type)),
            h('p', null, guide['path/' + p.id + '/' + s.node] ?? s.note ?? e.summary ?? ''),
          );
        }),
    ),
    // 展末的一問（決策 E63）：參參自撰，放著就好，不必回答
    p.exhibit.question && h('p', { class: 'exhibit__question' }, p.exhibit.question),
    h(
      'section',
      { class: 'exhibit__elsewhere', 'aria-label': '也可以' },
      (p.exhibit.experiences ?? [])
        .filter((x) => EXPERIENCE_ROUTES[x.to])
        .map((x) => h('p', null, h('a', { href: href(EXPERIENCE_ROUTES[x.to]) }, x.text))),
      p.exhibit.offline && h('p', { class: 'muted' }, p.exhibit.offline),
    ),
  );
}

/** 舊的禪徑：照原本的樣子（有站序）。 */
async function trailPage(ctx, p) {
  const entries = new Map((await ctx.repo.entries(p.steps.map((s) => s.node))).map((e) => [e.id, e]));
  return view(
    'path',
    p.title,
    h('p', { class: 'btn-row' }, h('a', { class: 'btn btn--plain', href: href('paths') }, '← 念')),
    h('p', { class: 'eyebrow' }, '禪徑 ', p.reviewStatus !== 'verified' && statusBadge(p.reviewStatus, { link: true })),
    h('h1', { class: 'page-title' }, p.title),
    readingTools(ctx, 'path', p),
    h('details', { class: 'story-original' }, h('summary', null, '看原來的介紹'),
      h('p', null, p.summary), p.question && h('p', { class: 'inquiry' }, p.question)),
    mirrorBlocks('path', p.id),
    h(
      'ol',
      { class: 'path-steps' },
      p.steps.map((s) => {
        const e = entries.get(s.node);
        return h(
          'li',
          null,
          e
            ? h('a', { href: href(`card/${e.id}`, { path: p.id }) }, e.title)
            : h('span', { class: 'muted' }, s.node),
          e && h('span', { class: 'small muted' }, `　${typeLabel(e.type)}`),
          h('p', null, guide['path/' + p.id + '/' + s.node] ?? s.note ?? e?.summary ?? ''),
        );
      }),
    ),
  );
}
