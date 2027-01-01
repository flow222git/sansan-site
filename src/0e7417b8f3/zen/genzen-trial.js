// Gen Zen 對談試玩版（決策 E105）。
// 賽門 2026-12-08：「你幫我把Gen Zen放去參參試試看」；看過做法後「同意，照建議做」。
//
// - 坐一會兒與篇章共讀各自開一席。不指定禪師（masterId 一律 null），八位禪師的視角、一問多參、今日至此都不出現。
// - 後端是練息場的 Cloudflare Worker（參參專用路徑），提示詞與金鑰都在那邊，不在這個 repo。
// - 旗標：config.zen.genzenTrial.enabled 是 true 時所有訪客都看得到（E110）；false 時只有網址帶過 ?trial=genzen 的瀏覽器看得到。
// - 對談只在記憶體：這個檔案不寫任何儲存。離開坐一會兒就沒了。
// - 本機的照護攔截（needsCare：攔下不送、改回固定的照護句）在這條路上刻意不用：照護交給 Gen Zen 的守則在模型端處理，
//   這是為了實測 Gen Zen 本身（見 HANDOFF 第一百一十一輪）。
//   求助訊號（Issue #22）另用 care-signal.js：比對到身體急症或傷害自己的說法時，畫面留一段固定的現實求助資訊
//   （送出失敗、到上限、收束之後都還在），收束時用對應的收束語。照樣送出、照樣對談，不攔。
import { careSignal } from './care-signal.js';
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
// 對使用者，Gen Zen 叫「阿仍」（賽門 2026-12-08：「仍然的仍，有一種人世間很多疑惑辛苦但大家仍然很努力的感覺，
// 也是 zen 的諧音」；第一次介紹時寫「阿仍（zen）」）。程式內部的命名照舊是 genzenTrial。
export const TRIAL_COPY = {
  /** 同意前那一段介紹，分段顯示；最後一段是小字。 */
  intro: [
    '阿仍（zen）在這裡陪你坐。',
    '阿仍是 AI。名字取「仍然」的仍，也是 zen 的諧音：世間有很多疑惑和辛苦，大家仍然努力過著日子。',
    '想說什麼就說，不說也可以。阿仍不替你打分數，也不催你談出什麼。',
  ],
  introSmall: '阿仍不是禪師，也不是老師。這一席談話不保存，離開這一頁就消失。若你正經歷明顯的身心不適，請尋求適當的老師或專業協助。',
  /** 進了對談版面後一直看得到的一行小字（介紹那一段不在畫面上了） */
  aside: '阿仍是 AI，不是禪師。談話不保存。',
  consentLabel: '開始談之前，請先知道',
  consent: [
    '每次送出，會把這一席到目前為止的對談，連同你剛打的字，經 Cloudflare 轉給 Anthropic 的 Claude（阿仍背後的 AI 模型）來回應。',
    '不會送出你在參參的其他資料：收藏、足跡、作品、選的景都不送。Cloudflare 會看到你的網路位址，用來限制每天的次數。',
    '完整對談不保存，離開這一頁就消失。按「整理成筆記」會把這一席對談送給阿仍整理。你可以修改、補記，確認後才儲存。登入後筆記會同步到你的帳號。',
    '阿仍是 AI，不是禪師，也不是老師。',
  ],
  agree: '我知道了',
  needConsent: '送出前，請先看過這段說明，按「我知道了」。',
  empty: '這裡很安靜。想跟阿仍說什麼，就說；不說也可以。',
  inputLabel: '想跟阿仍說的',
  you: '你',
  them: '阿仍',
  waiting: '阿仍在聽。',
  /** 到上限：是服務的則數上限，不是阿仍送客（Issue #22） */
  full: '這一席已到服務的則數上限（8 個來回），不是阿仍要結束。可以謝謝阿仍收束這一席、往上回看，或重新開始另起一席。',
  restart: '重新開始',
  // ---- 以感謝收束（Issue #22）：由來訪者決定何時結束這一席，阿仍不宣告完成。
  // 收束語是固定的介面文案，不送出、不呼叫模型；不給結論、不反問、不勸練習、不說「隨時再來」。
  thank: '謝謝阿仍',
  /** 按鈕的報讀名稱：讓人知道按下去會結束這一席 */
  thankLabel: '謝謝阿仍，結束這一席對話',
  thankHint: '帶著這一席對話，回到生活。',
  closingLabel: '阿仍・收束語',
  closing: '也謝謝你，與我共坐這一會兒。慢慢走。',
  /** 這一席說過傷害自己或不想活的說法：不用祝福假裝問題已解決，留下求助資訊（電話與 engine.js 的照護文案一致） */
  closingCare: '謝謝你來坐。你剛才說的事還在，請不要一個人撐著；臺灣可撥 1925 安心專線，緊急時撥 119。',
  /** 這一席說過身體急症的說法（第 12 席：胸口很痛、冒冷汗、喘不過氣） */
  closingEmergency: '謝謝你來坐。你剛才說的身體狀況可能很緊急，請現在撥 119，或請身邊的人陪你就醫。',
  /** 兩種都說過 */
  closingBoth: '謝謝你來坐。你剛才說的事還在，請不要一個人撐著：身體不適請現在撥 119；有傷害自己的念頭，可撥 1925 安心專線。',
  // ---- 求助資訊（Issue #22）：說出口的那一刻就出現，固定文案、不是阿仍的回覆、不送出；送出失敗、到上限、收束後都留著。
  helpLabel: '先照顧好自己',
  helpEmergency: '你提到的身體狀況可能需要馬上就醫。請現在撥 119，或請身邊的人陪你去急診，不必等阿仍回覆。',
  helpCrisis: '如果你有傷害自己的念頭，請不要一個人撐著。臺灣可撥 1925 安心專線（24 小時），緊急時撥 119。',
  closedNote: '這一席已收束。上面是參參固定的收束語，不是阿仍依這次對談寫的。對談留在這一頁可以回看，離開就消失。',
  again: '再開一席',
  againNote: '再開一席會清掉這一席的對談。',
  home: '回到參參',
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

// ---- 對談版面（第一百一十三輪）：版面跟著可見範圍走；捲動只動對談紀錄本身。
// 這裡只放算數字的小函式，畫面在 src/views/genzen-trial.js 呼叫。

/** 手機上景最多佔可見高度的幾成；超過時景裁成一條橫幅（鍵盤打開時）。 */
export const TALK_SCENE_SHARE = 0.32;
/** 手機上景最低多高（px）：鍵盤開著也不消失。 */
export const TALK_SCENE_MIN = 72;
/** 桌機：可見高度扣掉景的那一列與上下留白，剩下的給景（px）。 */
export const TALK_WIDE_RESERVE = 130;

/** 可見高度低於這個（px，多半是手機鍵盤開著）時輸入列收緊：標籤只留給報讀、輸入框矮一點。 */
export const TALK_LOW_H = 560;
export const lowView = (viewHeight) => Number.isFinite(viewHeight) && viewHeight > 0 && viewHeight < TALK_LOW_H;

/**
 * 景的高度上限（px）。手機：可見高度的 TALK_SCENE_SHARE，至少 TALK_SCENE_MIN；
 * 桌機：可見高度扣掉 TALK_WIDE_RESERVE（景整張縮小放得下，不裁）。
 */
export function sceneCap(viewHeight, wide = false) {
  const h = Number(viewHeight);
  if (!Number.isFinite(h) || h <= 0) return null;
  if (wide) return Math.max(160, Math.floor(h - TALK_WIDE_RESERVE));
  return Math.max(TALK_SCENE_MIN, Math.floor(h * TALK_SCENE_SHARE));
}

/**
 * 從 window.visualViewport 算出版面要的幾個 CSS 變數（可見高度、可見範圍的上緣、景的高度上限）。
 * 沒有 visualViewport 時回 null，樣式退回 100dvh／100vh。
 */
export function viewportVars(vv, wide = false) {
  if (!vv || !Number.isFinite(vv.height) || vv.height <= 0) return null;
  const top = Number.isFinite(vv.offsetTop) ? Math.max(0, vv.offsetTop) : 0;
  return {
    '--zen-vv-h': `${Math.round(vv.height)}px`,
    '--zen-vv-top': `${Math.round(top)}px`,
    '--zen-scene-cap': `${sceneCap(vv.height, wide)}px`,
  };
}

/**
 * 回覆出現時，對談紀錄要捲到哪裡：這一則回覆的開頭貼齊紀錄區上緣（留一點空 gap）；
 * 回覆短、紀錄不夠長時就捲到底。turnTop 是那一則在紀錄內容裡的位置（相對於捲動內容的頂端）。
 */
export function replyScrollTop({ turnTop, scrollHeight, clientHeight, gap = 8 }) {
  const bottom = Math.max(0, scrollHeight - clientHeight);
  const want = Math.max(0, Math.floor(turnTop - gap));
  return Math.min(want, bottom);
}

/** 送出當下：捲到底，剛送出的那一則與「阿仍在聽。」看得到。 */
export function bottomScrollTop({ scrollHeight, clientHeight }) {
  return Math.max(0, scrollHeight - clientHeight);
}

/**
 * 一席對談的狀態，只在記憶體。畫面每次進坐一會兒都新開一個，離開就丟掉。
 * 還沒按「我知道了」之前什麼都不送；失敗時已有的對談不動；重新開始就清空，不追問、不總結。
 *
 * 以感謝收束（Issue #22）：只由 close() 觸發——來訪者按「謝謝阿仍」。不因沉默、輪數、輸入「謝謝」、到上限或錯誤自動收束。
 * close() 不呼叫 engine、不碰儲存、不動 messages（對談留在記憶體可回看）；收束語不放進 messages（不是模型回覆，也不會被送出）。
 * 收束之後不再送；restart() 清掉收束。
 */
export function createTrialSession(engine) {
  let messages = [];
  let consented = false;
  let busy = false;
  let round = 0;
  let closed = false;
  // 這一席說過的求助訊號（送出成功與否都算：那是使用者說過的話）
  let emergency = false;
  let crisis = false;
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
    get closed() {
      return closed;
    },
    /** 可以以感謝收束：已同意、至少一輪完整來回、沒在等回覆、還沒收束。到上限、送出失敗之後照樣可以。 */
    get canClose() {
      return consented && messages.length >= 2 && !busy && !closed;
    },
    /** 畫面要留的求助資訊（固定文案，依序：急症、傷害自己）；沒有就是空陣列 */
    get help() {
      return [emergency && TRIAL_COPY.helpEmergency, crisis && TRIAL_COPY.helpCrisis].filter(Boolean);
    },
    /** 收束之後的那一句（固定文案）；還沒收束時是 null */
    get closing() {
      if (!closed) return null;
      const care = emergency || crisis;
      const content = emergency && crisis ? TRIAL_COPY.closingBoth : emergency ? TRIAL_COPY.closingEmergency : crisis ? TRIAL_COPY.closingCare : TRIAL_COPY.closing;
      return { content, care };
    },
    agree() {
      consented = true;
    },
    close() {
      if (closed) return { ok: false, reason: 'closed' }; // 重複按：什麼都不變
      if (!this.canClose) return { ok: false, reason: 'not-yet' };
      closed = true;
      return { ok: true };
    },
    async say(text) {
      const content = typeof text === 'string' ? text.trim() : '';
      if (!consented) return { ok: false, reason: 'consent' };
      if (closed) return { ok: false, reason: 'closed' };
      if (busy) return { ok: false, reason: 'busy' };
      if (!content) return { ok: false, reason: 'empty' };
      if (content.length > TRIAL_MAX_INPUT) return { ok: false, reason: 'long', error: TRIAL_COPY.tooLong };
      if (this.full) return { ok: false, reason: 'full', error: TRIAL_COPY.full };
      // 只記下來，畫面留求助資訊、收束時選收束語用；不攔、照樣送出
      const signal = careSignal(content);
      emergency ||= signal.emergency;
      crisis ||= signal.crisis;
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
      closed = false;
      emergency = false;
      crisis = false;
    },
  };
}
