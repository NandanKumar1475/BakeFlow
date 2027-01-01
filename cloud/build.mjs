import fs from "node:fs";
import { build } from "esbuild";

import sharp from "sharp";
import { validateMenu } from "./accounts.mjs";
const read = (p) => fs.readFileSync(p);
const files = {};
for (const p of fs.readdirSync("netlify-public", {
  recursive: true,
  withFileTypes: true,
})) {
  if (p.isFile()) {
    const key = p.parentPath
      .replaceAll("\\", "/")
      .split("/")
      .slice(1)
      .concat(p.name)
      .join("/");
    files[key] = read("netlify-public/" + key);
  }
}
const sample = JSON.parse(read("dist/sample.json"));
sample.cover =
  "data:image/webp;base64," +
  (
    await sharp(Buffer.from(sample.cover.split(",")[1], "base64"))
      .resize({ height: 900, width: 900, fit: "inside" })
      .webp({ quality: 80 })
      .toBuffer()
  ).toString("base64");
validateMenu(sample);
fs.writeFileSync(
  "dist/cloud-seed.json",
  JSON.stringify({ ...sample, products: [] }),
);
files["sample.js"] = Buffer.concat([
  Buffer.from("window.bakeCloud=true;"),
  files["sample.js"],
]);
const publicOrigin = "https://icingdesk.bakeflowindia.workers.dev";
for (const [name, path] of [
  ["index.html", "/"],
  ["demo/index.html", "/demo/"],
]) {
  const page = publicOrigin + path;
  files[name] = Buffer.from(
    files[name]
      .toString()
      .replace(
        'content="/share.jpg"',
        'content="' + publicOrigin + '/share.jpg"',
      )
      .replace(
        "<title>",
        '<link rel="canonical" href="' +
          page +
          '"><meta property="og:url" content="' +
          page +
          '"><meta property="og:site_name" content="IcingDesk"><meta name="twitter:card" content="summary_large_image"><title>',
      ),
  );
}
files["robots.txt"] = Buffer.from(
  "User-agent: *\nAllow: /\nDisallow: /.netlify/\nSitemap: " +
    publicOrigin +
    "/sitemap.xml\n",
);
files["sitemap.xml"] = Buffer.from(
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' +
    publicOrigin +
    "/</loc></url><url><loc>" +
    publicOrigin +
    "/demo/</loc></url></urlset>",
);
files["workspace.js"] = Buffer.from("window.bakeCloud=true;");
files["workspace.html"] = Buffer.from(
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>IcingDesk · Bakery workspace</title><link rel="icon" href="/icon.svg"><link rel="stylesheet" href="/style.css"><script defer src="/workspace.js"></script><script defer src="/main.js"></script></head><body><div id="root">Opening IcingDesk…</div></body></html>`,
);
files["_redirects"] = Buffer.from(
  [
    "/business / 301",
    "/owner /workspace.html 200",
    "/admin /workspace.html 200",
    "/register /workspace.html 200",
    "/recover /workspace.html 200",
    "/s/:slug /workspace.html 200",
    "",
  ].join("\n"),
);
files["_headers"] = Buffer.concat([
  files["_headers"],
  Buffer.from(
    "\n/owner\n  Cache-Control: no-store\n/admin\n  Cache-Control: no-store\n/s/*\n  Cache-Control: no-store\n",
  ),
]);
for (const [dir, expected] of [
  ["cloud-public", Object.keys(files)],
  ["cloud-functions", ["workspace.mjs"]],
]) {
  fs.mkdirSync(dir, { recursive: true });
  for (const item of fs.readdirSync(dir, {
    recursive: true,
    withFileTypes: true,
  })) {
    const key = item.parentPath
      .replaceAll("\\", "/")
      .split("/")
      .slice(1)
      .concat(item.name)
      .join("/");
    if (
      item.isSymbolicLink() ||
      !(item.isDirectory()
        ? ["demo", "images"].includes(key)
        : item.isFile() && expected.includes(key))
    )
      throw Error("Unexpected deploy file: " + key);
  }
}
for (const [key, content] of Object.entries(files)) {
  fs.mkdirSync("cloud-public/" + key.split("/").slice(0, -1).join("/"), {
    recursive: true,
  });
  fs.writeFileSync("cloud-public/" + key, content);
}
await build({
  entryPoints: ["cloud/handler.mjs"],
  outfile: "cloud-functions/workspace.mjs",
  bundle: true,
  format: "esm",
  target: "node22",
  platform: "node",
  banner: {
    js: 'import {createRequire as makeNodeRequire} from "node:module"; const require=makeNodeRequire(import.meta.url);',
  },
});
console.log(
  "Cloud build complete. Deploy cloud-public and cloud-functions together.",
);
