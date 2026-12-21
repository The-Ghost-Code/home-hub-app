import { build } from "esbuild";
import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
  copyFileSync as copy,
  existsSync,
} from "node:fs";
import { createHash } from "node:crypto";
const cloud = process.argv.includes("--cloud");
const output = cloud ? "dist-cloud" : "dist";
mkdirSync(output, { recursive: true });
const icons = {};
for (const name of "house-heart sun calendar-days shopping-basket book-open settings arrow-right plus check users-round utensils chevron-right chevron-left clock x chef-hat trash-2 upload monitor smartphone layout-grid dumbbell gamepad-2 external-link".split(
  " ",
))
  icons[name] = read(
    "node_modules/lucide-static/icons/" + name + ".svg",
    "utf8",
  ).replace("<svg", '<svg aria-hidden="true"');
if (cloud && !existsSync("firebase.local.json"))
  throw Error("Create firebase.local.json before building the cloud preview.");
const config = cloud ? JSON.parse(read("firebase.local.json", "utf8")) : null;
await build({
  entryPoints: ["src/app.js"],
  bundle: true,
  minify: true,
  outfile: output + "/app.js",
  define: { ICONS: JSON.stringify(icons), CONFIG: JSON.stringify(config) },
});
const files = [
  "index.html",
  "style.css",
  "bowl.svg",
  "icon.svg",
  "manifest.webmanifest",
];
for (const f of files) copy("src/" + f, output + "/" + f);
copy(
  "node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2",
  output + "/font.woff2",
);
copy(
  "node_modules/@fontsource-variable/nunito/LICENSE",
  output + "/font-license.txt",
);
copy("node_modules/lucide-static/LICENSE", output + "/icons-license.txt");
files.push("font.woff2", "app.js");
const hash = createHash("sha256");
for (const f of files) hash.update(read(output + "/" + f));
const worker = read("src/sw.js", "utf8");
write(
  output + "/sw.js",
  worker
    .replace("ASSETS", JSON.stringify(files))
    .replace("VERSION", hash.update(worker).digest("hex").slice(0, 16)),
);
