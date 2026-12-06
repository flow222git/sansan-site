// 一參一卡：同一份資料逐層展開（30 秒／3 分鐘／15 分鐘），不是三篇文章。
import { NODE_TYPES, VERIFICATION_SCOPES } from '../data/schema.js';
import { href } from '../router.js';
import { nextEncounters } from '../wander/encounters.js';
import { accountsSection, footprintControl, gardenFacts, templeFacts } from './temple-panel.js';
import { favoriteButton, h, notFound, statusBadge, typeLabel, view } from '../ui/dom.js';
import { markLeavingCard, returnedFromSit, sitSource } from '../zen/sit.js';
import { visualForNode } from '../visual/for-node.js';

const DEPTHS = [
  { key: 'short', label: '30 秒' },
  { key: 'medium', label: '3 分鐘' },
  { key: 'deep', label: '15 分鐘' },
];

const PROVENANCE_LABEL = {
  'diandian-seed-0.1': '點點種子資料 0.1',
  'diandian-seed-0.2': '點點種子資料 0.2',
  'curation-candidate': '策展候選名單（點點列名，Claude Code 建立骨架）',
  'claude-candidate': 'Claude Code 提出的候選（尚未經點點確認）',
  'claude-demo': 'Claude Code 示範內容',
  'claude-draft': 'Claude Code 依一般知識撰寫的草稿（未查核）',
  'diandian-brief': '點點交付的原典定位與文案',
};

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
  const link = (step, text) => h('a', { href: href(`card/${step.node}`, { path: p.id }) }, text);
  return h(
    'nav',
    { class: 'path-bar', 'aria-label': '禪徑' },
    h('span', null, '禪徑　', h('a', { href: href(`path/${p.id}`) }, p.title), `　第 ${i + 1}／${p.steps.length} 站`),
    h('span', { class: 'btn-row' }, i > 0 && link(p.steps[i - 1], '← 上一站'), i < p.steps.length - 1 && link(p.steps[i + 1], '下一站 →')),
  );
}

async function cardArt(ctx, node) {
  if (!ctx.visuals) return null;
  const visual = visualForNode(await ctx.visuals(), node, { dedicatedOnly: true });
  if (visual?.asset.category !== 'illustration' || visual.asset.source.type !== 'file') return null;

  const figure = h('figure', { class: 'card-page__art' });
  figure.append(
    h('img', {
      src: visual.asset.source.path,
      alt: visual.alt,
      width: '600',
      height: '400',
      decoding: 'async',
      onError: () => figure.remove(),
    }),
  );
  // 圖說：圖的性質，加上單獨看這幅畫的入口（選用）。
  figure.append(
    h('figcaption', { class: 'small muted' }, visual.label && h('span', null, visual.label), h('a', { href: href(`art/${node.id}`), 'aria-label': `單獨看這幅畫：${node.title}` }, '單獨看這幅畫')),
  );
  return figure;
}

export async function card(ctx, route) {
  const node = await ctx.repo.getNode(route.params.id);
  if (!node) return notFound();
  await ctx.history.record(node.id);
  const related = await ctx.repo.getRelated(node.id);

  // 帶這一問，坐一會（Issue #14）：只有名單上的卡有；網址只帶這張卡的固定 ID。
  const sit =
    sitSource(node.id) && node.inquiry
      ? h('a', { class: 'btn btn--primary', href: href('master', { from: node.id }), onClick: () => markLeavingCard(node.id) }, '帶這一問，坐一會')
      : null;
  if (sit && returnedFromSit(node.id)) sit.setAttribute('data-return-focus', '');

  const layers = {
    short: h(
      'section',
      { class: 'layer' },
      node.original &&
        h(
          'blockquote',
          { class: 'original', lang: 'zh-Hant' },
          node.original.text,
          h('footer', null, node.attribution ?? (node.sources[0] ? `《${node.sources[0].work}》${node.sources[0].locator ?? ''}` : '')),
        ),
      node.reading.short !== node.summary && h('p', { class: 'reading-short prose' }, node.reading.short),
      node.inquiry && h('p', { class: 'inquiry' }, h('small', null, sit ? '參參提問' : '參'), node.inquiry),
      sit && h('p', { class: 'sit-onward' }, sit),
    ),
    medium: h(
      'section',
      { class: 'layer' },
      h('h2', null, '白話與脈絡'),
      h('div', { class: 'prose' }, node.reading.medium ? paragraphs(node.reading.medium) : h('p', null, '這一層還沒有內容。')),
      node.readingNote && h('p', { class: 'small muted', style: 'margin-top:0.8rem' }, `※ ${node.readingNote}`),
    ),
    deep: h(
      'section',
      { class: 'layer' },
      h('h2', null, '原典與延伸'),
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
        : !node.outline && h('p', { class: 'prose' }, '這一層還沒有內容。'),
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
      h('h2', { style: 'margin-top:1.4rem' }, '來源'),
      node.sources.length
        ? h('ul', { class: 'source-list prose' }, node.sources.map(sourceLine))
        : h('p', { class: 'small muted' }, '來源尚未補入。'),
      node.provenance?.length > 0 &&
        h(
          'p',
          { class: 'small muted', style: 'margin-top:1.4rem' },
          `內容出處：${node.provenance.map((p) => PROVENANCE_LABEL[p] ?? p).join(' ＋ ')}。尚未完成原典查核；來源旁若有日期，只代表所註明範圍內的有限查核。`,
        ),
    ),
  };

  const switcher = h('div', { class: 'depth-switch', role: 'group', 'aria-label': '閱讀深度' });
  function setDepth(key) {
    const level = DEPTHS.findIndex((d) => d.key === key);
    DEPTHS.forEach((d, i) => {
      layers[d.key].hidden = i > level;
      switcher.children[i].setAttribute('aria-pressed', String(i === level));
    });
  }
  switcher.append(
    ...DEPTHS.map((d) => h('button', { class: 'btn', type: 'button', onClick: () => setDepth(d.key) }, d.label)),
  );
  setDepth(DEPTHS.some((d) => d.key === route.query.depth) ? route.query.depth : 'short');

  return view(
    'card',
    node.title,
    h(
      'article',
      { class: 'card-page' },
      h(
        'p',
        { class: 'card-page__back btn-row' },
        h('button', { class: 'btn btn--plain', type: 'button', onClick: () => history.back() }, '← 返回'),
        h('a', { class: 'btn btn--plain', href: node.type === 'temple' ? href('temples') : node.type === 'garden' ? href('temples/gardens') : href('wander', { type: node.type }) }, NODE_TYPES[node.type].hall),
      ),
      await pathBar(ctx, node, route.query),
      h(
        'p',
        { class: 'card-page__meta eyebrow' },
        h('span', null, [typeLabel(node.type), node.era].filter(Boolean).join('・')),
        node.facets.map((f) => h('span', { class: 'badge badge--quiet' }, f)),
        node.reviewStatus !== 'verified' && statusBadge(node.reviewStatus, { link: true }),
      ),
      h('h1', { class: 'page-title' }, node.title),
      h('p', { class: 'lede' }, node.summary),
      h(
        'div',
        { class: 'btn-row' },
        switcher,
        await favoriteButton(ctx, node.id),
        // 寺院與庭園：在這裡拾一則（私人，只在這台裝置）。
        (node.type === 'temple' || node.type === 'garden') && h('a', { class: 'btn', href: href('pick', { at: node.id }) }, '在這裡拾一則'),
      ),
      await cardArt(ctx, node),
      layers.short,
      layers.medium,
      layers.deep,
      node.type === 'temple' && templeFacts(node),
      node.type === 'garden' && gardenFacts(node, related.find((r) => r.type === 'garden_of' && r.direction === 'out')?.node ?? null),
      accountsSection(node),
      node.type === 'temple' && (await footprintControl(ctx, node)),
      h('h2', { class: 'section-title' }, '相關節點'),
      related.length
        ? h(
            'ul',
            { class: 'relations' },
            related.map((r) =>
              h(
                'li',
                null,
                h('span', { class: 'relations__edge' }, r.label),
                h('a', { href: href(`card/${r.node.id}`) }, r.node.title),
                h('span', { class: 'small muted' }, typeLabel(r.node.type)),
              ),
            ),
          )
        : h('p', { class: 'muted' }, '還沒有連到別處。'),
      h(
        'section',
        { class: 'onward', 'aria-label': '隨處再參' },
        h('h2', { class: 'section-title' }, '隨處再參'),
        h(
          'ul',
          { class: 'onward__list' },
          nextEncounters({ id: node.id, related, sameType: await ctx.repo.listNodes({ type: node.type }) }).map((n) =>
            h(
              'li',
              null,
              h('a', { href: href(`card/${n.node.id}`) }, n.node.title),
              h(
                'span',
                { class: 'small muted' },
                n.reason === 'edge' ? `　${n.label}` : `　同為${typeLabel(n.node.type)}（策展上的鄰近，不是語義關聯）`,
              ),
            ),
          ),
          h('li', null, h('a', { href: href('wander') }, '回到隨意逛逛'), h('span', { class: 'small muted' }, '　再遇見一些')),
        ),
      ),
    ),
  );
}
