// 只把一個編號交給瀏覽器。閱讀位置與清單條件留在這個分頁的記憶體裡，重整即清除。
// 依歷史項目取回，避免重新從導覽進入同一網址時帶到上一次的條件。
export function createBrowserTrail(history) {
  let serial = 0;
  let current;
  const entries = new Map();
  history.scrollRestoration = 'manual';

  return function enter(hash, y) {
    if (current) current.y = y;
    const saved = entries.get(history.state?.sansan);
    if (saved && saved.hash === hash) {
      current = saved;
    } else {
      current = { hash, canGoBack: Boolean(current), browse: {} };
      entries.set(++serial, current);
      history.replaceState({ ...history.state, sansan: serial }, '');
      if (entries.size > 80) entries.delete(entries.keys().next().value);
    }
    return current;
  };
}

export const compact = () => globalThis.matchMedia?.('(max-width: 940px)').matches ?? false;
