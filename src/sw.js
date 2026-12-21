const files = ASSETS,
  prefix = "homehub:" + self.registration.scope + ":",
  key = prefix + "VERSION";
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(key)
      .then((c) => c.addAll(files))
      .then(() => self.skipWaiting()),
  );
self.onactivate = (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(prefix) && k !== key)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
self.onfetch = (e) => {
  const url = new URL(e.request.url);
  if (
    e.request.method !== "GET" ||
    !url.href.startsWith(self.registration.scope)
  )
    return;
  const file = url.href.slice(self.registration.scope.length) || "index.html";
  if (files.includes(file))
    e.respondWith(
      caches
        .open(key)
        .then(async (c) => (await c.match(file)) || fetch(e.request)),
    );
};
