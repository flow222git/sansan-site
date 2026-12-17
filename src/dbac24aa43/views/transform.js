// 化境：一席對談之後，自願把它化作一詩、一畫、一庭。禪室裡的一塊面板。
// - 本機示範：不讀對談內容、不送出任何資料、不存對談。意象由使用者自己選。
// - 不自動收藏：要按「收進化境集」才會留下；不按，離開就沒有了。
// - 不是心理評估，也不評定修行；沒有分數。
import { CONTRASTS, MAX_MOTIFS, MAX_NOTE, MAX_THEME, MODES, MOTIFS, MOVEMENTS, SPACINGS, TEXTURES, defaultBrief, describeBrief, sanitizeBrief } from '../art/brief.js';
import { freshSeed, poemFromText } from '../art/engine.js';
import { MAX_TITLE } from '../personal/artworks.js';
import { href } from '../router.js';
import { h } from '../ui/dom.js';
import { modeLabel, openInMyGarden, today, workNode } from './art-view.js';

let uid = 0;

/**
 * getRole()：現在選的是哪一位禪師的模擬角色（名字；沒有指定是空字串）。onClose：收起面板時呼叫。
 * initialMotifs：一開始先勾上的意象（禪室裡使用者自己選的那一景）；不是從對談讀出來的。
 */
export function transformPanel(ctx, { getRole, onClose, initialMotifs = null }) {
  const n = (uid += 1);
  let brief = sanitizeBrief({ ...defaultBrief(), ...(initialMotifs && { motifs: initialMotifs }) });
  /** 目前排出來、還沒決定去留的作品：mode → { seed, work }。 */
  const drafts = new Map();

  const status = h('p', { class: 'small art__status', role: 'status' });
  const say = (...parts) => status.replaceChildren(...parts);
  const summary = h('p', { class: 'small muted art__summary', 'aria-live': 'polite' });
  const results = h('div', { class: 'art__results' });

  // ---- 意象摘要（使用者自己選）
  const theme = h('input', { id: `art-theme-${n}`, type: 'text', maxlength: MAX_THEME, autocomplete: 'off' });
  const note = h('textarea', { id: `art-note-${n}`, rows: '2', maxlength: MAX_NOTE });
  const motifBoxes = Object.entries(MOTIFS).map(([key, label]) => {
    const box = h('input', { type: 'checkbox', value: key });
    box.checked = brief.motifs.includes(key);
    return { box, label: h('label', { class: 'art__choice' }, box, label) };
  });
  const radios = (name, table, legend) => {
    const inputs = Object.entries(table).map(([key, label]) => {
      const input = h('input', { type: 'radio', name: `art-${name}-${n}`, value: key });
      input.checked = brief[name] === key;
      return h('label', { class: 'art__choice' }, input, label);
    });
    return h('fieldset', { class: 'art__set', 'data-field': name }, h('legend', null, legend), inputs);
  };
  const sets = [radios('movement', MOVEMENTS, '動靜'), radios('spacing', SPACINGS, '疏密'), radios('texture', TEXTURES, '質感'), radios('contrast', CONTRASTS, '濃淡')];

  function readBrief() {
    const chosen = (set) => set.querySelector('input:checked')?.value;
    brief = sanitizeBrief({
      theme: theme.value,
      note: note.value,
      motifs: motifBoxes.filter((m) => m.box.checked).map((m) => m.box.value),
      ...Object.fromEntries(sets.map((set) => [set.dataset.field, chosen(set)])),
    });
    // 最多三個意象：選滿之後，其他的先不能勾。
    const full = brief.motifs.length >= MAX_MOTIFS;
    for (const m of motifBoxes) m.box.disabled = full && !m.box.checked;
    summary.textContent = `你選的是——${describeBrief(brief)}。`;
  }
  const form = h(
    'div',
    { class: 'art__brief' },
    h('div', { class: 'field' }, h('label', { for: theme.id }, '題（可不填）'), theme),
    h('fieldset', { class: 'art__set' }, h('legend', null, `意象（最多 ${MAX_MOTIFS} 個）`), motifBoxes.map((m) => m.label)),
    sets,
    h('div', { class: 'field' }, h('label', { for: note.id }, '自填一念（可不填；只會跟著你收下的作品）'), note),
  );
  form.addEventListener('input', readBrief);
  form.addEventListener('change', readBrief);

  // ---- 作品
  async function make(mode, seed = freshSeed()) {
    readBrief();
    try {
      const made = await ctx.artEngine.generate({ mode, creativeBrief: brief, seed });
      drafts.set(mode, { seed: made.seed, work: made.work, brief: made.brief });
      return true;
    } catch (error) {
      say(`${modeLabel(mode)}沒有排出來：${error.message}`);
      return false;
    }
  }

  function card(mode) {
    const draft = drafts.get(mode);
    const title = h('input', { type: 'text', maxlength: MAX_TITLE, autocomplete: 'off', 'aria-label': `${modeLabel(mode)}的題名（可不填）`, placeholder: '題名（可不填）' });
    const role = getRole();
    const keepRole = h('input', { type: 'checkbox' });
    keepRole.checked = true;
    // 詩可以直接改字；收下來的是改過的版本。
    const poemText = mode === 'poem' && h('textarea', { class: 'art__poem-edit', rows: String(draft.work.lines.length + 1), 'aria-label': '這首詩的文字，可以改' });
    if (poemText) poemText.value = draft.work.lines.join('\n');

    const save = h('button', { class: 'btn btn--primary', type: 'button' }, '留下來');
    save.addEventListener('click', async () => {
      const work = poemText ? poemFromText(poemText.value) : draft.work;
      if (!work) {
        say('這首詩現在是空的，沒有東西可以收。');
        return;
      }
      try {
        await ctx.artworks.add({ mode, work, brief: { ...draft.brief, note: note.value }, seed: draft.seed, title: title.value, madeOn: today(), role: keepRole.checked ? role : '' });
        save.disabled = true;
        save.textContent = '已收下';
        say(`${modeLabel(mode)}收下了，放在`, h('a', { href: href('works') }, '山房'), '裡（私人，只在這台裝置）。');
      } catch (error) {
        say(error.message);
      }
    });
    const again = h('button', { class: 'btn', type: 'button' }, '換一境');
    again.addEventListener('click', async () => {
      if (await make(mode)) {
        draw();
        say(`${modeLabel(mode)}換了一境。`);
        results.querySelector(`[data-mode="${mode}"] .btn`)?.focus({ preventScroll: true });
      }
    });
    const drop = h('button', { class: 'btn btn--plain', type: 'button' }, '放下');
    drop.addEventListener('click', () => {
      drafts.delete(mode);
      draw();
      say(`${modeLabel(mode)}放下了。`);
      makeBtns[0].focus({ preventScroll: true });
    });
    const edit =
      mode === 'garden' &&
      h('button', { class: 'btn', type: 'button', onClick: () => openInMyGarden(ctx, draft.work.garden, { leaving: '離開禪室後，這段對談不會留下。' }) }, '另開編輯');

    return h(
      'article',
      { class: 'art__card', 'data-mode': mode },
      h('h3', { class: 'art__heading' }, modeLabel(mode), h('span', { class: 'badge' }, '本機示範・參參現代創作')),
      mode === 'poem' ? poemText : h('div', { class: `art__frame art__frame--${mode} paper` }, workNode(mode, draft.work)),
      mode === 'poem' && h('p', { class: 'small muted' }, '現代擬寫的示範短詩，不是任何禪師的話。可以直接改。'),
      h('div', { class: 'art__keep' }, title, role && h('label', { class: 'art__choice small' }, keepRole, `記下模擬角色：${role}`)),
      h('div', { class: 'btn-row' }, again, edit, save, drop),
    );
  }

  function draw() {
    results.replaceChildren(...Object.keys(MODES).filter((m) => drafts.has(m)).map(card));
  }

  const makeBtns = [
    ...Object.entries(MODES).map(([mode, label]) =>
      h('button', { class: 'btn', type: 'button', 'data-make': mode, onClick: async () => (await make(mode)) && (draw(), say(`成了${label}。還沒有收下。`)) }, `成${label}`),
    ),
    h(
      'button',
      {
        class: 'btn',
        type: 'button',
        'data-make': 'all',
        onClick: async () => {
          const done = [];
          for (const mode of Object.keys(MODES)) if (await make(mode)) done.push(MODES[mode]);
          draw();
          if (done.length) say(`成了${done.join('、')}。都還沒有收下。`);
        },
      },
      '三者都要',
    ),
  ];
  const close = h('button', { class: 'btn btn--plain', type: 'button', onClick: () => onClose?.() }, '不做了，收起來');

  readBrief();
  return h(
    'section',
    { class: 'art', 'aria-label': '排一件作品' },
    h('h3', { class: 'section-title' }, '排一件作品'),
    h('p', { class: 'lede' }, '一席對談，化作一詩、一畫、一庭。想做才做，不做也沒關係。'),
    h(
      'p',
      { class: 'notice' },
      '這是本機示範，沒有接 AI：它不會讀你的對談內容，也不會送出或保存任何對話。意象由你自己選，作品是用固定的詞句與構圖規則排出來的「參參現代創作」，不是任何禪師的作品，也不是對你的評估。',
    ),
    form,
    summary,
    h('div', { class: 'btn-row art__make' }, makeBtns, close),
    status,
    results,
  );
}
