import { themes } from "./themes.mjs";
import { chromium } from "playwright";
import { getStore } from "@netlify/blobs";
import { BlobsServer } from "@netlify/blobs/server";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import http from "node:http";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { workspace } from "../cloud/workspace.mjs";
import { random, hash, today } from "../cloud/accounts.mjs";
import { processWebhook, billing } from "../cloud/subscriptions.mjs";
fs.mkdirSync("test-output", { recursive: true });
const temp = fs.mkdtempSync("test-output/hosted-");
const token = random(),
  emulator = new BlobsServer({ token, directory: temp, logger: () => {} });
const { port } = await emulator.start();
const store = getStore({
  apiURL: "http://127.0.0.1:" + port,
  siteID: "sandbox",
  name: "bakeflow-workspaces",
  token,
  consistency: "strong",
});
const base = JSON.parse(fs.readFileSync("dist/cloud-seed.json"));
const pass = random();
const policy = fs
  .readFileSync("cloud-public/_headers", "utf8")
  .split("Content-Security-Policy: ")[1]
  .split("\n")[0];
let testCollection = false;
const handler = "/.netlify/functions/workspace?op=";
const server = http.createServer(async (req, res) => {
  try {
    if (req.url.startsWith(handler)) {
      const body = [];
      for await (const chunk of req) body.push(chunk);
      const request = new Request(origin + req.url, {
        headers: req.headers,
        method: req.method,
        body: body.length ? Buffer.concat(body) : undefined,
      });
      const response = await workspace(request, {
        store,
        base,
        ip: "local",
        testCollection,
        origin,
      });
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(await response.text());
      return;
    }
    const route = req.url.split("?")[0];
    const file =
      route.startsWith("/s/") ||
      ["/register", "/recover", "/owner", "/admin"].includes(route)
        ? "workspace.html"
        : route.slice(1) + (route.endsWith("/") ? "index.html" : "");
    if (
      !/^[a-zA-Z0-9_./-]+$/.test(file) ||
      file.includes("..") ||
      !fs.statSync("cloud-public/" + file, { throwIfNoEntry: false })?.isFile()
    ) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, {
      "Content-Type":
        {
          html: "text/html; charset=utf-8",
          js: "application/javascript",
          css: "text/css",
          webp: "image/webp",
          svg: "image/svg+xml",
        }[file.split(".").pop()] || "text/plain",
      "Content-Security-Policy": policy,
    });
    res.end(fs.readFileSync("cloud-public/" + file));
  } catch (e) {
    console.error(e.message);
    res.writeHead(500);
    res.end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({ channel: "msedge" });
const errors = [];
async function newPage() {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(8500);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", async (d) => {
    errors.push(d.message());
    await d.dismiss();
  });
  return p;
}
const p = await newPage(),
  admin = await newPage(),
  shop = await newPage();
const click = (page, name) =>
  page.getByRole("button", { name, exact: true }).click();
const fill = (page, name, value) =>
  page.getByLabel(name, { exact: true }).fill(value);
const wait = (page, text) =>
  page.getByText(text, { exact: true }).first().waitFor();
const post = async (page, op, data = {}, status = 200) => {
  const r = await page.request.post(origin + handler + op, {
    headers: { Origin: origin },
    data,
  });
  assert.equal(r.status(), status, op + " returned " + r.status());
  return r.json();
};
async function checkWidths(page, name) {
  await themes(page, name);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 860 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      name + " overflow at " + width,
    );
    if (width === 390 || width === 1440)
      await page.screenshot({
        path: "test-output/cloud-" + name + "-" + width + ".png",
        fullPage: true,
      });
  }
  await page.setViewportSize({ width: 390, height: 844 });
}
try {
  await store.setJSON("platform-admin", {
    slug: "admin",
    secret: await hash(pass),
    revision: 0,
    active: true,
    sessions: [],
  });
  if(process.argv.includes("--workshop")||process.env.WORKSHOP_TEST==="1"){
    const {workshopTest}=await import("./workshop.mjs");
    await workshopTest({newPage,origin,post,pass,click,fill,wait,store,handler,admin,errors});
  } else {
  if (process.env.UI_AUDIT === "1") {
    fs.writeFileSync("test-output/ui-issues.jsonl", "");
    for (const [route, name] of [
      ["/", "home"],
      ["/recover", "recover"],
      ["/demo/", "demo"],
      ["/admin", "admin-login"],
      ["/s/nonexistent", "closed"],
    ]) {
      await p.goto(origin + route);
      await themes(p, name);
      if (name === "demo") {
        await p.locator(".product").first().click();
        await p.locator("dialog").waitFor();
        await themes(p, "design");
        await p.keyboard.press("Escape");
        await p.locator(".shop header .primary").click();
        await themes(p, "bag");
        await p.keyboard.press("Escape");
      }
    }
  }
  await p.goto(origin + "/");
  await p.locator(".guideToggle").click();
  await p.getByText(/The free workspace fits/).waitFor();
  await fill(p, "Items on your menu", "12");
  await click(p, "View Standard details");
  await p.locator("#features-4").waitFor();
  assert.equal(
    await p.locator("#package-4 .orderCount").innerText(),
    "5 extra orders to cover the fee",
  );
  await themes(p, "pricing");
  await fill(p, "Items on your menu", "31");
  await p.getByText("Ask for a custom scope").waitFor();
  await fill(p, "Profit per extra order (₹)", "0");
  assert.equal(await p.locator(".orderCount").count(), 0);
  await p.goto(origin + "/owner");
  await click(p, "Dark");
  await p.reload();
  await wait(p, "Light");
  await checkWidths(p, "dark-login");
  const backgrounds = () =>
    p.evaluate(() =>
      [document.body, document.querySelector("main.office")].map(
        (el) => getComputedStyle(el).backgroundColor,
      ),
    );
  assert.deepEqual(await backgrounds(), Array(2).fill("rgb(33, 29, 33)"));
  assert.equal(
    await p
      .locator(".authLinks a")
      .first()
      .evaluate((el) => getComputedStyle(el).color),
    "rgb(255, 198, 206)",
  );
  await click(p, "Light");
  await wait(p, "Dark");
  assert.deepEqual(await backgrounds(), Array(2).fill("rgb(255, 252, 248)"));
  await p.goto(origin + "/");
  await p.getByRole("link", { name: "Create bakery", exact: true }).click();
  await wait(p, "Create private workspace");
  await checkWidths(p, "signup");
  await fill(p, "Bakery name", "Indigo Oven");
  await fill(p, "City", "Pune");
  await fill(p, "Account ID", "indigo");
  await fill(p, "Password", pass);
  await p.getByRole("checkbox").check();
  await click(p, "Create private workspace");
  await wait(p, "Save your recovery code");
  assert.equal(await p.locator(".recovery code").count(), 0);
  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (v) => {
          window.copied = v;
        },
      },
    }),
  );
  await click(p, "Copy code");
  await wait(p, "Code copied. Paste it into your password manager.");
  await click(p, "Show code");
  const recovery = await p.locator("code").innerText();
  assert(
    await p.evaluate(
      () =>
        window.copied === document.querySelector(".recovery code").innerText,
    ),
  );
  await click(p, "Hide code");
  const downloaded = p.waitForEvent("download");
  await click(p, "Download .txt");
  const fileText = fs.readFileSync(await (await downloaded).path(), "utf8");
  assert(
    fileText.includes(recovery) &&
      fileText.includes("Account ID: indigo") &&
      !fileText.includes(pass),
  );
  await p.evaluate(() => {
    delete window.copied;
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: undefined,
    });
  });
  await click(p, "Copy code");
  await wait(
    p,
    "Clipboard unavailable. Select the code above and copy it manually.",
  );
  assert(await p.locator(".recovery code").isVisible());
  await click(p, "Hide code");
  await p.evaluate(() => delete navigator.clipboard);
  await themes(p, "private-tools");
  console.log("Masked recovery, copy, fallback and private download passed");
  await p.getByRole("checkbox").check();
  await click(p, "Open workspace");
  await wait(p, "Indigo Oven");
  await checkWidths(p, "owner");
  console.log("Signup, private workspace and mobile layout passed");
  const before = await post(p, "me");
  assert.equal(before.live, false);
  assert.equal(before.plan, "Free");
  assert.equal(before.b.fee, 0);
  assert.equal(before.b.fulfilment, "Pickup");
  await post(
    p,
    "request-review",
    { slug: "indigo", revision: 0, kind: "publish" },
    400,
  );
  await fill(p, "Recipe name", "Small batch");
  await fill(p, "Ingredient", "Flour");
  await fill(p, "Pack price (₹)", "90");
  await fill(p, "Pack size", "1000");
  await fill(p, "Amount used", "200");
  await fill(p, "Selling price (₹)", "100");
  await click(p, "Save recipe");
  await wait(p, "Recipe saved.");
  await p.reload();
  await p
    .getByRole("combobox", { name: "Saved recipes" })
    .selectOption("Small batch");
  await p.getByText(/Recipe cost ₹18/).waitFor();
  await fill(p, "Amount used", "300");
  await fill(p, "Pack price (₹)", "100");
  await click(p, "Update recipe");
  await p.getByText(/Price increase · Flour/).waitFor();
  assert.equal((await post(p, "me")).l.recipes[0].items[0].used, "300");
  await click(p, "Plan");
  await p.getByText("Request account deletion", { exact: true }).click();
  await fill(p, "Confirm your password", pass);
  await click(p, "Send deletion request");
  await wait(p, "Account deletion requested");
  await click(p, "Withdraw request");
  await p.getByText("Request a plan change", { exact: true }).click();
  await p.getByLabel("Requested plan").selectOption("Professional");
  await click(p, "Send plan request");
  await wait(p, "Change to Professional requested");
  assert.equal((await post(p, "me")).plan, "Free");
  await click(p, "Withdraw request");
  await wait(p, "Request a plan change");
  await click(p, "Overview");
  console.log(
    "Saved recipe, recalculation, plan request and non-destructive deletion request passed",
  );
  await post(p, "clients", {}, 403);
  await post(
    p,
    "publish",
    { slug: "indigo", revision: (await post(p, "me")).revision, publish: true },
    400,
  );
  await click(p, "Set up store");
  await fill(p, "WhatsApp · 10 digits", "9000000001");
  await click(p, "+ Add product");
  await fill(p, "Name", "Mango cream");
  await fill(p, "Price", "500");
  await click(p, "Save");
  await wait(p, "Saved");
  const download = p.waitForEvent("download", { timeout: 8000 });
  await click(p, "Export HTML");
  const offline = temp + "/store.html";
  await (await download).saveAs(offline);
  const exported = await newPage();
  await exported.goto(pathToFileURL(offline).href);
  await wait(exported, "Mango cream");
  await exported.close();
  await post(p, "save", before, 409);
  await click(p, "Overview");
  await click(p, "Request menu approval");
  await wait(p, "Menu approval requested");
  const review = await post(p, "me");
  await post(
    p,
    "request-review",
    { slug: review.slug, revision: review.revision, kind: "publish" },
    409,
  );
  await checkWidths(p, "requested");
  await admin.goto(origin + "/admin");
  await fill(admin, "Account ID", "admin");
  await fill(admin, "Password", pass);
  await click(admin, "Sign in");
  await wait(admin, "Client accounts");
  await wait(admin, "Change initial password");
  assert.deepEqual(
    (await post(admin, "clients")).map((x) => x.slug),
    ["indigo"],
  );
  await wait(admin, "Manage indigo");
  await admin.getByText(/Membership payments are disabled/).waitFor();
  await post(admin, "merchant-save", {}, 403);
  await checkWidths(admin, "admin");
  assert.equal((await post(admin, "clients"))[0].request.kind, "publish");
  await click(admin, "Manage indigo");
  await themes(admin, "manage");
  await admin.getByLabel("Approve publishing").check();
  await admin.getByLabel("Plan", { exact: true }).selectOption("Basic");
  await click(admin, "Save account");
  await wait(admin, "Manage indigo");
  await p.reload();
  assert.equal((await post(p, "me")).request, null);
  await click(p, "Publish menu");
  await wait(p, "Your menu is live");
  await shop.goto(origin + "/s/indigo");
  await shop.getByText("Mango cream", { exact: true }).first().waitFor();
  await checkWidths(shop, "store");
  await shop.getByText("Cake design gallery").click();
  await shop.locator(".designBook button").first().click();
  await shop.getByRole("dialog").waitFor();
  await shop.keyboard.press("Escape");
  await shop.goto(origin + "/s/indigo#reorder=Mango%20cream");
  await shop.getByRole("dialog").waitFor();
  await shop.goto(origin + "/s/indigo");
  await shop.reload();
  const shopData = await (
    await shop.request.get(origin + handler + "shop&id=indigo")
  ).json();
  assert(
    !(
      "l" in shopData ||
      "secret" in shopData ||
      "recovery" in shopData ||
      "payments" in shopData
    ),
  );
  assert(!JSON.stringify(shopData).includes("Small batch"));
  await checkWidths(p, "approved");
  await click(p, "Orders");
  await checkWidths(p, "orders-empty");
  await click(p, "+ Add order");
  if (process.env.UI_AUDIT === "1") await themes(p, "order-form");
  await fill(p, "Customer name", "Private client");
  await fill(p, "Amount", "1200");
  await fill(p, "Advance / paid", "120");
  await click(p, "Save record");
  await themes(p, "orders");
  await click(p, "Request UPI payment");
  await click(p, "Reach 50% advance");
  assert.equal(await p.getByLabel("Request amount (₹)").inputValue(), "480.00");
  await fill(p, "Bakery UPI ID", "testbakery@example");
  await p.getByAltText("UPI payment request").waitFor();
  if (process.env.UI_AUDIT === "1") await themes(p, "upi");
  await p.keyboard.press("Escape");
  const mine = await post(p, "me");
  assert.equal(mine.l.orders[0].paid, 120);
  assert.equal(mine.l.orders[0].status, "Enquiry");
  await click(p, "Edit");
  await fill(p, "Time (IST)", "13:00");
  await p.getByLabel("Status", { exact: true }).selectOption("Confirmed");
  await click(p, "Save record");
  const calendar = p.waitForEvent("download", { timeout: 8000 });
  await click(p, "Calendar reminder");
  const ics = fs.readFileSync(await (await calendar).path(), "utf8");
  assert.match(ics, /T073000Z/);
  assert(!ics.includes("Private client"));
  await click(p, "Overview");
  const summaryFile = p.waitForEvent("download");
  await click(p, "Download summary");
  assert.match(
    fs.readFileSync(await (await summaryFile).path(), "utf8"),
    /estimatedProfit/,
  );
  for (const tab of [
    "Customers",
    "Calendar",
    "Ingredients",
    "Expenses",
    "Store",
    "Plan",
  ]) {
    await click(p, tab);
    await checkWidths(p, tab.toLowerCase());
  }
  const backup = p.waitForEvent("download", { timeout: 8000 });
  await click(p, "Download backup");
  const file = JSON.parse(fs.readFileSync(await (await backup).path(), "utf8"));
  assert.equal(file.l.orders[0].name, "Private client");
  assert.equal(file.secret, undefined);
  assert.equal(file.l.recipes[0].name, "Small batch");
  const latest = await post(p, "me");
  await post(p, "save", {
    slug: file.slug,
    b: file.b,
    l: file.l,
    revision: latest.revision,
  });
  console.log(
    "Standalone export, calendar reminder and private backup round trip passed.",
  );
  await post(
    p,
    "subscribe",
    { slug: "indigo", revision: latest.revision + 1, accept: true },
    403,
  );
  testCollection = true;
  await admin.reload();
  // Isolated local bank fixtures. No real payment app or provider is called.
  admin.removeAllListeners("dialog");
  admin.on("dialog", async (d) => d.accept());
  await admin.getByText("Merchant settings", { exact: true }).click();
  await fill(admin, "Merchant UPI ID", "local@fixture");
  await fill(admin, "Confirm merchant UPI ID", "local@fixture");
  await fill(admin, "Registered payee name", "Test merchant");
  await fill(
    admin,
    "Cancellation and refund policy",
    "Example test only. Contact IcingDesk to resolve a duplicate payment.",
  );
  await admin.getByLabel(/I verified that/).check();
  await admin.getByLabel("Enable live UPI requests").check();
  await fill(admin, "Platform admin password", pass);
  await click(admin, "Save payment settings");
  await wait(admin, "UPI collection on");
  await p.reload();
  await click(p, "Plan");
  await p.getByText(/Pay ₹199 by UPI/).click();
  await p.getByLabel(/I accept the payment/).check();
  await click(p, "Create payment request");
  await p.waitForLoadState("domcontentloaded");
  await p.waitForFunction(
    () => !document.body.innerText.includes("Create payment request"),
  );
  await click(p, "Plan");
  await p.getByAltText("IcingDesk membership UPI QR").waitFor();
  await fill(p, "12-digit UPI reference", "123450123450");
  await p.getByLabel(/My bank shows/).check();
  await click(p, "Submit for bank verification");
  await p.waitForFunction(
    () => !document.body.innerText.includes("Submit for bank verification"),
  );
  await admin.reload();
  await admin.getByText(/Indigo Oven.*Review/).click();
  await fill(admin, "Reference from bank", "123450123450");
  await fill(admin, "Credited amount (₹)", "199");
  await admin.getByLabel(/Credit received/).check();
  await click(admin, "Verify and extend");
  await admin.getByText(/0 awaiting bank/).waitFor();
  assert.equal((await post(p, "me")).payments.length, 1);
  const current = await post(p, "me");
  const day = mine.l.orders[0].date;
  await post(p, "save", {
    ...current,
    l: {
      ...current.l,
      stock: [
        {
          name: "Flour",
          amount: 1000,
          paid: 10,
          date: day,
          status: "Enquiry",
          detail: "g",
        },
      ],
    },
  });
  await p.reload();
  await click(p, "Studio");
  await checkWidths(p, "quotes");
  await fill(p, "Customer budget (₹)", "99");
  await p.getByText(/0 of 1 options/).waitFor();
  await fill(p, "Customer budget (₹)", "1500");
  await click(p, "Draft order");
  await fill(p, "Customer name", "Studio client");
  await fill(p, "WhatsApp phone (optional)", "9876543219");
  await p.getByLabel("Main product").selectOption("Mango cream");
  await fill(p, "Hands-on minutes", "60");
  await p.getByLabel("Delivery run").check();
  await p.getByLabel(/Deduct ingredients/).check();
  await p.getByText("Birthday & anniversary").click();
  await p.getByRole("combobox", { name: "Occasion" }).selectOption("Birthday");
  await p.getByLabel(/Customer agreed/).check();
  await click(p, "Save record");
  await p.getByText("Quote approval", { exact: true }).click();
  await fill(p, "Customer-facing design and handover details", "Mango finish");
  await click(p, "Create approval request");
  await p.getByText(/Quote approval · Awaiting/).click();
  const record = async () =>
    (await post(p, "me")).l.orders.find((o) => o.name === "Studio client");
  await fill(
    p,
    "Paste verified customer reply",
    "APPROVE " + (await record()).quote.code,
  );
  await p.getByLabel(/I checked the sender/).check();
  await click(p, "Record approval");
  await p.getByText(/Reply verified/).waitFor();
  await p.getByRole("button", { name: "Copy reorder link" }).first().waitFor();
  await p
    .locator(".approval")
    .locator("..")
    .getByRole("button", { name: "Edit", exact: true })
    .click();
  const stage = async (s) => {
    await p.getByLabel("Status", { exact: true }).selectOption(s);
    await click(p, "Save record");
    await p
      .getByRole("button", { name: "Save record" })
      .waitFor({ state: "hidden" });
  };
  await stage("Confirmed");
  await click(p, "Studio");
  await click(p, "Kitchen");
  await p.getByText(/Need 300/).waitFor();
  await p.getByText("Daily workload limits").click();
  await fill(p, "Minutes per day", "120");
  await fill(p, "Deliveries per day", "1");
  await click(p, "Save limits");
  await wait(p, "Daily limits saved.");
  await checkWidths(p, "kitchen");
  await p
    .locator(".workLine")
    .filter({ hasText: "Studio client" })
    .getByRole("button")
    .click();
  await stage("Preparing");
  assert.equal((await post(p, "me")).l.stock[0].amount, 700);
  await p
    .locator(".gain")
    .filter({ hasText: "Stock deducted" })
    .locator("..")
    .getByRole("button", { name: "Edit", exact: true })
    .click();
  await stage("Delivered");
  assert.equal((await post(p, "me")).l.stock[0].amount, 700);
  await click(p, "Studio");
  await click(p, "Growth");
  await p.getByText(/Studio client · Birthday/).waitFor();
  await fill(p, "Festival or occasion", "Festival box");
  await fill(p, "Order cutoff", day);
  await fill(p, "Handover date", day);
  await fill(p, "Offer details", "Four cakes");
  await click(p, "Save campaign");
  await p.getByText(/Festival box · Four cakes/).waitFor();
  await checkWidths(p, "growth");
  await fill(p, "Delivered orders per reward", "1");
  await Promise.all([
    p.waitForResponse((r) => r.url().includes("op=save")),
    click(p, "Save reward rule"),
  ]);
  await click(p, "Customers");
  p.removeAllListeners("dialog");
  p.once("dialog", (d) => d.accept());
  await click(p, "Record reward");
  await p
    .getByText(/0 reward\(s\) available/)
    .first()
    .waitFor();
  assert.equal((await record()).reward, true);
  console.log(
    "Studio quotes, approvals, kitchen, stock, occasion, festival and loyalty passed",
  );
  await click(admin, "Manage indigo");
  await admin.getByText("UPI history", { exact: true }).click();
  await admin.getByText(/UPI 123450123450/).waitFor();
  await wait(admin, "Payment verified");
  await click(admin, "← Accounts");
  console.log(
    "Private UPI setup, owner QR, bank review and credit passed locally.",
  );
  await post(admin, "create", {
    slug: "second",
    name: "Second",
    password: pass,
    theme: "Rose",
  });
  const other = await newPage();
  await post(other, "login", { slug: "second", password: pass });
  await post(other, "save", mine, 409);
  const otherState = await post(other, "me");
  const order = mine.l.orders[0];
  const many = Array.from({ length: 23 }, (_, i) => ({
    ...order,
    name: "Page " + (i + 1),
    status: "Enquiry",
  }));
  await post(other, "save", {
    ...otherState,
    l: { ...otherState.l, orders: many },
  });
  await other.goto(origin + "/owner");
  await click(other, "Orders");
  await wait(other, "1–20 of 23");
  await click(other, "Next");
  await wait(other, "21–23 of 23");
  await fill(other, "Search by name or phone", "Page 22");
  await wait(other, "Page 22");
  assert.equal(await other.getByText("Page 21", { exact: true }).count(), 0);
  const filled = await post(other, "me");
  await post(other, "save", { ...filled, l: otherState.l });
  console.log("Order pagination, search and summary download passed");
  assert.equal((await post(other, "me")).l.orders.length, 0);
  assert.equal(
    (await other.request.get(origin + handler + "shop&id=second")).status(),
    404,
  );
  const client = await post(admin, "client", { slug: "indigo" });
  assert(!("l" in client));
  await post(admin, "manage", { ...client, expiry: "2020-01-01" });
  assert.equal(
    (await shop.request.get(origin + handler + "shop&id=indigo")).status(),
    404,
  );
  const recovered = await post(shop, "recover", {
    slug: "indigo",
    code: recovery,
    password: random(),
  });
  assert.notEqual(recovered.recovery, recovery);
  await post(p, "me", {}, 401);
  await post(
    shop,
    "recover",
    { slug: "indigo", code: recovery, password: random() },
    401,
  );
  await post(admin, "manage", {
    ...(await post(admin, "client", { slug: "indigo" })),
    active: false,
  });
  await post(shop, "me", {}, 401);
  await click(admin, "Change initial password");
  const changed = random();
  await fill(admin, "Current password", pass);
  await fill(admin, "New password", changed);
  await click(admin, "Change and sign out");
  await fill(admin, "Account ID", "admin");
  await fill(admin, "Password", changed);
  await click(admin, "Sign in");
  await wait(admin, "Client accounts");
  assert.equal((await post(admin, "me")).initialPassword, false);
  assert.equal(await admin.getByText("Change initial password").count(), 0);
  assert.equal(
    (
      await fetch(origin + handler + "login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "https://example.org",
        },
        body: "{}",
      })
    ).status,
    403,
  );
  console.log(
    "Approval, publishing, UPI QR, session revocation, expiry, recovery and tenant tests passed",
  );
  const env = {
    BAKE_BILLING: "test",
    BAKE_KEY_ID: "rzp_test_fixture",
    BAKE_KEY_SECRET: random(),
    BAKE_PLAN_BASIC: "plan_fixture",
    BAKE_WEBHOOK_SECRET: random(),
  };
  const a = {
    slug: "second",
    approved: true,
    plan: "Basic",
    revision: 1,
    payments: [],
    expiry: "",
  };
  const sub = {
    id: "sub_qatest",
    plan_id: "plan_fixture",
    status: "created",
    short_url: "https://rzp.io/i/test",
    notes: { bakery: "second" },
  };
  const fetcher = async (url) =>
    Response.json(
      url.includes("/plans/")
        ? {
            id: "plan_fixture",
            period: "monthly",
            interval: 1,
            item: { amount: 19900, currency: "INR" },
          }
        : url.endsWith("cancel")
          ? { ...sub, status: "cancelled" }
          : sub,
    );
  const save = async () => {};
  await billing({ op: "subscribe", env, a, fetcher, save });
  const time = Math.floor(Date.now() / 1000);
  const event = {
    event: "subscription.charged",
    created_at: time,
    payload: {
      subscription: {
        entity: { ...sub, status: "active", current_end: time + 2592000 },
      },
      payment: {
        entity: {
          id: "pay_qa",
          currency: "INR",
          amount: 19900,
          status: "captured",
          created_at: time,
        },
      },
    },
  };
  const text = JSON.stringify(event);
  const sig = createHmac("sha256", env.BAKE_WEBHOOK_SECRET)
    .update(text)
    .digest("hex");
  const req = new Request(origin, { headers: { "x-razorpay-signature": sig } });
  const send = (text) =>
    processWebhook({ req, text, env, read: async () => ({ data: a }), save });
  await assert.rejects(() => send(text + " "), /Invalid signature/);
  await send(text);
  await send(text);
  assert.equal(a.payments.length, 1);
  assert.equal(a.payments[0].amount, 199);
  assert(a.expiry > today());
  await billing({ op: "cancel-subscription", a, fetcher, env, save });
  assert.equal(a.subscription.status, "cancelled");
  assert.deepEqual(errors, []);
  console.log(
    "Simulated subscription approval, signed charges, duplicates and cancellation passed",
  );
}
} catch (e) {
  console.error(errors);
  throw e;
} finally {
  await browser.close();
  server.close();
  await emulator.stop();
}
