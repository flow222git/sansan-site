// 禪室。畫面只透過 ctx.engine 對談；目前是示範引擎，未接任何 AI。
// 對話只存在這個頁面的記憶體中，離開即消失，不寫入儲存，也不送往任何伺服器。
import { href } from '../router.js';
import { h, view } from '../ui/dom.js';

export async function master(ctx) {
  const { masters } = await ctx.fetchJson('prompts/zen-masters/roster.json');
  const messages = [];
  const log = h('div', { class: 'chat__log', role: 'log', 'aria-live': 'polite', 'aria-label': '對談紀錄' });
  const select = h(
    'select',
    { id: 'master-who' },
    masters.map((m) => h('option', { value: m.id }, `${m.name}（${m.era}）`)),
  );
  const input = h('textarea', { id: 'master-say', rows: '3', required: true });
  const send = h('button', { class: 'btn', type: 'submit' }, '說');
  const nameOf = (id) => masters.find((m) => m.id === id)?.name ?? id;
  const about = h('p', { class: 'small muted', 'aria-live': 'polite' });
  function describe() {
    const m = masters.find((x) => x.id === select.value);
    about.replaceChildren(
      h('span', { class: 'badge badge--quiet' }, '研究設定・未驗證'),
      ` 初步思想取向：${m.focus}。原典研究入口：${m.sources}。`,
      m.cardId && h('a', { href: href(`card/${m.cardId}`) }, '看這位的知識卡'),
    );
  }
  select.addEventListener('change', describe);
  describe();

  function draw() {
    if (!messages.length) {
      log.replaceChildren(h('p', { class: 'chat__empty' }, '禪室裡很安靜。想說什麼，就說。'));
      return;
    }
    log.replaceChildren(
      ...messages.map((m) =>
        h(
          'div',
          { class: `chat__msg chat__msg--${m.role}` },
          h('small', null, m.role === 'user' ? '你' : `${nameOf(m.masterId)}・${ctx.engine.isDemo ? '示範回覆，非原話' : 'AI 模擬'}`),
          m.content,
        ),
      ),
    );
  }

  async function onSubmit(e) {
    e.preventDefault();
    const content = input.value.trim();
    if (!content) return;
    const masterId = select.value;
    messages.push({ role: 'user', content });
    input.value = '';
    draw();
    send.disabled = true;
    try {
      const reply = await ctx.engine.reply({ masterId, messages });
      messages.push({ role: 'master', masterId, content: reply.content });
    } catch (error) {
      messages.push({ role: 'master', masterId, content: `（禪室暫時無法回應：${error.message}）` });
    }
    send.disabled = false;
    draw();
    input.focus();
  }

  draw();
  return view(
    'master',
    '問問禪師',
    h('p', { class: 'eyebrow' }, '問禪室'),
    h('h1', { class: 'page-title' }, '問問禪師'),
    h(
      'p',
      { class: 'notice' },
      ctx.engine.isDemo
        ? '這是示範對談：尚未接上 AI，回覆是固定的幾句現代擬寫提問，不是任何禪師的原話，也不代表其思想。'
        : '對談由 AI 模擬，不是真人，也不是宗門老師。',
      ' 對話不會被保存，離開此頁即消失。若你正經歷明顯的身心不適，請尋求適當的老師或專業協助。',
    ),
    h(
      'form',
      { class: 'chat', onSubmit },
      h('div', { class: 'field' }, h('label', { for: 'master-who' }, '想問哪一位'), select),
      about,
      log,
      h('div', { class: 'field', style: 'max-width:none' }, h('label', { for: 'master-say' }, '你想說的'), input),
      h(
        'div',
        { class: 'btn-row' },
        send,
        h(
          'button',
          {
            class: 'btn btn--plain',
            type: 'button',
            onClick: () => {
              messages.length = 0;
              draw();
            },
          },
          '清空對話',
        ),
      ),
    ),
  );
}
