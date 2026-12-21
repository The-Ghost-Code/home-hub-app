import {
  dayKey,
  shift,
  slots,
  record,
  readKitchen,
} from "../shared/kitchen.js";
import { connect } from "../shared/session.js";
import { local } from "./local.js";
import { linkedKitchen } from "./linked-kitchen.js";
import { games } from "./games.js";
import { rosterKey } from "../shared/roster.js";
import { rosterMarkup, saveRosterForm } from "./roster.js";

const linkedPreview =
  !CONFIG && Boolean(document.querySelector('meta[name="homehub-linked"]'));
const kitchenCloud =
  Boolean(CONFIG) &&
  new URLSearchParams(location.search).get("view") === "kitchen";
const fitnessKey = "miletracker-v1";

const main = document.querySelector("main"),
  header = document.querySelector("header");
const dialog = document.querySelector("dialog"),
  notice = document.querySelector("#notice");
const icon = (name) => ICONS[name];
const escape = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const date = (key, options) =>
  new Date(key + "T12:00:00").toLocaleDateString(undefined, options);
const button = (action, label, ic, extra = "") =>
  '<button type="button" data-action="' +
  action +
  '" ' +
  extra +
  ">" +
  (ic ? icon(ic) : "") +
  label +
  "</button>";
const tabs = [
  ["today", "Today", "sun"],
  ["week", "Meal plan", "calendar-days"],
  ["shopping", "Shopping", "shopping-basket"],
  ["recipes", "Recipes", "book-open"],
  ...(!CONFIG ? [["family", "Family", "users-round"]] : []),
  ["apps", "Apps", "layout-grid"],
];
const companionApps = [
  {
    name: "My Kitchen",
    iconName: "chef-hat",
    color: "kitchen",
    detail: "Cookbook, shopping and meals",
    url: CONFIG
      ? "/kitchen/"
      : linkedPreview
        ? "/kitchen/"
        : "https://the-ghost-code.github.io/my-kitchen/",
  },
  {
    name: "My Fitness",
    iconName: "dumbbell",
    color: "fitness",
    detail: "Workouts and activity tracking",
    url: linkedPreview
      ? "/fitness/"
      : "https://the-ghost-code.github.io/my-fitness/",
  },
];
const clockLabel = () =>
  new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format();
function launchTile({ name, iconName, color, detail, url }) {
  return `<a class="launch-tile ${color}" href="${url}" target="_blank" rel="noopener" aria-label="Open ${name} in a new tab">
    <span class="launch-icon">${icon(iconName)}</span>
    <span><strong>${name}</strong><small>${detail}</small></span>
    ${icon("external-link")}
  </a>`;
}
function apps() {
  return `<section class="launcher">
    <div class="launcher-heading">
      <div><h1>Family apps</h1><p>${escape(date(dayKey(), { weekday: "long", month: "long", day: "numeric" }))}</p></div>
      <time class="launcher-clock">${escape(clockLabel())}</time>
    </div>
    <div class="launch-grid">${companionApps.map(launchTile).join("")}</div>
    <h2>Games</h2>
    <div class="launch-grid">${games.map(launchTile).join("")}</div>
  </section>`;
}
let rows = [],
  role,
  status = "Connecting",
  day = dayKey(),
  activeList,
  recipeFilter = "",
  route = kitchenCloud ? "shopping" : !CONFIG && new URLSearchParams(location.search).get("view") === "family" ? "family" : "today",
  service,
  importRows;
const byKind = (kind) => rows.filter((row) => row.kind === kind);
const lookup = (kind, id) =>
  rows.find((row) => row.kind === kind && row.id === id);
const editable = () => role === "parent";
const meals = (key) =>
  byKind("meal")
    .filter((row) => !row.data.removed && row.data.day === key)
    .sort((a, b) => slots.indexOf(a.data.slot) - slots.indexOf(b.data.slot));
const announce = (message) => {
  notice.textContent = message;
  clearTimeout(announce.timer);
  announce.timer = setTimeout(() => (notice.textContent = ""), 6500);
};
const lists = () => byKind("list").sort((a, b) => a.data.order - b.data.order);
const list = () => lookup("list", activeList) ?? lists()[0];
const items = () =>
  byKind("item").filter((item) => item.data.list === list()?.id);
const titleFor = (meal) =>
  lookup("recipe", meal.data.recipe)?.data.title ?? "Recipe unavailable";
const formatTime = (value) => (/^\d+$/.test(value) ? value + " min" : value);
const options = (values, selected) =>
  values
    .map(
      ([value, label]) =>
        '<option value="' +
        escape(value) +
        '" ' +
        (value === selected ? "selected" : "") +
        ">" +
        escape(label) +
        "</option>",
    )
    .join("");
function pageTitle(kicker, title, action = "") {
  return (
    '<div class="page-title"><div><p class="eyebrow">' +
    kicker +
    "</p><h1>" +
    title +
    "</h1></div>" +
    action +
    "</div>"
  );
}
function groceryRows(records) {
  return records
    .map(
      ({ id, data }) =>
        '<div class="grocery ' +
        (data.done ? "done" : "") +
        '">' +
        (editable()
          ? button(
              "toggle",
              "<span>" + escape(data.name) + "</span>",
              data.done ? "check" : null,
              'class="toggle" data-id="' +
                escape(id) +
                '" aria-pressed="' +
                data.done +
                '"',
            )
          : "<span>" +
            escape(data.name) +
            (data.done ? " · Checked" : "") +
            "</span>") +
        "</div>",
    )
    .join("");
}
function mealRow(meal, showRemove = false) {
  return (
    '<div class="meal"><span class="meal-icon">' +
    icon("utensils") +
    '</span><div><span class="meta">' +
    escape(meal.data.slot) +
    "</span>" +
    button(
      "recipe",
      escape(titleFor(meal)),
      null,
      'class="text" data-id="' + escape(meal.data.recipe) + '"',
    ) +
    "</div>" +
    (showRemove && editable()
      ? button(
          "remove",
          "",
          "trash-2",
          'class="quiet push" aria-label="Remove ' +
            escape(titleFor(meal)) +
            '" data-id="' +
            escape(meal.id) +
            '"',
        )
      : "") +
    "</div>"
  );
}
function today() {
  const key = dayKey(),
    todaysMeals = meals(key),
    dinner = todaysMeals.find((m) => m.data.slot === "Dinner");
  const groceries = items(),
    outstanding = groceries.filter((item) => !item.data.done);
  return (
    pageTitle(
      escape(date(key, { weekday: "long", month: "long", day: "numeric" })),
      "Today at home",
      button("apps", "Family apps", "layout-grid", 'class="secondary"'),
    ) +
    '<section class="hero"><div class="hero-copy"><p class="eyebrow">' +
    icon("chef-hat") +
    " Tonight’s dinner</p><h2>" +
    escape(dinner ? titleFor(dinner) : "What’s for dinner?") +
    "</h2><p>" +
    (dinner
      ? "On the family meal plan."
      : "There’s room on the plan for tonight.") +
    "</p>" +
    (dinner
      ? button(
          "recipe",
          "View recipe",
          "arrow-right",
          'class="primary" data-id="' + escape(dinner.data.recipe) + '"',
        )
      : button("week", "Open meal plan", "arrow-right", 'class="primary"')) +
    '</div><img src="./bowl.svg" alt=""></section>' +
    todayExtras(key) +
    '<div class="columns"><section class="card"><div class="card-title"><h2>Today’s meals</h2>' +
    button("week", "Meal plan", "chevron-right", 'class="quiet"') +
    "</div>" +
    (todaysMeals.map((m) => mealRow(m)).join("") ||
      '<p class="empty">No meals planned today.</p>') +
    "</section>" +
    '<section class="card"><div class="card-title"><h2>Shopping list</h2>' +
    button("shopping", "View list", "chevron-right", 'class="quiet"') +
    '</div><p class="meta">' +
    outstanding.length +
    " to pick up</p>" +
    (groceryRows(outstanding.slice(0, 4)) ||
      '<p class="empty">You’re all caught up.</p>') +
    "</section></div>"
  );
}
function todayExtras(key) {
  const favorites = byKind("recipe").filter(({ data }) => data.favorite);
  let scheduled = 0;
  if (linkedPreview) {
    try {
      const fitness = JSON.parse(localStorage.getItem(fitnessKey) || "null");
      if (Array.isArray(fitness?.schedule))
        scheduled = fitness.schedule.filter(
          (workout) => workout?.date === key,
        ).length;
    } catch {
      // A corrupt Fitness store should never prevent Kitchen from rendering.
    }
  }
  return `<div class="columns today-extras">
    <section class="card today-fitness"><h2>Today’s workouts</h2>
      ${launchTile({
        ...companionApps[1],
        detail: scheduled
          ? scheduled +
            " scheduled " +
            (scheduled === 1 ? "workout" : "workouts")
          : linkedPreview
            ? "No workouts scheduled today"
            : "Open your workout tracker",
      })}
    </section>
    <section class="card today-games"><h2>Games</h2><div class="launch-grid">${games.map(launchTile).join("")}</div></section>
    ${
      favorites.length
        ? `<section class="card"><h2>Favorite meals</h2>
      ${favorites
        .slice(0, 4)
        .map(({ id, data }) =>
          button(
            "recipe",
            escape(data.title),
            "book-open",
            'class="text" data-id="' + escape(id) + '"',
          ),
        )
        .join("")}</section>`
        : ""
    }
  </div>`;
}
function week() {
  const offset = (new Date(day + "T12:00:00").getDay() + 6) % 7,
    monday = shift(day, -offset);
  const days = Array.from({ length: 7 }, (_, i) => shift(monday, i));
  return (
    pageTitle(
      "Kitchen",
      "Meal plan",
      editable()
        ? button("add-meal", "Plan a meal", "plus", 'class="primary"')
        : "",
    ) +
    '<section class="card"><div class="card-title week-title">' +
    button(
      "prev",
      "",
      "chevron-left",
      'class="secondary" aria-label="Previous week"',
    ) +
    "<h2>" +
    date(monday, { month: "short", day: "numeric" }) +
    " – " +
    date(days[6], { month: "short", day: "numeric" }) +
    "</h2>" +
    button(
      "next",
      "",
      "chevron-right",
      'class="secondary" aria-label="Next week"',
    ) +
    '</div><div class="days">' +
    days
      .map((key) =>
        button(
          "day",
          "<span>" +
            date(key, { weekday: "short" }) +
            "</span><strong>" +
            date(key, { day: "numeric" }) +
            "</strong>",
          null,
          'data-id="' + key + '" aria-pressed="' + (key === day) + '"',
        ),
      )
      .join("") +
    "</div><h3>" +
    date(day, { weekday: "long", month: "long", day: "numeric" }) +
    "</h3>" +
    (meals(day)
      .map((m) => mealRow(m, true))
      .join("") || '<p class="empty">No meals planned for this day.</p>') +
    "</section>"
  );
}
function shopping() {
  const groups = Map.groupBy(items(), (r) => r.data.store);
  return (
    pageTitle(
      "Kitchen",
      "Shopping",
      editable()
        ? button("new-list", "New list", "plus", 'class="secondary"')
        : "",
    ) +
    '<section class="card">' +
    (list()
      ? '<div class="card-title"><label>Shopping list<select id="list">' +
        options(
          lists().map((r) => [r.id, r.data.name]),
          list().id,
        ) +
        "</select></label>" +
        (editable()
          ? button("add-item", "Add item", "plus", 'class="primary"')
          : "") +
        "</div>"
      : '<p class="empty">Create a list or import your My Kitchen backup.</p>') +
    ([...groups]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(
        ([store, records]) =>
          '<h3 class="store">' + escape(store) + "</h3>" + groceryRows(records),
      )
      .join("") || (list() ? '<p class="empty">This list is empty.</p>' : "")) +
    "</section>"
  );
}
function recipes() {
  const hits = byKind("recipe").filter((row) =>
    row.data.title.toLowerCase().includes(recipeFilter.toLowerCase()),
  );
  return (
    pageTitle("Kitchen", "Recipes") +
    '<label class="search">Search recipes<input id="search" type="search" value="' +
    escape(recipeFilter) +
    '"></label><div class="recipes" id="results">' +
    recipeCards(hits) +
    "</div>"
  );
}
function recipeCards(value) {
  return (
    value
      .map(
        ({ id, data }) =>
          '<article class="card recipe-card"><span class="meal-icon">' +
          icon("book-open") +
          "</span><h2>" +
          escape(data.title) +
          '</h2><p class="meta">' +
          escape(formatTime(data.time)) +
          " · Serves " +
          escape(data.serves) +
          "</p>" +
          button(
            "recipe",
            "View recipe",
            "arrow-right",
            'class="secondary" data-id="' + escape(id) + '"',
          ) +
          "</article>",
      )
      .join("") || '<p class="empty">No recipes found.</p>'
  );
}
function settings() {
  return (
    pageTitle("HomeHub", "Settings") +
    '<section class="card settings"><h2>Household access</h2><p>' +
    (CONFIG
      ? "Signed in with " + escape(role) + " access."
      : status === "Kitchen connected"
        ? "HomeHub is using My Kitchen’s recipes, lists and meal plan in this browser. To transfer an existing backup, restore it inside the linked My Kitchen app."
        : linkedPreview
          ? "Open My Kitchen from Family apps to connect Kitchen data in this browser."
          : "This preview keeps data in this browser.") +
    "</p>" +
    (CONFIG ? button("logout", "Sign out", null, 'class="secondary"') : "") +
    "</section>" +
    (editable() && status !== "Kitchen connected"
      ? '<section class="card settings"><h2>My Kitchen import</h2><p>Import a JSON backup if you want your recipes, shopping lists and planned meals to appear in HomeHub. Open My Kitchen from Family apps to use the original directly. Personal notes and preferences stay in My Kitchen.</p><label>Choose a Kitchen backup<input type="file" id="import" accept=".json,application/json"></label></section>'
      : "")
  );
}
function render() {
  const focused = document.activeElement;
  const focusAction = focused?.dataset?.action,
    focusId = focused?.dataset?.id;
  header.innerHTML =
    '<div class="bar">' +
    (kitchenCloud
      ? '<a href="./kitchen/" class="brand">My Kitchen</a>'
      : button(
          "today",
          "<strong>HomeHub</strong>",
          "house-heart",
          'class="brand"',
        )) +
    (role && !kitchenCloud
      ? '<nav aria-label="Main navigation">' +
        tabs
          .map(([id, label, ic]) =>
            button(
              id,
              label,
              ic,
              'aria-current="' + (route === id ? "page" : "false") + '"',
            ),
          )
          .join("") +
        "</nav>"
      : "") +
    '<div class="utilities"><span class="status" role="status">' +
    escape(status) +
    "</span>" +
    (role
      ? kitchenCloud
        ? button("logout", "Sign out", null, 'class="quiet"')
        : button(
            "settings",
            "",
            "settings",
            'class="quiet" aria-label="Settings" aria-current="' +
              (route === "settings" ? "page" : "false") +
              '"',
          )
      : "") +
    "</div></div>";
  if (!role) {
    main.innerHTML =
      pageTitle(
        kitchenCloud ? "My Kitchen" : "HomeHub",
        kitchenCloud
          ? "Shared shopping"
          : CONFIG
            ? "Your family home"
            : "Loading home",
      ) +
      (CONFIG
        ? '<form class="card settings" data-form="login"><h2>Sign in</h2><label>Email<input name="email" type="email" autocomplete="username" required></label><label>Password<input name="password" type="password" autocomplete="current-password" required></label><button class="primary">Sign in</button></form>'
        : "");
  } else
    main.innerHTML = { today, week, shopping, recipes, settings, apps, family: rosterMarkup }[
      route
    ]();
  if (focusAction && !dialog.open)
    Array.from(document.querySelectorAll("[data-action]"))
      .find((b) => b.dataset.action === focusAction && b.dataset.id === focusId)
      ?.focus({ preventScroll: true });
}
function modal(title, body) {
  if (dialog.open) dialog.close();
  dialog.innerHTML =
    '<div class="card-title"><h2 id="dialog-title">' +
    title +
    "</h2>" +
    button("close", "", "x", 'class="quiet" aria-label="Close"') +
    "</div>" +
    body;
  dialog.setAttribute("aria-labelledby", "dialog-title");
  dialog.showModal();
}
function form(kind, body, submit = "Save") {
  return (
    '<form data-form="' +
    kind +
    '">' +
    body +
    '<button class="primary">' +
    submit +
    "</button></form>"
  );
}
function viewRecipe(id) {
  const row = lookup("recipe", id);
  if (!row) {
    announce("Recipe unavailable.");
    return;
  }
  const r = row.data;
  modal(
    escape(r.title),
    '<p class="meta">' +
      escape(formatTime(r.time)) +
      " · Serves " +
      escape(r.serves) +
      "</p><h3>Ingredients</h3><ul>" +
      r.items.map((i) => "<li>" + escape(i) + "</li>").join("") +
      '</ul><h3>Directions</h3><p class="steps">' +
      escape(r.steps) +
      "</p>",
  );
}
function save(changes, initial = false) {
  service
    .save(changes, initial)
    .then(() => announce(initial ? "Kitchen backup imported." : "Saved."))
    .catch((error) =>
      announce(
        error.code === "permission-denied"
          ? "Change rejected. Refresh the latest data and try again."
          : error.message,
      ),
    );
  if (CONFIG) announce("Change submitted. Waiting for sync.");
}
document.addEventListener("click", (e) => {
  const target = e.target.closest("[data-action]");
  if (!target) return;
  const { action, id } = target.dataset;
  if ([...tabs.map((t) => t[0]), "settings"].includes(action)) {
    route = action;
    if (action === "week") day = dayKey();
    render();
    main.querySelector("h1")?.setAttribute("tabindex", "-1");
    main.querySelector("h1")?.focus();
    return;
  }
  if (action === "recipe") {
    viewRecipe(id);
    return;
  }
  if (action === "close") {
    dialog.close();
    return;
  }
  if (action === "logout") {
    service
      .logout()
      .catch((error) =>
        announce(
          error.code
            ? "Could not clear the session. Close other HomeHub tabs and retry."
            : error.message,
        ),
      );
    return;
  }
  if (action === "day" || action === "prev" || action === "next") {
    day = action === "day" ? id : shift(day, action === "prev" ? -7 : 7);
    render();
    return;
  }
  if (!editable()) return;
  if (action === "toggle") {
    const row = lookup("item", id);
    if (row)
      save([
        {
          ...row,
          rev: row.rev + 1,
          data: { ...row.data, done: !row.data.done },
        },
      ]);
  }
  if (action === "remove") {
    const row = lookup("meal", id);
    if (row)
      modal(
        "Remove planned meal?",
        form(
          "remove",
          "<p>" +
            escape(titleFor(row)) +
            ' will be removed from this day.</p><input type="hidden" name="id" value="' +
            escape(id) +
            '">',
          "Remove meal",
        ),
      );
  }
  if (action === "new-list")
    modal(
      "New shopping list",
      form(
        "list",
        '<label>Name<input name="name" required maxlength="300" autofocus></label>',
      ),
    );
  if (action === "add-item")
    modal(
      "Add shopping item",
      form(
        "item",
        '<label>Item<input name="name" required maxlength="1000" autofocus></label><label>Store<input name="store" maxlength="300" placeholder="Unassigned"></label>',
        "Add item",
      ),
    );
  if (action === "add-meal") {
    if (!byKind("recipe").length) {
      announce("Import recipes before planning a meal.");
      return;
    }
    modal(
      "Plan a meal",
      form(
        "meal",
        '<label>Date<input type="date" name="day" required value="' +
          day +
          '"></label><label>Meal<select name="slot">' +
          options(
            slots.map((s) => [s, s]),
            "Dinner",
          ) +
          '</select></label><label>Recipe<select name="recipe">' +
          options(byKind("recipe").map((r) => [r.id, r.data.title])) +
          "</select></label>",
      ),
    );
  }
});
document.addEventListener("submit", async (e) => {
  if (e.target.dataset.form?.startsWith("roster-")) {
    if (CONFIG || route !== "family") return;
    e.preventDefault();
    const form = e.target;
    const submit = form.querySelector("button[type=submit]");
    const roleChoice = new FormData(form).get("role");
    submit.disabled = true;
    try {
      await saveRosterForm(form);
      render();
      const nextForm = document.querySelector('[data-form="roster-add"]');
      if (roleChoice && nextForm) nextForm.elements.role.value = roleChoice;
      if (form.dataset.form === "roster-rename") {
        [...document.querySelectorAll('[data-form="roster-rename"]')]
          .find(item => item.dataset.id === form.dataset.id)?.elements.name.focus();
      } else {
        nextForm?.elements.name.focus();
      }
      announce("Family saved.");
    } catch (error) {
      submit.disabled = false;
      announce(error.message || "Could not save your family.");
    }
    return;
  }
  e.preventDefault();
  const f = new FormData(e.target),
    type = e.target.dataset.form;
  if (type === "login") {
    const submit = e.target.querySelector("button");
    submit.disabled = true;
    try {
      await service.login(f.get("email"), f.get("password"));
    } catch {
      announce("Sign-in failed. Check your email, password and connection.");
      submit.disabled = false;
    }
    return;
  }
  if (!editable()) return;
  const name = String(f.get("name") ?? "").trim();
  if (["item", "list"].includes(type) && !name) {
    announce("Enter a name to continue.");
    return;
  }
  if (type === "item" && list())
    save([
      record("item", {
        name,
        list: list().id,
        store: String(f.get("store")).trim() || "Unassigned",
        done: false,
      }),
    ]);
  if (type === "list") {
    const row = record("list", { name, order: lists().length });
    activeList = row.id;
    save([row]);
  }
  if (type === "meal") {
    const chosen = String(f.get("day"));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(chosen) || shift(chosen, 0) !== chosen) {
      announce("Choose a valid date.");
      return;
    }
    day = chosen;
    save([
      record("meal", { day, slot: f.get("slot"), recipe: f.get("recipe") }),
    ]);
  }
  if (type === "remove") {
    const row = lookup("meal", f.get("id"));
    if (row)
      save([
        { ...row, rev: row.rev + 1, data: { ...row.data, removed: true } },
      ]);
  }
  if (type === "import" && importRows) {
    save(importRows, true);
    importRows = null;
  }
  dialog.close();
});
dialog.addEventListener("close", () => {
  importRows = null;
});
document.addEventListener("change", async (e) => {
  if (e.target.id === "list") {
    if (status === "Kitchen connected") {
      const selected = lookup("list", e.target.value);
      if (selected) save([selected]);
    } else {
      activeList = e.target.value;
      render();
    }
  }
  if (e.target.id !== "import" || !editable()) return;
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    if (file.size > 5_000_000) throw Error("Choose a backup under 5 MB.");
    const converted = readKitchen(JSON.parse(await file.text()));
    if (converted.length > 450)
      throw Error(
        "This backup has over 450 records. Import is limited to one atomic batch.",
      );
    modal(
      "Review Kitchen import",
      form(
        "import",
        "<p>" +
          ["list", "item", "recipe", "meal"]
            .map(
              (k) =>
                converted.filter((r) => r.kind === k).length +
                " " +
                {
                  list: "shopping lists",
                  item: "items",
                  recipe: "recipes",
                  meal: "planned meals",
                }[k],
            )
            .join(" · ") +
          "</p><p>" +
          (CONFIG
            ? "Import once into this household. Existing records with matching IDs will cause an import to fail."
            : "This will replace the sample home if it is still active.") +
          "</p>",
        "Import backup",
      ),
    );
    importRows = converted;
  } catch (error) {
    announce(
      error instanceof SyntaxError
        ? "Choose a valid My Kitchen JSON backup."
        : error.message,
    );
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id !== "search") return;
  recipeFilter = e.target.value;
  document.querySelector("#results").innerHTML = recipeCards(
    byKind("recipe").filter((r) =>
      r.data.title.toLowerCase().includes(recipeFilter.toLowerCase()),
    ),
  );
});
function receive(next, nextRole, nextStatus) {
  if (role && !nextRole && dialog.open) dialog.close();
  rows = next;
  role = nextRole;
  status = nextStatus;
  if (status === "Kitchen connected") activeList = null;
  render();
}
render();
service = CONFIG
  ? connect(CONFIG, receive, announce)
  : linkedPreview
    ? linkedKitchen(receive, announce, local)
    : local(receive, announce);
window.addEventListener("storage", (event) => {
  if (!CONFIG && route === "family" && (event.key === rosterKey || event.key === null)) render();
  if (linkedPreview && event.key === fitnessKey && route === "today") render();
});
navigator.serviceWorker
  ?.register("./sw.js")
  .catch(() => announce("Offline app setup failed."));
let lastDay = dayKey();
setInterval(() => {
  const clock = document.querySelector(".launcher-clock");
  if (clock) clock.textContent = clockLabel();
  if (lastDay !== dayKey()) {
    lastDay = dayKey();
    if (route === "today" || route === "apps") render();
  }
}, 30000);
