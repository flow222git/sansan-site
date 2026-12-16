// 前端設定。這裡不得放任何金鑰或私密值。
export const config = {
  // 原型階段允許顯示草稿內容；正式發布前改為 false，只顯示已查核組合。
  allowDraftContent: true,
  // 畫面上要不要標「草稿」「未查核」「審查中」這一類的字（決策 E74：賽門要版面乾淨，先全部收起來）。
  // 資料裡的 reviewStatus 不受影響：沒查核的仍然是 draft。改回 true 就全部回來。
  showReviewMarks: false,
  // 觀庭能不能換到「坐看」（決策 E89：賽門 2026-12-07「規劃真正的立體」「好，動手吧」）。
  // true：觀庭左上有「視角」，按了才載入立體的那一份（src/garden/view3d.js、three.js）。false：只有俯看，立體不會被載入。
  garden3d: true,
  // 跨裝置同步（決策 E115，賽門 2026-12-16）：用 Google 帳號登入後，個人資料存到練息場的 Firebase，別台裝置登入同一個帳號就看得到。
  // enabled 改成 false：登入區塊不出現、不載入登入程式，資料只在各自的裝置。
  // 這裡只放專案名稱與登入網域。Firebase 的網站識別碼不寫在程式裡，按登入時才向登入網域讀取（src/sync/auth.js）；
  // 誰能讀寫由資料庫規則決定（docs/SYNC.md）。
  sync: {
    enabled: true,
    firebase: {
      authDomain: 'jointoenjoy.firebaseapp.com',
      projectId: 'jointoenjoy',
    },
  },
  zen: {
    engine: 'mock', // 'mock'：示範對談；'http'：經由自家後端端點
    endpoint: '/api/zen-master/chat', // 收束是同一個位置的 /close，狀態是 /status
    timeoutMs: 30000, // 一次請求最多等多久
    retries: 1, // 逾時、連不上、502／503／504 時再試幾次
    // Gen Zen 對談試玩版（決策 E105，賽門 2026-12-08「你幫我把Gen Zen放去參參試試看」「同意，照建議做」）。
    // 賽門 2026-12-09「阿仍可以直接上坐一會兒了」：enabled 打開，每位訪客的坐一會兒都是阿仍（決策 E110）。
    // 改回 false 就回到只有網址帶過 ?trial=genzen 的瀏覽器看得到。後端是練息場的 Worker，金鑰與提示詞都在那邊；每個 IP 每天 100 次。
    genzenTrial: {
      enabled: true,
      endpoint: 'https://calm-sunset-97f8.simon-ec6.workers.dev/sansan',
      trialKey: 'sansan_genzen_trial',
    },
  },
};
