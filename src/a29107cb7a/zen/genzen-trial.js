// Gen Zen 對談試玩版（決策 E105）。
// 賽門 2026-12-08：「你幫我把Gen Zen放去參參試試看」；看過做法後「同意，照建議做」。
//
// - 只在坐一會兒；不指定禪師（masterId 一律 null），八位禪師的視角、一問多參、今日至此都不出現。
// - 後端是練息場的 Cloudflare Worker（參參專用路徑），提示詞與金鑰都在那邊，不在這個 repo。
// - 旗標關閉：config.zen.genzenTrial.enabled 是 false；只有網址帶過 ?trial=genzen 的瀏覽器看得到。
// - 對談只在記憶體：這個檔案不寫任何儲存。離開坐一會兒就沒了。
// - 本機的照護攔截（CARE_PATTERN／needsCare）在這條路上刻意不用：照護交給 Gen Zen 的守則在模型端處理，
//   這是為了實測 Gen Zen 本身（見 HANDOFF 第一百一十一輪）。
import { createHttpEngine } from './engine.js';

/** 一段對談（含回覆）最多幾則。Worker 一次最多收 15 則、最後一則是使用者，所以回完第 8 輪就到頂。 */
export const TRIAL_MAX_MESSAGES = 16;
/** 使用者一次最多打幾個字（Worker 的上限）。 */
export const TRIAL_MAX_INPUT = 1000;
/** 一則回覆最多幾個字（Worker 收回來的上限；超過的下一次送不出去）。 */
export const TRIAL_MAX_REPLY = 6000;
/** 網址查詢字串裡的本機開關：?trial=genzen 打開，?trial=off 收回。 */
export const TRIAL_PARAM = 'trial';

// 試玩版的文案集中在這裡（畫面在 src/views/genzen-trial.js）。
export const TRIAL_COPY = {
  badge: '試驗中',
  intro: 'Gen Zen 對談。回應由 AI 產生，不是禪師，也不是老師；這一席談話不保存，離開這一頁就消失。',
  care: '若你正經歷明顯的身心不適，請尋求適當的老師或專業協助。',
  consentLabel: '開始談之前，請先知道',
  consent: [
    '每次送出，會把這一席到目前為止的對談，連同你剛打的字，經 Cloudflare 轉給 Anthropic 的 Claude（一個 AI 模型）來回應。',
    '不會送出你在參參的其他資料：收藏、足跡、作品、選的景都不送。Cloudflare 會看到你的網路位址，用來限制每天的次數。',
    '對談不保存：不存在這台裝置，也不進任何匯出；離開這一頁就消失。',
    '和你對談的是 AI，不是禪師，也不是老師。',
  ],
  agree: '我知道了',
  needConsent: '送出前，請先看過這段說明，按「我知道了」。',
  empty: '這裡很安靜。想說什麼，就說；不說也可以。',
  you: '你',
  them: 'Gen Zen・AI',
  waiting: '正在回應……',
  full: '這一席談到這裡了。想再談，可以重新開始。',
  restart: '重新開始',
  tooLong: `一次最多 ${TRIAL_MAX_INPUT} 字。`,
  limitDefault: '今天的對談次數已達上限，明天再來。',
  failed: '這一次沒有得到回應。你打的字還在，可以再送一次。',
};

/**
 * 讀網址的查詢字串（hash 路由的 # 之前那一段），切換這台瀏覽器的本機開關。
 * ?trial=genzen → storage[key] = '1'；?trial=off → 移除；其他值不動。儲存不能用時安靜略過。
 */
export function applyTrialSwitch(search, storage, key) {
  if (!key) return;
  let value = null;
  try {
    value = new URLSearchParams(search ?? '').get(TRIAL_PARAM);
  } catch {
    return;
  }
  try {
    if (value === 'genzen') storage.setItem(key, '1');
    else if (value === 'off') storage.removeItem(key);
  } catch {
    /* 這個瀏覽器不讓存：當作沒有開 */
  }
}

/** 試玩版開不開：設定打開，或這台瀏覽器開過本機開關。 */
export function trialOn(trial, storage) {
  if (!trial) return false;
  if (trial.enabled === true) return true;
  try {
    return storage?.getItem(trial.trialKey) === '1';
  } catch {
    return false;
  }
}

/** 送給 Worker 的對談合不合規矩：1–15 則、從使用者開始嚴格交替、最後一則是使用者。 */
export function validTrialMessages(messages) {
  return (
    Array.isArray(messages) &&
    messages.length >= 1 &&
    messages.length < TRIAL_MAX_MESSAGES &&
    messages.at(-1)?.role === 'user' &&
    messages.every((m, i) => {
      if (!m || typeof m.content !== 'string') return false;
      if (m.role !== (i % 2 === 0 ? 'user' : 'master')) return false;
      return m.role === 'user' ? m.content.length >= 1 && m.content.length <= TRIAL_MAX_INPUT : m.content.length <= TRIAL_MAX_REPLY;
    })
  );
}

/**
 * 試玩用的引擎：沿用 createHttpEngine 打 Worker，masterId 固定 null，只取回覆的文字。
 * 不呼叫 /close、不呼叫 /status；citations、notice、invite 一律不用。
 * 429 丟出 Worker 回的那句話（limited: true）；其他失敗丟出一句簡短的話。
 */
export function createTrialEngine({ endpoint, fetchImpl = (url, init) => globalThis.fetch(url, init), timeoutMs = 30000, retries = 1 } = {}) {
  const http = createHttpEngine({ endpoint, fetchImpl, timeoutMs, retries, isDemo: false, validate: validTrialMessages });
  return {
    id: 'genzen-trial',
    async reply(messages, signal) {
      let content;
      try {
        ({ content } = await http.reply({ masterId: null, messages, signal }));
      } catch (error) {
        if (error.status === 429) {
          const limited = new Error(error.detail || TRIAL_COPY.limitDefault);
          limited.limited = true;
          throw limited;
        }
        throw new Error(TRIAL_COPY.failed);
      }
      // 太長的回覆下一次送不回去（Worker 只收 6000 字以內），不收下
      if (content.length > TRIAL_MAX_REPLY) throw new Error(TRIAL_COPY.failed);
      return content;
    },
  };
}

/**
 * 一席對談的狀態，只在記憶體。畫面每次進坐一會兒都新開一個，離開就丟掉。
 * 還沒按「我知道了」之前什麼都不送；失敗時已有的對談不動；重新開始就清空，不追問、不總結。
 */
export function createTrialSession(engine) {
  let messages = [];
  let consented = false;
  let busy = false;
  let round = 0;
  return {
    get messages() {
      return messages.map((m) => ({ ...m }));
    },
    get consented() {
      return consented;
    },
    get busy() {
      return busy;
    },
    /** 再送一句加一則回覆就超過上限了 */
    get full() {
      return messages.length + 2 > TRIAL_MAX_MESSAGES;
    },
    agree() {
      consented = true;
    },
    async say(text) {
      const content = typeof text === 'string' ? text.trim() : '';
      if (!consented) return { ok: false, reason: 'consent' };
      if (busy) return { ok: false, reason: 'busy' };
      if (!content) return { ok: false, reason: 'empty' };
      if (content.length > TRIAL_MAX_INPUT) return { ok: false, reason: 'long', error: TRIAL_COPY.tooLong };
      if (this.full) return { ok: false, reason: 'full', error: TRIAL_COPY.full };
      const asked = [...messages, { role: 'user', content }];
      const mine = round;
      busy = true;
      try {
        const reply = await engine.reply(asked);
        if (mine !== round) return { ok: false, reason: 'restarted' };
        messages = [...asked, { role: 'master', content: reply }];
        return { ok: true };
      } catch (error) {
        if (mine !== round) return { ok: false, reason: 'restarted' };
        return { ok: false, reason: error.limited ? 'limit' : 'error', error: error.message };
      } finally {
        if (mine === round) busy = false;
      }
    },
    restart() {
      messages = [];
      round += 1;
      busy = false;
    },
  };
}
