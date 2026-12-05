// 禪室 AI 引擎介面。
//
// 畫面只呼叫 engine.reply()，不知道背後是示範腳本還是真正的模型。
// 正式串接時由「後端」持有 API key 並呼叫模型；前端只打自家端點，
// 因此這個檔案與整個 src/ 都不得出現任何金鑰。契約見 docs/AI_ZEN_MASTER.md。
//
// reply({ masterId, messages }) → { content, citations, isSimulation, notice }
//   masterId: 指定某一位禪師的視角；null 表示不指定（預設，不扮演任何人）
//   messages: [{ role: 'user' | 'master', content }]
// 回應原則（先理解、照見、適時參究、回到日用、適可而止；不捏造引文、不評定證悟）見 docs/AI_ZEN_MASTER.md。

const CARE_PATTERN = /想死|自殺|輕生|活不下去|傷害自己|自殘|撐不下去|崩潰/;

const CARE_NOTICE =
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
    async reply({ messages }) {
      const last = [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';
      if (CARE_PATTERN.test(last)) {
        return { content: CARE_NOTICE, citations: [], isSimulation: true, notice: 'care' };
      }
      const turn = messages.filter((m) => m.role === 'user').length;
      return {
        content: DEMO_REPLIES[(turn - 1 + DEMO_REPLIES.length) % DEMO_REPLIES.length],
        citations: [],
        isSimulation: true,
        notice: 'demo',
      };
    },
  };
}

/** 正式串接用：只送到自家後端端點，金鑰由後端處理。Phase 1 未啟用。 */
export function createHttpEngine({ endpoint, fetchImpl = globalThis.fetch }) {
  return {
    id: 'http',
    isDemo: false,
    async reply({ masterId, messages }) {
      const res = await fetchImpl(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ masterId: masterId ?? null, messages }),
      });
      if (!res.ok) throw new Error(`禪室服務回應 ${res.status}`);
      const { reply } = await res.json();
      return {
        content: reply.content,
        citations: reply.citations ?? [],
        isSimulation: true,
        notice: reply.notice ?? null,
      };
    },
  };
}

export function createEngine(config = {}) {
  if (config.engine === 'http') return createHttpEngine({ endpoint: config.endpoint });
  return createMockEngine();
}
