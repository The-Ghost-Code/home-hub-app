import assert from "node:assert/strict";
import { test } from "node:test";
import { addProfile, createRoster, readRoster, renameProfile, rosterKey } from "../shared/roster.js";

const parent = "10000000-0000-4000-8000-000000000001";
const child = "10000000-0000-4000-8000-000000000002";

test("the roster starts with the first parent and preserves IDs when renamed", () => {
  assert.throws(() => addProfile(null, child, "Robin", "child"), /first parent/);
  const first = createRoster(null, "family", "River family", parent, "Sam");
  assert.equal(first.members[0].role, "parent");
  const family = addProfile(first, child, "Robin", "child");
  const renamed = renameProfile(family, `person-${child}`, "River");
  const stored = readRoster({ getItem: key => key === rosterKey ? JSON.stringify(renamed) : null });
  assert.deepEqual(stored.members, [
    { id: `person-${parent}`, name: "Sam", role: "parent" },
    { id: `person-${child}`, name: "River", role: "child" },
  ]);
  assert.throws(() => createRoster(stored, "another", "Other", parent, "Sam"), /already/);
  assert.throws(() => addProfile(stored, child, "River", "child"), /already/);
});

test("an invalid roster is never read as an empty family", () => {
  const data = { version: 1, id: "family", name: "River family", members: [] };
  assert.throws(() => readRoster({ getItem: () => JSON.stringify(data) }), /could not read/);
});
