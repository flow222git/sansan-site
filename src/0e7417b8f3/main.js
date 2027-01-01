import { createNotes } from './personal/notes.js';
import { createBrowserTrail } from './ui/browse.js';
import { config } from './config.js';
import { createRepository } from './data/repository.js';
import { createPersonalStore, LocalStorageAdapter, MemoryAdapter } from './personal/store.js';
import { createFavorites, createFootprints, createHistory, createPrefs } from './personal/collections.js';
import { createEngine, probeEngine } from './zen/engine.js';
import { applyTrialSwitch, createTrialEngine, trialOn } from './zen/genzen-trial.js';
import { parseHash } from './router.js';
import { h, notFound, view } from './ui/dom.js';
import { home } from './views/home.js';
import { wander } from './views/wander.js';
import { card } from './views/card.js';
import { paths, path } from './views/paths.js';
import { master } from './views/master.js';
import { hut } from './views/hut.js';
import { temples } from './views/temples.js';
import { cardNav } from './views/origin.js';
import { garden } from './views/garden.js';
import { gaze } from './views/gaze.js';
import { pick } from './views/pick.js';
import { myGarden } from './views/my-garden.js';
import { action } from './views/action.js';
import { breath } from './views/breath.js';
import { rest } from './views/rest.js';
import { start } from './views/start.js';
import { createArtEngine } from './art/engine.js';
import { createArtworks } from './personal/artworks.js';
import { watchPhrases } from './ui/phrases.js';
import { buildVisuals } from './visual/for-node.js';
import { koanWorks } from './views/koan-works.js';
import { mountToTop } from './ui/to-top.js';
import { createMoments, IndexedDbMomentAdapter, MemoryMomentAdapter } from './personal/moments.js';
import { createSync, watch } from './sync/index.js';
import { loadAuth } from './sync/auth.js';
import { photoCodec } from './sync/photo.js';
import { firebaseWebConfig } from './sync/firebase-web-config.js';

// 圖像的登錄表與節點對應表：第一次用到時才讀；讀不到就只用內建的素材，頁面照常。
let visualsPromise = null;
function loadVisuals() {
  const optional = (url, init) => fetchJson(url, init).catch(() => null);
  visualsPromise ??= Promise.all([optional('assets/heroes/manifest.json'), optional('assets/visual/manifest.json'), optional('assets/visual/node-map.json'), optional('assets/artworks/manifest.json'), optional('assets/works/manifest.json', { cache: 'no-cache' })]).then(
    // works：公案作品（決策 E98），另外一份清單，不經過點點的對應表
    ([heroes, delivered, nodeMap, museum, works]) => ({ ...buildVisuals({ heroes, delivered, nodeMap, museum }), works: works?.assets ?? [] }),
  );
  return visualsPromise;
}

async function fetchJson(url, init) {
  const res = await fetch(url, init);
  if (!res.ok) throw new Error(`讀取失敗：${url}（${res.status}）`);
  return res.json();
}

// 站內的文字檔（坐一會兒的景要嵌進頁面才會動，所以讀原文）。只讀站內的相對路徑。
async function fetchText(url) {
  if (/^[a-z]+:|^\/\//i.test(url)) throw new Error(`只讀站內檔案：${url}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`讀取失敗：${url}（${res.status}）`);
  return res.text();
}

function pickAdapter() {
  try {
    return new LocalStorageAdapter(window.localStorage);
  } catch {
    return new MemoryAdapter(); // 瀏覽器不允許儲存時，本次瀏覽仍可使用，但不會留存
  }
}

// 拾禪的照片放 IndexedDB；瀏覽器不允許時，本次瀏覽仍可使用，但不會留存。
async function pickMomentAdapter() {
  try {
    return await IndexedDbMomentAdapter.open(window.indexedDB);
  } catch {
    return new MemoryMomentAdapter();
  }
}

const main = document.getElementById('main');
document.querySelector('.skip-link').addEventListener('click', (event) => {
  event.preventDefault();
  main.focus();
});

// Gen Zen 對談試玩版（決策 E105）的本機開關：網址帶 ?trial=genzen 打開、?trial=off 收回（# 之前那一段）。
// 瀏覽器不讓用 localStorage 時當作沒開。
function trialStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
const trialConfig = config.zen.genzenTrial;
applyTrialSwitch(window.location.search, trialStorage(), trialConfig?.trialKey);

// 跨裝置同步（決策 E115）：登入是自願的。沒登入時 sync 什麼都不做，也不載入登入用的程式。
const rawAdapter = pickAdapter();
const rawMoments = await pickMomentAdapter();
const sync = createSync({
  config: { ...config.sync, firebase: firebaseWebConfig },
  adapter: rawAdapter,
  momentAdapter: rawMoments,
  storage: trialStorage(),
  photo: photoCodec,
  loadAuth,
  // 別台的資料拉下來之後，人在山房或拾禪頁時重畫一次；其他頁面下次進去就會看到。
  onLocalChange: () => { if (['hut', 'works', 'pick'].includes(parseHash(location.hash).name)) render(); },
});
const store = createPersonalStore(watch(rawAdapter, () => sync.touch(), ['set', 'remove']));
const ctx = {
  config,
  fetchJson,
  fetchText,
  repo: createRepository({ fetchJson }),
  store,
  notes: createNotes(store),
  favorites: createFavorites(store),
  history: createHistory(store),
  footprints: createFootprints(store),
  moments: createMoments(watch(rawMoments, () => sync.touch(), ['put', 'delete', 'clear'])),
  sync,
  prefs: createPrefs(store),
  // 只有在本機開發時才問後端在不在（npm start 帶 ZEN_PROVIDER 才有）；公開的靜態網站一律是示範引擎，不發任何請求。
  engine: ['localhost', '127.0.0.1'].includes(window.location.hostname) ? await probeEngine(config.zen) : createEngine(config.zen),
  // 只有開過本機開關（或設定打開）時才有；坐一會兒看到它才換成試玩版的對談。沒開時不建、不發任何請求。
  genzenTrial: trialOn(trialConfig, trialStorage()) ? { engine: createTrialEngine(trialConfig) } : null,
  artEngine: createArtEngine(),
  artworks: createArtworks(store),
  visuals: loadVisuals,
  rerender: () => render(),
};

// 單篇版面只在打開故事連結時載入。
const story = async (ctx, route) => (await import('./views/stories.js')).story(ctx, route);
const oneDrop = async () => (await import('./one-drop/view.js')).oneDrop();
const VIEWS = { oneDrop, story, koans: koanWorks, home, wander, card, art: gaze, paths, path, master, hut, temples, garden, pick, myGarden, action, breath, breathe: breath, works: hut, start, rest };
// 山房、留下的作品和拾起此刻都收在「念」底下。
const NAV = { oneDrop: 'paths', story: 'paths', koans: 'paths', wander: 'paths', card: 'paths', art: 'paths', paths: 'paths', path: 'paths', hut: 'paths', works: 'paths', pick: 'paths', garden: 'paths', rest: 'rest', master: 'rest', myGarden: 'rest', action: 'rest', breath: 'rest', breathe: 'rest', temples: 'temples' };
let firstRender = true;
// 卡片與賞畫亮哪一格跟著來路走（src/views/origin.js）；其他頁照上面的表。
async function navFor(route) {
  if (route.name !== 'card' && route.name !== 'art') return NAV[route.name];
  let node = null;
  try { node = await ctx.repo.getNode(route.params.id); } catch { /* 找不到就照預設 */ }
  return cardNav(route.query, node);
}
let renderToken = 0;
const enter = createBrowserTrail(window.history);
let entry = enter(location.hash, 0);

async function render() {
  const token = (renderToken += 1);
  const route = parseHash(location.hash);
  const { browse, canGoBack, y: savedY } = entry;
  const context = { ...ctx, browse, canGoBack };
  let node;
  try {
    node = await (VIEWS[route.name] ?? notFound)(context, route);
  } catch (error) {
    console.error(error);
    node = view(
      'error',
      '發生問題',
      h('h1', { class: 'page-title' }, '這一頁暫時打不開'),
      h('p', { class: 'notice' }, String(error.message ?? error)),
    );
  }
  const nav = await navFor(route);
  if (token !== renderToken) return; // 期間已換頁
  if (main.querySelector('.view--home[data-pure]')) {
    for (const el of document.querySelectorAll('.site-header, .to-top, .skip-link')) el.inert = false;
  }
  if (node.querySelector('[data-work-focus]')) node.dataset.land = 'work';
  // 從筆記跳往山房或用瀏覽器換頁時，也要結束當篇對談並中止等待中的請求。
  for (const dialog of main.querySelectorAll('dialog.read-sheet[open]')) dialog.close();
  main.replaceChildren(node);
  document.title = node.dataset.title ? `${node.dataset.title}｜參參` : '參參 SAN SAN';
  for (const a of document.querySelectorAll('[data-nav]')) {
    if (a.dataset.nav === nav) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  // 第一次畫通常不動捲動與焦點；頁面標了 data-land（直接開某一段的網址）才定位。
  if (!firstRender || node.dataset.land) {
    const y = Number(node.dataset.scrollY ?? savedY) || 0;
    window.scrollTo(0, y);
    // 圖片載入後版面可能再變動，下一個畫格再對一次位置。
    if (y) requestAnimationFrame(() => { if (node.isConnected) window.scrollTo(0, y); });
    // 讓鍵盤與螢幕報讀使用者落在新內容；畫面可以用 data-return-focus 指定回來時該落在哪個控制項。
    const target = node.querySelector('[data-return-focus]');
    if (target) {
      target.focus({ preventScroll: true });
      // 要落在某一段（例如「看全部 31 座寺院」連到同一頁下方的清單）：自己把那一段捲到畫面上緣。
      // 不能靠 focus() 順便捲：iPhone 的 Safari 對標題這類元素 focus 時不捲動，畫面會停在原地，看起來像點了沒反應。
      // 回到上一頁（有記住的捲動位置 y）時不捲，留在原來的位置。
      if (!y && savedY == null) {
        const r = target.getBoundingClientRect();
        if (node.dataset.land || r.top < 0 || r.bottom > window.innerHeight) target.scrollIntoView();
      }
    } else main.focus({ preventScroll: true });
  }
  firstRender = false;
}

// 換行：文字依標點分段，之後加進來的內容也照樣處理。
watchPhrases(document.querySelector('main'));
window.addEventListener('hashchange', () => {
  entry = enter(location.hash, window.scrollY);
  render();
});
// 跳到主要內容是焦點操作，不能把目前的路由換成 #main。
document.querySelector('.skip-link').addEventListener('click', (event) => {
  event.preventDefault();
  main.focus();
});
void sync.start();
render();
mountToTop(document.querySelector('.to-top'));
