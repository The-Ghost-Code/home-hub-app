import { sample } from "./sample.js";
const key = "homehub.v1";
export function local(receive, fail) {
  function read() {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const state = JSON.parse(raw);
    if (!Array.isArray(state.rows) || !state.generation)
      throw Error("Unreadable HomeHub data");
    return state;
  }
  let generation;
  function refresh() {
    try {
      const state = read();
      if (!state) throw Error();
      generation = state.generation;
      receive(state.rows, "parent", state.demo ? "Sample home" : "This device");
    } catch {
      receive([], null, "Storage unavailable");
      fail("Cannot read saved data. Check storage before continuing.");
    }
  }
  function write(rows, demo = false) {
    localStorage.setItem(
      key,
      JSON.stringify({ generation: crypto.randomUUID(), rows, demo }),
    );
    refresh();
  }
  const lock = (fn) => navigator.locks.request(key, fn);
  lock(() => {
    if (!read()) write(sample(), true);
    else refresh();
  }).catch(refresh);
  window.addEventListener("storage", (e) => {
    if (e.key === key || !e.key) refresh();
  });
  return {
    async save(changes, initial = false) {
      const base = generation;
      await lock(() => {
        const state = read();
        if (!state || state.generation !== base) {
          refresh();
          throw Error("Another tab made changes. Review and retry.");
        }
        if (initial) {
          if (!state.demo && state.rows.length)
            throw Error("Import requires an empty home.");
          write(changes);
          return;
        }
        for (const row of changes) {
          const i = state.rows.findIndex(
            (r) => r.kind === row.kind && r.id === row.id,
          );
          if (i < 0 && row.rev === 1) state.rows.push(row);
          else if (i >= 0 && row.rev === state.rows[i].rev + 1)
            state.rows[i] = row;
          else throw Error("This record changed. Review and retry.");
        }
        write(state.rows, state.demo);
      });
    },
  };
}
