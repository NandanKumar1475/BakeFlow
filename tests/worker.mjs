import { test } from "node:test";
import assert from "node:assert/strict";
import { handle } from "../worker/index.mjs";

const origin = "https://bakeflow.bakeflowindia.workers.dev";
const base = "https://bakeflowindia.netlify.app";
const session = "__Host-bf=practice." + "a".repeat(43);
const post = (path, extra = {}, body = "{}") =>
  new Request(origin + "/api/" + path, {
    method: "POST",
    body,
    headers: {
      origin,
      "content-type": "application/json",
      cookie: session + "; private=ignore",
      ...extra,
    },
  });
test("Bridge only forwards the bakery session to the fixed origin", async () => {
  let forwarded;
  const cookie =
    session + "; Path=/; Max-Age=28800; SameSite=Strict; Secure; HttpOnly";
  const res = await handle(
    post("workspace?op=me&ignore=1"),
    async (url, init) => {
      forwarded = { url, init };
      return Response.json(
        { ok: true },
        {
          headers: { "set-cookie": cookie, "access-control-allow-origin": "*" },
        },
      );
    },
  );
  assert.equal(forwarded.url, base + "/.netlify/functions/workspace?op=me");
  assert.equal(forwarded.init.headers.get("Cookie"), session);
  assert.equal(forwarded.init.headers.get("Origin"), base);
  assert.equal(forwarded.init.redirect, "manual");
  assert.equal(await new Response(forwarded.init.body).text(), "{}");
  assert.equal(res.headers.get("set-cookie"), cookie);
  assert.equal(res.headers.get("access-control-allow-origin"), null);
  assert.match(res.headers.get("cache-control"), /no-store/);
});
test("Cross-origin writes, webhooks and unknown operations stay closed", async () => {
  for (const [req, code] of [
    [post("workspace?op=session", { origin: "https://example.org" }), 403],
    [post("workspace?op=webhook"), 404],
    [post("workspace?op=other"), 404],
    [post("workspace?op=login", { "content-type": "text/plain" }), 415],
    [post("workspace?op=save", { "content-length": "4200001" }), 413],
    [new Request(origin + "/other"), 404],
  ])
    assert.equal((await handle(req, () => assert.fail())).status, code);
});
test("Public menu reads and Netlify Forms never receive cookies", async () => {
  const type = { "content-type": "application/x-www-form-urlencoded" };
  const content =
    "form-name=website-enquiry&email=test%40example.org&bakery=Sample&ignore=value";
  let sent;
  const send = async (url, init) => {
    sent = { url, init };
    return Response.json({});
  };
  const res = await handle(post("enquiry", type, content), send);
  assert.equal(res.status, 200);
  assert.equal(sent.url, base + "/");
  assert(!sent.init.headers.has("cookie"));
  assert(!sent.init.body.includes("ignore"));
  assert.equal(
    (await handle(post("enquiry", type, content + "&bot-field=1"), send))
      .status,
    400,
  );
  assert.equal(
    (await handle(post("enquiry", type, content + "a".repeat(20000)), send))
      .status,
    413,
  );
  await handle(
    new Request(origin + "/api/workspace?op=shop&id=example", {
      headers: { cookie: session },
    }),
    send,
  );
  assert.equal(
    sent.url,
    base + "/.netlify/functions/workspace?op=shop&id=example",
  );
  assert(!sent.init.headers.has("cookie"));
});
test("Do not report a redirect or non-JSON error page as a workspace response", async () => {
  const r = await handle(post("workspace?op=login"), () =>
    Response.redirect(base),
  );
  assert.equal(r.status, 502);
  assert.equal(r.headers.get("location"), null);
});
