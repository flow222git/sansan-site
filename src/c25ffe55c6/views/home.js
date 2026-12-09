// 首頁：櫥窗。一幅圖、一句話；「看它在說什麼」收著，想看再展開。
// 進來後從主圖 14 張＋插畫 56 幅裡隨機輪播五幅，每幅五秒，第五幅之後停住（決策 E109）。
// 來訪者一動手（點圖、展開、按鍵、滑鼠移上來、焦點進來）就停在眼前這一幅；減少動態時只顯示第一幅。
import { homePool, pickSequence, pushRecent, readRecent } from '../home/pick-encounter.js';
import { eligibleHeroes } from '../home/pick-hero.js';
import { heroMotionLayer } from '../visual/hero-motion.js';
import { workFrame, usableWorks } from './work-piece.js';
import { href } from '../router.js';
import { h, statusBadge, view } from '../ui/dom.js';

const STEP_MS = 5000;
const FADE_MS = 600;

export async function home(ctx) {
  const heroes = eligibleHeroes(await ctx.repo.heroes(), { allowDraft: ctx.config.allowDraftContent });
  const works = usableWorks(await ctx.visuals().catch(() => null));
  let recent = readRecent(await ctx.prefs.get('recentHome'), await ctx.prefs.get('lastHeroId'));
  const sequence = pickSequence(homePool(heroes, works), recent);
  if (!sequence.length) {
    return view('home', '入口', h('h1', { class: 'page-title' }, '參參'), h('p', { class: 'lede' }, '尚無可顯示的圖文組合。'));
  }
  const parts = await Promise.all(sequence.map((item) => encounterParts(ctx, item)));

  const root = view('home', '入口');
  const wrap = h('div', { class: 'encounter__image-wrap' });
  const caption = h('span');
  const words = h('div', { class: 'encounter__words' });
  const moreBody = h('div', { class: 'encounter__more-body' });
  const more = h('details', { class: 'encounter__more fold' }, h('summary', null, '看它在說什麼'), moreBody);
  const dots = sequence.length > 1 ? h('span', { class: 'encounter__dots', 'aria-hidden': 'true' }, sequence.map(() => h('i'))) : null;

  // 靜靜看：點圖（或在圖上按 Enter／空白鍵）就只留圖，再點一次回來。不另外佔一顆按鈕。
  const pureBtn = h('button', { class: 'encounter__pure', type: 'button', 'aria-pressed': 'false', 'aria-label': '靜靜看：只留這幅圖', onClick: () => setPure(!root.hasAttribute('data-pure')) }, wrap);
  function setPure(on) {
    root.toggleAttribute('data-pure', on);
    pureBtn.setAttribute('aria-pressed', String(on));
    pureBtn.setAttribute('aria-label', on ? '回到文字' : '靜靜看：只留這幅圖');
  }
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.hasAttribute('data-pure')) setPure(false);
  });

  const section = h(
    'section',
    { class: 'encounter', 'aria-label': '此刻所遇' },
    h('figure', { class: 'encounter__figure' }, pureBtn, h('figcaption', { class: 'encounter__caption' }, caption, dots)),
    words,
    more,
  );

  async function show(i) {
    const p = parts[i];
    wrap.className = 'encounter__image-wrap' + (p.kind === 'work' ? ' encounter__image-wrap--work' : '');
    wrap.replaceChildren(...p.figure());
    caption.textContent = p.caption;
    words.replaceChildren(...p.words);
    moreBody.replaceChildren(...p.more);
    dots?.querySelectorAll('i').forEach((d, j) => d.classList.toggle('is-on', j === i));
    recent = pushRecent(recent, p.id);
    await ctx.prefs.set('recentHome', recent);
  }
  await show(0);

  // 輪播：一幅五秒，淡出、換圖、淡入；第五幅之後停住。動手就停，離開首頁就停。
  let stopped = !globalThis.matchMedia || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let timer = null;
  const stop = () => {
    stopped = true;
    clearTimeout(timer);
    section.classList.remove('is-fading');
  };
  for (const ev of ['pointerenter', 'focusin']) section.addEventListener(ev, stop);
  for (const ev of ['keydown', 'click']) root.addEventListener(ev, stop);
  more.addEventListener('toggle', stop);
  function next(i) {
    if (stopped || i >= parts.length) return;
    preload(parts[i]);
    timer = setTimeout(() => {
      if (stopped || !root.isConnected) return stop();
      section.classList.add('is-fading');
      timer = setTimeout(async () => {
        if (stopped || !root.isConnected) return stop();
        await show(i);
        section.classList.remove('is-fading');
        next(i + 1);
      }, FADE_MS);
    }, STEP_MS);
  }
  next(1);

  root.append(
    h('h1', { class: 'visually-hidden' }, '參參'),
    section,
    // 給第一次來的人的一道門：一行說明與一個連結。不記錄誰看過，一直都在。
    h('p', { class: 'first-door' }, '參參是一座可以隨意走走的禪學園地。', h('a', { href: href('start') }, '第一次來？從這裡看起')),
  );
  return root;
}

function preload(p) {
  if (p.src && globalThis.Image) new globalThis.Image().src = p.src;
}

/** 一幅的圖、圖說、那一句、展開後的內容。圖每次換上時重新建，讓動態從頭開始。 */
async function encounterParts(ctx, item) {
  if (item.kind === 'work') return workParts(ctx, item.work);
  const hero = item.hero;
  const asset = await ctx.repo.asset(hero.asset);
  const [primary] = await ctx.repo.entries([hero.primaryNode]);
  return {
    kind: 'hero',
    id: hero.id,
    src: asset?.file,
    caption: hero.title,
    figure: () => {
      if (!asset) return [missing()];
      const img = h('img', { src: asset.file, alt: asset.alt, style: `object-position:${asset.focus?.x ?? 50}% ${asset.focus?.y ?? 50}%`, onError: () => img.parentElement?.classList.add('is-missing') });
      const tmp = h('div');
      // 主圖上的一點動靜（決策 E84）：疊在圖上的一層，圖本身不動
      tmp.insertAdjacentHTML('beforeend', heroMotionLayer(asset.id, asset.focus?.x ?? 50));
      return [img, ...tmp.childNodes];
    },
    words: [
      hero.quote ? h('blockquote', { class: 'encounter__quote' }, hero.quote) : h('p', { class: 'encounter__quote' }, hero.title),
      h(
        'p',
        { class: 'encounter__attr' },
        hero.quote ? hero.attribution + (hero.quoteStatus === 'traditional_quote_locator_pending' ? '（出處待核）' : '') : '此圖無語',
        ' ',
        hero.reviewStatus !== 'verified' && statusBadge(hero.reviewStatus, { link: true }),
      ),
    ],
    more: [hero.inquiry && h('p', { class: 'encounter__inquiry' }, h('small', null, '參'), hero.inquiry), primary && h('a', { href: href(`card/${primary.id}`) }, `讀「${primary.title}」`)].filter(Boolean),
  };
}

// 插畫：那一句是點點寫的現代擬寫，不是古人的話；展開是畫與故事頁的那幾段，再給一個去處。
async function workParts(ctx, work) {
  const copy = work.copy;
  const [card] = work.node ? await ctx.repo.entries([work.node]).catch(() => []) : [];
  const story = Array.isArray(copy.story) ? copy.story.map((para) => h('p', null, String(para))) : [];
  return {
    kind: 'work',
    id: work.id,
    src: work.baseFile ?? work.file,
    caption: work.name ?? work.title,
    figure: () => [workFrame(work, { onError: (e) => e?.target?.closest?.('.encounter__image-wrap')?.classList.add('is-missing') })],
    words: [
      h('p', { class: 'encounter__quote' }, copy.line),
      h('p', { class: 'encounter__attr' }, '參參擬寫，不是原文', copy.credit ? `・${copy.credit}` : '', ' ', work.reviewStatus !== 'verified' && copy.copyStatus && statusBadge('draft', { link: true })),
    ],
    more: [...story, card ? h('a', { href: href(`card/${card.id}`) }, `讀「${card.title}」`) : h('a', { href: href('koans') }, '到「畫與故事」看更多')],
  };
}

function missing() {
  const d = h('div');
  queueMicrotask(() => d.parentElement?.classList.add('is-missing'));
  return d;
}
