// 前端設定。這裡不得放任何金鑰或私密值。
export const config = {
  // 原型階段允許顯示草稿內容（畫面上會標示）；正式發布前改為 false，只顯示已查核組合。
  allowDraftContent: true,
  zen: {
    engine: 'mock', // 'mock'：示範對談；'http'：經由自家後端端點
    endpoint: '/api/zen-master/chat', // 收束是同一個位置的 /close，狀態是 /status
    timeoutMs: 30000, // 一次請求最多等多久
    retries: 1, // 逾時、連不上、502／503／504 時再試幾次
  },
};
