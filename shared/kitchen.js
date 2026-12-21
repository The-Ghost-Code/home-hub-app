export const slots = [
  "Breakfast",
  "Lunch",
  "Dinner",
  "Snack",
  "Dessert",
  "Other",
];
export const id = () => crypto.randomUUID();
export function dayKey(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function shift(key, n) {
  const d = new Date(key + "T12:00:00");
  d.setDate(d.getDate() + n);
  return dayKey(d);
}
export const record = (kind, data, key = id()) => ({
  kind,
  data,
  id: key,
  rev: 1,
});
function check(ok) {
  if (!ok)
    throw Error(
      "Invalid or unsupported My Kitchen backup. Check the lists, recipes and meal dates.",
    );
}
function label(s, max = 300) {
  check(typeof s === "string" && s.trim() && s.length <= max);
  return s;
}
function key(x) {
  check(typeof x === "string" && /^[a-zA-Z0-9-]{1,80}$/.test(x));
  return x;
}
export function readKitchen(db, { linked = false } = {}) {
  check(
    Array.isArray(db?.lists) &&
      Number.isInteger(db.active) &&
      db.lists[db.active] &&
      Array.isArray(db.recipes) &&
      Array.isArray(db.plan ?? []),
  );
  const rows = [],
    ids = new Set();
  for (const [i, l] of db.lists.entries()) {
    const list = record(
      "list",
      {
        name: label(l.name),
        order: i === db.active ? -1 : i,
      },
      linked ? "list-" + i : undefined,
    );
    rows.push(list);
    check(Array.isArray(l.items));
    for (const [j, item] of l.items.entries()) {
      check(typeof item.done === "boolean");
      rows.push(
        record(
          "item",
          {
            list: list.id,
            name: label(item.name, 1000),
            store: label(item.store || "Unassigned"),
            done: item.done,
          },
          linked ? "item-" + i + "-" + j : undefined,
        ),
      );
    }
  }
  for (const r of db.recipes) {
    const rid = key(r.id ?? id());
    check(
      !ids.has(rid) &&
        Array.isArray(r.items) &&
        typeof r.steps === "string" &&
        r.steps.length < 100000,
    );
    ids.add(rid);
    rows.push(
      record(
        "recipe",
        {
          title: label(r.title),
          items: r.items.map((x) => label(x, 1000)),
          steps: r.steps,
          time: label(String(r.time || "—")),
          serves: label(String(r.serves || "—")),
          ...(linked && r.fav ? { favorite: true } : {}),
        },
        rid,
      ),
    );
  }
  const used = new Set();
  for (const p of db.plan ?? []) {
    check(
      ids.has(p.recipe) &&
        slots.includes(p.slot) &&
        typeof p.day === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(p.day) &&
        shift(p.day, 0) === p.day &&
        !used.has(key(p.id)),
    );
    used.add(p.id);
    rows.push(
      record("meal", { recipe: p.recipe, day: p.day, slot: p.slot }, p.id),
    );
  }
  return rows;
}
