import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { updateAccount, publicData, summary } from "../cloud/accounts.mjs";
import { ledger, publishable } from "../src/rules.mjs";
import { workspace } from "../cloud/workspace.mjs";
const edge = "https://icingdesk.bakeflowindia.workers.dev";
import { primary } from "../cloud/storage.mjs";

const menu = JSON.parse(fs.readFileSync("dist/cloud-seed.json"));
const profile = {
  ...menu,
  phone: "9000000001",
  products: Array.from({ length: 8 }, (_, i) => ({
    name: "Test " + i,
    category: "Cakes",
    unit: "piece",
    price: 100,
    cake: false,
    pic: menu.cover,
    extra: "",
    available: true,
  })),
};
const book = {
  orders: [],
  expenses: [],
  stock: [],
  recipes: [
    {
      name: "Private recipe",
      work: "10",
      sale: "90",
      items: [{ name: "Milk", price: "80", pack: "1000", used: "125.5" }],
    },
  ],
};
const account = () =>
  structuredClone({
    approved: true,
    published: true,
    active: true,
    revision: 0,
    slug: "example",
    b: profile,
    l: book,
    plan: "Free",
    payments: [],
    sessions: [],
  });

test("Public menus remain independent of the private ledger and requests", () => {
  const a = account();
  a.request = { kind: "delete" };
  assert(!JSON.stringify(publicData(a)).includes("Private recipe"));
  assert(!("request" in publicData(a)));
  assert(!("l" in summary(a)));
  assert(ledger(book));
  assert(ledger({ orders: [], expenses: [], stock: [] }));
  assert(!ledger({ ...book, recipes: [...book.recipes, ...book.recipes] }));
  const bad = structuredClone(book);
  bad.recipes[0].items[0].pack = "0";
  assert(!ledger(bad));
});

test("Free quota applies to publishing and subsequent saves, private drafts remain intact", () => {
  const a = account(),
    x = account();
  assert(publishable("Free", a.b));
  x.b.products.push({ ...x.b.products[0], name: "Extra" });
  assert(!publishable("Free", x.b));
  assert.throws(() => updateAccount(a, x), /eight items/);
  const b = account();
  b.published = false;
  updateAccount(b, x);
  assert.equal(b.b.products.length, 9);
  assert(publishable("Basic", b.b));
});

test("A changed owner contact must be reviewed before the storefront can reopen", () => {
  const a = account(),
    x = account();
  x.b.phone = "9000000002";
  updateAccount(a, x);
  assert.equal(a.approved, false);
  assert.equal(a.published, false);
});

test("Production defaults keep all live billing operations paused", async () => {
  for (const op of [
    "merchant-save",
    "invoice",
    "subscribe",
    "webhook",
    "payment-reference",
    "review-payment",
  ]) {
    const req = new Request(
      primary + "/.netlify/functions/workspace?op=" + op,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: primary },
        body: "{}",
      },
    );
    const r = await workspace(req, { origin: primary });
    assert.equal(r.status, 403);
    assert.match((await r.json()).error, /paused/);
  }
});

test("Both public builds use the approved name and a single search destination", () => {
  for (const dir of ["worker-public", "cloud-public"]) {
    const html = fs.readFileSync(dir + "/index.html", "utf8");
    assert.match(html, /<title>IcingDesk/);
    assert.equal(html.match(/rel="canonical"/g).length, 1);
    assert(html.includes('rel="canonical" href="' + edge + '/"'));
    assert(html.includes(edge + "/share.jpg"));
    assert(fs.existsSync(dir + "/icon.svg"));
    assert(fs.existsSync(dir + "/robots.txt"));
  }
  const map = fs.readFileSync("cloud-public/sitemap.xml", "utf8");
  assert(!/admin|owner|recover|\/s\//.test(map));
});
