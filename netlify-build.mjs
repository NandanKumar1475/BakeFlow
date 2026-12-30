import fs from "node:fs";
import { join, relative } from "node:path";
import { zipSync } from "fflate";
import sharp from "sharp";
import assert from "node:assert/strict";
const dir = "netlify-public";
const files = {};
const sample = JSON.parse(fs.readFileSync("dist/sample.json"));
assert.equal(sample.phone, "");
assert.equal(sample.link, "");
assert.equal(sample.name, "Butter & Bloom");
for (const [i, item] of [sample, ...sample.products].entries()) {
  const k = i ? "pic" : "cover";
  const name = "images/" + i + ".webp";
  files[name] = Buffer.from(item[k].split(",")[1], "base64");
  item[k] = "/" + name;
}
files["share.jpg"] = await sharp(files["images/0.webp"])
  .resize(1200, 630)
  .jpeg()
  .toBuffer();
files["logo.svg"] = fs.readFileSync("docs/logo.svg");
files["__forms.html"] = fs.readFileSync("public/__forms.html");
files["main.js"] = fs.readFileSync("dist/app.js");
files["style.css"] = fs.readFileSync("dist/app.css");
files["sample.js"] = Buffer.from(
  "window.bakeFlowDemo=true;window.shop=" + JSON.stringify(sample),
);
files["NOTICE.txt"] = fs.readFileSync("docs/NOTICE.txt");
files["_headers"] = Buffer.from(`/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  X-Frame-Options: DENY
  Content-Security-Policy: default-src 'self'; img-src 'self' data:; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'
/images/*
  Cache-Control: public, max-age=3600
`);
files["_redirects"] = Buffer.from("/business / 301\n");
for (const demo of [false, true]) {
  const title = demo
    ? "Butter &amp; Bloom | BakeFlow sample bakery"
    : "BakeFlow | WhatsApp menus for independent bakers";
  const desc = demo
    ? "Try a cake enquiry with sample products and prices. No real orders."
    : "Explore a custom bakery menu, cake prices and WhatsApp enquiry previews for home bakers in India.";
  files[demo ? "demo/index.html" : "index.html"] = Buffer.from(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${desc}"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:image" content="/share.jpg"><link rel="icon" href="/logo.svg"><link rel="stylesheet" href="/style.css"><script defer src="/sample.js"></script><script defer src="/main.js"></script></head><body><div id="root">Opening BakeFlow…</div></body></html>`,
  );
}
fs.mkdirSync(dir + "/images", { recursive: true });
fs.mkdirSync(dir + "/demo", { recursive: true });
for (const entry of fs.readdirSync(dir, {
  recursive: true,
  withFileTypes: true,
})) {
  const rel = relative(dir, join(entry.parentPath, entry.name)).replaceAll(
    "\\",
    "/",
  );
  assert(
    !entry.isSymbolicLink() &&
      (entry.isDirectory()
        ? ["images", "demo"].includes(rel)
        : entry.isFile() && Object.hasOwn(files, rel)),
    "Unexpected file in upload folder: " + rel,
  );
}
for (const [name, contents] of Object.entries(files))
  fs.writeFileSync(dir + "/" + name, contents);
fs.writeFileSync("BakeFlow-Netlify.zip", zipSync(files));
console.log("Public bundle ready", Object.keys(files).length, "files");
