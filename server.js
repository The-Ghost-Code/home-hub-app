import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const mime = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  svg: "image/svg+xml",
  woff2: "font/woff2",
  webmanifest: "application/manifest+json",
  txt: "text/plain",
  png: "image/png",
};
const mounts = {
  kitchen: new URL("../my-food-app/dist/", import.meta.url),
  fitness: new URL("../my-fitness-project/", import.meta.url),
};
const cloud = process.argv.includes("--cloud");
const root = cloud ? "dist-cloud/" : "dist/";
createServer(async (req, res) => {
  const path = req.url.split("?")[0].slice(1);
  const [first, file, ...tail] = path.split("/");
  const mount = Object.hasOwn(mounts, first) ? mounts[first] : null;
  if (mount && file === undefined) {
    res.writeHead(302, { Location: "/" + first + "/" }).end();
    return;
  }
  const name = (mount ? file : first) || "index.html";
  try {
    if (
      tail.length ||
      (!mount && file !== undefined) ||
      !/^[\w-][\w.-]*$/.test(name) ||
      !Object.hasOwn(mime, name.split(".").pop())
    )
      throw Error();
    let body = await readFile(mount ? new URL(name, mount) : root + name);
    if (cloud && first === "kitchen" && name === "index.html") {
      body = body
        .toString()
        .replace(
          "<main>",
          '<aside style="padding: 0.75rem; text-align: center"><a href="/?view=kitchen">Open shared shopping in My Kitchen</a></aside><main>',
        );
    }
    if (!mount && name === "index.html")
      body = body
        .toString()
        .replace("<head>", '<head><meta name="homehub-linked" content="true">');
    res.writeHead(200, {
      "Content-Type": mime[name.split(".").pop()],
      "Cache-Control": "no-cache",
    });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(
  Number(process.env.HOMEHUB_PORT || (cloud ? 4180 : 4173)),
  "127.0.0.1",
  () => console.log("HomeHub preview ready"),
);
