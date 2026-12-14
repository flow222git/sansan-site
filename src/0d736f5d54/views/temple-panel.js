// 寺院卡片的專屬區塊：基本資料、參訪資訊、特色、不同性質的敘述、我的足跡。
// 參訪資訊：開放時間與預約條件會變動，預設不抄錄，只引導到確認過的官網；沒有官網就整段不顯示。
import { ACCOUNT_KINDS, ARTWORK_KINDS, COUNTRIES, DISPLAY_STATUS, FEATURE_KINDS, GARDEN_ELEMENTS, GARDEN_STYLES } from '../data/schema.js';
import { href } from '../router.js';
import { externalMapUrl } from '../temples/external-map.js';
import { h } from '../ui/dom.js';

const ext = (url, text) => h('a', { href: url, rel: 'noopener noreferrer', target: '_blank' }, text);

/** 基本資料與參訪資訊。沒有查核過的時間與預約條件一律不顯示，只引導到官網；連官網都沒有確認過，就不顯示這一段。 */
export function templeFacts(node) {
  const t = node.temple;
  const row = (label, value) => (value == null || value === '' ? null : [h('dt', null, label), h('dd', null, value)]);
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
          ? [ext(externalMapUrl(c), '在地圖上看'), !c.verified && h('span', { class: 'small muted' }, '（位置約略）')]
          : null,
      ),
      t.officialUrl &&
        row('官網', ext(t.officialUrl, '寺方官網')),
    ),
    (hasVisitInfo || t.officialUrl) && h('h2', { class: 'section-title' }, '參訪資訊'),
    hasVisitInfo
      ? h(
          'dl',
          { class: 'facts' },
          v.hours && row('開放時間', v.hours),
          v.reservation && row('預約', v.reservation),
          v.note && row('備註', v.note),
          row('資料來源', [ext(v.sourceUrl, '寺方公告'), h('span', { class: 'small muted' }, `　查核於 ${v.checkedAt}，之後可能已變動`)]),
        )
      : t.officialUrl && h('p', { class: 'notice' }, '開放時間、拜觀費用與預約條件會變動，這裡不抄錄。出發前請看', ext(t.officialUrl, '寺方官網'), t.officialUrlCheckedAt ? `（連結確認於 ${t.officialUrlCheckedAt}）。` : '。'),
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
  const row = (label, value) => (value == null || value === '' ? null : [h('dt', null, label), h('dd', null, value)]);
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

/**
 * 館藏作品的著錄：作者、年代、媒材、典藏單位、館藏編號、館方頁面、影像授權與 credit。
 * 館藏不等於正在展出：展出狀態只說館方頁面在查核那一天寫的，連日期一起說，不寫成現況。
 */
export function artworkFacts(node) {
  const a = node.artwork;
  const row = (label, value) => (value == null || value === '' ? null : [h('dt', null, label), h('dd', null, value)]);
  return h(
    'section',
    { class: 'temple-facts', 'aria-label': '作品資料' },
    h(
      'dl',
      { class: 'facts' },
      row('類別', ARTWORK_KINDS[a.kind]),
      row('作者', a.artistOfficial ? `${a.artist}（${a.artistOfficial}）` : a.artist),
      row('年代', a.date),
      row('媒材', a.medium),
      row('典藏', a.institution),
      row('館藏編號', a.objectNumber),
      row('指定', a.designation),
      row(a.linkOnly ? '官方頁面' : '館方頁面', ext(a.url, a.titleOfficial ?? '在官方網站看')),
      // 只放連結的：影像沒有開放授權，參參不放圖，也不仿作。
      row('影像', a.linkOnly ? ['參參不放圖：', a.imageNote, '要看作品，請到官方頁面。'] : [ext(a.licenseUrl, a.license), '，依', ext(a.policyUrl, a.policyLabel ?? '館方開放取用政策'), '。', a.imageNote]),
      row('Credit', a.credit),
    ),
    h(
      'p',
      { class: 'notice' },
      a.display ? `館方頁面於 ${a.display.checkedAt} 查核時標示${DISPLAY_STATUS[a.display.status]}。` : null,
      a.linkOnly ? '收藏不等於正在展出；寺院的寶物多半不常公開，要去看之前，請以官方當時的公告為準。' : '這是館藏，不等於正在展出；要去看之前，請以館方當時的公告為準。',
    ),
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
  const box = h('section', { class: 'footprint', 'aria-label': '我去過這裡' });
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
      h('h2', { class: 'section-title' }, '我去過這裡'),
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
