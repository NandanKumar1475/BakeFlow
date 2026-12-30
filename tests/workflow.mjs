import { chromium } from "playwright";
import fs from "node:fs";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import {
  readEnquiry,
  serviceError,
  conflict,
  fullDates,
} from "../src/fulfilment.mjs";
import sharp from "sharp";
const dir = fs.mkdtempSync("test-output/flow-"),
  base = "http://127.0.0.1:4341";
const proc = spawn(process.execPath, ["server.mjs"], {
  env: { ...process.env, PORT: "4341", BAKE_DATA: dir, PUBLIC_ORIGIN: base },
});
proc.stderr.pipe(process.stderr);
await new Promise((r, reject) => {
  proc.stdout.once("data", r);
  proc.once("exit", () => reject(Error("Startup error")));
});
const browser = await chromium.launch({ channel: "msedge" }),
  p = await browser.newPage(),
  q = await browser.newPage({ viewport: { width: 390, height: 844 } });
const field = (page, n) => page.getByLabel(n, { exact: true }),
  click = (page, n) =>
    page.getByRole("button", { name: n, exact: true }).click();
let errors = [];
for (const page of [p, q]) {
  page.setDefaultTimeout(5500);
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
}
const post = (key, data = {}) =>
  p.request.post(base + "/" + key, { data, headers: { Origin: base } });
const shop = async () =>
  await (await p.request.get(base + "/shop/bloom")).json();
const owner = async () => await (await post("me")).json();
try {
  await p.goto(base + "/business");
  await click(p, "Delivery +₹80");
  await click(p, "Preview imported draft");
  await p.locator(".mock").getByText("₹1,530").waitFor();
  await click(p, "Monthly support");
  await p.getByText("Explore Professional").click();
  assert.equal(await field(p, "Package").inputValue(), "Professional");
  await p.goto(base + "/owner");
  await field(p, "Account ID").fill("bloom");
  await field(p, "Password").fill(
    fs
      .readFileSync(dir + "/access.txt", "utf8")
      .split("bloom ")[1]
      .trim(),
  );
  await click(p, "Sign in");
  await click(p, "Store");
  await click(p, "+ Add delivery zone");
  await field(p, "Area").fill("Central");
  await field(p, "PIN codes, separated by commas").fill("560001, 560002");
  await field(p, "Zone fee (₹)").fill("125");
  await field(p, "Orders per day").fill("2");
  await field(p, "Orders per time slot").fill("1");
  await click(p, "Save");
  await p.getByText("Saved", { exact: true }).waitFor();
  let b = await shop();
  assert.equal(b.zones[0].fee, 125);
  assert.match(
    serviceError({ ...b, zones: [...b.zones, ...b.zones] }),
    /more than once/,
  );
  await q.goto(base + "/s/bloom");
  await q.locator(".serviceStrip").click();
  await click(q, "Delivery");
  await field(q, "Delivery PIN code").fill("500001");
  await q.getByText(/Outside our delivery/).waitFor();
  await field(q, "Choose any date").fill("2035-12-05");
  await click(q, "13:00");
  assert.equal(
    await q.getByRole("button", { name: "Use these preferences" }).isEnabled(),
    false,
  );
  await field(q, "Delivery PIN code").fill("560001");
  await q.locator(".pinOk").waitFor();
  await q.screenshot({ path: "docs/availability.png", animations: "disabled" });
  await click(q, "Use these preferences");
  await q.getByRole("button", { name: /Belgian Chocolate/ }).click();
  await field(q, "Kg").selectOption("1");
  await field(q, "Design").selectOption("Birthday");
  await field(q, "Cake message").fill("Happy birthday!");
  for (const width of [320, 360, 390, 430, 768, 1024, 1440, 1920]) {
    await q.setViewportSize({ width, height: 880 });
    assert(
      await q
        .locator("dialog")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
      "dialog width " + width,
    );
    if (width === 1440)
      await q.screenshot({
        path: "docs/cake-studio.png",
        animations: "disabled",
      });
  }
  await q.setViewportSize({ width: 390, height: 844 });
  await click(q, "Add to bag · ₹1,450");
  await field(q, "Your name").fill("Asha");
  await field(q, "Delivery address").fill("Sample address");
  assert.equal(await field(q, "Time (IST)").inputValue(), "13:00");
  await click(q, "Review enquiry");
  const text = await q.locator("pre").innerText();
  assert.match(text, /1,575/);
  assert.match(text, /560001/);
  await click(q, "हिंदी में अनुरोध");
  const hi = readEnquiry(await q.locator("pre").innerText(), [], b.products);
  assert.equal(hi.amount, 1575);
  assert.equal(hi.status, "Enquiry");
  assert.equal(hi.paid, 0);
  assert.equal((await owner()).l.orders.length, 0);
  await click(p, "Overview");
  await click(p, "Paste enquiry");
  await field(p, "WhatsApp enquiry").fill(text);
  await click(p, "Review draft");
  assert.equal(await field(p, "Customer name").inputValue(), "Asha");
  assert.equal(await field(p, "Amount").inputValue(), "1575");
  assert.equal(await field(p, "Status").inputValue(), "Enquiry");
  assert.equal(await field(p, "Advance / paid").inputValue(), "0");
  await field(p, "Amount").fill("1600");
  await click(p, "Save record");
  await p.getByText("Asha", { exact: true }).waitFor();
  assert.deepEqual((await shop()).full, []);
  await click(p, "Paste enquiry");
  await field(p, "WhatsApp enquiry").fill(text);
  await click(p, "Review draft");
  await p.getByText(/Already imported/).waitFor();
  await p.keyboard.press("Escape");
  await click(p, "View quote");
  await p.getByText("₹1,600.00", { exact: true }).first().waitFor();
  await p.pdf({
    path: "test-output/quote.pdf",
    format: "A4",
    printBackground: true,
  });
  await p.keyboard.press("Escape");
  await click(p, "Edit");
  await field(p, "Status").selectOption("Confirmed");
  await click(p, "Save record");
  await p
    .getByText("Confirmed", { exact: true })
    .filter({ visible: true })
    .first()
    .waitFor();
  const a = await owner();
  assert.equal(a.l.orders[0].amount, 1600);
  assert.deepEqual((await shop()).full, ["2035-12-05 13:00"]);
  const twin = { ...a.l.orders[0], name: "Another", ref: "" };
  let collision = await post("save", {
    ...a,
    l: { ...a.l, orders: [...a.l.orders, twin] },
  });
  assert.equal(collision.status(), 409);
  let change = { ...twin, time: "16:00" };
  assert.equal(conflict(a.b, [...a.l.orders, change]), "");
  assert.match(
    conflict(a.b, [...a.l.orders, change, { ...twin, time: "18:00" }]),
    /limit/,
  );
  assert.deepEqual(fullDates(a.b, [{ ...change, status: "Cancelled" }]), []);
  await click(q, "English");
  await click(q, "Edit details");
  await click(q, "Review enquiry");
  await q.getByText(/no longer available/).waitFor();
  await q.reload();
  await q.locator(".serviceStrip").click();
  await field(q, "Choose any date").fill("2035-12-05");
  assert.equal(await q.getByRole("button", { name: "13:00" }).count(), 0);
  await click(p, "Edit");
  await field(p, "Status").selectOption("Cancelled");
  await click(p, "Save record");
  await p.locator(".statusTag").getByText("Cancelled").waitFor();
  assert.deepEqual((await shop()).full, []);
  assert.deepEqual(errors, []);
  console.log(
    "PIN, WhatsApp import, manual confirmation, price change, PDF, capacity and cancellation passed",
  );
} finally {
  await browser.close();
  proc.kill();
  if (fs.existsSync("docs/cake-studio.png"))
    await sharp("docs/cake-studio.png")
      .resize(740)
      .png()
      .toFile("test-output/studio.png");
}
