// 換行：寧可在標點提早換行，也不要把一句話從中間折斷。
// 瀏覽器不會替中文斷詞，所以這裡把文字依標點切成一段一段（span.ph，inline-block）：
// 一段放得下就整段留在同一行；放不下時，樣式讓它在段內平均分行，不會只掉一兩個字到下一行。
// 只動畫面，不動資料；文字內容不變（複製、搜尋、螢幕閱讀器讀到的都一樣）。

/** 一段＝一串非標點的字，加上緊跟著的標點與收尾的引號括號。 */
const PHRASE = /[^，。；：？！、]+[，。；：？！、」』）》〉…—]*|[，。；：？！、」』）》〉…—]+/g;

/** 把一段文字切成數段。只有一段（沒有可切的標點）時回傳 null，不需要處理。 */
export function splitPhrases(text) {
  const parts = text.match(PHRASE);
  return parts && parts.length > 1 ? parts : null;
}

// 不處理的地方：自己已經分好行的原文與詩句、使用者輸入、有底線的連結與按鈕（inline-block 會讓底線斷掉；整列可點的清單項目沒有底線，照常處理）、標籤。
const SKIP = 'a:not(.node-item), button, summary, input, textarea, select, script, style, .ph, .badge, .original, .meet__quote, .pick__text, .art__note, .zen__turn, [data-no-phrase]';

/** 處理 root 底下所有還沒處理過的文字。 */
export function wrapPhrases(root) {
  if (!root?.ownerDocument) return;
  const doc = root.ownerDocument;
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const todo = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.nodeValue.length < 8 || n.parentElement?.closest(SKIP)) continue;
    const parts = splitPhrases(n.nodeValue);
    if (parts) todo.push([n, parts]);
  }
  for (const [node, parts] of todo) {
    const frag = doc.createDocumentFragment();
    for (const part of parts) {
      const span = doc.createElement('span');
      span.className = 'ph';
      span.textContent = part;
      frag.append(span);
    }
    node.replaceWith(frag);
  }
}

/** 之後才加進來的內容（換一批相遇、篩選清單）也照樣處理。 */
export function watchPhrases(root) {
  wrapPhrases(root);
  let busy = false;
  new MutationObserver((records) => {
    if (busy) return;
    busy = true;
    for (const r of records) for (const n of r.addedNodes) wrapPhrases(n.nodeType === 1 ? n : n.parentElement);
    busy = false;
  }).observe(root, { childList: true, subtree: true });
}
