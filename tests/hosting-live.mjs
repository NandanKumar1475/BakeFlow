// Real production smoke test. Never submit a lead, register, purchase or modify bakery data.
// Optional sign-in uses only the local, private practice account on the two fixed HTTPS hosts.
import fs from "node:fs";
import assert from "node:assert/strict";
import { chromium, firefox, webkit } from "playwright";
const hosts = {
  cloudflare: "https://icingdesk.bakeflowindia.workers.dev",
  netlify: "https://bakeflowindia.netlify.app",
};
const sizes = [
  [1440, 900],
  [768, 1024],
  [390, 844],
  [320, 720],
];
const paths = {
  "/": "main.marketing",
  "/demo/": ".product",
  "/register": ".cloudAuth",
  "/recover": ".cloudAuth",
  "/admin": "form.login",
  "/owner": "form.login",
  "/s/bakeflow-demo": "h2",
};
fs.mkdirSync("test-output", { recursive: true });
const results = [];
for (const engine of process.argv.slice(2).length
  ? process.argv.slice(2)
  : ["msedge"]) {
  const browser = await ({ firefox, webkit }[engine] || chromium).launch(
    ["firefox", "webkit"].includes(engine) ? {} : { channel: engine },
  );
  try {
    for (const [name, host] of Object.entries(hosts)) {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
      });
      const p = await context.newPage();
      const issues = new Set(),
        network = new Set(),
        apis = [],
        layouts = [];
      const row = { engine, version: browser.version(), name, layouts, apis };
      const pathOf = (r) => new URL(r.url()).pathname;
      const shop = (r) => new URL(r.url()).searchParams.get("op") === "shop";
      p.setDefaultTimeout(14500);
      p.on("pageerror", (e) => issues.add("page " + e.name));
      p.on("console", (e) => {
        if (e.type() === "error") {
          if (e.text().includes("404") && p.url().includes("/s/")) return;
          issues.add(
            e.text().includes("inline script")
              ? "Inline script blocked by CSP"
              : e.text().slice(0, 65),
          );
        }
      });
      p.on("requestfailed", (r) => {
        if (
          !/ABORT|cancelled|NS_BINDING_ABORTED/i.test(
            r.failure()?.errorText || "",
          )
        )
          network.add(pathOf(r) + " failed");
      });
      p.on("response", (r) => {
        if (r.status() >= 400 && !(shop(r) && r.status() === 404))
          network.add(pathOf(r) + " " + r.status());
        const op = new URL(r.url()).searchParams.get("op");
        if (op) apis.push(op + " " + r.status());
      });
      try {
        const go = async (path) => {
          const selector = paths[path];
          for (const reload of [false, true]) {
            const r = reload ? await p.reload() : await p.goto(host + path);
            // Firefox exposes cache revalidation for both repeat navigations and reloads.
            assert(
              [200, 304].includes(r.status()),
              path + " HTTP " + r.status(),
            );
            assert.equal(p.url(), host + path);
            await p.locator(selector).first().waitFor();
            await p.evaluate(() =>
              Promise.all(
                [...document.images].map((im) => {
                  im.loading = "eager";
                  return im.decode();
                }),
              ),
            );
            if (name === "netlify" && r.status() === 200)
              assert.match(r.headers()["x-robots-tag"], /noindex/);
            if (name === "cloudflare") {
              if (path === "/" || path === "/demo/")
                assert.doesNotMatch(
                  r.headers()["x-robots-tag"] || "",
                  /noindex/,
                );
              assert.equal(
                await p.locator('link[rel="canonical"]').getAttribute("href"),
                hosts.cloudflare + path,
              );
              if (r.status() === 200)
                assert.match(
                  r.headers()["content-security-policy"],
                  /script-src 'self'/,
                );
            }
          }
          if (path === "/s/bakeflow-demo")
            await p.getByText("Store unavailable").waitFor();
          for (const [width, height] of sizes) {
            await p.setViewportSize({ width, height });
            const state = await p.evaluate(async () => {
              await document.fonts.ready;
              await new Promise((resolve) =>
                requestAnimationFrame(() => requestAnimationFrame(resolve)),
              );
              await Promise.all(
                [...document.images].map((im) => {
                  im.loading = "eager";
                  return im.decode().catch(() => {});
                }),
              );
              return {
                overflow: document.documentElement.scrollWidth - innerWidth,
                badImages: [...document.images].filter((im) => !im.naturalWidth)
                  .length,
                fonts: [...document.fonts].filter((f) => f.status === "loaded")
                  .length,
              };
            });
            if (state.overflow > 1 || state.badImages > 0 || !state.fonts)
              issues.add(path + " " + width + " " + JSON.stringify(state));
            layouts.push([
              path,
              width,
              state.overflow,
              state.badImages,
              state.fonts,
            ]);
            if (
              engine === "msedge" &&
              ["/", "/demo/", "/register"].includes(path) &&
              width !== 320
            )
              await p.screenshot({
                path:
                  "test-output/" +
                  name +
                  "-" +
                  (path.split("/")[1] || "home") +
                  "-" +
                  width +
                  ".png",
              });
          }
          const theme = p.locator(".themeSwitch, .themeText").first();
          await theme.click();
          for (const [width, height] of sizes) {
            await p.setViewportSize({ width, height });
            assert(
              await p.evaluate(
                () =>
                  document.body.classList.contains("night") &&
                  getComputedStyle(document.body).backgroundColor ===
                    "rgb(33, 29, 33)" &&
                  document.documentElement.scrollWidth <= innerWidth + 1,
              ),
              path + " dark layout at " + width,
            );
          }
          await theme.click();
          assert(
            await p.evaluate(() => !document.body.classList.contains("night")),
          );
          await p.setViewportSize({ width: 390, height: 844 });
        };
        await go("/");
        await p.locator(".tryMatch summary").click();
        await p.getByLabel("Customer budget (₹)").fill("1200");
        await p.getByText(/1 of 3 options/).waitFor();
        await p.locator(".tryMatch summary").click();
        row.home = await p.evaluate(() => ({
          title: document.title,
          description: document.querySelector("meta[name=description]")
            ?.content,
          canonical: document.querySelector("link[rel=canonical]")?.href,
          robots: document.querySelector("meta[name=robots]")?.content,
          anchors: [...document.links].filter(
            (x) =>
              x.hash &&
              x.pathname === "/" &&
              !document.getElementById(x.hash.slice(1)),
          ).length,
          images: document.images.length,
          transfer: performance
            .getEntriesByType("resource")
            .map((r) => [new URL(r.name).pathname, r.encodedBodySize]),
        }));
        assert.equal(row.home.anchors, 0);
        await p.locator(".guideToggle").click();
        await p.getByText(/The free workspace fits/).waitFor();
        await p.getByLabel("Items on your menu").fill("12");
        await p.locator("#package-4 .planPrice").click();
        await p.locator("#features-4").waitFor();
        assert.match(
          await p.locator("#package-4 .orderCount").innerText(),
          /5 extra orders/,
        );
        await p.locator(".guideToggle").click();
        await p.getByRole("button", { name: "Monthly support" }).click();
        await p.getByRole("button", { name: "One-time menu" }).click();
        await p.getByRole("link", { name: "Enquire about Standard" }).click();
        const f = p.locator('form[name="website-enquiry"]');
        assert.equal(await f.getByLabel("Package").inputValue(), "Standard");
        await f.getByLabel("Bakery name").fill("Sample");
        await f.getByLabel("Reply email").fill("missing-domain");
        await f.getByRole("button", { name: "Send enquiry" }).click();
        assert.equal(await f.evaluate((form) => form.checkValidity()), false);
        await p.getByLabel("Preview name").fill("Test bakery");
        await p.getByRole("button", { name: "Pistachio", exact: true }).click();
        assert.equal(
          await p.locator(".sampleMenu h2").innerText(),
          "Test bakery",
        );
        await p
          .getByRole("link", { name: "Try dashboard", exact: true })
          .first()
          .click();
        await p.getByText("Reset demo", { exact: true }).waitFor();
        await p
          .getByRole("button", { name: "Chat & quotes", exact: true })
          .click();
        await p.getByRole("button", { name: "Read conversation" }).click();
        await p.getByRole("button", { name: "Draft Celebration" }).waitFor();
        await p.goto(host + "/");
        await p.getByText("Try the storefront").click();
        await p.getByText("Demo only · Use sample details").waitFor();
        await p.evaluate(() =>
          Promise.all(
            [...document.images].map((im) => {
              im.loading = "eager";
              return im.decode();
            }),
          ),
        );
        await p.getByRole("link", { name: "Get your own website" }).click();
        await f.waitFor();
        await go("/demo/");
        await p.evaluate(() => {
          window.observedAnimations = [];
          document.addEventListener("animationstart", (e) =>
            window.observedAnimations.push(e.animationName),
          );
        });
        await p.locator(".designBook summary").click();
        await p.locator(".designBook button").first().click();
        await p.getByRole("dialog").waitFor();
        await p.keyboard.press("Escape");
        await p.locator(".designBook summary").click();
        await p.locator(".product").first().click();
        await p
          .getByRole("combobox", { name: "Kg" })
          .selectOption({ label: "1" });
        await p
          .getByRole("combobox", { name: "Design" })
          .selectOption({ label: "Birthday" });
        await p.getByText("Add to bag · ₹1,450").click();
        await p.getByLabel("Your name").fill("Test");
        await p
          .getByLabel("Preferred date")
          .fill(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
        await p.getByLabel("Time (IST)").selectOption("13:00");
        await p.getByText("Review enquiry").click();
        await p.getByText(/Demo only · WhatsApp/).waitFor();
        row.animations = await p.evaluate(() => window.observedAnimations);
        for (const path of [
          "/register",
          "/recover",
          "/admin",
          "/s/bakeflow-demo",
          "/owner",
        ])
          await go(path);
        await p.getByRole("button", { name: "Dark" }).click();
        await p.getByRole("button", { name: "Light" }).click();
        if (
          engine === "msedge" &&
          process.env.BAKEFLOW_PRACTICE_CHECK === "1"
        ) {
          const login = fs.readFileSync(
            "data/cloud-setup/demo-login.txt",
            "utf8",
          );
          const password = login.match(/^Password:\s*(\S+)/im)?.[1];
          if (
            !password ||
            !login.includes("bakeflow-demo") ||
            p.url() !== host + "/owner"
          )
            throw Error("Practice account unavailable");
          await p.getByLabel("Account ID").fill("bakeflow-demo");
          // Inject via DOM so failed Playwright action logs cannot contain the credential.
          await p.evaluate((v) => {
            document.querySelector('input[name="password"]').value = v;
          }, password);
          const me = p.waitForResponse(
            (r) => new URL(r.url()).searchParams.get("op") === "me",
          );
          await p.getByRole("button", { name: "Sign in", exact: true }).click();
          const data = await (await me).json();
          assert(data.slug === "bakeflow-demo" && !data.live);
          row.products = data.b.products.length;
          for (const [name, selector] of [
            ["Studio", ".studioHero"],
            ["Kitchen", ".studio .panel"],
            ["Growth", ".studio form"],
          ]) {
            await p.getByRole("button", { name, exact: true }).click();
            await p.locator(selector).first().waitFor();
            for (const [width, height] of sizes) {
              await p.setViewportSize({ width, height });
              assert(
                await p.evaluate(
                  () => document.documentElement.scrollWidth <= innerWidth + 1,
                ),
                name + " overflow",
              );
            }
          }
          row.studio = "Quotes, Kitchen, Growth";
          const cookie = (await context.cookies(host)).find(
            (c) => c.name === "__Host-bf",
          );
          assert(
            cookie?.httpOnly &&
              cookie.secure &&
              cookie.sameSite === "Strict" &&
              cookie.domain === new URL(host).hostname,
          );
          await p.reload();
          await p.getByText("Sign out", { exact: true }).click();
          await p.locator("form.login").waitFor();
          assert(
            !(await context.cookies(host)).some((c) => c.name === "__Host-bf"),
          );
          row.session = "login, private store, refresh, logout";
        }
        const redirect = await context.request.get(host + "/business", {
          maxRedirects: 0,
        });
        assert([301, 302, 307, 308].includes(redirect.status()));
        assert.equal(new URL(redirect.headers().location, host).pathname, "/");
        for (const key of [
          "/main.js",
          "/style.css",
          "/NOTICE.txt",
          "/share.jpg",
        ]) {
          const asset = await context.request.get(host + key);
          if (!asset.ok()) network.add(key + " " + asset.status());
          if (name === "cloudflare" && key.match(/\.(js|css)$/))
            assert.match(asset.headers()["cache-control"], /immutable/);
        }
        row.complete = true;
      } catch (e) {
        row.failure =
          e.name +
          " " +
          e.message.split("\n")[0].slice(0, 100) +
          " " +
          (e.stack.split("\n").find((l) => l.includes("hosting-live.mjs:")) ||
            "");
        row.at = new URL(p.url()).pathname;
        process.exitCode = 1;
      } finally {
        row.console = [...issues];
        row.network = [...network];
        if (
          network.size ||
          [...issues].some(
            (issue) =>
              name !== "netlify" ||
              !/^(Inline script blocked by CSP|Refused to execute a script because its hash)/.test(
                issue,
              ),
          )
        )
          process.exitCode = 1;
        results.push(row);
        fs.writeFileSync(
          "test-output/live-" + engine + ".json",
          JSON.stringify(
            results.filter((r) => r.engine === engine),
            null,
            2,
          ),
        );
        console.log(
          engine,
          name,
          row.complete || row.failure,
          row.at || "",
          layouts.length,
          row.animations,
          row.products,
          apis.join(", "),
          row.console,
          row.network,
        );
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
}
