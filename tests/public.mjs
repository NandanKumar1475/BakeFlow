import { chromium } from "playwright";
import fs from "node:fs";
import http from "node:http";
import assert from "node:assert/strict";
const root = "netlify-public/";
const policy = fs
  .readFileSync(root + "_headers", "utf8")
  .split("Content-Security-Policy: ")[1]
  .split("\n")[0];
const server = http
  .createServer((req, res) => {
    let file = req.url.slice(1);
    if (!file || file.endsWith("/")) file += "index.html";
    if (file.includes("..") || !fs.existsSync(root + file)) {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader("Content-Security-Policy", policy);
    res.setHeader(
      "Content-Type",
      {
        html: "text/html;charset=utf-8",
        svg: "image/svg+xml",
        css: "text/css",
        js: "text/javascript",
        webp: "image/webp",
      }[file.split(".").pop()] || "text/plain",
    );
    res.end(fs.readFileSync(root + file));
  })
  .listen(4362, "127.0.0.1");
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }),
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.setDefaultTimeout(4000);
  await p.goto("http://127.0.0.1:4362/");
  await p.getByText("More baking.", { exact: false }).waitFor();
  assert.equal(
    await p
      .locator('form,a[href="/owner"],a[href="/admin"],a[href="/edit"]')
      .count(),
    0,
  );
  await p.getByText("Try the storefront").click();
  await p.getByText("Demo only · Use sample details").waitFor();
  assert.equal(new URL(p.url()).pathname, "/demo/");
  await p.locator(".product").first().click();
  await p.getByRole("combobox", { name: "Kg" }).selectOption({ label: "1" });
  await p
    .getByRole("combobox", { name: "Design" })
    .selectOption({ label: "Birthday" });
  await p.getByText("Add to bag · ₹1,450").click();
  await p.getByLabel("Your name").fill("Test");
  const nextWeek = new Date(Date.now() + 7 * 86400000)
    .toISOString()
    .slice(0, 10);
  await p.getByLabel("Preferred date").fill(nextWeek);
  await p.getByLabel("Time (IST)").selectOption("13:00");
  await p.getByText("Review enquiry").click();
  await p.getByText(/Demo only · WhatsApp/).waitFor();
  assert.deepEqual(errors, []);
  console.log("Public site and demo passed on mobile with Netlify headers.");
} finally {
  await b.close();
  server.close();
}
