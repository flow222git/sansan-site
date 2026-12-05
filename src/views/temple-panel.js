// 寺院卡片的專屬區塊：基本資料、參訪資訊、特色、不同性質的敘述、我的足跡。
import { ACCOUNT_KINDS, COORDINATE_PRECISION, COUNTRIES, FEATURE_KINDS, GARDEN_ELEMENTS, GARDEN_STYLES } from '../data/schema.js';
import { href } from '../router.js';
import { externalMapUrl } from '../temples/projection.js';
import { h } from '../ui/dom.js';

const ext = (url, text) => h('a', { href: url, rel: 'noopener noreferrer', target: '_blank' }, text);
const pending = () => h('span', { class: 'muted' }, '待補');

/** 基本資料與參訪資訊。沒有查核過的時間與預約條件一律不顯示，只引導到官網。 */
export function templeFacts(node) {
  const t = node.temple;
  const row = (label, value) => [h('dt', null, label), h('dd', null, value ?? pending())];
  const c = t.coordinates;
  const v = t.visit ?? {};
  const hasVisitInfo = Boolean(v.hours || v.reservation);
  return h(
    'section',
    { class: 'temple-facts', 'aria-label': '寺院資料' },
    h(
      'dl',
      { class: 'facts' },
      row('所在', [COUNTRIES[t.country], t.region, t.city].filter(Boolean).join('・')),
      row('宗派', t.school),
      row('法脈', t.lineage),
      t.mountainName && row('山號', t.mountainName),
      row('創建', t.founded?.text),
      row(
        '位置',
        c
          ? [
              `${COORDINATE_PRECISION[c.precision]}${c.verified ? '' : '（未查核，不能用來導航）'}　`,
              ext(externalMapUrl(c), '在 OpenStreetMap 開啟'),
            ]
          : null,
      ),
      row(
        '官網',
        t.officialUrl
          ? [ext(t.officialUrl, t.officialUrl), t.officialUrlCheckedAt && h('span', { class: 'small muted' }, `　確認於 ${t.officialUrlCheckedAt}`)]
          : null,
      ),
    ),
    h('h2', { class: 'section-title' }, '參訪資訊'),
    hasVisitInfo
      ? h(
          'dl',
          { class: 'facts' },
          v.hours && row('開放時間', v.hours),
          v.reservation && row('預約', v.reservation),
          v.note && row('備註', v.note),
          row('資料來源', [ext(v.sourceUrl, '寺方公告'), h('span', { class: 'small muted' }, `　查核於 ${v.checkedAt}，之後可能已變動`)]),
        )
      : h(
          'p',
          { class: 'notice' },
          '開放時間、拜觀費用與預約條件會變動，這裡沒有經過查核的資料，所以不顯示。',
          t.officialUrl ? ['請以', ext(t.officialUrl, '官網'), '為準。'] : '請以該寺官網為準。',
        ),
    (t.features ?? []).length > 0 && [
      h('h2', { class: 'section-title' }, '庭園、建築、藝術與禪修'),
      h(
        'ul',
        { class: 'feature-list prose' },
        t.features.map((f) => h('li', null, h('span', { class: 'badge badge--quiet' }, FEATURE_KINDS[f.kind]), ' ', f.text)),
      ),
    ],
  );
}

/** 庭園的基本資料。at 是所在寺院的索引資料（可為 null）。參訪資訊一律看寺院那一頁。 */
export function gardenFacts(node, at) {
  const g = node.garden;
  const row = (label, value) => [h('dt', null, label), h('dd', null, value ?? pending())];
  return h(
    'section',
    { class: 'temple-facts', 'aria-label': '庭園資料' },
    h(
      'dl',
      { class: 'facts' },
      row('樣式', GARDEN_STYLES[g.style]),
      row('所在', at ? h('a', { href: href(`card/${at.id}`) }, at.title) : null),
      row('作庭', g.designer),
      row('年代', g.period),
      row('構成元素', g.elements?.length ? g.elements.map((e) => GARDEN_ELEMENTS[e] ?? e).join('、') : null),
      row('平面構成', g.layout),
      row('觀看引導', g.viewing && [h('span', { class: 'badge badge--quiet' }, '策展引導'), ' ', g.viewing]),
    ),
    h('p', { class: 'notice' }, '能不能參觀、開放時間與預約條件，請看所在寺院的頁面，並以寺方公告為準。'),
  );
}

/** 敘述：依性質分開標示，讀者一眼看得出哪些是寺方說法、哪些是研究、哪些是傳說。任何類型的節點都可用。 */
export function accountsSection(node) {
  const accounts = node.accounts ?? [];
  if (!accounts.length) return null;
  return h(
    'section',
    { class: 'accounts' },
    h('h2', { class: 'section-title' }, '歷史與故事'),
    h('p', { class: 'small muted' }, '每一段都標明性質：寺院自述、歷史研究、傳說，或參參的策展詮釋。'),
    accounts.map((a) =>
      h(
        'div',
        { class: `account account--${a.kind}` },
        h('p', { class: 'account__kind' }, h('span', { class: 'badge' }, ACCOUNT_KINDS[a.kind])),
        a.title && h('h3', null, a.title),
        h('p', { class: 'prose' }, a.text),
        a.source && h('p', { class: 'small muted' }, `出處：${a.source}`),
      ),
    ),
  );
}

/** 我的足跡：私人紀錄，只存在這台裝置。 */
export async function footprintControl(ctx, node) {
  const box = h('section', { class: 'footprint', 'aria-label': '我的足跡' });
  async function draw() {
    const mine = await ctx.footprints.get(node.id);
    if (!mine) {
      box.replaceChildren(
        h(
          'button',
          {
            class: 'btn',
            type: 'button',
            onClick: async () => {
              await ctx.footprints.save(node.id);
              await draw();
              box.querySelector('input')?.focus();
            },
          },
          '我去過',
        ),
        h('span', { class: 'small muted' }, '　私人紀錄，只存在這台裝置'),
      );
      return;
    }
    const date = h('input', { id: 'fp-date', type: 'date', value: mine.visitedOn ?? '', max: new Date().toLocaleDateString('sv') });
    const note = h('textarea', { id: 'fp-note', rows: '3', maxlength: '2000' });
    note.value = mine.note;
    const status = h('span', { class: 'small muted', role: 'status' });
    box.replaceChildren(
      h('h2', { class: 'section-title' }, '我的足跡'),
      h('p', { class: 'small muted' }, '只存在這台裝置的瀏覽器裡，不會上傳。'),
      h('div', { class: 'field' }, h('label', { for: 'fp-date' }, '哪一天去的（可不填）'), date),
      h('div', { class: 'field' }, h('label', { for: 'fp-note' }, '留給自己的幾句話（可不填）'), note),
      h(
        'div',
        { class: 'btn-row' },
        h(
          'button',
          {
            class: 'btn',
            type: 'button',
            onClick: async () => {
              await ctx.footprints.save(node.id, { visitedOn: date.value || null, note: note.value });
              status.textContent = '已記下。';
            },
          },
          '記下',
        ),
        h(
          'button',
          {
            class: 'btn btn--plain',
            type: 'button',
            onClick: async () => {
              await ctx.footprints.remove(node.id);
              await draw();
            },
          },
          '移除這筆足跡',
        ),
        status,
      ),
    );
  }
  await draw();
  return box;
}
