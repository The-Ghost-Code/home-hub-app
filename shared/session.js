import { initializeApp } from "firebase/app";
import {
  initializeAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  browserSessionPersistence,
  browserLocalPersistence,
} from "firebase/auth";
import {
  initializeFirestore,
  persistentLocalCache,
  persistentSingleTabManager,
  doc,
  collection,
  onSnapshot,
  writeBatch,
  terminate,
  clearIndexedDbPersistence,
} from "firebase/firestore";
export function connect(
  { firebase, household, trusted = false },
  receive,
  fail,
) {
  const app = initializeApp(firebase);
  const auth = initializeAuth(app, {
    persistence: trusted ? browserLocalPersistence : browserSessionPersistence,
  });
  const db = initializeFirestore(
    app,
    trusted
      ? {
          localCache: persistentLocalCache({
            tabManager: persistentSingleTabManager(),
          }),
        }
      : {},
  );
  const base = "households/" + household;
  let stop = () => {},
    role,
    pending = 0;
  onAuthStateChanged(auth, (user) => {
    stop();
    role = null;
    receive([], null, "Signed out");
    if (!user) return;
    let unsubscribe = () => {};
    const deny = () => {
      role = null;
      unsubscribe();
      receive([], null, "Access denied");
      fail("No household access. Check membership and connection.");
    };
    const member = onSnapshot(
      doc(db, base, "members", user.uid),
      { includeMetadataChanges: true },
      (snap) => {
        const next = snap.data()?.role;
        if (!["parent", "display"].includes(next)) {
          if (!snap.metadata.fromCache) deny();
          return;
        }
        if (next === role) return;
        role = next;
        unsubscribe();
        unsubscribe = onSnapshot(
          collection(db, base, "kitchen"),
          { includeMetadataChanges: true },
          (s) => {
            receive(
              s.docs.map((d) => d.data()),
              role,
              s.metadata.hasPendingWrites
                ? "Changes pending"
                : s.metadata.fromCache
                  ? "Cached"
                  : "Synced",
            );
          },
          deny,
        );
      },
      deny,
    );
    stop = () => {
      member();
      unsubscribe();
    };
  });
  return {
    async login(email, password) {
      await signInWithEmailAndPassword(auth, email, password);
    },
    async logout() {
      if (pending)
        throw Error("Wait for submitted changes to sync before signing out.");
      stop();
      await signOut(auth);
      await terminate(db);
      if (trusted) await clearIndexedDbPersistence(db);
      location.reload();
    },
    async save(rows, initial = false) {
      if (role !== "parent") throw Error("Parent access required.");
      const batch = writeBatch(db);
      if (initial)
        batch.set(doc(db, base, "imports", "kitchen"), { version: 1 });
      for (const row of rows)
        batch.set(doc(db, base, "kitchen", row.kind + "_" + row.id), row);
      pending++;
      try {
        await batch.commit();
      } finally {
        pending--;
      }
    },
  };
}
