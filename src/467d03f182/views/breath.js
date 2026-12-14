// 觀息（決策 E82）：三口呼吸、數息、身體掃描。方法核心在 src/practice/breath.js。
// 只由人按了才開始；可以照自己的呼吸一步一步按，也可以跟著節奏。隨時可以停。
// 沒有聲音、記錄、登入、分數；離開這一頁，畫面的更新就自己停下來。
import { BREATH_KEYS, BREATHS, nextStep, paced, stepMs } from '../practice/breath.js';
import { href } from '../router.js';
import { h, view } from '../ui/dom.js';

const NOTE = '覺得頭暈或不舒服就停，照平常的方式呼吸。這些是日常覺察提示，不替代醫療與正式禪修指導。';
// 跟著節奏是固定等長的吸吐自動往前，沒有感測呼吸；這一句在開始前就看得到（點點 2026-12-07 審查 E4）
const PACE_NOTE = '跟著節奏時也不必追趕畫面，照自己的步調，隨時可以停。';

function list() {
  return view(
    'breath',
    '觀息',
    h('p', null, h('a', { href: href('rest'), 'data-return-focus': true }, '← 息')),
    h('h1', { class: 'page-title' }, '觀息'),
    h('p', { class: 'lede' }, '一口氣，回到當下。'),
    h(
      'ul',
      { class: 'rest__list', role: 'list' },
      BREATH_KEYS.map((key) => h('li', { class: 'rest__item' }, h('h2', null, h('a', { href: href(`breath/${key}`) }, BREATHS[key].title)), h('p', null, BREATHS[key].line))),
    ),
    h('p', { class: 'small muted node-list__note' }, NOTE),
  );
}

export async function breath(ctx, route) {
  const mode = BREATHS[route.params.key];
  if (!mode) return list();

  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let running = null; // null：還沒開始；'own'：照自己的呼吸；'paced'：跟著節奏
  let step = 0;
  let elapsed = 0;
  let last = 0;
  let frame = 0;

  const cue = h('p', { class: 'breath__cue', 'aria-hidden': 'true' });
  const circle = h('div', { class: 'breath__circle', 'aria-hidden': 'true' }, cue);
  const label = h('p', { class: 'breath__label' });
  const text = h('p', { class: 'breath__text' });
  const words = h('div', { class: 'breath__words', 'aria-live': 'polite' }, label, text);
  const nextBtn = h('button', { class: 'btn', type: 'button', onClick: () => forward() }, mode.next);
  const stopBtn = h('button', { class: 'btn btn--plain', type: 'button', onClick: () => stop() }, '停下');
  const stage = h('div', { class: 'breath__stage', hidden: true }, circle, words, h('div', { class: 'btn-row breath__controls' }, nextBtn, stopBtn));
  const ownBtn = h('button', { class: 'btn', type: 'button', onClick: () => start('own') }, '照自己的呼吸');
  const pacedBtn = h('button', { class: 'btn', type: 'button', onClick: () => start('paced') }, '跟著節奏');
  const begin = h('div', { class: 'breath__begin' }, h('div', { class: 'btn-row' }, ownBtn, pacedBtn), h('p', { class: 'small muted' }, PACE_NOTE));
  const done = h('p', { class: 'breath__done', hidden: true }, '好了。想再坐一下，也可以。');

  const show = (i) => {
    step = i;
    label.textContent = mode.steps[i].label;
    text.textContent = mode.steps[i].text;
  };

  function tick(now) {
    if (running !== 'paced' || !el.isConnected) return; // 停了，或已經離開這一頁
    const dt = now - last;
    last = now;
    if (dt > 0 && dt < 500) elapsed += dt; // 分頁在背景時不往前走
    const at = paced(mode, elapsed);
    if (at.done) return finish();
    if (at.step !== step) show(at.step);
    cue.textContent = at.inhale ? '吸' : '吐';
    if (!still) circle.style.setProperty('--breath', at.size.toFixed(3));
    frame = requestAnimationFrame(tick);
  }

  function start(kind) {
    running = kind;
    elapsed = 0;
    show(0);
    cue.textContent = '';
    circle.style.removeProperty('--breath');
    stage.hidden = false;
    begin.hidden = true;
    done.hidden = true;
    // 跟著節奏時，只有身體掃描留著「下一處」（可以跳過不舒服的地方）；其他兩種由節奏帶著走
    nextBtn.hidden = kind === 'paced' && mode.breathsPerStep === 1;
    if (kind === 'paced') {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
    (nextBtn.hidden ? stopBtn : nextBtn).focus({ preventScroll: true });
    stage.scrollIntoView({ block: 'center' });
  }

  function forward() {
    const to = nextStep(mode, step);
    if (to == null) return finish();
    if (running === 'paced') elapsed = to * stepMs(mode);
    show(to);
  }

  function reset() {
    cancelAnimationFrame(frame);
    running = null;
    stage.hidden = true;
    begin.hidden = false;
  }
  function stop() {
    reset();
    ownBtn.focus();
  }
  function finish() {
    reset();
    done.hidden = false;
    ownBtn.focus();
  }

  const el = view(
    'breath',
    mode.title,
    h('p', null, h('a', { href: href('breath'), 'data-return-focus': true }, '← 觀息')),
    h('h1', { class: 'page-title' }, mode.title),
    h('p', { class: 'lede' }, mode.line),
    h('p', { class: 'breath__care' }, mode.care),
    done,
    begin,
    stage,
    h('p', { class: 'small muted node-list__note' }, NOTE),
  );
  return el;
}
