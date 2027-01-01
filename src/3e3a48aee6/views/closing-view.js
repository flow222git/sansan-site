// 禪室的「今日至此」：一句收束語，加上一件作品（詩、畫、庭，由收束的一方決定）。
// 沒有表單、沒有參數、沒有媒介選單。主動作只有「留下」；也可以再談一會，或就此別過。
// 作品一律由本機的固定形狀畫出來（src/art/），不顯示任何來自模型的標記。
// 只有按下「留下」才會把作品存到這台裝置的化境集；對談本身不存。
import { MODES } from '../art/brief.js';
import { sanitizeWork } from '../art/engine.js';
import { href } from '../router.js';
import { h } from '../ui/dom.js';
import { closingBrief } from '../zen/closing.js';
import { today, workNode } from './art-view.js';

const PARTS = { poem: ['poem'], print: ['print'], garden: ['garden'], 'poem-print': ['poem', 'print'], none: [] };

/** 依收束排出要顯示的作品：[{ mode, work, brief, seed }]。詩用收束裡的詩；畫與庭由創作引擎依同一份參數排。 */
export async function closingWorks(artEngine, closing) {
  const brief = closingBrief(closing);
  const works = [];
  for (const mode of PARTS[closing.medium] ?? []) {
    if (mode === 'poem') {
      const work = sanitizeWork('poem', { lines: closing.poem ?? [] });
      if (work) works.push({ mode, work, brief, seed: closing.seed });
    } else {
      const made = await artEngine.generate({ mode, creativeBrief: brief, seed: closing.seed });
      works.push({ mode, work: made.work, brief: made.brief, seed: made.seed });
    }
  }
  return works;
}

/**
 * closing：整理過的收束。works：closingWorks 的結果。isDemo：是不是示範（沒有接 AI）。
 * getRole()：指定的禪師視角（沒有是空字串）。onBack：再談一會。onLeave：就此別過。
 */
export function closingPanel(ctx, { closing, works, isDemo, getRole, onBack, onLeave }) {
  const status = h('p', { class: 'small zen__status', role: 'status' });
  const keepBtn = h('button', { class: 'btn btn--primary', type: 'button', 'aria-describedby': 'closing-save-note' }, '留下');
  const saveNote = h(
    'p',
    { id: 'closing-save-note', class: 'small muted' },
    ctx.sync?.signedIn ? '「留下」會把作品存到這台裝置，並同步到你的帳號。' : ctx.store.persistent ? '「留下」只把作品存到這台裝置。' : '「留下」只會在這次瀏覽暫存作品。',
    '作品可能保留其中可見的對談片段，匯出時也會一併帶走。完整對談不會儲存。',
  );
  keepBtn.addEventListener('click', async () => {
    keepBtn.disabled = true;
    try {
      for (const item of works) {
        await ctx.artworks.add({ mode: item.mode, work: item.work, brief: { ...item.brief, theme: '' }, seed: item.seed, madeOn: today(), role: getRole() });
      }
      keepBtn.hidden = true;
      saveNote.hidden = true;
      status.replaceChildren(ctx.store.persistent ? '作品已留在這台裝置的' : '作品已暫存在這次瀏覽的', h('a', { href: href('works') }, '山房'), '。');
    } catch (error) {
      keepBtn.disabled = false;
      status.textContent = `沒有留下來：${error.message}`;
    }
  });
  keepBtn.hidden = works.length === 0;

  const source = closing.care
    ? null
    : isDemo
      ? '本機示範，沒有接 AI。這句話和作品由字詞比對及固定的句子、形狀排出。'
      : '現代 AI 創作，不是任何禪師的話或作品，也不是對你的評估。';
  const basis =
    closing.care || !closing.evidence.length
      ? null
      : closing.imagery === 'dialogue'
        ? `取自你說的：「${closing.evidence.map((e) => e.quote).join('」「')}」`
        : `從你說的「${closing.evidence[0].quote}」想到的意象；意象是創作，不是你說過的話。`;

  const panel = h(
    'section',
    { class: 'zen__closing', 'aria-label': '今日至此' },
    h('p', { class: 'zen__closing-line', tabindex: '-1' }, closing.closingLine),
    works.map((item) => h('div', { class: `art__frame art__frame--${item.mode} zen__closing-work${item.mode === 'poem' ? '' : ' paper'}`, 'aria-label': MODES[item.mode] }, workNode(item.mode, item.work))),
    basis && h('p', { class: 'small muted zen__closing-basis' }, basis),
    source && h('p', { class: 'small muted' }, source),
    works.length > 0 && saveNote,
    status,
    h(
      'div',
      { class: 'btn-row' },
      keepBtn,
      h('button', { class: 'btn', type: 'button', onClick: onBack }, '再談一會'),
      h('button', { class: 'btn btn--plain', type: 'button', onClick: onLeave }, '就此別過'),
    ),
  );
  return panel;
}
