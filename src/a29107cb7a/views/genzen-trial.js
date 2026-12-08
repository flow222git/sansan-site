// 坐一會兒裡的 Gen Zen 對談試玩版（決策 E105）。只有開過本機開關的瀏覽器才會走到這裡。
// - 每次進來都先看一次告知，按了「我知道了」才能送出；同意不記在裝置上。
//   告知放在輸入框正上方。「說」不停用：還沒按「我知道了」就送出時，什麼都不送、字留著，
//   狀態列說一句、把告知帶進畫面、焦點放到「我知道了」（賽門 2026-12-08：「打字了按[說]沒作動」）。
// - 不指定禪師、沒有一問多參、沒有今日至此；回覆一律當純文字顯示（textContent，換行由樣式保留）。
// - 對談只在 session（記憶體）裡；這個檔案不碰任何儲存。
import { h } from '../ui/dom.js';
import { TRIAL_COPY, TRIAL_MAX_INPUT } from '../zen/genzen-trial.js';

export function trialTalk(session) {
  const log = h('div', { class: 'zen__log', role: 'log', 'aria-live': 'polite', 'aria-label': '這一席的對談' });
  const status = h('p', { class: 'small zen__status', role: 'status' });
  const fullNote = h('p', { class: 'small zen__trial-full', hidden: true }, TRIAL_COPY.full);
  const input = h('textarea', { id: 'genzen-say', rows: '3', maxlength: String(TRIAL_MAX_INPUT), required: true });
  const field = h('div', { class: 'field', style: 'max-width:none' }, h('label', { for: 'genzen-say' }, '你想說的'), input);
  const send = h('button', { class: 'btn btn--primary', type: 'submit' }, '說');
  const restartBtn = h('button', { class: 'btn btn--plain', type: 'button', onClick: restart }, TRIAL_COPY.restart);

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
    // 已打的字還在；不自動送出，由使用者自己再按「說」
    input.focus({ preventScroll: true });
  }

  // 景在上方固定時（手機），捲動的落點由樣式的 scroll-margin 留出景的高度
  function reveal(el) {
    el?.scrollIntoView({ block: 'nearest' });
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
    consent.hidden = session.consented;
    send.disabled = session.busy || full; // 還沒同意時不停用：按了要有回應（見 onSubmit）
    input.readOnly = session.busy;
    field.hidden = full;
    send.hidden = full; // 到上限時只留「重新開始」
    fullNote.hidden = !full;
    restartBtn.hidden = session.messages.length === 0 && !session.busy;
  }

  function draw() {
    const messages = session.messages;
    log.replaceChildren(
      ...(messages.length
        ? messages.map((m) =>
            h(
              'div',
              { class: `zen__turn zen__turn--${m.role}` },
              h('small', null, m.role === 'user' ? TRIAL_COPY.you : TRIAL_COPY.them),
              h('p', null, m.content),
            ),
          )
        : [h('p', { class: 'zen__empty' }, TRIAL_COPY.empty)]),
    );
    sync();
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!session.consented) {
      // 什麼都不送、字不清掉；說一句，把告知帶進畫面，焦點交給「我知道了」
      consent.hidden = false;
      status.textContent = TRIAL_COPY.needConsent;
      reveal(consent);
      agreeBtn.focus({ preventScroll: true });
      return;
    }
    if (session.busy || session.full) return;
    const text = input.value;
    if (!text.trim()) return;
    status.textContent = TRIAL_COPY.waiting;
    const pending = session.say(text);
    sync();
    const result = await pending;
    if (result.reason === 'restarted') return; // 等待時按了重新開始：這一則不要了
    if (result.ok) {
      input.value = '';
      status.textContent = '';
    } else {
      status.textContent = result.error ?? '';
    }
    draw();
    // 先讓輸入框露出來，再確認最新一則的開頭沒有被景蓋住（太長時以開頭為準）
    reveal(form);
    if (result.ok) reveal(log.lastElementChild);
    if (!session.full) input.focus({ preventScroll: true });
  }

  const form = h('form', { class: 'zen__form', onSubmit }, field, fullNote, status, h('div', { class: 'btn-row' }, send, restartBtn));

  draw();
  return h(
    'div',
    { class: 'zen__body zen__body--trial' },
    h('p', { class: 'notice' }, h('span', { class: 'badge badge--quiet' }, TRIAL_COPY.badge), ' ', TRIAL_COPY.intro, TRIAL_COPY.care),
    log,
    consent,
    form,
  );
}
