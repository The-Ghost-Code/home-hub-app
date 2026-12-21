import { readKitchen } from "../shared/kitchen.js";

export const kitchenKey = "kitchen-shelf-v1";

export function linkedKitchen(receive, fail, fallbackFactory) {
  let raw, db, rows;
  const fallback = fallbackFactory((records, role, status) => {
    if (localStorage.getItem(kitchenKey) === null)
      receive(records, role, status);
  }, fail);

  function refresh() {
    raw = localStorage.getItem(kitchenKey);
    if (raw === null) return;
    try {
      db = JSON.parse(raw);
      rows = readKitchen(db, { linked: true });
      receive(rows, "parent", "Kitchen connected");
    } catch {
      rows = null;
      receive([], "display", "Kitchen data unavailable");
      fail(
        "Could not read the Kitchen data. Open My Kitchen to check its saved data.",
      );
    }
  }

  function apply(change, next) {
    const { kind, id, data } = change;
    const existing = rows.find((row) => row.kind === kind && row.id === id);
    if (kind === "list" && !existing) {
      if (
        next.lists.some(
          (list) => list.name.toLowerCase() === data.name.toLowerCase(),
        )
      )
        throw Error("That list already exists.");
      next.active = next.lists.push({ name: data.name, items: [] }) - 1;
    } else if (kind === "list" && existing) {
      next.active = Number(id.split("-")[1]);
    } else if (kind === "item") {
      const list = next.lists[Number(data.list.split("-")[1])];
      if (!list) throw Error("Choose a shopping list and try again.");
      if (existing) {
        list.items[Number(id.split("-")[2])].done = data.done;
      } else {
        const match = list.items.find(
          (item) => item.name.toLowerCase() === data.name.toLowerCase(),
        );
        if (match) match.done = false;
        else
          list.items.push({ name: data.name, store: data.store, done: false });
        if (
          !next.history.some(
            (name) => name.toLowerCase() === data.name.toLowerCase(),
          )
        )
          next.history.unshift(data.name);
      }
    } else if (kind === "meal") {
      if (data.removed) next.plan = next.plan.filter((meal) => meal.id !== id);
      else
        (next.plan ??= []).push({
          id,
          recipe: data.recipe,
          day: data.day,
          slot: data.slot,
        });
    } else throw Error("Edit recipes in My Kitchen.");
  }

  window.addEventListener("storage", (event) => {
    if (event.key === kitchenKey && event.newValue !== null) refresh();
    else if (event.key === kitchenKey || event.key === null) location.reload();
  });
  refresh();
  return {
    async save(changes, initial) {
      if (raw === null && localStorage.getItem(kitchenKey) === null)
        return fallback.save(changes, initial);
      if (initial) throw Error("Restore backups from My Kitchen while linked.");
      const expected = raw;
      await navigator.locks.request(kitchenKey, () => {
        if (!rows || localStorage.getItem(kitchenKey) !== expected) {
          refresh();
          throw Error("My Kitchen changed. Review the current list and retry.");
        }
        const next = structuredClone(db);
        for (const change of changes) apply(change, next);
        localStorage.setItem(kitchenKey, JSON.stringify(next));
        refresh();
      });
    },
  };
}
