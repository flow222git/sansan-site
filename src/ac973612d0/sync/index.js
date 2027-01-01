// 跨裝置同步的總管：登入狀態、什麼時候同步、把結果告訴畫面。
// 登入是自願的。沒登入時這裡什麼都不做，個人資料照舊只在這台裝置。
import { createCloud } from './cloud.js';
import { syncOnce } from './engine.js';

const FLAG = 'sansan:sync:on'; // 這台裝置登入過，下次開站時才去載入登入用的程式
const baseKey = (uid) => `sansan:sync:base:${uid}`;
const DELAY = 4000; // 本機改動後等多久再推

/** 包一層：資料有改動時通知一聲。同步自己寫回本機時用原本的 adapter，不會繞回來。 */
export function watch(adapter, onChange, methods) {
  const wrapped = { name: adapter.name };
  for (const m of ['get', 'set', 'remove', 'keys', 'all', 'put', 'delete', 'clear']) {
    if (typeof adapter[m] !== 'function') continue;
    wrapped[m] = methods.includes(m)
      ? async (...args) => {
          const out = await adapter[m](...args);
          onChange();
          return out;
        }
      : (...args) => adapter[m](...args);
  }
  return wrapped;
}

export function createSync({ config, adapter, momentAdapter, storage, photo, loadAuth, onLocalChange = () => {}, now = () => new Date().toISOString() }) {
  const enabled = !!(config?.enabled && config.firebase?.projectId && storage && adapter.name !== 'memory');
  let auth = null;
  let user = null;
  let running = null;
  let again = false;
  let timer = null;
  const listeners = new Set();
  const state = { enabled, status: 'signedOut', email: '', lastSyncAt: null, message: '' };
  const emit = (patch) => {
    Object.assign(state, patch);
    for (const cb of listeners) cb(state);
  };

  const baseStore = () => ({
    get: async () => {
      try {
        return JSON.parse(storage.getItem(baseKey(user.uid)) ?? 'null');
      } catch {
        return null;
      }
    },
    set: async (b) => storage.setItem(baseKey(user.uid), JSON.stringify(b)),
  });
  const cloud = () => createCloud({ projectId: config.firebase.projectId, uid: user.uid, getToken: () => auth.token() });

  async function run() {
    if (!user) return;
    if (running) {
      again = true;
      return running;
    }
    emit({ status: 'syncing', message: '' });
    running = (async () => {
      try {
        const report = await syncOnce({ adapter, momentAdapter, cloud: cloud(), baseStore: baseStore(), photo });
        const notes = [];
        if (report.photoLimit) notes.push('雲端的片刻已達上限，新的片刻只留在這台裝置。');
        if (report.failed) notes.push(`有 ${report.failed} 筆沒傳成功，下次同步會再試。`);
        emit({ status: report.failed ? 'partial' : 'ok', lastSyncAt: now(), message: notes.join('') });
        if (report.localChanged) onLocalChange();
      } catch (err) {
        emit({ status: 'error', message: err?.status === 403 ? '雲端拒絕了這次同步（權限不足）。' : '同步沒有成功，稍後會再試。資料仍在這台裝置。' });
      } finally {
        running = null;
        if (again) {
          again = false;
          run();
        }
      }
    })();
    return running;
  }

  let unsubscribe;
  function observe() {
    unsubscribe?.();
    unsubscribe = auth.onUser((u) => {
      if (u?.uid === user?.uid) return;
      user = null;
      clearTimeout(timer);
      emit({ status: "signedOut", email: "", lastSyncAt: null, message: "" });
    });
  }

  async function attach() {
    auth = await loadAuth(config.firebase);
    user = auth.user();
    if (user) {
      observe();
      emit({ email: user.email });
      await run();
    } else {
      storage.removeItem(FLAG);
      emit({ status: "signedOut" });
    }
  }

  return {
    state,
    subscribe(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    get signedIn() {
      return !!user;
    },
    /** 開站時呼叫：這台裝置登入過才動，沒登入過什麼都不載入。 */
    async start() {
      if (!enabled) return;
      try {
        if (storage.getItem(FLAG) !== '1') return;
        emit({ status: 'restoring' });
        await attach();
      } catch {
        emit({ status: 'error', message: '登入狀態讀不到，稍後再試。資料仍在這台裝置。' });
      }
    },
    async signIn() {
      if (!enabled || user || ['signingIn', 'restoring'].includes(state.status)) return;
      emit({ status: 'signingIn', message: '' });
      try {
        // 快取已就緒時直接開窗。首次下載若耗盡瀏覽器的點按授權，再請使用者點一次。
        if (!auth) {
          auth = await loadAuth(config.firebase);
          if (globalThis.navigator?.userActivation?.isActive === false) {
            emit({ status: 'signedOut', message: '準備好了，請再按一次「用 Google 登入」。' });
            return;
          }
        }
        user = await auth.signIn();
        observe();
        storage.setItem(FLAG, '1');
        emit({ email: user.email });
        await run();
      } catch (err) {
        const code = err?.code ?? '';
        const message = /popup-closed|cancelled-popup/.test(code)
          ? ''
          : /popup-blocked/.test(code)
            ? '瀏覽器擋住了登入視窗，請允許彈出視窗後再試一次。'
            : /unauthorized-domain/.test(code)
              ? '這個網址還沒有被允許登入。'
              : /network-request-failed/.test(code)
                ? '無法連到 Google，請檢查網路後重試。'
                : /operation-not-allowed|configuration-not-found/.test(code)
                  ? '此網站的 Google 登入尚未設定完成。'
                  : '登入沒有成功，請再試一次。';
        emit({ status: 'signedOut', message });
      }
    },
    async signOut() {
      clearTimeout(timer);
      unsubscribe?.();
      unsubscribe = null;
      storage.removeItem(FLAG);
      if (auth) await auth.signOut();
      user = null;
      emit({ status: 'signedOut', email: '', lastSyncAt: null, message: '' });
    },
    syncNow: run,
    /** 本機資料有改動：過幾秒推上去。 */
    touch() {
      if (!user) return;
      clearTimeout(timer);
      timer = setTimeout(run, DELAY);
    },
    /** 刪掉雲端上的全部資料並登出；這台裝置上的資料留著。 */
    async deleteCloud() {
      if (!user) return;
      clearTimeout(timer);
      if (running) await running;
      const uid = user.uid;
      await cloud().deleteAll();
      storage.removeItem(baseKey(uid));
      await this.signOut();
    },
    /** 清掉這台裝置的同步紀錄（刪除本機資料時用），讓雲端的資料不被當成「本機刪掉的」。 */
    forgetDevice() {
      for (let i = storage.length - 1; i >= 0; i -= 1) {
        const k = storage.key(i);
        if (k?.startsWith('sansan:sync:base:')) storage.removeItem(k);
      }
    },
  };
}
