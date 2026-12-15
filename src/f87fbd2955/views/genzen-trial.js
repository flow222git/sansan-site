// 坐一會兒裡的 Gen Zen 對談試玩版（決策 E105）。只有開過本機開關的瀏覽器才會走到這裡。
// 對使用者，Gen Zen 叫「阿仍」（文案在 src/zen/genzen-trial.js 的 TRIAL_COPY）。
// - 每次進來都先看一次告知，按了「我知道了」才能送出；同意不記在裝置上。
//   告知放在輸入框正上方。「說」不停用：還沒按「我知道了」就送出時，什麼都不送、字留著，
//   狀態列說一句、把告知帶進畫面、焦點放到「我知道了」（賽門 2026-12-08：「打字了按[說]沒作動」）。
// - 按了「我知道了」就進對談版面（onTalk；頁面加 data-talking）：景在上、紀錄在中間自己捲、輸入列在最下面
//   （賽門 2026-12-08：回應出現時要往上捲才看到開頭；手機鍵盤一出來景就被推掉）。
//   回覆出現時把那一則的開頭捲到紀錄區上緣；只動紀錄區的 scrollTop，不捲整頁。
// - 不指定禪師、沒有一問多參、沒有今日至此；回覆一律當純文字顯示（textContent，換行由樣式保留）。
// - 對談只在 session（記憶體）裡；這個檔案不碰任何儲存。
// - 以感謝收束（Issue #22）：有過一輪完整來回後，輸入框下面常駐一行安靜的「謝謝阿仍」（和「重新開始」分開）。
//   按下去就在同一個對談區最後放上阿仍的收束語（固定文案，標「收束語」）；輸入收起，留下說明與兩個出口
//   （回到參參、再開一席）。不送任何東西、不跳頁、不彈窗、不要求收藏或分享。靜觀、收起景、返回都不等於收束。
import { href } from '../router.js';
import { h } from '../ui/dom.js';
import { TRIAL_COPY, TRIAL_MAX_INPUT, bottomScrollTop, lowView, replyScrollTop, viewportVars } from '../zen/genzen-trial.js';

export function trialTalk(session, { onTalk, onNotes } = {}) {
  const log = h('div', { class: 'zen__log', role: 'log', 'aria-live': 'polite', 'aria-label': '這一席的對談' });
  const status = h('p', { class: 'small zen__status', role: 'status' });
  const fullNote = h('p', { class: 'small zen__trial-full', hidden: true }, TRIAL_COPY.full);
  // 求助資訊（Issue #22）：說出口就出現在輸入列最上面，送出失敗、到上限、收束之後都留著；重新開始才清掉
  const help = h('div', { class: 'notice zen__help', role: 'note', 'aria-label': TRIAL_COPY.helpLabel, hidden: true });
  const input = h('textarea', { id: 'genzen-say', rows: '3', maxlength: String(TRIAL_MAX_INPUT), required: true });
  const field = h('div', { class: 'field', style: 'max-width:none' }, h('label', { for: 'genzen-say' }, TRIAL_COPY.inputLabel), input);
  const send = h('button', { class: 'btn btn--primary', type: 'submit' }, '說');
  const restartBtn = h('button', { class: 'btn btn--plain', type: 'button', onClick: restart }, TRIAL_COPY.restart);
  const notesBtn = h('button', { class: 'btn btn--plain zen__notes', type: 'button', 'aria-haspopup': 'dialog', hidden: true,
    onClick: () => onNotes?.(notesBtn, session.messages) }, '整理成筆記');
  const btnRow = h('div', { class: 'btn-row' }, send, restartBtn);

  // ---- 以感謝收束：一行小字加一個安靜的按鈕，在輸入列下面
  const thankBtn = h(
    'button',
    { class: 'btn btn--plain zen__thank', type: 'button', 'aria-label': TRIAL_COPY.thankLabel, 'aria-describedby': 'genzen-thank-hint', onClick: close },
    TRIAL_COPY.thank,
  );
  const thankRow = h('div', { class: 'zen__thank-row', hidden: true }, h('p', { class: 'small zen__thank-hint', id: 'genzen-thank-hint' }, TRIAL_COPY.thankHint), thankBtn);
  // 收束之後：說明（焦點落在這裡）與兩個出口
  const closedNote = h('p', { class: 'small zen__closed-note', tabindex: '-1' }, TRIAL_COPY.closedNote);
  const againBtn = h('button', { class: 'btn btn--plain', type: 'button', 'aria-describedby': 'genzen-again-note', onClick: restart }, TRIAL_COPY.again);
  const closedBox = h(
    'div',
    { class: 'zen__closed-box', hidden: true },
    closedNote,
    h('div', { class: 'btn-row' }, h('a', { class: 'btn', href: href('') }, TRIAL_COPY.home), againBtn),
    h('p', { class: 'small zen__again-note', id: 'genzen-again-note' }, TRIAL_COPY.againNote),
  );

  function close() {
    if (!session.canClose) return; // 還沒聊過、等待中、已收束：什麼都不做
    session.close();
    status.textContent = '';
    draw();
    toTurn(log.lastElementChild); // 收束語看得到
    closedNote.focus({ preventScroll: true });
  }

  const agreeBtn = h('button', { class: 'btn btn--primary', type: 'button', onClick: agree }, TRIAL_COPY.agree);
  const consent = h(
    'div',
    { class: 'notice zen__consent', role: 'group', 'aria-label': TRIAL_COPY.consentLabel },
    h('p', null, `${TRIAL_COPY.consentLabel}：`),
    h('ul', { class: 'zen__trial-terms' }, TRIAL_COPY.consent.map((line) => h('li', null, line))),
    h('div', { class: 'btn-row' }, agreeBtn),
  );

  function agree() {
    session.agree();
    if (status.textContent === TRIAL_COPY.needConsent) status.textContent = '';
    sync();
    onTalk?.();
    toBottom();
    // 已打的字還在；不自動送出，由使用者自己再按「說」
    input.focus({ preventScroll: true });
  }

  // 只捲對談紀錄本身，不用 scrollIntoView（會連整頁一起捲）
  const canMeasure = () => typeof log.getBoundingClientRect === 'function';
  function toBottom() {
    if (!canMeasure()) return;
    log.scrollTop = bottomScrollTop(log);
  }
  function toTurn(el) {
    if (!el || !canMeasure()) return toBottom();
    const turnTop = el.getBoundingClientRect().top - log.getBoundingClientRect().top + log.scrollTop;
    log.scrollTop = replyScrollTop({ turnTop, scrollHeight: log.scrollHeight, clientHeight: log.clientHeight });
  }

  function restart() {
    session.restart();
    input.value = '';
    status.textContent = '';
    draw();
    input.focus({ preventScroll: true });
  }

  function sync() {
    const full = session.full;
    const closed = session.closed;
    consent.hidden = session.consented;
    send.disabled = session.busy || full; // 還沒同意時不停用：按了要有回應（見 onSubmit）
    input.readOnly = session.busy;
    field.hidden = full || closed;
    send.hidden = full || closed; // 到上限時留「謝謝阿仍」與「重新開始」
    fullNote.hidden = !full || closed;
    restartBtn.hidden = session.messages.length === 0 && !session.busy;
    if (onNotes) {
      notesBtn.hidden = !session.messages.length || session.busy;
      (closed ? closedBox : thankRow).append(notesBtn);
    }
    btnRow.hidden = closed; // 收束後換成 closedBox 的兩個出口
    thankRow.hidden = !session.canClose; // 有過一輪完整來回才出現；等待回覆時收起
    closedBox.hidden = !closed;
    const lines = session.help;
    help.replaceChildren(...lines.map((line) => h('p', null, line)));
    help.hidden = lines.length === 0;
  }

  const turn = (role, content) =>
    h('div', { class: `zen__turn zen__turn--${role}` }, h('small', null, role === 'user' ? TRIAL_COPY.you : TRIAL_COPY.them), h('p', null, content));
  // 收束語：放在紀錄最後，標明是收束語（它不在 session.messages 裡，也不會被送出）
  const closingTurn = (content) =>
    h('div', { class: 'zen__turn zen__turn--master zen__turn--closing' }, h('small', null, TRIAL_COPY.closingLabel), h('p', null, content));

  /** pending：送出後等回覆時，剛送出的那一則先放上去，下面一句「阿仍在聽。」 */
  function draw(pending = null) {
    const messages = session.messages;
    const shown = messages.map((m) => turn(m.role, m.content));
    if (pending != null) shown.push(turn('user', pending), h('p', { class: 'small zen__pending' }, TRIAL_COPY.waiting));
    if (session.closing) shown.push(closingTurn(session.closing.content));
    log.replaceChildren(...(shown.length ? shown : [h('p', { class: 'zen__empty' }, TRIAL_COPY.empty)]));
    sync();
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!session.consented) {
      // 什麼都不送、字不清掉；說一句，把告知帶進畫面，焦點交給「我知道了」
      consent.hidden = false;
      status.textContent = TRIAL_COPY.needConsent;
      consent.scrollIntoView?.({ block: 'nearest' });
      agreeBtn.focus({ preventScroll: true });
      return;
    }
    if (session.busy || session.full || session.closed) return;
    const text = input.value;
    if (!text.trim()) return;
    status.textContent = '';
    const pending = session.say(text);
    draw(text.trim());
    toBottom();
    const result = await pending;
    if (result.reason === 'restarted') return; // 等待時按了重新開始：這一則不要了
    if (result.ok) {
      input.value = '';
      status.textContent = '';
    } else {
      status.textContent = result.error ?? '';
    }
    draw();
    // 回覆的開頭貼齊紀錄區上緣；失敗時捲到底（看得到最後一則）
    if (result.ok) toTurn(log.lastElementChild);
    else toBottom();
    if (!session.full) input.focus({ preventScroll: true });
  }

  const form = h('form', { class: 'zen__form', onSubmit }, help, field, fullNote, status, btnRow, thankRow, closedBox);
  const [first, ...rest] = TRIAL_COPY.intro;

  draw();
  const el = h(
    'div',
    { class: 'zen__body zen__body--trial' },
    h(
      'div',
      { class: 'notice zen__trial-intro' },
      h('p', null, first),
      rest.map((line) => h('p', null, line)),
      h('p', { class: 'small' }, TRIAL_COPY.introSmall),
    ),
    h('p', { class: 'small muted zen__trial-aside' }, TRIAL_COPY.aside),
    log,
    consent,
    form,
  );
  return { el, input, toBottom };
}

/**
 * 對談版面跟著 window.visualViewport：可見高度、可見範圍的上緣、景的高度上限寫成 CSS 變數，
 * 固定的版面用它定位——手機鍵盤出來時，景仍在可見範圍最上面、輸入列貼在鍵盤上方。
 * iOS Safari 在輸入框得到焦點時會捲整頁：把整頁捲回 0（版面跟著 offsetTop，不會跳）。
 * 沒有 visualViewport 的環境什麼都不寫，樣式退回 100dvh／100vh。回傳停止的函式；頁面離開時自己停。
 */
export function followViewport(root, input) {
  const win = typeof window === 'object' ? window : null;
  const vv = win?.visualViewport;
  if (!win || !root?.style) return () => {};
  const wide = () => Boolean(win.matchMedia?.('(min-width: 62rem)').matches);
  function fit() {
    if (!root.isConnected) return stop();
    const vars = viewportVars(vv, wide());
    if (!vars) return;
    for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
    root.toggleAttribute('data-low', lowView(vv.height)); // 鍵盤開著：輸入列收緊
    // 頁面本身不該捲：iOS 把它推上去時拉回來（版面已經跟著 offsetTop）
    if (win.scrollY > 0 && root.dataset.talking && !root.dataset.still) win.scrollTo(0, 0);
  }
  function onFocus() {
    if (!root.dataset.talking) return;
    win.setTimeout(() => {
      if (root.dataset.talking && !root.dataset.still) win.scrollTo(0, 0);
      fit();
    }, 60);
  }
  function stop() {
    vv?.removeEventListener('resize', fit);
    vv?.removeEventListener('scroll', fit);
    win.removeEventListener('resize', fit);
    win.removeEventListener('hashchange', later);
    input?.removeEventListener('focus', onFocus);
  }
  function later() {
    win.setTimeout(() => {
      if (!root.isConnected) stop();
    }, 0);
  }
  vv?.addEventListener('resize', fit);
  vv?.addEventListener('scroll', fit);
  win.addEventListener('resize', fit);
  win.addEventListener('hashchange', later);
  input?.addEventListener('focus', onFocus);
  fit();
  return stop;
}
