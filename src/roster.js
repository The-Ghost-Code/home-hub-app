import { addProfile, createRoster, readRoster, renameProfile, saveRoster } from "../shared/roster.js";

const escape = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);
const rosterUrl = "https://the-ghost-code.github.io/my-lists/";

export function rosterMarkup() {
  let roster;
  try {
    roster = readRoster(localStorage);
  } catch {
    return '<section class="card"><h1>Family</h1><p role="alert">HomeHub could not read this browser’s family.</p></section>';
  }
  if (!roster) return `<section class="card settings">
    <h1>Set up your family</h1>
    <p>Add the first parent. Then add the rest of your family, including the kids.</p>
    <form data-form="roster-create">
      <label>Family name<input name="family" maxlength="60" required></label>
      <label>First parent’s name<input name="name" maxlength="40" required></label>
      <button class="primary" type="submit">Create family</button>
    </form>
    <p>Profiles are saved in this browser.</p>
  </section>`;
  const list = role => {
    const members = roster.members.filter(member => member.role === role);
    return members.length ? `<ul class="family-roster">${members.map(member =>
      `<li><form data-form="roster-rename" data-id="${escape(member.id)}">
        <label><span class="roster-label">Display name</span><input name="name" aria-label="Display name for ${escape(member.name)}" maxlength="40" value="${escape(member.name)}" required></label>
        <button type="submit" class="secondary">Save name</button>
      </form></li>`).join("")}</ul>` : '<p>Add a child to get started.</p>';
  };
  const hasMountedLists = Boolean(document.querySelector('meta[name="homehub-lists-mounted"]'));
  const listsLink = hasMountedLists ? "/lists/" : location.origin === new URL(rosterUrl).origin ? rosterUrl : "";
  return `<section class="card settings">
    <h1>${escape(roster.name)}</h1>
    <p>Parents and kids can each have personal lists. Kids also get routines and stars.</p>
    ${listsLink ? `<a class="roster-link" href="${listsLink}">Open My Lists</a>` : ""}
    <h2>Parents</h2>${list("parent")}
    <h2>Kids</h2>${list("child")}
  </section>
  <section class="card settings">
    <h2>Add a person</h2>
    <form data-form="roster-add">
      <label>Display name<input name="name" maxlength="40" required></label>
      <label>Role<select name="role"><option value="parent">Parent</option><option value="child">Child</option></select></label>
      <button class="primary" type="submit">Add person</button>
    </form>
    <p>Profiles are saved in this browser.</p>
  </section>`;
}

export function saveRosterForm(form) {
  const values = new FormData(form);
  switch (form.dataset.form) {
    case "roster-create":
      return saveRoster(roster => createRoster(roster, crypto.randomUUID(), values.get("family"), crypto.randomUUID(), values.get("name")));
    case "roster-add":
      return saveRoster(roster => addProfile(roster, crypto.randomUUID(), values.get("name"), values.get("role")));
    case "roster-rename":
      return saveRoster(roster => renameProfile(roster, form.dataset.id, values.get("name")));
  }
}
