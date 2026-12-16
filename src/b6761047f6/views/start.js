// 第一次來：給沒接觸過禪學的人的一頁短導引（設計見 docs/superpowers/specs/2026-12-06-newcomer-entrance-design.md）。
// 不替禪下定義：介紹參參和阿仍，再指三張現有的卡當起點。沒有表單，沒有必經的下一步，不記錄誰看過。
// 內容在 data/guide/start.json，點點可以直接改；這裡只管排版。
import { config } from '../config.js';
import { href } from '../router.js';
import { h, statusBadge, typeLabel, view } from '../ui/dom.js';
import { ownArt } from '../visual/related-works.js';

export const START_DATA = 'data/guide/start.json';
/** 網址 ?at= 可以指到的段落。 */
export const START_SECTIONS = ['place', 'aren', 'cards', 'words', 'draft'];

function firstCard(entry, why, visual) {
  const link = h('a', { class: 'start__card', href: href(`card/${entry.id}`) });
  if (visual) {
    const img = h('img', { src: visual.asset.source.path, alt: '', width: '300', height: '200', loading: 'lazy', decoding: 'async', onError: () => img.remove() });
    link.append(img);
  }
  link.append(
    h('span', { class: 'start__card-text' }, h('strong', null, entry.title), h('span', { class: 'start__card-type' }, typeLabel(entry.type)), h('span', null, why)),
  );
  return h('li', null, link);
}

export async function start(ctx, route) {
  const onward = h('p', { class: 'start__onward' }, '也可以什麼都不看，直接去', h('a', { href: href('wander') }, '走走'), '。');
  let guide;
  try {
    guide = await ctx.fetchJson(START_DATA, { cache: 'no-cache' });
  } catch {
    return view('start', '第一次來', h('h1', { class: 'page-title' }, '第一次來'), h('p', { class: 'notice' }, '導引的內容暫時讀不出來。'), onward);
  }
  const visuals = await ctx.visuals();
  const entries = await ctx.repo.entries(guide.firstCards.map((c) => c.id));
  const cards = guide.firstCards.map((c) => ({ why: c.why, entry: entries.find((e) => e.id === c.id) })).filter((c) => c.entry && !c.entry.stub);

  const at = START_SECTIONS.includes(route.query.at) ? route.query.at : null;
  const heading = (key, text, extra) =>
    h('h2', { class: 'section-title', id: `start-${key}`, tabindex: '-1', 'data-return-focus': at === key ? '' : null }, text, extra);

  const root = view(
    'start',
    '第一次來',
    h('p', { class: 'eyebrow' }, '導引'),
    h('h1', { class: 'page-title' }, '第一次來'),
    h(
      'section',
      { class: 'start__section', 'aria-labelledby': 'start-place' },
      heading('place', '這是什麼地方'),
      guide.place.map((line, i) => h('p', { class: i === 0 ? 'lede' : null }, line)),
    ),
    guide.aren &&
      h(
        'section',
        { class: 'start__section start__aren', 'aria-labelledby': 'start-aren', 'data-no-phrase': '' },
        heading('aren', guide.aren.title),
        guide.aren.paragraphs.map((line) => h('p', null, line)),
        h('p', { class: 'small muted' }, guide.aren.note),
        ctx.genzenTrial?.engine && h('a', { class: 'btn btn--plain', href: href('master') }, '聊聊', h('span', { 'aria-hidden': 'true' }, '→')),
      ),
    cards.length > 0 &&
      h(
        'section',
        { class: 'start__section', 'aria-labelledby': 'start-cards' },
        heading('cards', '從這三張開始', statusBadge(guide.reviewStatus)),
        h('p', { class: 'small muted' }, '一個故事、一個詞、一座庭園。挑一個你喜歡的就好。'),
        h('ul', { class: 'start__cards' }, cards.map((c) => firstCard(c.entry, c.why, ownArt(visuals, c.entry)))),
      ),
    h(
      'section',
      { class: 'start__section', 'aria-labelledby': 'start-words' },
      heading('words', '這裡的幾個詞'),
      h('dl', { class: 'start__words' }, guide.words.map((w) => [h('dt', null, w.term), h('dd', null, w.text)])),
    ),
    config.showReviewMarks &&
      h(
        'section',
        { class: 'start__section', 'aria-labelledby': 'start-draft' },
        heading('draft', '關於「草稿」'),
        guide.draft.map((line) => h('p', null, line)),
      ),
    onward,
  );

  // 從草稿標籤點過來時，捲到那一段。換頁時由 main.js 把焦點放到 data-return-focus；直接開網址（第一次渲染）時自己捲。
  if (at) {
    let tries = 0;
    const settle = () => {
      const target = root.querySelector(`#start-${at}`);
      if (target?.isConnected) target.scrollIntoView();
      else if ((tries += 1) < 20) setTimeout(settle, 30);
    };
    setTimeout(settle, 0);
  }
  return root;
}
