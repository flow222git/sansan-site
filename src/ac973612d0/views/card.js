// 一參一卡：同一份資料逐層展開，不是三篇文章。
// 先看圖聽故事，再自行展開原文與延伸。
// 不顯示「30 秒／3 分鐘／15 分鐘」的切換鈕（使用者 2026-12-06 指示，決策 E51）。
import { mirrorBlocks } from './mirror.js';
import { readingTools } from './reading.js';
import { guide } from '../reading/guide.js';
import { config } from '../config.js';
import { ARTWORK_KINDS, ARTWORK_LIFE_THEMES, NODE_TYPES, VERIFICATION_SCOPES } from '../data/schema.js';
import { href } from '../router.js';
import { nextEncounters } from '../wander/encounters.js';
import { artFrame, artSize } from './art-frame.js';
import { carry, goBack } from './origin.js';
import { placeMotionLayer } from '../visual/place-motion.js';
import { accountsSection, artworkFacts, footprintControl, gardenFacts, templeFacts } from './temple-panel.js';
import { favoriteButton, h, notFound, statusBadge, typeLabel, view } from '../ui/dom.js';
import { markLeavingCard, returnedFromSit, sitSource } from '../zen/sit.js';
import { visualForNode } from '../visual/for-node.js';
import { usableWorks, workPiece } from './work-piece.js';

/** 網址 ?depth= 可以指定一進來就展開到哪一層（禪徑等處帶過來的連結）。 */
const DEPTHS = ['short', 'medium', 'deep'];

const PROVENANCE_LABEL = {
  'diandian-seed-0.1': '點點種子資料 0.1',
  'diandian-seed-0.2': '點點種子資料 0.2',
  'curation-candidate': '策展候選名單（點點列名，Claude Code 建立骨架）',
  'claude-candidate': 'Claude Code 提出的候選（尚未經點點確認）',
  'claude-demo': 'Claude Code 示範內容',
  'claude-draft': 'Claude Code 依一般知識撰寫的草稿（未查核）',
  'diandian-brief': '點點交付的原典定位與文案',
};

/** 同一張卡只列一次（同一張卡可能有兩條關聯）。 */
const uniqueById = (nodes) => [...new Map(nodes.map((n) => [n.id, n])).values()];

/** 以空行分段。 */
const paragraphs = (text) => text.split(/\n{2,}/).map((p) => h('p', null, p));

// 有限範圍的查核要說清楚範圍，不能只寫「已查核」。
function checkLine(s) {
  const scope = VERIFICATION_SCOPES[s.verificationScope];
  if (s.checkedAt && scope) return `有限查核 ${s.checkedAt}：${scope}`;
  if (s.checkedAt) return `查核於 ${s.checkedAt}`;
  return scope ?? '尚未查核';
}

function sourceLine(s) {
  // 純中文書名才加書名號；已含書名號或為西文、複合來源時原樣顯示。
  const work = /^[一-鿿]+$/.test(s.work) ? `《${s.work}》` : s.work;
  const title = [work, s.edition, s.locator].filter(Boolean).join('　');
  return h(
    'li',
    null,
    s.url ? h('a', { href: s.url, rel: 'noopener noreferrer', target: '_blank' }, title) : title,
    ' ',
    h('span', { class: 'badge badge--quiet' }, s.citationType === 'quote' ? '引文' : '轉述'),
    ' ',
    h('span', { class: 'small muted' }, checkLine(s)),
  );
}

async function pathBar(ctx, node, query) {
  const p = query.path && (await ctx.repo.getPath(query.path));
  const i = p ? p.steps.findIndex((s) => s.node === node.id) : -1;
  if (i < 0) return null;
  if (p.exhibit) return null;
  const link = (step, text) => h('a', { href: href(`card/${step.node}`, { path: p.id }) }, text);
  return h(
    'nav',
    { class: 'path-bar', 'aria-label': '禪徑' },
    h('span', null, '禪徑　', h('a', { href: href(`path/${p.id}`) }, p.title), `　第 ${i + 1}／${p.steps.length} 站`),
    h('span', { class: 'btn-row' }, i > 0 && link(p.steps[i - 1], '← 上一站'), i < p.steps.length - 1 && link(p.steps[i + 1], '下一站 →')),
  );
}

/** 公案作品（決策 E98）：這則公案有一件獨立的作品時，放在卡片最上面，下面是它的故事。 */
async function workArt(ctx, node) {
  if (!ctx.visuals) return null;
  const work = usableWorks(await ctx.visuals()).find((w) => w.node === node.id);
  return work ? workPiece(work) : null;
}

async function cardArt(ctx, node, query) {
  if (!ctx.visuals) return null;
  const visual = visualForNode(await ctx.visuals(), node, { dedicatedOnly: true });
  if (!['illustration', 'museum'].includes(visual?.asset.category) || visual.asset.source.type !== 'file') return null;

  const figure = h('figure', { class: 'card-page__art' });
  // 點圖就是單獨看這幅畫；不另外放一個連結。圖說只留圖的性質。
  figure.append(
    artFrame(
      visual,
      h('img', {
        src: visual.asset.source.path,
        alt: visual.alt,
        ...artSize(visual),
        decoding: 'async',
        onError: () => figure.remove(),
      }),
      { tag: 'a', attrs: { href: href(`art/${node.id}`, carry(query)), 'aria-label': `${visual.museum ? '單獨看這件作品' : '單獨看這幅畫'}：${node.title}` } },
    ),
  );
  // 寺院與庭園的示意圖上疊一點很小的動靜（決策 E94）；館方影像與其他卡沒有。圖讀不出來時整個 figure 會拿掉，這一層跟著走。
  // 內容是 src/visual/place-motion.js 裡寫死的形狀，沒有卡片或訪客的文字。
  const layer = placeMotionLayer(node, visual);
  if (layer) figure.firstElementChild?.insertAdjacentHTML?.('beforeend', layer);
  if (visual.label) figure.append(h('figcaption', { class: 'small muted' }, [visual.label, visual.asset.credit].filter(Boolean).join('・')));
  return figure;
}

export async function card(ctx, route) {
  const node = await ctx.repo.getNode(route.params.id);
  if (!node) return notFound();
  await ctx.history.record(node.id);
  const related = await ctx.repo.getRelated(node.id);
  // 有公案作品的卡：作品是第一視覺，原來那幅畫收在「其他版本」裡（點點 2026-12-07；拿掉這兩行就回到兩幅並列）
  const work = await workArt(ctx, node);
  const art = await cardArt(ctx, node, route.query);
  // 從哪一展進來的（網址帶 path，而且這張卡真的在那一展裡）。
  const from = route.query.path ? await ctx.repo.getPath(route.query.path) : null;
  const exhibit = from?.exhibit && from.steps.some((s) => s.node === node.id) ? from : null;

  // 帶這一問，坐一會（Issue #14）：只有名單上的卡有；網址只帶這張卡的固定 ID。
  const sit =
    sitSource(node.id) && node.inquiry
      ? h('a', { class: 'btn btn--primary', href: href('master', { from: node.id }), onClick: () => markLeavingCard(node.id) }, '帶這一問，坐一會')
      : null;
  const returning = sit && returnedFromSit(node.id);
  if (returning) sit.setAttribute('data-return-focus', '');

  const openTo = Math.max(0, DEPTHS.indexOf(route.query.depth));
  const layers = {
    short: (node.original || node.inquiry || !guide[node.id]) && h(
      'details',
      { class: 'layer layer--fold', open: openTo >= 1 || returning },
      h('summary', null, node.original ? '讀原文' : '想一想'),
      node.original &&
        h(
          'blockquote',
          { class: 'original', lang: 'zh-Hant' },
          node.original.text,
          h('footer', null, node.attribution ?? (node.sources[0] ? `《${node.sources[0].work}》${node.sources[0].locator ?? ''}` : '')),
        ),
      !guide[node.id] && node.reading.short !== node.summary && h('p', { class: 'reading-short prose' }, node.reading.short),
      node.inquiry && h('p', { class: 'inquiry' }, h('small', null, sit ? '參參提問' : '想一想'), node.inquiry),
      sit && h('p', { class: 'sit-onward' }, sit),
    ),
    medium: node.type === 'artwork' && !node.reading.medium ? null : h(
      'details',
      { class: 'layer layer--fold', open: openTo >= 1 },
      h('summary', null, node.artwork?.life ? '怎麼看・與生活' : '白話與脈絡'),
      h('div', { class: 'prose' },
        guide[node.id] && h('p', null, node.summary),
        guide[node.id] && node.reading.short !== node.summary && node.reading.short && h('p', null, node.reading.short),
        node.reading.medium && paragraphs(node.reading.medium)),
      lifeBlock(node.artwork?.life),
      node.readingNote && h('p', { class: 'small muted', style: 'margin-top:0.8rem' }, `※ ${node.readingNote}`),
    ),
    deep: h(
      'details',
      { class: 'layer layer--fold', open: openTo >= 2 },
      h('summary', null, node.type === 'artwork' ? '來源' : '原典與延伸'),
      node.type === 'artwork' && !node.reading.medium && h('p', { class: 'prose' }, node.summary),
      node.outline &&
        h(
          'div',
          { class: 'outline prose' },
          h('p', { class: 'small' }, h('span', { class: 'badge' }, '研究提綱'), ' 這一層目前只有待研究的問題，還不是完整的文章。'),
          node.outline.prompt !== node.inquiry && h('p', { class: 'outline__prompt' }, node.outline.prompt),
          node.outline.sourceLocator && h('p', { class: 'small muted' }, `查核入口：${node.outline.sourceLocator}`),
        ),
      node.reading.deep
        ? h('div', { class: 'prose' }, paragraphs(node.reading.deep))
        : null,
      node.interpretations.length > 0 && [
        h('h2', { style: 'margin-top:1.4rem' }, '不同的讀法'),
        h(
          'dl',
          { class: 'def-list prose' },
          node.interpretations.map((it) => [
            h('dt', null, it.label, it.kind === 'dispute' && h('span', { class: 'badge badge--quiet' }, '有爭議')),
            h('dd', null, it.text),
          ]),
        ),
      ],
      (node.sources.length > 0 || config.showReviewMarks) && h('h2', { style: 'margin-top:1.4rem' }, '來源'),
      node.sources.length
        ? h('ul', { class: 'source-list prose' }, node.sources.map(sourceLine))
        : config.showReviewMarks && h('p', { class: 'small muted' }, '來源尚未補入。'),
      config.showReviewMarks &&
        node.provenance?.length > 0 &&
        h(
          'p',
          { class: 'small muted', style: 'margin-top:1.4rem' },
          `內容出處：${node.provenance.map((p) => PROVENANCE_LABEL[p] ?? p).join(' ＋ ')}。尚未完成原典查核；來源旁若有日期，只代表所註明範圍內的有限查核。`,
        ),
    ),
  };

  return view(
    'card',
    node.title,
    h(
      'article',
      { class: 'card-page' },
      h(
        'p',
        { class: 'card-page__back btn-row' },
        h('button', { class: 'btn btn--plain', type: 'button', onClick: () => goBack(ctx, route.query, node) }, '← 返回'),
      ),
      await pathBar(ctx, node, route.query),
      h(
        'p',
        { class: 'card-page__meta eyebrow' },
        h('span', null, [typeLabel(node.type), node.type === 'artwork' && ARTWORK_KINDS[node.artwork.kind], node.era].filter(Boolean).join('・')),
        node.reviewStatus !== 'verified' && statusBadge(node.reviewStatus, { link: true }),
      ),
      h('h1', { class: 'page-title' }, node.title),
      work,
      work && art ? h('details', { class: 'card-page__other-art' }, h('summary', null, '其他版本'), art) : art,
      readingTools(ctx, 'card', node, { extra: await favoriteButton(ctx, node.id) }),
      layers.short,
      mirrorBlocks('card', node.id, 'layer layer--fold'),
      layers.medium,
      layers.deep,
      node.type === 'artwork' && artworkFacts(node),
      node.type === 'temple' && templeFacts(node),
      node.type === 'garden' && gardenFacts(node, related.find((r) => r.type === 'garden_of' && r.direction === 'out')?.node ?? null),
      accountsSection(node),
      node.type === 'temple' && (await footprintControl(ctx, node)),
      // 相關的卡：收著，想看再展開。只列卡名與類型（是哪一種關聯，進那張卡再看）。
      // 完全沒有關聯時，列同類型的幾張，標題就說清楚那只是同類型，不冒充關聯。
      h(
        'details',
        { class: 'onward fold' },
        h('summary', null, related.length ? '相關的卡' : `其他${typeLabel(node.type)}`),
        h(
          'ul',
          { class: 'relations' },
          (related.length
            ? uniqueById(related.map((r) => r.node))
            : nextEncounters({ id: node.id, related, sameType: await ctx.repo.listNodes({ type: node.type }) }).map((n) => n.node)
          ).map((n) => h('li', null, h('a', { href: href(`card/${n.id}`) }, n.title), h('span', { class: 'small muted' }, typeLabel(n.type)))),
        ),
        // 寺院與庭園：在這裡拾一則（私人，只在這台裝置）。和相關的卡一起收著。
        (node.type === 'temple' || node.type === 'garden') && h('p', { class: 'small' }, h('a', { href: href('pick', { at: node.id }) }, '在這裡拾一則')),
      ),
      // 頁尾只有一個去處：從一展進來的，回到那一展；其餘的，再遇見別的。
      h('p', { class: 'onward__back' }, exhibit ? h('a', { href: href(`path/${exhibit.id}`) }, `回到「${exhibit.title}」`) : h('a', { href: href('wander') }, '再遇見別的')),
    ),
  );
}

// 與生活（決策 E112）：參參的當代詮釋與一個做不做都可以的小動作；標明是策展提案。
function lifeBlock(life) {
  const theme = life && ARTWORK_LIFE_THEMES[life.theme];
  if (!theme) return null;
  return h(
    'div',
    { class: 'artwork-life prose' },
    h('h3', null, '與生活', h('small', { class: 'muted' }, `　${theme.name}・參參的當代詮釋`)),
    h('p', null, life.text),
    h('p', { class: 'artwork-life__take' }, h('small', null, '帶回生活（可選）'), life.takeHome),
  );
}
