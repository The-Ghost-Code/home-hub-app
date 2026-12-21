import { test } from "node:test";
import assert from "node:assert/strict";
import { readKitchen } from "../shared/kitchen.js";
const fixture = () => ({
  active: 0,
  lists: [
    {
      name: "Weekend",
      items: [
        { name: "2 lemons", done: true },
        { name: "1 lemon", done: false },
      ],
    },
  ],
  recipes: [
    {
      id: "recipe-1",
      title: "Lemon rice",
      items: ["1 lemon"],
      steps: "Juice the lemon.",
      familyNotes: "Private",
    },
  ],
  plan: [
    { id: "plan-1", recipe: "recipe-1", slot: "Dinner", day: "2026-12-20" },
  ],
});
test("preserves grocery quantities and plan IDs while excluding family notes", () => {
  const rows = readKitchen(fixture());
  assert.deepEqual(
    rows.filter((r) => r.kind === "item").map((r) => r.data.name),
    ["2 lemons", "1 lemon"],
  );
  assert.equal(rows.find((r) => r.kind === "meal").data.recipe, "recipe-1");
  assert.equal(rows.find((r) => r.kind === "meal").id, "plan-1");
  assert.ok(!JSON.stringify(rows).includes("Private"));
});
test("rejects impossible dates, dangling references and duplicate meal IDs", () => {
  for (const edit of [
    (f) => (f.plan[0].day = "2026-02-30"),
    (f) => (f.plan[0].recipe = "missing"),
    (f) => f.plan.push(f.plan[0]),
  ]) {
    const f = fixture();
    edit(f);
    assert.throws(() => readKitchen(f), /Invalid or unsupported/);
  }
});
