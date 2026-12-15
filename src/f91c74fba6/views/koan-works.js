// 畫與故事（路徑 #/koans；決策 E98）。2026-12-07 上線二十件（賽門：「先上線」），同日他要求移除〈趙州狗子〉〈南泉斬貓〉，現在十八件。
// 原本是「公案六作」；二十件不全是公案，所以照來源性質分組，每組一行說明它是什麼、可信到哪裡。
// 頁名、分組與說明文字是 Claude Code 暫定的（賽門：「你先用相同原則判斷看看」），依點點給每件的 type 與她的界線
// （十牛圖是圖頌、維摩詰是佛典敘事、〈言與無言〉是當代策展，都不稱公案；傳承敘事不當實錄）。待點點覆核。
// 標籤（主題、人物、出處）也是 Claude Code 的草稿，同樣待點點覆核；主題是一種讀法，不是定論。
// 點標題可單獨讀這一幅，原有的卡在引文下方。
import { workStory } from '../reading/tales.js';
import { filters, sectionJump } from '../ui/filters.js';
import { href } from '../router.js';
import { h, view } from '../ui/dom.js';
import { usableWorks, workPiece } from './work-piece.js';

export const WORK_GROUPS = [
  { id: 'koan', title: '禪門公案與問答', note: '公案是禪門流傳下來的故事和問答，多由後人整理。先看誰問了什麼，再看看回答哪裡出乎意料。' },
  { id: 'lineage', title: '祖師傳承的故事', note: '達摩、惠能、迦葉的這幾個故事很有名，但都是後世禪門講述自己來歷時的敘事，不能當作當時的實錄。' },
  { id: 'oxherding', title: '十牛圖', note: '宋代以來，用牧牛的十幅圖來說修行的一個傳統；不是某一次真實的問答。十幅照次第排，都是重新構圖。' },
  { id: 'sutra', title: '佛典裡的一段', note: '這段話出自《維摩詰所說經》，不是禪師的公案。大家輪流談自己的看法，輪到最後一位，他卻沒開口。' },
  { id: 'still', title: '詩與靜景', note: '有些故事從一首詩開始，有些從一場雪、一聲鐘開始。引文和出處收在畫下，參參創作的靜景則附上原來的介紹。' },
  { id: 'arts', title: '禪與生活的藝', note: '從喝茶、插花和煮飯看人怎麼過日子。這些素材有些來自生活技藝，不是禪籍。欣賞舊物的美，也不等於禪宗教義。傳說與出處仍在查核。' },
  { id: 'editorial', title: '參參的當代策展', note: '參參把禪和老莊放在一起讀，看看兩邊怎麼談說得出和說不出的事。這是今天的讀法，不是古代的故事。' },
];

// 標籤（賽門 2026-12-07：多重標注）：一件可以有好幾個。三個面向——主題、人物、出處；來源性質就是上面的分組。
// 只用來在這一頁篩選瀏覽，不代替作品與卡片的關聯。標籤值是清單裡寫死的，沒有訪客輸入，也不進網址。
/** 幾件，寫成國字（到九十九）。 */
export const countZh = (k) => {
  const d = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  if (!Number.isInteger(k) || k < 1 || k > 99) return String(k);
  return k < 10 ? d[k] : `${k >= 20 ? d[Math.floor(k / 10)] : ''}十${d[k % 10]}`;
};
export const TAG_FACETS = [
  { id: 'themes', title: '主題' },
  { id: 'people', title: '人物' },
  { id: 'source', title: '出處' },
];
export const tagsOf = (work, facet) => [work?.tags?.[facet]].flat().filter((t) => typeof t === 'string' && t);
/** 每個面向有哪些標籤、各幾件；件數多的在前，同數照出現的先後。 */
export function tagCounts(works) {
  return TAG_FACETS.map((facet) => {
    const count = new Map();
    for (const w of works) for (const t of tagsOf(w, facet.id)) count.set(t, (count.get(t) ?? 0) + 1);
    return { ...facet, tags: [...count].sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name, n })) };
  }).filter((f) => f.tags.length);
}
export const hasTag = (work, pick) => !pick || tagsOf(work, pick.facet).includes(pick.name);

const piece = (ctx, w) =>
  workPiece(w, {
    ctx,
    heading: h(
      'div',
      { class: 'work-piece__head' },
      h('h3', { class: 'work-piece__title' }, workStory(w.id) ? h('a', { href: href('story/' + workStory(w.id).id) }, w.name ?? '作品') : (w.name ?? '作品')),
      w.type && h('p', { class: 'work-piece__type small muted' }, w.type),
      TAG_FACETS.some((f) => tagsOf(w, f.id).length) && h('p', { class: 'work-piece__tags small muted' }, TAG_FACETS.flatMap((f) => tagsOf(w, f.id)).join('・')),
    ),
  });

export async function koanWorks(ctx, route = { query: {} }) {
  const works = usableWorks(ctx.visuals ? await ctx.visuals() : null);
  const known = new Set(WORK_GROUPS.map((g) => g.id));
  // 舊清單（沒有 group）配新程式時：全部照原順序排在第一組下面，不整頁空白
  const of = (g, i) => works.filter((w) => (known.has(w.group) ? w.group === g.id : i === 0));
  const groups = WORK_GROUPS.map((g, i) => {
    const items = of(g, i).map((w) => ({ w, el: piece(ctx, w) }));
    return { id: g.id, title: g.title, items, el: items.length ? h('section', { class: 'work-group', 'aria-labelledby': `work-group-${g.id}` }, h('h2', { class: 'work-group__title', id: `work-group-${g.id}`, tabindex: '-1' }, g.title), h('p', { class: 'work-group__note muted' }, g.note), items.map((x) => x.el)) : null };
  }).filter((g) => g.el);

  // 標籤篩選：一次選一個；再點一次或按「看全部」就回到全部。沒有符合的組整組收起。
  const memory = ctx.browse ?? {};
  let pick = memory.tag ?? null;
  const buttons = [];
  const status = h('p', { class: 'work-filter__status small muted', role: 'status' });
  const { jump, sync } = sectionJump(groups);
  const apply = () => {
    memory.tag = pick;
    let shown = 0;
    for (const g of groups) {
      let any = false;
      for (const { w, el } of g.items) {
        const on = hasTag(w, pick);
        el.hidden = !on;
        any ||= on;
        if (on) shown += 1;
      }
      g.el.hidden = !any;
    }
    sync();
    for (const b of buttons) b.el.setAttribute('aria-pressed', String(!!pick && pick.facet === b.facet && pick.name === b.name));
    status.replaceChildren(...(pick ? [`「${pick.name}」${shown} 幅　`, h('button', { type: 'button', class: 'btn btn--plain', onClick: () => { pick = null; apply(); } }, '看全部')] : []));
  };
  const facets = tagCounts(works);
  // 從「念」那一頁點主題進來：網址帶 ?tag=<主題>。只認清單裡寫死的主題，別的一律當作沒有（網址裡不會有訪客輸入的東西）。
  const asked = facets[0]?.tags.find((t) => t.name === route?.query?.tag);
  if (asked && !('tag' in memory)) pick = { facet: facets[0].id, name: asked.name };
  const filter = facets.length
    ? filters('依主題、人物或出處篩選', facets.map(row), status)
    : null;
  function row(f) {
    return (
          h(
            'div',
            { class: 'work-filter__row' },
            h('span', { class: 'work-filter__name small muted' }, f.title),
            h('div', { class: 'chips' }, f.tags.map((t) => {
              const el = h('button', { type: 'button', class: 'btn', 'aria-pressed': 'false', onClick: () => { pick = pick && pick.facet === f.id && pick.name === t.name ? null : { facet: f.id, name: t.name }; apply(); } }, t.name, h('small', null, String(t.n)));
              buttons.push({ el, facet: f.id, name: t.name });
              return el;
            })),
          )
    );
  }

  const target = groups.flatMap(g => g.items).find(({ w }) => w.id === route.query?.work);
  // 由單篇或筆記回來時，別讓上次選的標籤遮住這一幅。
  if (target && !hasTag(target.w, pick)) pick = memory.tag = null;
  if (pick) apply();
  if (target && !target.el.hidden) {
    target.el.setAttribute('tabindex', '-1');
    target.el.setAttribute('data-return-focus', '');
    target.el.setAttribute('data-work-focus', '');
  }
  return view(
    'koan-works',
    '畫與故事',
    h('p', { class: 'btn-row' }, h('a', { class: 'btn btn--plain', href: href('paths') }, '← 念')),
    h('h1', { class: 'page-title' }, '畫與故事'),
    h('p', { class: 'lede' }, `${works.length ? countZh(works.length) : '幾'}件。想先看哪一幅？點畫可以放大，點篇名就能一篇篇讀。阿仍先說故事，原文或介紹留在每篇下方。畫與故事由參參創作，都還是草稿。`),
    works.length > 0 && h('div', { class: 'work-tools' }, filter, jump),
    works.length ? groups.map((g) => g.el) : h('p', { class: 'muted' }, '作品暫時讀不到。'),
  );
}
