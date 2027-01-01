import test from "node:test";
import assert from "node:assert/strict";
import app from "../icingdesk/api.mjs";
const host = "https://icingdesk.bakeflowindia.workers.dev";
test("Only same-origin public API calls reach the bakery service", async () => {
  let count = 0;
  const env = {
    ORIGIN: {
      async fetch(req) {
        count++;
        assert.equal(
          req.url,
          "https://bakeflow.bakeflowindia.workers.dev/api/workspace?op=session",
        );
        assert.equal(req.headers.get("origin"), new URL(req.url).origin);
        assert.equal(await req.text(), "{}");
        return new Response("ok");
      },
    },
  };
  const post = (path, origin) =>
    app.fetch(
      new Request(host + path, {
        method: "POST",
        headers: origin ? { origin } : {},
        body: "{}",
      }),
      env,
    );
  assert.equal((await post("/api/storage", host)).status, 404);
  assert.equal(
    (await post("/api/workspace", "https://other.example")).status,
    403,
  );
  assert.equal((await post("/api/enquiry")).status, 403);
  assert.equal((await post("/api/workspace?op=session", host)).status, 200);
  assert.equal(count, 1);
});
