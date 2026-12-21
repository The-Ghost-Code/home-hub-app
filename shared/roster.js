export const rosterKey = "homehub.family.v1";

function name(value, max, label) {
  const cleaned = value.trim();
  if (!cleaned || cleaned.length > max) throw Error(`Enter ${label} of up to ${max} characters.`);
  return cleaned;
}

export function readRoster(storage) {
  const raw = storage.getItem(rosterKey);
  if (raw === null) return null;
  const roster = JSON.parse(raw);
  if (roster.version !== 1 || typeof roster.id !== "string" || !roster.id ||
      typeof roster.name !== "string" || !roster.name || !Array.isArray(roster.members) ||
      !roster.members.some(member => member?.role === "parent") ||
      roster.members.some(member => !/^person-[a-f0-9-]{36}$/.test(member?.id ?? "") ||
        typeof member.name !== "string" || !member.name || !["parent", "child"].includes(member.role)) ||
      new Set(roster.members.map(member => member.id)).size !== roster.members.length) {
    throw Error("HomeHub could not read the saved family.");
  }
  return roster;
}

function profile(id, displayName, role) {
  return { id: `person-${id}`, name: name(displayName, 40, "a display name"), role };
}

export function createRoster(existing, id, familyName, parentId, parentName) {
  if (existing) throw Error("This browser already has a HomeHub family.");
  return {
    version: 1,
    id,
    name: name(familyName, 60, "a family name"),
    members: [profile(parentId, parentName, "parent")],
  };
}

export function addProfile(roster, id, displayName, role) {
  if (!roster) throw Error("Create a family and add the first parent.");
  if (!["parent", "child"].includes(role)) throw Error("Choose a role.");
  const member = profile(id, displayName, role);
  if (roster.members.some(item => item.id === member.id)) throw Error("This profile already exists.");
  return { ...roster, members: [...roster.members, member] };
}

export function renameProfile(roster, id, displayName) {
  if (!roster?.members.some(member => member.id === id)) throw Error("This profile is unavailable.");
  const updated = name(displayName, 40, "a display name");
  return { ...roster, members: roster.members.map(member => member.id === id ? { ...member, name: updated } : member) };
}

export async function saveRoster(change) {
  if (!navigator.locks) throw Error("Open HomeHub on HTTPS or localhost to manage this family.");
  return navigator.locks.request(rosterKey, () => {
    const next = change(readRoster(localStorage));
    localStorage.setItem(rosterKey, JSON.stringify(next));
    return next;
  });
}
