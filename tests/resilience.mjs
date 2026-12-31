import {
  Miniflare,
  convertV4MiniflareOptions,
  Response as LocalResponse,
} from "miniflare";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import assert from "node:assert/strict";
import { hash, newAccount } from "../cloud/accounts.mjs";
import { runNetlify } from "../cloud/runtime.mjs";
import { primary, edge, receiveBackup } from "../cloud/storage.mjs";
const env = { BAKE_REPLICA_KEY: randomBytes(32).toString("hex") };
const data = new Map(),
  base = JSON.parse(fs.readFileSync("dist/cloud-seed.json"));
const blobs = {
  get: async (k) => structuredClone(data.get(k)?.data ?? null),
  getWithMetadata: async (k) => structuredClone(data.get(k) ?? null),
  list: async () => ({ blobs: [...data.keys()].map((key) => ({ key })) }),
  setJSON: async (key, value, opts) => {
    const prev = data.get(key);
    if (opts.onlyIfNew ? prev : prev?.etag !== opts.onlyIfMatch)
      return { modified: false };
    data.set(key, { etag: crypto.randomUUID(), data: structuredClone(value) });
    return { modified: true };
  },
};
const password = randomBytes(28).toString("hex");
await blobs.setJSON(
  "platform-admin",
  {
    slug: "admin",
    active: true,
    sessions: [],
    secret: await hash(password),
    revision: 0,
  },
  { onlyIfNew: true },
);
const sample = await newAccount(
  { name: "First", slug: "first", theme: "Rose", city: "Pune", password },
  base,
  true,
);
await blobs.setJSON("shops/first", sample, { onlyIfNew: true });
let outage = false,
  edgeDown = false;
const app = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    scriptPath: "test-output/worker/entry.js",
    compatibilityDate: "2026-12-30",
    bindings: { ...env, LOCAL_TEST_MODE: "payments" },
    durableObjects: { BAKERY: { className: "Bakery", useSQLite: true } },
    outboundService: async (request) => {
      if (outage) throw Error("Netlify offline");
      assert.equal(
        request.url,
        primary + "/.netlify/functions/workspace?op=replica",
      );
      const r = await net(request);
      return new LocalResponse(await r.text(), {
        status: r.status,
        headers: r.headers,
      });
    },
  }),
);
function net(request) {
  return runNetlify(request, {
    blobs,
    base,
    env,
    ip: "local",
    testCollection: true,
    send: (url, options) => {
      if (edgeDown) throw Error("Cloudflare offline");
      return app.dispatchFetch(url, { ...options, signal: undefined });
    },
  });
}
function user(origin) {
  let cookie = "";
  return async (op, data = {}, expected = 200) => {
    const path =
      origin === primary ? "/.netlify/functions/workspace" : "/api/workspace";
    const init = {
      method: "POST",
      headers: { origin, cookie, "Content-Type": "application/json" },
      body: JSON.stringify(data),
    };
    const url = origin + path + "?op=" + op;
    const r =
      origin === primary
        ? await net(new Request(url, init))
        : await app.dispatchFetch(url, init);
    if (r.headers.get("set-cookie"))
      cookie = r.headers.get("set-cookie").split(";")[0];
    const reply = await r.text();
    if (r.status !== expected)
      throw Error(
        op +
          " expected " +
          expected +
          " saw " +
          r.status +
          " " +
          (r.ok ? "" : reply.slice(0, 130)),
      );
    return JSON.parse(reply);
  };
}
try {
  const admin = user(primary),
    first = user(edge),
    second = user(edge);
  assert.equal(
    (
      await app.dispatchFetch(edge + "/api/storage", {
        method: "POST",
        body: "{}",
      })
    ).status,
    404,
  );
  await admin("login", { slug: "admin", password });
  assert.equal((await admin("clients")).length, 1);
  await first("login", { slug: "first", password });
  assert.equal((await first("me")).merchant, null);
  await first(
    "invoice",
    { slug: "first", revision: 0, accept: true, version: 0 },
    409,
  );
  const merchant = {
    version: 0,
    password,
    vpa: "sample@bank",
    confirmVpa: "sample@bank",
    payee: "Test merchant",
    verified: true,
    enabled: true,
    policy: "Test verification only. Contact support for refunds.",
  };
  await first("merchant-save", merchant, 403);
  await admin("merchant-save", { ...merchant, verified: false }, 400);
  await admin("merchant-save", merchant);
  await first("invoice", {
    slug: "first",
    revision: 0,
    version: 1,
    accept: true,
  });
  let state = await first("me");
  const reference = "128000012343";
  assert.equal(state.invoice.amount, 199);
  const submit = {
    slug: "first",
    revision: state.revision,
    invoice: state.invoice.id,
    paid: true,
    reference,
  };
  await first("payment-reference", submit);
  assert.equal((await first("me")).payments.length, 0);
  const review = {
    ...submit,
    revision: 2,
    decision: "approve",
    bankVerified: true,
    amount: 199,
  };
  await admin("review-payment", { ...review, bankVerified: false }, 409);
  await admin("review-payment", review);
  await admin("review-payment", review, 409);
  assert.equal((await first("me")).payments.length, 1);
  await admin("create", {
    slug: "nextshop",
    name: "Second",
    city: "Pune",
    password,
    theme: "Rose",
  });
  await second("login", { slug: "nextshop", password });
  await second("invoice", {
    slug: "nextshop",
    revision: 0,
    version: 1,
    accept: true,
  });
  const other = (await second("me")).invoice.id;
  await second("payment-reference", {
    ...submit,
    slug: "nextshop",
    invoice: other,
  });
  await admin(
    "review-payment",
    { ...review, slug: "nextshop", invoice: other },
    409,
  );
  await admin("review-payment", {
    ...review,
    slug: "nextshop",
    invoice: other,
    decision: "reject",
    reason: "Already used",
  });
  assert.equal((await second("me")).payments.length, 0);
  console.log(
    "Merchant gating, cross-host approvals, duplicate UTR and rejection passed",
  );
  await new Promise((r) => setTimeout(r, 3500));
  const copy = await blobs.get("standby/shops/first");
  assert(
    copy?.data?.payments?.length === 1,
    "Snapshot acknowledgement missing",
  );
  await receiveBackup(blobs, { key: "shops/first", data: sample, version: 1 });
  assert.equal((await blobs.get("standby/shops/first")).version, copy.version);
  const backupKey = "standby/shops/menu";
  const publicCopy = {
    ...sample,
    slug: "menu",
    published: true,
    approved: true,
  };
  await receiveBackup(blobs, {
    key: "shops/menu",
    version: 1,
    data: publicCopy,
  });
  const readMenu = () =>
    net(new Request(primary + "/.netlify/functions/workspace?op=shop&id=menu"));
  edgeDown = true;
  const snapshot = await readMenu();
  assert.equal(snapshot.headers.get("x-bakeflow-backend"), "netlify-snapshot");
  const publicFields = await snapshot.json();
  assert(
    publicFields.readOnly &&
      !publicFields.secret &&
      !publicFields.sessions &&
      !publicFields.l,
  );
  data.get(backupKey).data.at -= 601000;
  assert.equal((await readMenu()).status, 503);
  edgeDown = false;
  const changeMenu = async (published, condition) => {
    const res = await app.dispatchFetch(edge + "/api/storage", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.BAKE_REPLICA_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        action: "save",
        key: "shops/menu",
        data: { ...publicCopy, published },
        condition,
      }),
    });
    assert.equal((await res.json()).modified, true);
  };
  await changeMenu(true, { onlyIfNew: true });
  assert.equal((await readMenu()).status, 200);
  const checkKey = "verified/shops/menu";
  assert.equal(data.get(checkKey).data.version, 1);
  const initial = data.get(checkKey).etag;
  assert.equal((await readMenu()).status, 200);
  assert.equal(data.get(checkKey).etag, initial, "Avoid per-visit writes");
  edgeDown = true;
  assert.equal(
    (await readMenu()).headers.get("x-bakeflow-backend"),
    "netlify-snapshot",
  );
  data.get(checkKey).data.at -= 601000;
  assert.equal((await readMenu()).status, 503);
  edgeDown = false;
  assert.equal((await readMenu()).status, 200);
  await changeMenu(false, { onlyIfMatch: "1" });
  assert.equal((await readMenu()).status, 404);
  assert.equal(data.get(checkKey).data.version, 2);
  edgeDown = true;
  data.get(backupKey).data.at = Date.now();
  assert.equal(
    (await readMenu()).status,
    503,
    "Do not serve a superseded public copy",
  );
  edgeDown = false;
  console.log(
    "Public fallback, version revalidation, privacy and stale snapshot refusal passed",
  );
  outage = true;
  await first("logout");
  await first("login", { slug: "first", password });
  state = await first("me");
  const updates = { ...state, b: { ...state.b, title: "Saved during outage" } };
  await first("save", updates);
  await first("save", updates, 409);
  const signup = user(edge);
  await signup("register", {
    slug: "outage",
    name: "Outage test",
    city: "Pune",
    theme: "Rose",
    consent: true,
    password,
  });
  assert.equal((await signup("me")).slug, "outage");
  await signup("logout");
  outage = false;
  const netOwner = user(primary);
  await netOwner("login", { slug: "first", password });
  assert.equal((await netOwner("me")).b.title, "Saved during outage");
  edgeDown = true;
  await netOwner("save", updates, 503);
  edgeDown = false;
  assert.equal((await netOwner("me")).b.title, "Saved during outage");
  await first("logout");
  await netOwner("logout");
  console.log(
    "Cloudflare registration, authentication and updates with Netlify offline, stale-write refusal, restore and safe failure on coordinator loss passed",
  );
} finally {
  await app.dispose();
}
