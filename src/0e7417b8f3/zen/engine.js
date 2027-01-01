// 禪室 AI 引擎介面。
//
// 畫面只呼叫 engine.reply() 與 engine.close()，不知道背後是示範規則還是真正的模型。
// 正式串接時由「後端」持有 API key 並呼叫模型；前端只打自家端點，
// 因此這個檔案與整個 src/ 都不得出現任何金鑰。契約見 docs/AI_ZEN_MASTER.md。
//
// reply({ masterId, messages, signal?, variant? }) → { content, citations, isSimulation, notice, invite }
//   variant: 一問多參時第幾位（1 起）。只有示範引擎用它換一句固定回覆，免得幾位回同一句；後端不收這個值。
//   masterId: 指定某一位禪師的視角；null 表示不指定（預設，不扮演任何人）
//   messages: [{ role: 'user' | 'master', content }]
//   invite: 使用者表示想告一段落時為 true，畫面可以（只一次）邀請「今日至此」
// close({ masterId, messages, signal? }) → { closing }
//   closing: 一句收束語與一件作品的參數（格式與檢查見 src/zen/closing.js）
// 回應原則（先理解、照見、適時參究、回到日用、適可而止；不捏造引文、不評定證悟）見 docs/AI_ZEN_MASTER.md。
import { CARE_PATTERN, localClosing, sanitizeClosing, validMessages, wantsToStop } from './closing.js';

export const CARE_NOTICE =
  '你提到的狀況聽起來很不容易。這裡只是示範對談，無法取代實際的陪伴與照護。' +
  '若你正處在危險或難以承受的狀態，請先聯絡身邊信任的人，或尋求專業協助' +
  '（臺灣可撥 1925 安心專線，或 119）。禪語不能取代必要的照護。';

// 示範用的固定回覆：皆為現代擬寫的提問，不是任何禪師的原話。
const DEMO_REPLIES = [
  '先不急著找答案。你說這句話的此刻，身體哪裡最有感覺？',
  '如果這個問題暫時沒有答案，你今天會怎麼過？',
  '你問的是這件事本身，還是你對這件事的想法？',
  '把剛才那句話裡最重的一個詞拿掉，還剩下什麼？',
];

export function createMockEngine() {
  return {
    id: 'mock',
    isDemo: true,
    async reply({ messages, variant = 0 }) {
      const last = [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';
      if (CARE_PATTERN.test(last)) {
        return { content: CARE_NOTICE, citations: [], isSimulation: true, notice: 'care', invite: false };
      }
      const turn = messages.filter((m) => m.role === 'user').length;
      return {
        content: DEMO_REPLIES[(turn - 1 + (Number.isInteger(variant) && variant > 0 ? variant : 0) + DEMO_REPLIES.length) % DEMO_REPLIES.length],
        citations: [],
        isSimulation: true,
        notice: 'demo',
        invite: wantsToStop(last),
      };
    },
    /** 本機示範的收束：只做字詞比對，不是 AI 的理解。對談不離開這個頁面。 */
    async close({ messages }) {
      const closing = localClosing(messages);
      if (!closing) throw new Error('還沒有可以收束的對談');
      return { closing };
    },
  };
}

const RETRY_STATUS = new Set([502, 503, 504]);

/**
 * 正式串接用：只送到自家後端端點，金鑰由後端處理。
 * 逾時（timeoutMs）會中止；網路錯誤、逾時與 502／503／504 會再試 retries 次；
 * 呼叫端可以用 signal 取消，取消後不再重試。任何失敗都只丟出錯誤，不動呼叫端的對談。
 * isDemo：後端接的是測試服務（不是真的模型）時為 true，畫面仍然標成示範。
 * validate：送出前檢查對談格式的函式（預設 validMessages）；Gen Zen 試玩版另有自己的規則（src/zen/genzen-trial.js）。
 * 後端回非 2xx 時，丟出的錯誤訊息仍是「禪室服務回應 <狀態碼>」，另外帶 status 與後端 { error } 的文字（detail）。
 */
export function createHttpEngine({ endpoint, fetchImpl = globalThis.fetch, timeoutMs = 30000, retries = 1, isDemo = false, validate = validMessages }) {
  const base = endpoint.replace(/\/chat$/, '');

  async function failure(res) {
    const error = new Error(`禪室服務回應 ${res.status}`);
    error.status = res.status;
    try {
      const data = await res.json();
      if (typeof data?.error === 'string' && data.error.trim()) error.detail = data.error.trim().slice(0, 200);
    } catch {
      /* 回應不是 JSON：只有狀態碼 */
    }
    return error;
  }

  async function post(url, { masterId, messages }, signal) {
    if (!validate(messages)) throw new Error('對談的格式不對，沒有送出');
    const body = JSON.stringify({ masterId: masterId ?? null, messages: messages.map(({ role, content }) => ({ role, content })) });
    for (let attempt = 0; ; attempt += 1) {
      if (signal?.aborted) throw new Error('已取消');
      const controller = new AbortController();
      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, timeoutMs);
      const onAbort = () => controller.abort();
      signal?.addEventListener('abort', onAbort, { once: true });
      try {
        const res = await fetchImpl(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, signal: controller.signal });
        if (res.ok) return await res.json();
        if (!(RETRY_STATUS.has(res.status) && attempt < retries)) throw await failure(res);
      } catch (error) {
        if (signal?.aborted) throw new Error('已取消');
        if (/^禪室服務回應/.test(error.message)) throw error;
        if (attempt >= retries) throw new Error(timedOut ? '禪室服務沒有在時間內回應' : '連不上禪室服務');
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', onAbort);
      }
    }
  }

  return {
    id: 'http',
    isDemo,
    async reply({ masterId, messages, signal }) {
      const { reply } = await post(endpoint, { masterId, messages }, signal);
      if (typeof reply?.content !== 'string' || !reply.content.trim()) throw new Error('禪室服務的回應格式不對');
      return {
        content: reply.content,
        citations: reply.citations ?? [],
        isSimulation: true,
        notice: reply.notice ?? null,
        invite: reply.invite === true,
      };
    },
    async close({ masterId, messages, signal }) {
      const data = await post(`${base}/close`, { masterId, messages }, signal);
      // 後端回來的收束在這裡再檢查一次：格式不對、或「引用」在對談裡找不到，都不用。
      const closing = sanitizeClosing(data?.closing, messages);
      if (!closing) throw new Error('禪室服務的收束格式不對');
      return { closing };
    },
  };
}

export function createEngine(config = {}) {
  if (config.engine === 'http') return createHttpEngine({ endpoint: config.endpoint, timeoutMs: config.timeoutMs, retries: config.retries });
  return createMockEngine();
}

/**
 * 本機開發用：問後端「在不在」。在就用 HTTP 引擎（後端說自己是測試服務時仍標成示範），不在就用示範引擎。
 * 公開的靜態網站沒有後端，不會呼叫這個函式。
 */
export async function probeEngine(config = {}, fetchImpl = globalThis.fetch) {
  if (config.engine === 'http') return createEngine(config);
  try {
    const res = await fetchImpl(`${config.endpoint.replace(/\/chat$/, '')}/status`);
    const status = res.ok ? await res.json() : null;
    if (status?.available === true) return createHttpEngine({ endpoint: config.endpoint, fetchImpl, timeoutMs: config.timeoutMs, retries: config.retries, isDemo: status.isDemo !== false });
  } catch {
    /* 沒有後端：用示範引擎 */
  }
  return createMockEngine();
}
