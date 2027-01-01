// 「映照」段落（決策 P13）：收在原文下面，預設只露出一句話。沒有映照的頁面回傳空陣列，什麼都不多。
import { h } from '../ui/dom.js';
import { RELATIONS, SCHOOLS, mirrorsFor } from '../reading/mirrors.js';

const voice = (v, plain = true) => [
  plain && h('div', { class: 'mirror__plain' }, v.plain.map((p) => h('p', null, p))),
  h('blockquote', { lang: 'zh-Hant' }, v.quote),
  h('p', { class: 'mirror__origin small muted' },
    h('span', { class: 'badge badge--quiet' }, SCHOOLS[v.school]), ' ',
    h('a', { href: v.sourceUrl, target: '_blank', rel: 'noopener noreferrer' }, v.origin)),
  v.note && h('p', { class: 'small muted' }, v.note),
];

/**
 * 一組映照。school：頁面已經用圖和短句說過這一家（src/views/angle.js），它的原文就排最前面，不再重複白話。
 */
export function mirrorBlock(m, { className = 'story-original', school = null } = {}) {
  const voices = school ? [...m.voices].sort((a, b) => (b.school === school) - (a.school === school)) : m.voices;
  return h('details', { class: `${className} mirror`.trim(), 'data-mirror': m.id, 'data-no-phrase': '' },
    h('summary', null, school ? '讀原文' : h('span', null, '映照', h('span', { class: 'mirror__lead' }, m.lead))),
    voices.map((v) => voice(v, v.school !== school)),
    h('dl', { class: 'mirror__compare' },
      h('dt', null, '像的地方'), h('dd', null, m.alike),
      h('dt', null, '不一樣的地方'), h('dd', null, m.differs)),
    m.question && h('p', { class: 'mirror__question' }, m.question),
    h('p', { class: 'small muted' }, `${RELATIONS[m.relation]}。白話與比較是參參寫的${m.reviewStatus === 'verified' ? '' : '草稿，還在核對'}。`));
}

/** className 讓它跟所在頁面的收合段落長得一樣。 */
export const mirrorBlocks = (kind, id, className) => mirrorsFor(kind, id).map((m) => mirrorBlock(m, { className }));
