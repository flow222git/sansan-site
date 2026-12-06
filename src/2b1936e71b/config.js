// 前端設定。這裡不得放任何金鑰或私密值。
export const config = {
  // 原型階段允許顯示草稿內容；正式發布前改為 false，只顯示已查核組合。
  allowDraftContent: true,
  // 畫面上要不要標「草稿」「未查核」「審查中」這一類的字（決策 E74：賽門要版面乾淨，先全部收起來）。
  // 資料裡的 reviewStatus 不受影響：沒查核的仍然是 draft。改回 true 就全部回來。
  showReviewMarks: false,
  zen: {
    engine: 'mock', // 'mock'：示範對談；'http'：經由自家後端端點
    endpoint: '/api/zen-master/chat', // 收束是同一個位置的 /close，狀態是 /status
    timeoutMs: 30000, // 一次請求最多等多久
    retries: 1, // 逾時、連不上、502／503／504 時再試幾次
  },
};
