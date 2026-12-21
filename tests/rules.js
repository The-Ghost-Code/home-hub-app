import {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} from "@firebase/rules-unit-testing";
import {
  doc,
  setDoc,
  getDoc,
  deleteDoc,
  writeBatch,
  onSnapshot,
} from "firebase/firestore";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const env = await initializeTestEnvironment({
  projectId: "demo-homehub",
  firestore: { rules: readFileSync("firestore.rules", "utf8") },
});
try {
  const path = "households/home/";
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    for (const role of ["parent", "display"])
      await setDoc(doc(db, path + "members/" + role), { role });
  });
  const user = (uid) => env.authenticatedContext(uid).firestore();
  const parent = user("parent"),
    display = user("display");
  const ref = (db) => doc(db, path + "kitchen/list_a");
  const row = {
    kind: "list",
    id: "a",
    rev: 1,
    data: { name: "Test", order: 0 },
  };
  await assertSucceeds(setDoc(ref(parent), row));
  await assertSucceeds(getDoc(ref(display)));
  await assertFails(getDoc(ref(env.unauthenticatedContext().firestore())));
  await assertFails(getDoc(ref(user("stranger"))));
  await assertFails(getDoc(doc(parent, "households/other/kitchen/list_a")));
  await assertFails(
    setDoc(doc(display, path + "members/display"), { role: "parent" }),
  );
  await assertFails(setDoc(ref(display), { ...row, rev: 2 }));
  await assertFails(
    setDoc(ref(parent), {
      ...row,
      rev: 2,
      data: { ...row.data, notes: "private" },
    }),
  );
  await assertSucceeds(setDoc(ref(parent), { ...row, rev: 2 }));
  await assertFails(setDoc(ref(parent), { ...row, rev: 2 }));
  await assertFails(deleteDoc(ref(parent)));
  await assertFails(getDoc(doc(parent, path + "fitness/private")));
  const secondClient = user("parent");
  const item = {
    kind: "item",
    id: "peaches",
    rev: 1,
    data: {
      list: "a",
      name: "2 peaches",
      done: false,
      store: "Market",
    },
  };
  const itemRef = (db) => doc(db, path + "kitchen/item_peaches");
  function observed(db, expectedRev) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        stop();
        reject(
          Error(
            "Timed out waiting for shared shopping revision " + expectedRev,
          ),
        );
      }, 5000);
      const stop = onSnapshot(
        itemRef(db),
        (snapshot) => {
          if (snapshot.data()?.rev !== expectedRev) return;
          clearTimeout(timer);
          stop();
          resolve(snapshot.data());
        },
        (error) => {
          clearTimeout(timer);
          reject(error);
        },
      );
    });
  }
  await assertSucceeds(setDoc(itemRef(secondClient), item));
  assert.deepEqual(await observed(parent, 1), item);
  await assertSucceeds(
    setDoc(itemRef(parent), {
      ...item,
      rev: 2,
      data: { ...item.data, done: true },
    }),
  );
  assert.equal((await observed(secondClient, 2)).data.done, true);
  const importBatch = (db, id) => {
    const batch = writeBatch(db);
    batch.set(doc(db, path + "imports/kitchen"), { version: 1 });
    batch.set(doc(db, path + "kitchen/list_" + id), { ...row, id });
    return batch.commit();
  };
  await assertFails(importBatch(display, "denied"));
  await assertSucceeds(importBatch(parent, "imported"));
  await assertFails(importBatch(parent, "duplicate"));
  assert.equal(
    (await getDoc(doc(parent, path + "kitchen/list_duplicate"))).exists(),
    false,
  );
  await env.withSecurityRulesDisabled(async (ctx) => {
    await deleteDoc(doc(ctx.firestore(), path + "members/display"));
  });
  await assertFails(getDoc(ref(display)));
  console.log("Household permission checks passed");
} finally {
  await env.cleanup();
}
