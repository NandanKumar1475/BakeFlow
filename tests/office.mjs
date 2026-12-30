import { chromium } from "playwright";
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import assert from "node:assert/strict";
const dir = fs.mkdtempSync("test-output/db-"),
  proc = spawn(process.execPath, ["server.mjs"], {
    env: { ...process.env, PORT: "4337", BAKE_DATA: dir, PUBLIC_ORIGIN: "" },
  });
proc.stderr.pipe(process.stderr);
await new Promise((r) => proc.stdout.once("data", r));
const browser = await chromium.launch({ channel: "msedge" }),
  p = await browser.newPage(),
  base = "http://127.0.0.1:4337",
  errors = [];
p.setDefaultTimeout(4000);
p.on("pageerror", (e) => errors.push(String(e)));
const click = (name) => p.getByRole("button", { name, exact: true }).click(),
  field = (name) => p.getByLabel(name, { exact: true }),
  login = async (slug) => {
    await field("Account ID").fill(slug);
    await field("Password").fill(
      fs
        .readFileSync(dir + "/access.txt", "utf8")
        .split(slug + " ")[1]
        .split("\n")[0],
    );
    await click("Sign in");
  };
try {
  await p.goto(base + "/owner");
  await login("bloom");
  await p.getByText("Recipe calculator", { exact: true }).waitFor();
  for (let width of [320, 360, 390, 430, 768, 1024, 1440, 1920]) {
    await p.setViewportSize({ width, height: 935 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Overview overflow " + width,
    );
    if (width === 1440 || width === 390)
      await p.screenshot({
        path: "docs/overview" + width + ".png",
        fullPage: true,
      });
  }
  await field("Ingredient").fill("Butter");
  await field("Pack price (₹)").fill("250");
  await field("Pack size").fill("500");
  await field("Amount used").fill("75");
  await field("Selling price (₹)").fill("100");
  await p.getByText(/Recipe cost ₹37.5 · Profit ₹62.5/).waitFor();
  await click("Orders");
  await click("+ Add order");
  await field("Customer name").fill("QA");
  await field("Main product").selectOption("Belgian Chocolate");
  await field("Amount").fill("800");
  await field("Advance / paid").fill("300");
  await field("Status").selectOption("Delivered");
  await click("Save record");
  await p.getByText("QA", { exact: true }).waitFor();
  await p.reload();
  await p.getByText("₹500", { exact: true }).waitFor();
  await click("Dark");
  await click("Expenses");
  await click("+ Add expense");
  await field("Expense").fill("Flour");
  await field("Amount").fill("200");
  await click("Save record");
  await p.getByText("Flour", { exact: true }).waitFor();
  await click("Overview");
  await p.getByText("₹600", { exact: true }).waitFor();
  await click("Calendar");
  await p.locator(".weeks button.today").click();
  await p.getByText("QA", { exact: true }).waitFor();
  await click("Print / reply");
  await field("Reply template").selectOption("Payment reminder");
  await p.getByText(/remaining balance/).waitFor();
  await p.keyboard.press("Escape");
  await click("Customers");
  await click("Order history");
  await click("Repeat");
  assert.equal(await field("Advance / paid").inputValue(), "0");
  await p.keyboard.press("Escape");
  await click("Light");
  await click("Orders");
  let csv = p.waitForEvent("download");
  await click("Export CSV");
  assert.match(fs.readFileSync(await (await csv).path(), "utf8"), /Delivered/);
  await click("Store");
  await click("+ Add product");
  await field("Name").last().fill("Trial cake");
  await field("Product image").last().setInputFiles("media/2.webp");
  await p.waitForFunction(
    () =>
      document.querySelectorAll('img[alt="Product"]')[8].src !==
      document.querySelectorAll('img[alt="Product"]')[0].src,
  );
  await click("Save");
  await p.locator("output").getByText("Saved").waitFor();
  assert.equal(
    (await (await p.request.get(base + "/shop/bloom")).json()).products.length,
    9,
  );
  p.once("dialog", (d) => d.accept());
  await p.getByRole("button", { name: "Delete", exact: true }).last().click();
  await p
    .getByRole("button", { name: "Delete", exact: true })
    .nth(8)
    .waitFor({ state: "detached" });
  await field("Bakery").fill("Test Studio");
  await click("Save");
  await p.locator("output").getByText("Saved").waitFor();
  assert.equal(
    (await (await p.request.get(base + "/shop/bloom")).json()).name,
    "Test Studio",
  );
  let post = (action, data = {}) =>
    p.request.post(base + "/" + action, { data, headers: { Origin: base } });
  assert.equal((await post("clients")).status(), 403);
  const own = await (await post("me")).json();
  assert.equal((await post("save", { ...own, slug: "other" })).status(), 409);
  assert.equal((await post("save", { ...own, revision: -1 })).status(), 409);
  assert.equal(
    (await post("save", { ...own, b: { ...own.b, weights: "-5" } })).status(),
    400,
  );
  assert.equal(
    (
      await post("save", {
        ...own,
        b: { ...own.b, cover: "data:image/webp;base64,UklGRinvalid" },
      })
    ).status(),
    400,
  );
  const withOrders = {
    ...own,
    b: { ...own.b, highlight: true },
    l: { ...own.l, orders: Array.from({ length: 3 }, () => own.l.orders[0]) },
  };
  const write = await post("save", withOrders);
  assert.equal(write.status(), 200);
  let pub = await (await p.request.get(base + "/shop/bloom")).json();
  assert.equal(pub.bestSeller, "Belgian Chocolate");
  assert.equal(pub.ledger, undefined);
  assert.equal(
    (
      await post("save", { ...own, revision: (await write.json()).revision })
    ).status(),
    200,
  );
  await click("Sign out");
  await field("Password").waitFor();
  assert.equal((await post("me")).status(), 401);
  console.log("Owner checks passed");
  await login("admin");
  await field("Business name").fill("QA Bakery");
  await field("Store ID").fill("qatest");
  let pw = crypto.randomUUID();
  await field("Owner password").fill(pw);
  await click("Create account");
  await click("Manage qatest");
  await field("Plan").selectOption("Professional");
  await field("New subscription payment (₹)").fill("399");
  await click("Save account");
  await click("Manage qatest");
  await p.getByText(/· ₹399/).waitFor();
  let second = await browser.newPage();
  await second.goto(base + "/owner");
  await second.getByLabel("Account ID").fill("qatest");
  await second.getByLabel("Password").fill(pw);
  await second.getByRole("button", { name: "Sign in" }).click();
  await second.getByText("QA Bakery", { exact: true }).waitFor();
  let me = await (
    await second.request.post(base + "/me", {
      data: { slug: "bloom" },
      headers: { Origin: base },
    })
  ).json();
  assert.equal(me.slug, "qatest");
  assert.equal(me.l.orders.length, 0);
  assert.equal(
    (
      await second.request.post(base + "/save", {
        data: { ...own, revision: me.revision },
        headers: { Origin: base },
      })
    ).status(),
    409,
  );
  await second.getByRole("button", { name: "Password", exact: true }).click();
  await second.getByLabel("Current password").fill(pw);
  let newPW = crypto.randomUUID();
  await second.getByLabel("New password").fill(newPW);
  await second.getByRole("button", { name: "Change and sign out" }).click();
  await second.getByLabel("Account ID").fill("qatest");
  await second.getByLabel("Password", { exact: true }).fill(newPW);
  await second.getByRole("button", { name: "Sign in" }).click();
  await second.getByText("QA Bakery", { exact: true }).waitFor();
  await field("Active access").uncheck();
  await click("Save account");
  await click("Manage qatest");
  assert.equal(
    (
      await second.request.post(base + "/me", {
        data: {},
        headers: { Origin: base },
      })
    ).status(),
    401,
  );
  assert.equal((await p.request.get(base + "/shop/qatest")).status(), 404);
  console.log("Admin and isolation checks passed");

  await p.goto(base + "/business");
  await field("Bakery name").fill("Test lead");
  await field("Email or WhatsApp number").fill("test@example.invalid");
  await click("Request demo");
  await p.getByText(/Request saved/).waitFor();
  for (let path of ["business", "admin", "owner", "edit", "s/bloom"]) {
    await p.goto(base + "/" + path);
    await p.locator("main").waitFor();
    for (let width of [320, 360, 390, 430, 768, 1024, 1440, 1920]) {
      await p.setViewportSize({ width, height: 940 });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        path + " overflow " + width,
      );
      if (width === 1440 && path !== "edit")
        await p.screenshot({
          path: "test-output/" + path.replace("/", "-") + ".png",
        });
    }
  }
  await p.goto(base + "/admin");
  await p.getByText(/Test lead/).waitFor();
  await click("Remove");
  assert.equal(
    (await post("login", { slug: "bloom", password: "invalid" })).status(),
    401,
  );

  const env = { ...process.env, BAKE_DATA: dir };
  execFileSync(process.execPath, ["db/snapshot.mjs", "backup"], { env });
  const snap = dir + "/snapshots/" + fs.readdirSync(dir + "/snapshots")[0];
  execFileSync(
    process.execPath,
    ["db/snapshot.mjs", "restore", snap, dir + "/restored"],
    { env },
  );
  const { DatabaseSync } = await import("node:sqlite");
  const copy = new DatabaseSync(dir + "/restored/bake.db", { readOnly: true });
  assert.equal(
    copy.prepare("SELECT count(*) AS count FROM sessions").get().count,
    0,
  );
  assert.equal(
    JSON.parse(
      copy.prepare("SELECT ledger FROM accounts WHERE slug='bloom'").get()
        .ledger,
    ).orders[0].amount,
    800,
  );
  copy.close();
  console.log("Backup and recovery checks passed");
  assert.deepEqual(errors, []);
} finally {
  console.log(errors);
  await browser.close();
  proc.kill();
}
