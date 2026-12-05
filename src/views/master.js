// 禪室。先是一個可以靜下來的地方，再是對談：直接說，不必先選一位禪師。
// - 畫面只透過 ctx.engine 對談；目前是示範引擎，未接任何 AI，畫面上明標。
// - 對話只存在這個頁面的記憶體中，離開即消失，不寫入儲存，也不送往任何伺服器。
// - 景由使用者自己換（只記住選了哪一景）；程式不依對談內容換景，不自動輪播，沒有聲音，不要求等待或呼吸。
// - 「靜觀」把介面收起來只留景，隨時可以回來，對談還在。
// - 談過之後可以自願「化境」（src/views/transform.js）；那一塊也不讀、不存、不送對話。
import { href } from '../router.js';
import { h, view } from '../ui/dom.js';
import { SCENES, SCENE_BOX, nextScene, sceneMarks, sceneOrDefault } from '../zen/scenes.js';
import { transformPanel } from './transform.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
function svg(tag, attrs, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs ?? {})) if (value != null && value !== false) el.setAttribute(key, value);
  el.append(...children.flat(Infinity).filter(Boolean));
  return el;
}
const fromMark = (mark) => svg(mark.tag, mark.attrs, (mark.children ?? []).flat(Infinity).map(fromMark));

export async function master(ctx) {
  const { masters } = await ctx.fetchJson('prompts/zen-masters/roster.json');
  const messages = [];
  const demo = ctx.engine.isDemo;
  const kind = demo ? '示範回覆，非原話' : 'AI 模擬，不是真人';

  // ---- 景
  let scene = sceneOrDefault(await ctx.prefs.get('zenScene', null));
  const picture = svg('svg', { class: 'zen__picture', viewBox: `0 0 ${SCENE_BOX.w} ${SCENE_BOX.h}`, role: 'img' });
  const sceneName = h('span', { class: 'zen__scene-name' });
  function drawScene() {
    picture.replaceChildren(...sceneMarks(scene).map(fromMark));
    picture.setAttribute('aria-label', `禪境：${SCENES[scene].alt}`);
    sceneName.textContent = `景：${SCENES[scene].label}`;
  }
  const changeBtn = h(
    'button',
    {
      class: 'btn btn--plain',
      type: 'button',
      onClick: async () => {
        scene = nextScene(scene);
        drawScene();
        try {
          await ctx.prefs.set('zenScene', scene);
        } catch {
          /* 存不進去時，只是下次不記得選了哪一景 */
        }
      },
    },
    '換一景',
  );

  // ---- 靜觀：只留景。對談不會消失。
  const stillBtn = h('button', { class: 'btn btn--plain', type: 'button', 'aria-pressed': 'false', onClick: () => setStill(true) }, '靜觀');
  const backBtn = h('button', { class: 'btn zen__back', type: 'button', onClick: () => setStill(false) }, '回到對談');
  function setStill(on) {
    if (on) root.dataset.still = 'on';
    else delete root.dataset.still;
    stillBtn.setAttribute('aria-pressed', String(on));
    (on ? backBtn : stillBtn).focus({ preventScroll: true });
    if (on) root.scrollIntoView({ block: 'start' });
  }

  // ---- 選用：指定一位禪師的視角（次要，不是入口）
  const select = h('select', { id: 'master-who' }, h('option', { value: '' }, '不指定（預設）'), masters.map((m) => h('option', { value: m.id }, `${m.name}（${m.era}）`)));
  const nameOf = (id) => masters.find((m) => m.id === id)?.name ?? '';
  const about = h('p', { class: 'small muted', 'aria-live': 'polite' });
  function describe() {
    const m = masters.find((x) => x.id === select.value);
    if (!m) {
      about.replaceChildren('不指定時，回應不扮演任何一位禪師。');
      return;
    }
    about.replaceChildren(
      h('span', { class: 'badge badge--quiet' }, '研究設定・未驗證'),
      ` 這是依研究設定做的模擬視角，不是這位禪師本人。初步思想取向：${m.focus}。原典研究入口：${m.sources}。`,
      m.cardId && h('a', { href: href(`card/${m.cardId}`) }, '看這位的知識卡'),
    );
  }
  select.addEventListener('change', describe);
  describe();

  // ---- 對談：一段一段的文字，不是泡泡，也沒有頭像
  const log = h('div', { class: 'zen__log', role: 'log', 'aria-live': 'polite', 'aria-label': '這一次的對談' });
  const status = h('p', { class: 'small zen__status', role: 'status' });
  const input = h('textarea', { id: 'master-say', rows: '3', required: true });
  const send = h('button', { class: 'btn btn--primary', type: 'submit' }, '說');

  // ---- 化境：至少談過一來一回才出現；照護回覆之後不出現（先顧人，不把難受變成功課）。
  const artSlot = h('div', { class: 'art__slot' });
  const artBtn = h('button', { class: 'btn', type: 'button', 'aria-expanded': 'false' }, '化境：化作一詩、一畫、一庭');
  const closeArt = () => {
    artSlot.replaceChildren();
    artBtn.setAttribute('aria-expanded', 'false');
  };
  artBtn.addEventListener('click', () => {
    if (artSlot.childElementCount) {
      closeArt();
      return;
    }
    const panel = transformPanel(ctx, {
      getRole: () => nameOf(select.value),
      // 帶過去的只有使用者自己選的景，不是從對談裡讀出來的東西。
      initialMotifs: SCENES[scene].motif ? [SCENES[scene].motif] : null,
      onClose: () => {
        closeArt();
        artBtn.focus({ preventScroll: true });
      },
    });
    artSlot.replaceChildren(panel);
    artBtn.setAttribute('aria-expanded', 'true');
    panel.querySelector('input')?.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'start' });
  });
  function canTransform() {
    const lastReply = [...messages].reverse().find((m) => m.role === 'master');
    return messages.some((m) => m.role === 'user') && Boolean(lastReply) && !lastReply.failed && lastReply.notice !== 'care';
  }

  function draw() {
    artBtn.hidden = !canTransform();
    if (artBtn.hidden) closeArt();
    clearBtn.hidden = messages.length === 0;
    if (!messages.length) {
      log.replaceChildren(h('p', { class: 'zen__empty' }, '這裡很安靜。想說什麼，就說；不說也可以。'));
      return;
    }
    log.replaceChildren(
      ...messages.map((m) =>
        h(
          'div',
          { class: `zen__turn zen__turn--${m.role}` },
          h('small', null, m.role === 'user' ? '你' : `${m.masterId ? `${nameOf(m.masterId)}的視角・` : '回應・'}${kind}`),
          h('p', null, m.content),
        ),
      ),
    );
  }

  async function onSubmit(e) {
    e.preventDefault();
    const content = input.value.trim();
    if (!content) return;
    const masterId = select.value || null;
    messages.push({ role: 'user', content });
    input.value = '';
    draw();
    send.disabled = true;
    status.textContent = '正在回應……';
    try {
      const reply = await ctx.engine.reply({ masterId, messages });
      messages.push({ role: 'master', masterId, content: reply.content, notice: reply.notice ?? null });
      status.textContent = reply.notice === 'care' || !demo ? '' : '這是示範回覆：固定的幾句現代擬寫，沒有接 AI。';
    } catch (error) {
      messages.push({ role: 'master', masterId, content: `（禪室暫時無法回應：${error.message}）`, failed: true });
      status.textContent = '這一次沒有得到回應。你說的話還在，可以再說一次。';
    }
    send.disabled = false;
    draw();
    log.lastElementChild?.scrollIntoView({ block: 'nearest' });
    input.focus({ preventScroll: true });
  }

  const clearBtn = h(
    'button',
    {
      class: 'btn btn--plain',
      type: 'button',
      onClick: () => {
        messages.length = 0;
        status.textContent = '對談清空了。';
        draw();
        input.focus({ preventScroll: true });
      },
    },
    '清空對談',
  );

  const root = view(
    'master',
    '禪室',
    h(
      'div',
      { class: 'zen__head' },
      h('p', { class: 'eyebrow' }, '禪室'),
      h('h1', { class: 'page-title' }, '坐一會兒'),
      h('p', { class: 'lede' }, '可以看著這一景，什麼都不做；也可以說說話。'),
    ),
    h(
      'figure',
      { class: 'zen__scene' },
      h('div', { class: 'zen__frame' }, picture),
      h('figcaption', { class: 'zen__scene-bar small' }, sceneName, changeBtn, stillBtn, backBtn),
    ),
    h(
      'div',
      { class: 'zen__body' },
      h(
        'p',
        { class: 'notice' },
        demo
          ? '這是示範對談：尚未接上 AI，回覆是固定的幾句現代擬寫提問，不是任何禪師的原話，也不代表其思想。'
          : '回應由 AI 模擬，不是真人，也不是宗門老師。',
        ' 對談不會被保存，離開此頁即消失。若你正經歷明顯的身心不適，請尋求適當的老師或專業協助。',
      ),
      log,
      h(
        'form',
        { class: 'zen__form', onSubmit },
        h('div', { class: 'field', style: 'max-width:none' }, h('label', { for: 'master-say' }, '你想說的'), input),
        status,
        h('div', { class: 'btn-row' }, send, clearBtn, artBtn),
        h(
          'details',
          { class: 'zen__who' },
          h('summary', null, '想從某一位禪師的視角談（選用）'),
          h('div', { class: 'field' }, h('label', { for: 'master-who' }, '視角'), select),
          about,
        ),
      ),
      artSlot,
    ),
  );
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.dataset.still) setStill(false);
  });
  drawScene();
  draw();
  return root;
}
