// 回到上方（賽門 2026-12-08：「因為現在資訊量有點多了，所以右下角幫我做一個回到上方的功能」）。
// 捲過一個半螢幕才出現，回到上面就收起來；點了回到頁首，焦點落回主內容，鍵盤與報讀的人也回到開頭。
// 「減少動態」時直接跳上去，不滑。坐一會兒的靜觀與看庭院的全螢幕不出現（樣式在 main.css「回到上方」）。

/** 捲過幾個螢幕高才出現。 */
export const SHOW_AFTER = 1.5;

/** 要不要出現：捲動的距離超過一個半螢幕。 */
export const shouldShow = (scrollY, viewport) => Number(scrollY) > Number(viewport) * SHOW_AFTER;

export function mountToTop(button, win = window) {
  if (!button) return;
  const update = () => { button.hidden = !shouldShow(win.scrollY, win.innerHeight); };
  let pending = false;
  win.addEventListener('scroll', () => {
    if (pending) return;
    pending = true;
    win.requestAnimationFrame(() => { pending = false; update(); });
  }, { passive: true });
  // 換頁時頁面會回到上面，下一個畫格再看一次
  win.addEventListener('hashchange', () => win.requestAnimationFrame(update));
  button.addEventListener('click', () => {
    const still = win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    win.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
    win.document.getElementById('main')?.focus({ preventScroll: true });
  });
  update();
}
