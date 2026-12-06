import { config } from './config.js';
import { createRepository } from './data/repository.js';
import { createPersonalStore, LocalStorageAdapter, MemoryAdapter } from './personal/store.js';
import { createFavorites, createFootprints, createHistory, createPrefs } from './personal/collections.js';
import { createEngine, probeEngine } from './zen/engine.js';
import { parseHash } from './router.js';
import { h, notFound, view } from './ui/dom.js';
import { home } from './views/home.js';
import { wander } from './views/wander.js';
import { card } from './views/card.js';
import { paths, path } from './views/paths.js';
import { master } from './views/master.js';
import { hut } from './views/hut.js';
import { temples } from './views/temples.js';
import { garden } from './views/garden.js';
import { gaze } from './views/gaze.js';
import { pick } from './views/pick.js';
import { myGarden } from './views/my-garden.js';
import { works } from './views/works.js';
import { start } from './views/start.js';
import { createArtEngine } from './art/engine.js';
import { createArtworks } from './personal/artworks.js';
import { buildVisuals } from './visual/for-node.js';
import { createMoments, IndexedDbMomentAdapter, MemoryMomentAdapter } from './personal/moments.js';

// 圖像的登錄表與節點對應表：第一次用到時才讀；讀不到就只用內建的素材，頁面照常。
let visualsPromise = null;
function loadVisuals() {
  const optional = (url) => fetchJson(url).catch(() => null);
  visualsPromise ??= Promise.all([optional('assets/heroes/manifest.json'), optional('assets/visual/manifest.json'), optional('assets/visual/node-map.json')]).then(
    ([heroes, delivered, nodeMap]) => buildVisuals({ heroes, delivered, nodeMap }),
  );
  return visualsPromise;
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`讀取失敗：${url}（${res.status}）`);
  return res.json();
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

const store = createPersonalStore(pickAdapter());
const ctx = {
  config,
  fetchJson,
  repo: createRepository({ fetchJson }),
  store,
  favorites: createFavorites(store),
  history: createHistory(store),
  footprints: createFootprints(store),
  moments: createMoments(await pickMomentAdapter()),
  prefs: createPrefs(store),
  // 只有在本機開發時才問後端在不在（npm start 帶 ZEN_PROVIDER 才有）；公開的靜態網站一律是示範引擎，不發任何請求。
  engine: ['localhost', '127.0.0.1'].includes(window.location.hostname) ? await probeEngine(config.zen) : createEngine(config.zen),
  artEngine: createArtEngine(),
  artworks: createArtworks(store),
  visuals: loadVisuals,
  rerender: () => render(),
};

const VIEWS = { home, wander, card, art: gaze, paths, path, master, hut, temples, garden, pick, myGarden, works, start };
const NAV = { wander: 'wander', card: 'wander', art: 'wander', paths: 'paths', path: 'paths', master: 'master', hut: 'hut', pick: 'hut', works: 'hut', myGarden: 'temples', temples: 'temples' };
let firstRender = true;
let renderToken = 0;

// 風格切換：預設「留白」（原本的設計）；「山水」是參考點點概念圖方向的第二風格。
const THEMES = { plain: '留白', scenic: '山水' };
const themeToggle = document.getElementById('theme-toggle');
function applyTheme(theme) {
  const name = THEMES[theme] ? theme : 'plain';
  if (name === 'plain') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = name;
  themeToggle.textContent = `風格：${THEMES[name]}（按一下切換）`;
  themeToggle.setAttribute('aria-pressed', String(name !== 'plain'));
  return name;
}
let theme = applyTheme(await ctx.prefs.get('theme', 'plain'));
themeToggle.addEventListener('click', async () => {
  theme = applyTheme(theme === 'plain' ? 'scenic' : 'plain');
  await ctx.prefs.set('theme', theme);
});

async function render() {
  const token = (renderToken += 1);
  const route = parseHash(location.hash);
  // 網址帶 ?theme=scenic 或 ?theme=plain 可直接預覽某個風格（不改變已儲存的選擇）。
  if (THEMES[route.query.theme]) applyTheme(route.query.theme);
  let node;
  try {
    node = await (VIEWS[route.name] ?? notFound)(ctx, route);
  } catch (error) {
    console.error(error);
    node = view(
      'error',
      '發生問題',
      h('h1', { class: 'page-title' }, '這一頁暫時打不開'),
      h('p', { class: 'notice' }, String(error.message ?? error)),
    );
  }
  if (token !== renderToken) return; // 期間已換頁
  main.replaceChildren(node);
  document.title = node.dataset.title ? `${node.dataset.title}｜參參` : '參參 SAN SAN';
  for (const a of document.querySelectorAll('[data-nav]')) {
    if (a.dataset.nav === NAV[route.name]) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  if (!firstRender) {
    const y = Number(node.dataset.scrollY) || 0;
    window.scrollTo(0, y);
    // 圖片載入後版面可能再變動，下一個畫格再對一次位置。
    if (y) requestAnimationFrame(() => window.scrollTo(0, y));
    // 讓鍵盤與螢幕報讀使用者落在新內容；畫面可以用 data-return-focus 指定回來時該落在哪個控制項。
    const target = node.querySelector('[data-return-focus]');
    if (target) target.focus({ preventScroll: Boolean(y) });
    else main.focus({ preventScroll: true });
  }
  firstRender = false;
}

window.addEventListener('hashchange', render);
render();
