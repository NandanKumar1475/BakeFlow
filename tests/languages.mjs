import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const words = JSON.parse(fs.readFileSync("src/translations.json"));
for (const [key, values] of Object.entries(words))
  assert(values.length === 2 && values.every((v) => v.trim()), key);
const browser = await chromium.launch({ channel: "msedge" });
const host = "https://icingdesk.bakeflowindia.workers.dev";
try {
  for (const lang of ["hi", "mr"]) {
    const p = await browser.newPage({
      viewport: { width: 320, height: 810 },
      serviceWorkers: "block",
    });
    p.setDefaultTimeout(12000);
    const errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    if (!process.argv.includes("live"))
      await p.route("**/*", (route) => {
        const url = new URL(route.request().url());
        if (url.origin !== host || /%|\\/.test(url.pathname))
          return route.abort();
        const path = url.pathname;
        if (path.startsWith("/api/"))
          return route.fulfill({
            body: route.request().url().includes("showcase") ? "[]" : "null",
            contentType: "application/json",
          });
        let f = "worker-public" + path;
        if (path.endsWith("/")) f += "index.html";
        if (!fs.existsSync(f)) f += ".html";
        return fs.existsSync(f) ? route.fulfill({ path: f }) : route.abort();
      });
    let report = {};
    const check = async (key) => {
      await p.waitForTimeout(230);
      report[key] = await p.locator("body").innerText();
      assert.equal(await p.locator("html").getAttribute("lang"), lang, key);
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
        0,
        key,
      );
      assert.match(report[key], /[अ-ह]/, key);
      console.log(lang, key, "passed");
      fs.writeFileSync(
        "test-output/text-" + lang + ".json",
        JSON.stringify(report, null, 2),
      );
    };
    await p.goto(host + "/");
    await p.locator(".localePicker").first().selectOption(lang);
    await check("home");
    assert.equal(
      await p.locator("#pilot a.primary").getAttribute("href"),
      "/register",
    );
    await p
      .getByRole("button", { name: /डार्क मोड|गडद मोड/ })
      .first()
      .click();
    for (const path of [
      "/register",
      "/recover",
      "/owner",
      "/admin",
      "/demo/",
      "/demo/#practice",
    ]) {
      await p.goto(host + path);
      if (path.endsWith("practice")) await p.reload();
      await p.locator(".localePicker").first().waitFor();
      await check(path);
    }
    for (let i = 0; i < 3; i++) {
      await p.locator(".workPanel .tabs button").nth(i).click();
      if (!i) {
        const draft = p.getByRole("textbox", { name: /बातचीत|संभाषण/ }).first();
        const msg =
          lang === "mr"
            ? "उद्या संध्याकाळी ६ वाजता १ किलो चॉकलेट केक. बजेट ₹१२००"
            : "कल शाम ६ बजे १ किलो चॉकलेट केक। बजट ₹१२००";
        await draft.fill(msg);
        await p.locator(".localePicker").selectOption("en");
        assert.equal(
          await p
            .getByRole("textbox", { name: "Conversation", exact: true })
            .inputValue(),
          msg,
        );
        await p.locator(".localePicker").selectOption(lang);
        await p.getByRole("button", { name: /बातचीत पढ़ें|संभाषण वाचा/ }).click();
        assert.equal(
          await p.locator(".workGrid input[type=time]").first().inputValue(),
          "18:00",
        );
        assert.equal(
          await p.locator(".workGrid input[type=number]").first().inputValue(),
          "1200",
        );
      }
      await check("tool" + i);
    }
    for (
      let i = 1;
      i < Math.min(9, await p.locator(".workspaceTabs button").count());
      i++
    ) {
      await p.locator(".workspaceTabs button").nth(i).click();
      await check("tab" + i);
    }
    await p.setViewportSize({ width: 1440, height: 900 });
    await check("desktop");
    console.log("errors", errs);
    assert.equal(errs.length, 0);
  }
} finally {
  await browser.close();
}
