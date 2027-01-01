import fs from "node:fs";
import { createHash } from "node:crypto";
import { join, relative } from "node:path";
import assert from "node:assert/strict";

const origin = "https://icingdesk.bakeflowindia.workers.dev";
const out = "worker-public";
const read = (name) => fs.readFileSync(join("cloud-public", name));
const files = new Map();
function asset(name, bytes) {
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
  const url = "assets/" + hash + "-" + name;
  files.set(url, bytes);
  return "/" + url;
}
const main = asset("main.js", read("main.js"));
const css = asset("style.css", read("style.css"));
let seed = "window.bakeWorker=true;" + read("sample.js");
let hero;
for (let n = 0; n <= 8; n++) {
  const name = n + ".webp";
  const path = asset(name, read("images/" + name));
  if (n === 0) hero = path;
  assert(seed.includes("/images/" + name));
  seed = seed.replaceAll("/images/" + name, path);
}
const sample = asset("sample.js", seed);
const boot = asset(
  "workspace.js",
  "window.bakeWorker=true;" +
    read("workspace.js") +
    'if(/^\\/s\\/[a-z][a-z0-9-]{2,39}\\/?$/.test(location.pathname)){const link=document.createElement("link");link.rel="canonical";link.href="' +
    origin +
    '"+location.pathname.replace(/\\/$/,"");document.head.append(link)}',
);
for (const name of ["NOTICE.txt", "logo.svg", "icon.svg", "share.jpg"])
  files.set(name, read(name));
for (const path of [
  "/",
  "/demo/",
  "/admin",
  "/owner",
  "/register",
  "/recover",
  "/workspace",
]) {
  const isDemo = path.endsWith("/");
  const name = path.slice(1) + (isDemo ? "index.html" : ".html");
  const html = read(isDemo ? name : "workspace.html")
    .toString()
    .replace('<meta name="robots" content="noindex">', "")
    .replace(/<link rel="canonical" [^>]+>|<meta property="og:url" [^>]+>/g, "")
    .replace("/main.js", main)
    .replace("/style.css", css)
    .replace("/sample.js", sample)
    .replace("/workspace.js", boot)
    .replace('content="/share.jpg"', 'content="' + origin + '/share.jpg"')
    .replace(
      "<title>",
      (isDemo ? "" : '<meta name="robots" content="noindex,follow">') +
        (path === "/workspace"
          ? ""
          : '<link rel="canonical" href="' + origin + path + '">') +
        (isDemo
          ? '<link rel="preload" as="image" fetchpriority="high" href="' +
            hero +
            '"><meta property="og:url" content="' +
            origin +
            path +
            '">'
          : "") +
        "<title>",
    );
  files.set(name, html);
}
// Keep the original export URLs working for the offline HTML generator.
files.set(
  "_redirects",
  [
    "/business / 301",
    "/business/ / 301",
    "/main.js " + main + " 302",
    "/style.css " + css + " 302",
    "/s/:slug /workspace 200",
    "/s/:slug/ /workspace 200",
    "",
  ].join("\n"),
);
files.set(
  "_headers",
  read("_headers").toString().split("/images/*")[0].trimEnd() +
    "\n" +
    [
      "  Permissions-Policy: camera=(), microphone=(), geolocation=()",
      "/assets/*",
      "  Cache-Control: public, max-age=31536000, immutable",
      ...["/", "/demo/", "/logo.svg", "/share.jpg", "/NOTICE.txt"].map(
        (p) => p + "\n  Cache-Control: public, max-age=0, must-revalidate",
      ),
      ...[
        "/owner",
        "/admin",
        "/register",
        "/recover",
        "/s/*",
        "/workspace",
      ].map((p) => p + "\n  Cache-Control: no-store"),
      "",
    ].join("\n"),
);
files.set("sitemap.xml", read("sitemap.xml"));
files.set(
  "robots.txt",
  "User-agent: *\nDisallow: /api/\nSitemap: " + origin + "/sitemap.xml\n",
);

// Refuse stray files, links or directories. Only expire our own generated bundles.
fs.mkdirSync(out, { recursive: true });
assert(!fs.lstatSync(out).isSymbolicLink());
for (const e of fs.readdirSync(out, { recursive: true, withFileTypes: true })) {
  const path = join(e.parentPath, e.name);
  const key = relative(out, path).replaceAll("\\", "/");
  if (e.isDirectory() && ["assets", "demo"].includes(key)) continue;
  if (e.isFile() && files.has(key)) continue;
  if (
    e.isFile() &&
    /^assets\/[0-9a-f]{16}-(?:(?:main|sample|workspace)\.js|style\.css|[0-8]\.webp)$/.test(
      key,
    )
  ) {
    fs.unlinkSync(path);
    continue;
  }
  throw Error("Unexpected Worker output: " + key);
}
for (const [name, bytes] of files) {
  fs.mkdirSync(join(out, name, ".."), { recursive: true });
  fs.writeFileSync(join(out, name), bytes);
}
console.log("Workers Static Assets ready", files.size, "files");
