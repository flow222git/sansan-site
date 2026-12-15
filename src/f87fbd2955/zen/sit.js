// 「帶這一問，坐一會」：從某張卡帶著它的參參提問進禪室（Issue #14）。
// 只認這份名單裡的固定節點 ID。網址只帶節點 ID（?from=koan-polishing-tile），
// 問題的文字由節點資料查出來；訪客輸入的任何東西都不進網址、不預填、不送出。
// 純邏輯，瀏覽器與測試共用。
export const SIT_SOURCES = ['koan-polishing-tile'];

/** 合法的來源節點 ID，否則 null。 */
export const sitSource = (id) => (typeof id === 'string' && SIT_SOURCES.includes(id) ? id : null);

// 從卡片點進禪室時記一筆（只在這個分頁，只有節點 ID 與方向，沒有任何對談或輸入），
// 「就此別過」時才知道能不能用上一頁回到原本的卡。
const KEY = 'sansan:sit';
const tab = () => globalThis.sessionStorage;
const read = (storage) => {
  try {
    return JSON.parse(storage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
};
const write = (storage, value) => {
  try {
    if (value) storage.setItem(KEY, JSON.stringify(value));
    else storage.removeItem(KEY);
  } catch {
    /* 不能儲存時，只是回到卡片後焦點不會落在承接入口 */
  }
};

/** 卡片：使用者按下承接入口。 */
export const markLeavingCard = (id, storage = tab()) => write(storage, { id, via: 'card' });
/** 禪室：進來時取走這筆紀錄。回傳是不是剛從那張卡點進來的。 */
export function arrivedFromCard(id, storage = tab()) {
  const note = read(storage);
  write(storage, null);
  return note.via === 'card' && note.id === id;
}
/** 禪室：別過，要回到卡片。 */
export const markReturning = (id, storage = tab()) => write(storage, { id, via: 'return' });
/** 卡片：是不是剛從禪室別過回來（是的話取走紀錄，焦點回到承接入口）。 */
export function returnedFromSit(id, storage = tab()) {
  const note = read(storage);
  if (note.via !== 'return' || note.id !== id) return false;
  write(storage, null);
  return true;
}

// 這張卡是不是從「入庭」走近那組石讀到的（Issue #15）。只讀入庭自己留在分頁裡的紀錄
// （構圖、石組對應的節點 ID、選了哪一組、是不是正要回來），不另外存東西。
// 是的話，禪室多一個「回到庭中」：回去時是同一座庭、同一組石、同一個視角。
const GARDEN_KEY = 'sansan:garden';
export function gardenOrigin(id, storage = tab()) {
  try {
    const g = JSON.parse(storage.getItem(GARDEN_KEY)) ?? {};
    return g.returning === true && Array.isArray(g.ids) && Number.isInteger(g.chosen) && g.ids[g.chosen] === id;
  } catch {
    return false;
  }
}
