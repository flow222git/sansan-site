// Google 登入。Firebase 的程式（src/vendor/firebase）只在這裡動態載入：
// 沒按過登入、也沒登入過的訪客不會下載它，也不會連到 Google。
let loading = null;

// Firebase 的網站設定由登入網域自己提供（/__/firebase/init.js，內容是一次 firebase.initializeApp(設定) 的呼叫）。
// 這裡暫時放一個只會記下參數的替身去接它，拿到設定就收掉。這樣程式裡不必寫那組識別碼。
function fetchWebConfig(authDomain) {
  return new Promise((resolve, reject) => {
    const had = Object.hasOwn(window, 'firebase');
    const previous = window.firebase;
    let got = null;
    window.firebase = { initializeApp: (options) => { got = options; } };
    const tag = document.createElement('script');
    const done = () => {
      tag.remove();
      if (had) window.firebase = previous;
      else delete window.firebase;
      if (got?.projectId) resolve(got);
      else reject(new Error('讀不到登入設定'));
    };
    tag.src = `https://${authDomain}/__/firebase/init.js`;
    tag.onload = done;
    tag.onerror = done;
    document.head.append(tag);
  });
}

export function loadAuth(firebaseConfig) {
  loading ??= (async () => {
    const [{ initializeApp }, auth] = await Promise.all([
      import('../vendor/firebase/firebase-app.js'),
      import('../vendor/firebase/firebase-auth.js'),
    ]);
    const web = await fetchWebConfig(firebaseConfig.authDomain);
    if (web.projectId !== firebaseConfig.projectId) throw new Error('登入設定與專案不符');
    const app = initializeApp({ ...web, authDomain: firebaseConfig.authDomain }, 'sansan');
    const instance = auth.getAuth(app);
    const ready = new Promise((resolve) => {
      const off = auth.onAuthStateChanged(instance, () => {
        off();
        resolve();
      });
    });
    await ready;
    const pick = (u) => (u ? { uid: u.uid, email: u.email ?? '', name: u.displayName ?? '' } : null);
    return {
      user: () => pick(instance.currentUser),
      onUser: (cb) => auth.onAuthStateChanged(instance, (u) => cb(pick(u))),
      async signIn() {
        const provider = new auth.GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        return pick((await auth.signInWithPopup(instance, provider)).user);
      },
      signOut: () => auth.signOut(instance),
      token: () => instance.currentUser.getIdToken(),
    };
  })();
  return loading;
}
