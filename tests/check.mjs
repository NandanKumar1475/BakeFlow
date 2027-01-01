import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
import http from "node:http";
import sharp from "sharp";
import { unzipSync } from "fflate";
import { pathToFileURL } from "node:url";
fs.mkdirSync("test-output", { recursive: true });
const server = http
  .createServer((req, res) =>
    res.end(
      fs.readFileSync(
        "dist/" + (req.url.endsWith(".json") ? "sample.json" : "index.html"),
      ),
    ),
  )
  .listen(4319, "127.0.0.1");
const browser = await chromium.launch({ channel: "msedge" }),
  ctx = await browser.newContext(),
  p = await ctx.newPage(),
  url = "http://127.0.0.1:4319",
  errors = [];
p.setDefaultTimeout(4000);
p.on("pageerror", (e) => errors.push(String(e)));
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
const button = (name) => p.getByRole("button", { name, exact: true }).click(),
  field = (name) => p.getByLabel(name, { exact: true }),
  width = async (w) => {
    await p.setViewportSize({ width: w, height: 900 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  };
try {
  await p.goto(url);
  await p.locator(".product").first().waitFor();
  for (let w of [320, 360, 390, 430, 768, 1024, 1440, 1920]) {
    await width(w);
    if ([390, 1440].includes(w)) {
      await p.screenshot({ path: "docs/store" + w + ".png", fullPage: true });
      await sharp("docs/store" + w + ".png")
        .resize(w === 390 ? 240 : 740)
        .png()
        .toFile("test-output/" + w + ".png");
    }
  }
  console.log(
    "desktop axe",
    (await new AxeBuilder({ page: p }).analyze()).violations.map((v) => v.id),
  );
  await p.keyboard.press("Tab");
  await width(360);
  await p.locator(".shop .localePicker").selectOption("hi");
  await button("केक बनाएँ");
  await field("आकार").selectOption("Heart");
  await field("केक पर संदेश").fill("जन्मदिन मुबारक");
  assert.equal(
    await p
      .locator(".sketch text")
      .allTextContents()
      .then((x) => x.join(""))
      .then((s) => s.replaceAll(" ", "")),
    "जन्मदिनमुबारक",
  );
  await p.keyboard.press("Escape");
  await p.locator(".shop .localePicker").selectOption("en");
  await button("Share menu");
  await p.getByText("Download QR code").waitFor();
  await p.keyboard.press("Escape");
  await p.goto(url + "/edit");
  let sampleDownload = p.waitForEvent("download");
  await button("Export HTML");
  await (await sampleDownload).saveAs("docs/Demo.html");
  await field("Published URL (https)").fill("https://demo.example.invalid/");
  let site = p.waitForEvent("download");
  await button("Site ZIP");
  const files = unzipSync(fs.readFileSync(await (await site).path()));
  assert.equal(
    JSON.parse(Buffer.from(files["menu.webmanifest"]).toString()).display,
    "standalone",
  );
  assert.equal((await sharp(files["icon-512.png"]).metadata()).width, 512);
  assert.match(
    Buffer.from(files["index.html"]).toString(),
    /https:\/\/demo.example.invalid\/share.jpg/,
  );
  const mime = {
    js: "text/javascript",
    html: "text/html; charset=utf-8",
    webmanifest: "application/manifest+json",
    png: "image/png",
  };
  let host = http
    .createServer((req, res) => {
      const name = req.url.slice(1) || "index.html";
      res.setHeader(
        "Content-Type",
        mime[name.split(".").pop()] || "text/plain",
      );
      res.end(files[name]);
    })
    .listen(4328, "127.0.0.1");
  let installed = await browser.newContext();
  try {
    let page = await installed.newPage();
    await page.goto("http://127.0.0.1:4328/");
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await installed.setOffline(true);
    await page.reload();
    await page.locator(".product").first().waitFor();
    await page.getByText(/Offline menu/).waitFor();
    console.log("PWA cache and manifest checks passed");
  } finally {
    await installed.close();
    host.close();
  }
  await field("Holidays · YYYY-MM-DD, …").fill("2035-06-14");
  await field("Blocked slots · YYYY-MM-DD HH:MM, …").fill("2035-06-15 10:00");
  await field("WhatsApp · 10 digits").fill("9000000000");
  await button("Save");
  await p.getByText("Saved", { exact: true }).waitFor();
  let dl = p.waitForEvent("download");
  await button("Export HTML");
  await (await dl).saveAs("test-output/index.html");
  await ctx.setOffline(true);
  await p.goto(pathToFileURL("test-output/index.html").href);
  await field("Search menu").fill("Belgian");
  await p.locator(".product").click();
  await field("Kg").selectOption("1");
  await field("Design").selectOption("Birthday");
  await field("Cake message").fill("Happy & 21");
  await p.locator("dialog").evaluate((el) => (el.scrollTop = el.scrollHeight));
  await p.screenshot({
    path: "test-output/builder.png",
    animations: "disabled",
  });
  await button("Add to bag · ₹1,450");
  await field("Your name").fill("Test");
  await field("Fulfilment").selectOption("Delivery");
  await field("Delivery address").fill("MG Road");
  await field("Preferred date").fill("2035-06-14");
  await p.getByText(/No slots available/).waitFor();
  await field("Preferred date").fill("2035-06-15");
  assert.equal(await field("Time (IST)").getByText("10:00").count(), 0);
  await field("Time (IST)").selectOption("13:00");
  await button("Review enquiry");
  let link = new URL(await p.getByText("Open WhatsApp").getAttribute("href"));
  await button("हिंदी में अनुरोध");
  assert.match(await p.locator("pre").innerText(), /अनुमानित राशि: ₹1,530/);
  await button("English");
  assert.equal(link.pathname, "/919000000000");
  assert.match(link.searchParams.get("text"), /Happy & 21[\s\S]*1,530/);
  await p.goto(pathToFileURL("docs/Demo.html").href);
  await p.locator(".product").first().waitFor();
  assert.equal(await p.locator('a[href*="919000000000"]').count(), 0);
  assert.deepEqual(errors, []);
  console.log("Store checks passed");
} finally {
  console.log(errors);
  await browser.close();
  server.close();
}
