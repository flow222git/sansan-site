// 禪室。先是一個可以靜下來的地方，再是對談：直接說，不必先選一位禪師。
// - 畫面只透過 ctx.engine 對談與收束；沒有接 AI 時是示範引擎，畫面上明標。
// - 對話只存在這個頁面的記憶體中，離開即消失，不寫入儲存。示範引擎不送出任何東西；
//   接上後端時（HTTP 引擎）第一次送出前會告知並取得同意，只問一次。
// - 景後面接著幾幅「畫與故事」的畫（賽門 2026-12-07；名單在 src/zen/sit-works.js）：一樣自己換，畫是靜的、不帶動靜。
// - 五個景是精繪、會慢慢動的圖（賽門 2026-12-08，src/zen/sit-scenes.js）：嵌進頁面才會動，
//   動得很慢、大半時間是靜的，沒有閃、沒有聲音；「減少動態」時不動。
// - 「境」把景與畫全部列出來讓人自己挑（賽門 2026-12-08：「坐一會兒的情境都列出來讓使用者自己選擇」）。
//   第一次來時是打開的；挑了一個就收起來。景旁只留「境」與「靜觀」兩個按鈕
//   （賽門 2026-12-08：「留下全部的景，改成 境，然後靜觀也留下，換一景跟停住動態拿掉」）。
// - 景由使用者自己換（只記住選了哪一景）；程式不依對談內容換景，不自動輪播，沒有聲音，不要求等待或呼吸。
// - 「靜觀」把介面收起來只留景，隨時可以回來，對談還在。
// - 「今日至此」（Issue #13）：一個動作收束這一次對談——一句話，加上一件作品，由收束的一方決定是詩、畫還是庭。
//   沒有表單。可以留下、再談一會，或就此別過；不留下也可以結束。照護回覆之後不做成作品。
// - 帶著一問進來（Issue #14，?from=<名單上的節點 ID>）：景旁顯示那張卡的參參提問；可以靜觀，也可以什麼都不說就別過，
//   別過回到那張卡，不產生作品、不收藏。問題只顯示，不預填、不送出。一般入口不顯示。
//   那張卡若是在入庭時走近石組讀到的，另有「回到庭中」直接回原本那座庭（Issue #15）。
// - 一問多參（Issue #15，選用）：得到回應之後，可以請另外幾位的視角就同一句話各回一句。
//   這些回應只並列在旁邊，不進對談、不影響收束；照護情境不提供。示範引擎回的是固定擬寫，畫面明標。
// - Gen Zen 對談試玩版（決策 E105，旗標關閉）：只有開過本機開關的瀏覽器，對談區換成 src/views/genzen-trial.js。
//   對使用者叫「阿仍」。按了「我知道了」進對談版面（data-talking，第一百一十三輪）：佔滿可見範圍的固定版面，
//   跟著 visualViewport 走（手機鍵盤出來時景仍在最上面、輸入列貼在鍵盤上方）。
import { editNote } from './notes.js';
import { conversationEngine } from '../reading/session.js';
import { href } from '../router.js';
import { h, view } from '../ui/dom.js';
import { fromMark, svg } from '../ui/svg.js';
import { ambientMarks } from '../zen/ambient.js';
import { SCENES, SCENE_BOX, sceneMarks } from '../zen/scenes.js';
import { cleanSvg, sitScene } from '../zen/sit-scenes.js';
import { sitOrder, sitOrDefault, sitWorks } from '../zen/sit-works.js';
import { needsCare } from '../zen/closing.js';
import { arrivedFromCard, gardenOrigin, markReturning, sitSource } from '../zen/sit.js';
import { closingPanel, closingWorks } from './closing-view.js';
import { workFrame, usableWorks } from './work-piece.js';
import { createTrialSession } from '../zen/genzen-trial.js';
import { followViewport, trialTalk } from './genzen-trial.js';

export async function master(ctx, route = { query: {} }) {
  const fromId = sitSource(route.query?.from);
  const fromNode = fromId ? await ctx.repo.getNode(fromId) : null;
  const carried = fromNode?.inquiry ? fromNode : null;
  const cameFromCard = carried ? arrivedFromCard(carried.id) : false;
  const fromGarden = carried ? gardenOrigin(carried.id) : false;
  const { masters } = await ctx.fetchJson('prompts/zen-masters/roster.json');
  const messages = [];
  const demo = ctx.engine.isDemo;
  const remote = ctx.engine.id === 'http';
  const kind = demo ? '示範回覆，非原話' : 'AI 模擬，不是真人';
  // 對談只在接上後端時開放。沒有後端的示範引擎（公開的靜態網站）只會回固定的句子，
  // 對認真說話的人沒有用處，所以那時禪室只留靜觀（決策 E50）。本機接測試服務時仍然開放，方便開發。
  const talkOpen = !demo || remote;
  // Gen Zen 對談試玩版（決策 E105）：只有開過本機開關的瀏覽器，ctx.genzenTrial 才有東西。
  // 開著時對談區換成試玩版（每次進來新開一席，只在記憶體）；沒開時這一頁和原本一模一樣。
  const trialView = ctx.genzenTrial?.engine ? trialTalk(createTrialSession(conversationEngine(ctx.genzenTrial.engine)), {
    onTalk: () => startTalking(),
    onNotes: ctx.notes && ((button, turns) => {
      const source = { id: 'master', kind: 'master', title: '坐一會兒' };
      editNote(ctx, button, source, { turns });
    }),
  }) : null;
  const trial = trialView?.el ?? null;
  // 對談版面：按了「我知道了」之後。頁面本身不捲，紀錄區自己捲；離開這一頁就停。
  function startTalking() {
    if (root.dataset.talking) return;
    root.dataset.talking = 'on';
    followViewport(root, trialView.input);
  }

  // ---- 景
  // 作品清單讀不到時就只有原本的景
  const paintings = sitWorks(usableWorks(await ctx.visuals().catch(() => null)));
  const saved = await ctx.prefs.get('zenScene', null);
  // 從指定景的連結進來，只改這一次的取景。仍要親自選境才會記住。
  const requested = route.query?.scene;
  let scene = sitScene(requested) ? requested : sitOrDefault(saved, paintings);
  const picture = svg('svg', { class: 'zen__picture', viewBox: `0 0 ${SCENE_BOX.w} ${SCENE_BOX.h}`, role: 'img' });
  // 精繪的景：讀一次原文就記著，每次換回來重新嵌一份
  const live = h('div', { class: 'zen__live', hidden: true });
  const sceneText = new Map();
  async function sceneArt(id) {
    const art = sitScene(id);
    if (!art) return null;
    try {
      // 山景新增了枝梢和飛鳥圖層。避免剛看過舊版的人沿用瀏覽器裡的靜態樹冠。
      const source = id === 'mountain' ? art.file + '?v=wind-1' : art.file;
      if (!sceneText.has(id)) sceneText.set(id, await ctx.fetchText(source));
      const el = cleanSvg(sceneText.get(id), (text) => new DOMParser().parseFromString(text, 'image/svg+xml'));
      if (!el) return null;
      el.setAttribute('class', 'zen__picture zen__art');
      el.setAttribute('aria-label', `禪境：${art.alt}`);
      return document.importNode(el, true);
    } catch {
      return null;
    }
  }
  function drawWoodcut() {
    // 景，加上一點小動靜（一隻鳥、一片葉、一縷雲……動一陣就靜下來；決策 E75）。精繪的圖讀不到時才用。
    live.hidden = true;
    picture.toggleAttribute('hidden', false);
    picture.replaceChildren(...[...sceneMarks(scene), ...ambientMarks(scene)].map(fromMark));
    picture.setAttribute('aria-label', `禪境：${SCENES[scene].alt}`);
  }
  let drawing = 0;
  // 畫：和景共用同一個框；圖、要動的那一塊、疊層由 workFrame 組（決策 E104）。圖讀不出來就回到預設的景。
  const painting = h('div', { class: 'zen__picture zen__painting', hidden: true });
  const paintingNote = h('p', { class: 'small muted zen__painting-note', hidden: true });
  const sceneName = h('span', { class: 'zen__scene-name' });
  // 「減少動態」下只在使用者主動選擇播放後動起來，狀態只留在這次選的山景。
  const windBtn = h('button', {
    type: 'button', class: 'btn btn--plain zen__wind', hidden: true,
    onClick: () => wind(live.dataset.mountain === 'play' ? 'paused' : 'play'),
  }, '播放');
  function wind(state) {
    if (state) live.dataset.mountain = state;
    else delete live.dataset.mountain;
    windBtn.hidden = !state;
    windBtn.textContent = state === 'play' ? '暫停' : '播放';
    windBtn.setAttribute('aria-label', windBtn.textContent + '山景動態');
    const offer = state === 'auto' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    stillBtn.textContent = offer ? '▷ 靜觀' : '靜觀';
    stillBtn.setAttribute('aria-label', offer ? '靜觀並播放山景動態' : '靜觀');
  }
  function drawScene() {
    wind(scene === 'mountain' ? 'auto' : null);
    const turn = ++drawing;
    const work = paintings.find((w) => w.id === scene);
    picture.toggleAttribute('hidden', true);
    painting.hidden = !work;
    paintingNote.hidden = !work;
    if (!work) painting.replaceChildren();
    for (const b of chooser.querySelectorAll('.zen__choice')) b.setAttribute('aria-pressed', String(b.dataset.id === scene));
    if (work) {
      picture.replaceChildren();
      live.hidden = true;
      live.replaceChildren();
      painting.replaceChildren(workFrame(work, { onError: () => { scene = sitOrDefault(null, paintings); drawScene(); } }));
      sceneName.textContent = `畫：${work.name ?? ''}`;
      paintingNote.replaceChildren(`${work.label ?? '參參原創'}　`, h('a', { href: href('koans') }, '畫與故事'));
      return;
    }
    sceneName.textContent = `景：${SCENES[scene].label}`;
    // 先留出圖的位置（不跳動），讀到了才放進去；讀不到退回黑白版畫
    live.hidden = false;
    live.replaceChildren();
    const id = scene;
    sceneArt(id).then((el) => {
      if (turn !== drawing) return;
      if (el) live.replaceChildren(el);
      else {
        wind(null);
        drawWoodcut();
      }
    });
  }
  // 減少動態時預設靜止，山景可以主動播放。
  const frame = h('div', { class: 'zen__frame paper' }, picture, painting, live);

  // ---- 境：景與名單上的畫都列出來，自己挑（換景只在這裡）
  async function choose(id) {
    scene = id;
    drawScene();
    showChooser(false);
    if (root.dataset.talking) return saveScene(); // 對談版面：景本來就在最上面，不捲整頁
    frame.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    await saveScene();
  }
  async function saveScene() {
    try {
      await ctx.prefs.set('zenScene', scene);
    } catch {
      /* 存不進去時，只是下次不記得選了哪一景 */
    }
  }
  const choice = (id) => {
    const work = paintings.find((w) => w.id === id);
    const src = work ? work.file : sitScene(id)?.file;
    return h(
      'li',
      {},
      h(
        'button',
        { class: 'zen__choice', type: 'button', 'data-id': id, 'aria-pressed': String(id === scene), onClick: () => choose(id) },
        src && h('img', { src, alt: '', loading: 'lazy', decoding: 'async', width: 160, height: 100 }),
        h('span', { class: 'zen__choice-name' }, work ? work.name ?? '' : SCENES[id].label),
      ),
    );
  };
  const order = sitOrder(paintings);
  const sceneIds = order.filter((id) => !paintings.some((w) => w.id === id));
  const workIds = order.filter((id) => paintings.some((w) => w.id === id));
  const chooser = h(
    'div',
    { class: 'zen__choose', id: 'zen-choose', hidden: true },
    h('p', { class: 'zen__choose-title small' }, '景'),
    h('ul', { class: 'zen__choices' }, ...sceneIds.map(choice)),
    workIds.length > 0 && h('p', { class: 'zen__choose-title small' }, '畫'),
    workIds.length > 0 && h('ul', { class: 'zen__choices' }, ...workIds.map(choice)),
  );
  const allBtn = h('button', { class: 'btn btn--plain', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'zen-choose', onClick: () => showChooser(chooser.hidden) }, '境');
  function showChooser(on) {
    chooser.hidden = !on;
    allBtn.setAttribute('aria-expanded', String(on));
  }
  // 第一次來（還沒選過）時打開，讓人知道有哪些可以挑；帶著一問進來時不打開。
  // 試玩對談時不打開：景是主角、對談不被推到下面（賽門 2026-12-08：「聊天的時候上面的圖是大圖，才有情境」）
  showChooser(saved == null && !sitScene(requested) && !carried && !trial);

  // ---- 靜觀：只留景。對談不會消失。
  const stillBtn = h('button', { class: carried ? 'btn btn--primary' : 'btn btn--plain', type: 'button', 'aria-pressed': 'false', onClick: () => setStill(true) }, '靜觀');
  const backBtn = h('button', { class: 'btn zen__back', type: 'button', onClick: () => setStill(false) }, carried ? '回來' : '回到對談');
  // 帶著一問進來：不必說話、不必留下什麼，也可以直接別過，回到原本那張卡。
  const leaveBtn =
    carried &&
    h(
      'button',
      {
        class: 'btn',
        type: 'button',
        onClick: () => {
          messages.length = 0;
          markReturning(carried.id);
          if (cameFromCard) history.back();
          else location.replace(href(`card/${carried.id}`));
        },
      },
      fromGarden ? '別過，回公案' : '就此別過',
    );
  // 從庭裡來的：可以不經過卡片，直接回原本那座庭（入庭自己記得構圖、石組與視角）。
  const gardenBtn =
    fromGarden &&
    h(
      'button',
      {
        class: 'btn',
        type: 'button',
        onClick: () => {
          messages.length = 0;
          location.replace(href('garden'));
        },
      },
      '回到庭中',
    );
  const question =
    carried &&
    h(
      'div',
      { class: 'zen__question' },
      h('p', { class: 'zen__question-text' }, carried.inquiry),
      h('p', { class: 'small muted zen__question-from' }, '參參提問・', h('a', { href: href(`card/${carried.id}`) }, carried.title)),
      h('div', { class: 'btn-row zen__question-actions' }, stillBtn, gardenBtn, leaveBtn),
    );
  function setStill(on) {
    if (on && live.dataset.mountain === 'auto' && matchMedia('(prefers-reduced-motion: reduce)').matches) wind('play');
    if (on) root.dataset.still = 'on';
    else delete root.dataset.still;
    stillBtn.setAttribute('aria-pressed', String(on));
    (on ? backBtn : stillBtn).focus({ preventScroll: true });
    if (on) root.scrollIntoView({ block: 'start' });
    else if (root.dataset.talking) trialView.toBottom(); // 靜觀回來：還在對談版面，對談還在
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

  // ---- 一問多參（選用）：同一句話，另外幾位的視角各回一句。不進對談，不影響收束。
  // 不是表單：一位一個按鈕，按了就請那一位回一句，最多 MAX_MULTI 位。
  const MAX_MULTI = 3;
  const multiOut = h('div', { class: 'zen__multi-out', 'aria-live': 'polite' });
  const multiStatus = h('p', { class: 'small', role: 'status' });
  let multiFor = null; // 這一批是針對哪一則使用者的話
  let multiCount = 0;
  let multiBusy = false;
  const multiBtns = masters.map((m) => h('button', { class: 'btn', type: 'button', 'aria-label': `請${m.name}的視角也回一句`, onClick: () => askAlso(m.id) }, m.name));
  function syncMulti() {
    for (const [i, btn] of multiBtns.entries()) btn.disabled = multiBusy || multiCount >= MAX_MULTI || btn.dataset.asked === '1' || masters[i].id === select.value;
  }
  function resetMulti() {
    multiFor = null;
    multiCount = 0;
    for (const btn of multiBtns) delete btn.dataset.asked;
    multiOut.replaceChildren();
    multiStatus.textContent = '';
    syncMulti();
  }
  async function askAlso(masterId) {
    const upto = messages.map((m) => m.role).lastIndexOf('user');
    if (upto < 0 || pending || multiBusy || multiCount >= MAX_MULTI || needsCare(messages)) return;
    const said = messages[upto];
    if (multiFor !== said) {
      resetMulti();
      multiFor = said;
      multiOut.append(h('p', { class: 'small muted' }, '同一句話：「', said.content.slice(0, 60), said.content.length > 60 ? '……' : '', '」'));
    }
    multiBusy = true;
    multiCount += 1;
    multiBtns[masters.findIndex((m) => m.id === masterId)].dataset.asked = '1';
    syncMulti();
    multiStatus.textContent = `正在請${nameOf(masterId)}的視角回應……`;
    let turn;
    // 這一位沒有回應不影響其他幾位，也不動原本的對談。
    try {
      const reply = await ctx.engine.reply({ masterId, messages: messages.slice(0, upto + 1), variant: multiCount });
      turn = reply.notice === 'care' ? null : reply.content;
    } catch (error) {
      turn = `（這一位暫時沒有回應：${error.message}）`;
    }
    multiBusy = false;
    // 對談在等待時已經往下走或清空了：這一則不再顯示。
    if (multiFor !== said) return syncMulti();
    multiStatus.textContent = multiCount >= MAX_MULTI ? `這一句話已經請了 ${MAX_MULTI} 位。` : '';
    const shown = turn && h('div', { class: 'zen__turn zen__turn--master', tabindex: '-1' }, h('small', null, `${nameOf(masterId)}的視角・${kind}`), h('p', null, turn));
    if (shown) multiOut.append(shown);
    syncMulti();
    // 剛按的按鈕停用了：把焦點交給這一則回應，鍵盤不會掉回頁首。
    if (shown && (document.activeElement === document.body || document.activeElement?.disabled)) shown.focus({ preventScroll: true });
  }
  select.addEventListener('change', syncMulti);
  const multi = h(
    'details',
    { class: 'zen__multi', hidden: true },
    h('summary', null, '同一問，多參幾位（選用）'),
    h(
      'p',
      { class: 'small muted' },
      `就你剛才那一句話，另外請幾位的視角各回一句，最多 ${MAX_MULTI} 位。這些回應只並列在這裡，不算進對談，也不影響收束。`,
      demo ? '目前是示範：回的是固定的現代擬寫提問，並沒有依各位禪師的思想回應。' : '都是 AI 依研究設定模擬的視角，不是禪師本人。',
    ),
    h('div', { class: 'btn-row zen__multi-who' }, multiBtns),
    multiStatus,
    multiOut,
  );

  // ---- 對談：一段一段的文字，不是泡泡，也沒有頭像
  const log = h('div', { class: 'zen__log', role: 'log', 'aria-live': 'polite', 'aria-label': '這一次的對談' });
  const status = h('p', { class: 'small zen__status', role: 'status' });
  const input = h('textarea', { id: 'master-say', rows: '3', required: true });
  const send = h('button', { class: carried ? 'btn' : 'btn btn--primary', type: 'submit' }, '說');
  // 使用者表示想告一段落時，邀請一次（只一次）；不強迫，也不替他結束。
  const invite = h('p', { class: 'zen__invite', hidden: true }, '這一念，不妨留在這裡。');
  let invited = false;

  // ---- 接上後端時的告知與同意：只問一次，記在這台裝置。
  let consented = !remote || (await ctx.prefs.get('zenAiConsent', false)) === true;
  const consent = h(
    'div',
    { class: 'notice zen__consent', hidden: true, role: 'group', 'aria-label': '送出前請先知道' },
    h(
      'p',
      null,
      demo
        ? '接下來你說的話會送到本機的測試服務（不是 AI）處理後回覆。'
        : '接下來這一次對談的內容會送到參參的後端，再交給 AI 模型處理，才能回應與收束。',
      '完整對談不會自動保存。你選擇留下的作品可能包含畫面上可見的對談片段。',
    ),
    h(
      'div',
      { class: 'btn-row' },
      h(
        'button',
        {
          class: 'btn btn--primary',
          type: 'button',
          onClick: async () => {
            consented = true;
            consent.hidden = true;
            try {
              await ctx.prefs.set('zenAiConsent', true);
            } catch {
              /* 存不進去時，下次會再問一次 */
            }
            form.requestSubmit();
          },
        },
        '我知道了，送出',
      ),
      h(
        'button',
        {
          class: 'btn btn--plain',
          type: 'button',
          onClick: () => {
            consent.hidden = true;
            input.focus({ preventScroll: true });
          },
        },
        '先不送',
      ),
    ),
  );

  // ---- 今日至此：一個動作收束。等待時可以取消；失敗不動對談。
  const closeBtn = h('button', { class: 'btn', type: 'button' }, '今日至此');
  const cancelBtn = h('button', { class: 'btn btn--plain', type: 'button', hidden: true }, '取消');
  const closingSlot = h('div', { class: 'zen__closing-slot' });
  let pending = null;
  cancelBtn.addEventListener('click', () => pending?.abort());
  const canClose = () => messages.some((m) => m.role === 'user') && messages.some((m) => m.role === 'master' && !m.failed);

  function showDialogue(message = '') {
    delete root.dataset.closing;
    closingSlot.replaceChildren();
    status.textContent = message;
    draw();
    input.focus({ preventScroll: true });
  }
  closeBtn.addEventListener('click', async () => {
    if (pending) return;
    pending = new AbortController();
    closeBtn.disabled = true;
    send.disabled = true;
    cancelBtn.hidden = false;
    status.textContent = '正在收束……';
    try {
      const { closing } = await ctx.engine.close({ masterId: select.value || null, messages, signal: pending.signal });
      const works = await closingWorks(ctx.artEngine, closing);
      const panel = closingPanel(ctx, {
        closing,
        works,
        isDemo: demo,
        getRole: () => nameOf(select.value),
        onBack: () => showDialogue('對談還在，可以接著說。'),
        onLeave: () => {
          messages.length = 0;
          invited = false;
          invite.hidden = true;
          showDialogue('今日至此。這一次的對談放下了。');
        },
      });
      closingSlot.replaceChildren(panel);
      root.dataset.closing = 'on';
      status.textContent = '';
      root.scrollIntoView({ block: 'start' });
      panel.querySelector('.zen__closing-line').focus({ preventScroll: true });
    } catch (error) {
      status.textContent = error.message === '已取消' ? '取消了。對談還在。' : `這一次沒有收束成（${error.message}）。對談還在，可以再試一次，或接著說。`;
    }
    pending = null;
    closeBtn.disabled = false;
    send.disabled = false;
    cancelBtn.hidden = true;
  });

  function draw() {
    closeBtn.hidden = !canClose();
    clearBtn.hidden = messages.length === 0;
    // 一問多參：有了一則正常的回應才出現；照護情境不提供。
    // 示範引擎不會依禪師的思想回應：選禪師與一問多參等接上真的 AI 才出現。
    multi.hidden = demo || !canClose() || needsCare(messages);
    if (multi.hidden) resetMulti();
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
    if (!content || pending) return;
    if (!consented) {
      consent.hidden = false;
      consent.querySelector('button').focus({ preventScroll: true });
      return;
    }
    const masterId = select.value || null;
    messages.push({ role: 'user', content });
    resetMulti();
    input.value = '';
    invite.hidden = true;
    draw();
    send.disabled = true;
    status.textContent = '正在回應……';
    try {
      const reply = await ctx.engine.reply({ masterId, messages });
      messages.push({ role: 'master', masterId, content: reply.content, notice: reply.notice ?? null });
      status.textContent = reply.notice === 'care' || !demo ? '' : '這是示範回覆：固定的幾句現代擬寫，沒有接 AI。';
      if (reply.invite && !invited && reply.notice !== 'care') {
        invited = true;
        invite.hidden = false;
      }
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
        invited = false;
        invite.hidden = true;
        status.textContent = '對談清空了。';
        draw();
        input.focus({ preventScroll: true });
      },
    },
    '清空對談',
  );

  const form = h(
    'form',
    { class: 'zen__form', onSubmit },
    h('div', { class: 'field', style: 'max-width:none' }, h('label', { for: 'master-say' }, '你想說的'), input),
    consent,
    status,
    h('div', { class: 'btn-row' }, send, closeBtn, cancelBtn, clearBtn),
    !demo &&
      h(
      'details',
      { class: 'zen__who' },
      h('summary', null, '想從某一位禪師的視角談（選用）'),
      h('div', { class: 'field' }, h('label', { for: 'master-who' }, '視角'), select),
      about,
    ),
    multi,
  );

  const sceneFigure = h(
    'figure',
    { class: 'zen__scene' },
    frame,
    h(
      'figcaption',
      { class: 'zen__scene-bar small' },
      sceneName,
      windBtn,
      allBtn,
      !carried && stillBtn,
      backBtn,
      // 對談版面裡頁首收起來了，回到「息」的出口放在這一列（只在對談版面顯示）
      trial && h('a', { class: 'btn btn--plain zen__exit', href: href('rest') }, '← 息'),
    ),
    paintingNote,
    chooser,
    question,
  );
  const root = view(
    'master',
    '禪室',
    h(
      'div',
      { class: 'zen__head' },
      h('p', { class: 'btn-row' }, h('a', { class: 'btn btn--plain', href: href('rest') }, '← 息')),
      h('h1', { class: 'page-title' }, '坐一會兒'),
      h('p', { class: 'lede' }, talkOpen || trial ? '可以看著這一景，什麼都不做；也可以說說話。' : '看著這一景，什麼都不做。'),
    ),
    sceneFigure,
    trial,
    !trial &&
      !talkOpen &&
      h(
        'p',
        { class: 'small muted zen__closed' },
        '對談還沒有開放。接上 AI 之後才會出現；到時候回應的也是 AI 的模擬，不是任何一位禪師本人。',
        '若你正經歷明顯的身心不適，請尋求適當的老師或專業協助。',
      ),
    !trial &&
      talkOpen &&
      h(
      'div',
      { class: 'zen__body' },
      h(
        'p',
        { class: 'notice' },
        demo
          ? '這是示範對談：尚未接上 AI，回覆是固定的幾句現代擬寫提問，不是任何禪師的原話，也不代表其思想。'
          : '回應由 AI 模擬，不是真人，也不是宗門老師。',
        remote ? ' 完整對談離開禪室後即消失。' : ' 對談不會送出，完整對談離開禪室後即消失。',
        '你選擇留下的作品可能保留其中可見的片段。',
        '若你正經歷明顯的身心不適，請尋求適當的老師或專業協助。',
      ),
      log,
      invite,
      form,
    ),
    closingSlot,
  );
  // 試玩對談：樣式掛在 data-trial 底下；按了「我知道了」再加 data-talking（對談版面，見 startTalking）
  if (trial) root.dataset.trial = 'on';
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.dataset.still) setStill(false);
  });
  drawScene();
  draw();
  return root;
}
