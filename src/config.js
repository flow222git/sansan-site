// 前端設定。這裡不得放任何金鑰或私密值。
export const config = {
  // 原型階段允許顯示草稿內容（畫面上會標示）；正式發布前改為 false，只顯示已查核組合。
  allowDraftContent: true,
  zen: {
    engine: 'mock', // 'mock'：示範對談；'http'：經由自家後端端點
    endpoint: '/api/zen-master/chat',
  },
};
