// Google 登入。Firebase 的程式（src/vendor/firebase）只在這裡動態載入：
// 沒按過登入、也沒登入過的訪客不會下載它，也不會連到 Google。
let loading = null;

export function loadAuth(firebaseConfig) {
  loading ??= (async () => {
    const [{ initializeApp }, auth] = await Promise.all([
      import('../vendor/firebase/firebase-app.js'),
      import('../vendor/firebase/firebase-auth.js'),
    ]);
    const app = initializeApp(firebaseConfig, 'sansan');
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
  })().catch((error) => {
    loading = null;
    throw error;
  });
  return loading;
}
