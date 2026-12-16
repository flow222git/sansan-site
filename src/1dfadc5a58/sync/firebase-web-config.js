// Firebase 的網站設定（專案 lianxichang-me，練息場「我的」頁面登入用的同一個專案；賽門 2026-12-16 指定）。
// 這一組是公開的網站識別碼，不是金鑰：它本來就寫在練息場公開的網頁程式裡，任何訪客都看得到。
// 它只用來指出「是哪一個 Firebase 專案」；誰能讀寫資料由資料庫規則決定（docs/SYNC.md），
// 哪些網站可以用它登入由 Firebase 後台的「已授權網域」決定。
// 真正的秘密（服務帳戶金鑰、AI 的 API key）一律不得放進這個檔或前端任何地方。
// 「前端不得出現金鑰樣式字串」的測試只對這一個檔開例外，並由 tests/sync.test.mjs 檢查它只含下列欄位。
export const firebaseWebConfig = {
  apiKey: 'AIzaSyCxogQ_5H43cRGl4QWXvHhWFYgwxM6bLHM',
  authDomain: 'lianxichang-me.firebaseapp.com',
  projectId: 'lianxichang-me',
  appId: '1:531763902352:web:6f995c86625cf2cd4b2515',
};
