import assert from "node:assert/strict";
import fs from "node:fs";
import { getStore } from "@netlify/blobs";
import { BlobsServer } from "@netlify/blobs/server";
import { workspace } from "../cloud/workspace.mjs";
import { random } from "../cloud/accounts.mjs";
import { readEnquiry } from "../src/fulfilment.mjs";
const token = random(),
  origin = "https://pilot.invalid";
const server = new BlobsServer({
  token,
  directory: fs.mkdtempSync("test-output/pilot-"),
  logger: () => {},
});
const { port } = await server.start();
try {
  const store = getStore({
    apiURL: "http://127.0.0.1:" + port,
    siteID: "sandbox",
    name: "bakeflow-workspaces",
    token,
    consistency: "strong",
  });
  const base = JSON.parse(fs.readFileSync("dist/cloud-seed.json"));
  const sessions = [];
  for (let i = 0; i < 10; i++) {
    const slug = "pilot-" + i;
    let cookie = "";
    async function call(op, data = {}) {
      const req = new Request(origin + "/api/workspace?op=" + op, {
        method: "POST",
        headers: { cookie, origin, "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const r = await workspace(req, {
        store,
        base,
        origin,
        ip: "192.0.2." + (i + 1),
        testCollection: false,
      });
      assert.equal(r.status, 200, op + " for " + slug);
      if (r.headers.has("set-cookie"))
        cookie = r.headers.get("set-cookie").split(";")[0];
      return r.json();
    }
    await call("register", {
      slug,
      password: random(),
      name: "Practice " + i,
      city: "Pune",
      theme: "Rose",
      consent: true,
    });
    const a = await call("me");
    assert.equal(a.plan, "Free");
    assert(!a.live && !a.merchant);
    const order = readEnquiry(
      "1 × Cake — ₹850\nवितरण • 2030-05-14 14:00 IST\nनाव: नमुना " +
        i +
        "\nअंदाज: ₹850",
      [],
      [],
    );
    assert.equal(order.amount, 850);
    assert.equal(order.paid, 0);
    await call("save", { ...a, l: { ...a.l, orders: [order] } });
    sessions.push(call);
  }
  for (const [i, call] of sessions.entries()) {
    const a = await call("me");
    assert.equal(a.slug, "pilot-" + i);
    assert.deepEqual(
      a.l.orders.map((o) => o.name),
      ["नमुना " + i],
    );
    assert(!a.live);
  }
  console.log(
    "10 private free workspaces retained separate Marathi order records with zero paid.",
  );
} finally {
  await server.stop();
}
