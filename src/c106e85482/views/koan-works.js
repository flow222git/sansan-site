// 畫與故事（路徑 #/koans；決策 E98）。2026-12-07 上線二十件（賽門：「先上線」），同日他要求移除〈趙州狗子〉〈南泉斬貓〉，現在十八件。
// 原本是「公案六作」；二十件不全是公案，所以照來源性質分組，每組一行說明它是什麼、可信到哪裡。
// 頁名、分組與說明文字是 Claude Code 暫定的（賽門：「你先用相同原則判斷看看」），依點點給每件的 type 與她的界線
// （十牛圖是圖頌、維摩詰是佛典敘事、〈言與無言〉是當代策展，都不稱公案；傳承敘事不當實錄）。待點點覆核。
// 有卡的作品標題連到卡片；其餘站上還沒有卡，先只在這一頁。畫面不加編號。
import { href } from '../router.js';
import { h, view } from '../ui/dom.js';
import { usableWorks, workPiece } from './work-piece.js';

export const WORK_GROUPS = [
  { id: 'koan', title: '禪門公案與問答', note: '禪籍裡記下來的師徒問答與上堂的話。這些本子多是後人編集的；這裡讀的是禪門怎麼傳這些話，不是現場錄音。' },
  { id: 'lineage', title: '祖師傳承的故事', note: '達摩、惠能、迦葉的這幾個故事很有名，但都是後世禪門講述自己來歷時的敘事，不能當作當時的實錄。' },
  { id: 'oxherding', title: '十牛圖', note: '宋代以來，用牧牛的十幅圖來說修行的一個傳統；不是某一次真實的問答。這裡取頭尾兩幅，重新構圖。' },
  { id: 'sutra', title: '佛典裡的一段', note: '出自大乘經典《維摩詰所說經》，是經典的敘事，不是禪師的公案。' },
  { id: 'editorial', title: '參參的當代策展', note: '不是古代的故事，也不是哪一次歷史上的會面。是參參把兩種思想放在一起看的一件作品，內容還在研究中。' },
];

const piece = (w) =>
  workPiece(w, {
    heading: h('div', { class: 'work-piece__head' }, h('h3', { class: 'work-piece__title' }, w.node ? h('a', { href: href(`card/${w.node}`) }, w.name ?? '作品') : (w.name ?? '作品')), w.type && h('p', { class: 'work-piece__type small muted' }, w.type)),
  });

export async function koanWorks(ctx) {
  const works = usableWorks(ctx.visuals ? await ctx.visuals() : null);
  const known = new Set(WORK_GROUPS.map((g) => g.id));
  // 舊清單（沒有 group）配新程式時：全部照原順序排在第一組下面，不整頁空白
  const of = (g, i) => works.filter((w) => (known.has(w.group) ? w.group === g.id : i === 0));
  return view(
    'koan-works',
    '畫與故事',
    h('p', { class: 'btn-row' }, h('a', { class: 'btn btn--plain', href: href('paths') }, '← 參')),
    h('h1', { class: 'page-title' }, '畫與故事'),
    h('p', { class: 'lede' }, '十八件，各一幅畫、一段故事。畫是參參的創作試作，文字是轉述，都還是草稿。'),
    works.length
      ? WORK_GROUPS.map((g, i) => {
          const list = of(g, i);
          return list.length ? h('section', { class: 'work-group', 'aria-labelledby': `work-group-${g.id}` }, h('h2', { class: 'work-group__title', id: `work-group-${g.id}` }, g.title), h('p', { class: 'work-group__note muted' }, g.note), list.map(piece)) : null;
        })
      : h('p', { class: 'muted' }, '作品暫時讀不到。'),
  );
}
