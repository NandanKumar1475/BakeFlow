import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge" });
const hosts = [
  "https://bakeflowindia.netlify.app",
  "https://icingdesk.bakeflowindia.workers.dev",
];
// Only intercept requests in this fresh local browser. Do not interrupt either live service.
try {
  for (const host of hosts) {
    const other = hosts.find((x) => x !== host);
    for (const path of ["/owner", "/admin"]) {
      const p = await browser.newPage();
      let requests = 0;
      await p.route("**/*", async (route) => {
        const url = new URL(route.request().url());
        if (url.searchParams.get("op") === "session") {
          requests++;
          return route.fulfill({
            status: 503,
            contentType: "application/json",
            body: "{}",
          });
        }
        return route.continue();
      });
      await p.goto(host + path + "?discard=1");
      const link = p.getByRole("link", {
        name: /Open the (Netlify|Cloudflare) workspace/,
      });
      await link.waitFor({ timeout: 14000 });
      assert.equal(await link.getAttribute("href"), other + path);
      assert.equal(await link.getAttribute("rel"), "noreferrer");
      assert.equal(p.url(), host + path + "?discard=1");
      assert.equal(requests, 1);
      await p.close();
    }
    console.log(host, "private workspace sign-in links passed");
  }
  for (const failBoth of [false, true])
    for (const host of hosts) {
      const other = hosts.find((x) => x !== host);
      const p = await browser.newPage({
        viewport: { width: 385, height: 750 },
      });
      const reads = [];
      await p.route("**/*", async (route) => {
        const url = new URL(route.request().url());
        if (url.searchParams.get("op") === "shop") {
          reads.push([url.origin, route.request().method()]);
          if (host === url.origin || failBoth)
            return route.fulfill({
              status: 503,
              contentType: "application/json",
              body: "{}",
            });
        }
        return route.continue();
      });
      await p.goto(host + "/s/bakeflow-demo?private=drop-this#omit");
      await p
        .getByText(
          failBoth ? "Menu temporarily unavailable" : "Store unavailable",
          { exact: true },
        )
        .waitFor({ timeout: 14000 });
      assert.equal(p.url(), other + "/s/bakeflow-demo?fallback=1");
      assert.deepEqual(reads, [
        [host, "GET"],
        [other, "GET"],
      ]);
      console.log(
        host,
        failBoth
          ? "both service requests failed"
          : "primary failed, alternate status private",
        "passed",
      );
      await p.close();
    }
} finally {
  await browser.close();
}
