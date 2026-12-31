import { chromium } from "playwright";
import fs from "node:fs";
import http from "node:http";
import assert from "node:assert/strict";
const root = "netlify-public/";
const submissions = [];
const policy = fs
  .readFileSync(root + "_headers", "utf8")
  .split("Content-Security-Policy: ")[1]
  .split("\n")[0];
const server = http
  .createServer(async (req, res) => {
    if (req.method === "POST") {
      let data = "";
      for await (const chunk of req) data += chunk;
      submissions.push({
        path: req.url,
        type: req.headers["content-type"],
        body: Object.fromEntries(new URLSearchParams(data)),
      });
      res.writeHead(submissions.length === 1 ? 503 : 200);
      return res.end();
    }
    let file = req.url.slice(1);
    if (!file || file.endsWith("/")) file += "index.html";
    if (file.includes("..") || !fs.existsSync(root + file)) {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader("Content-Security-Policy", policy);
    res.setHeader(
      "Content-Type",
      {
        html: "text/html;charset=utf-8",
        svg: "image/svg+xml",
        css: "text/css",
        js: "text/javascript",
        webp: "image/webp",
      }[file.split(".").pop()] || "text/plain",
    );
    res.end(fs.readFileSync(root + file));
  })
  .listen(4362, "127.0.0.1");
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }),
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (
      m.type() === "error" &&
      !(m.text().includes("503") && submissions.length === 1)
    )
      errors.push(m.text());
  });
  p.setDefaultTimeout(4000);
  await p.goto("http://127.0.0.1:4362/");
  await p.getByText("More baking.", { exact: false }).waitFor();
  assert.equal(
    await p
      .locator('a[href="/owner"],a[href="/admin"],a[href="/edit"]')
      .count(),
    0,
  );
  const f = p.locator('form[name="website-enquiry"]');
  const skeleton = await b.newPage();
  await skeleton.goto("http://127.0.0.1:4362/__forms.html");
  const definition = skeleton.locator(
    'form[name="website-enquiry"][data-netlify="true"][netlify-honeypot="bot-field"]',
  );
  const names = (form) =>
    form.evaluate((el) => [...new FormData(el).keys()].sort());
  assert.deepEqual(await names(f), await names(definition));
  await skeleton.close();
  await p.getByRole("link", { name: "Get Your Bakery Website" }).click();
  assert.equal(new URL(p.url()).hash, "#request");
  for (const width of [320, 390, 768, 1440]) {
    await p.setViewportSize({ width, height: 844 });
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    assert.equal(
      await p.getByRole("link", { name: "Get started" }).isVisible(),
      true,
    );
  }
  await p.setViewportSize({ width: 390, height: 844 });
  for (const monthly of [true, false]) {
    await p
      .getByRole("button", {
        name: monthly ? "Monthly support" : "One-time menu",
      })
      .click();
    for (const card of await p.locator(".planPick").all()) {
      await card.locator(".planPrice").click();
      assert.equal(await card.getAttribute("aria-expanded"), "true");
      const name = await card
        .locator(".planTitle")
        .evaluate((el) => el.firstChild.textContent);
      assert.equal(await f.getByLabel("Package").inputValue(), name);
      assert.equal(await p.locator(".planDetails:visible").count(), 1);
    }
  }
  await p.getByRole("link", { name: "Enquire about Standard" }).click();
  assert.equal(await f.getByLabel("Package").inputValue(), "Standard");
  const bakery = f.getByLabel("Bakery name"),
    email = f.getByLabel("Reply email");
  const send = f.getByRole("button", { name: "Send enquiry" });
  await bakery.fill("     ");
  await email.fill("shop@example.org");
  await send.click();
  assert.equal(
    await bakery.evaluate((el) => el.validity.patternMismatch),
    true,
  );
  await bakery.fill("  Cake & Crumb  ");
  await email.fill("invalid@domain");
  await send.click();
  assert.equal(await email.evaluate((el) => el.checkValidity()), false);
  assert.equal(submissions.length, 0);
  await email.fill("shop+menu@example.org");
  await f.getByLabel("Message").fill("10 cakes & cupcakes · ₹1,499");
  await send.click();
  await f.getByRole("alert").waitFor();
  assert.equal(await email.inputValue(), "shop+menu@example.org");
  await send.click();
  await p.getByRole("heading", { name: "Enquiry sent" }).waitFor();
  assert.equal(submissions.length, 2);
  assert.deepEqual(submissions[0], submissions[1]);
  assert.deepEqual(submissions[0], {
    path: "/",
    type: "application/x-www-form-urlencoded",
    body: {
      "form-name": "website-enquiry",
      bakery: "Cake & Crumb",
      email: "shop+menu@example.org",
      package: "Standard",
      message: "10 cakes & cupcakes · ₹1,499",
      "bot-field": "",
    },
  });
  assert.equal(await f.count(), 0);
  await p.getByText("Try the storefront").click();
  await p.getByText("Demo only · Use sample details").waitFor();
  assert.equal(new URL(p.url()).pathname, "/demo/");
  await p.getByRole("link", { name: "Get your own website" }).click();
  await f.waitFor();
  await p.waitForFunction(
    () => document.getElementById("request").getBoundingClientRect().top < 100,
  );
  await p.getByText("Try the storefront").click();
  await p.getByText("Demo only · Use sample details").waitFor();
  await p.locator(".product").first().click();
  await p.getByRole("combobox", { name: "Kg" }).selectOption({ label: "1" });
  await p
    .getByRole("combobox", { name: "Design" })
    .selectOption({ label: "Birthday" });
  await p.getByText("Add to bag · ₹1,450").click();
  await p.getByLabel("Your name").fill("Test");
  const nextWeek = new Date(Date.now() + 7 * 86400000)
    .toISOString()
    .slice(0, 10);
  await p.getByLabel("Preferred date").fill(nextWeek);
  await p.getByLabel("Time (IST)").selectOption("13:00");
  await p.getByText("Review enquiry").click();
  await p.getByText(/Demo only · WhatsApp/).waitFor();
  assert.deepEqual(errors, []);
  assert.equal(submissions.length, 2);
  console.log(
    "Public enquiry validation, package, retry, encoded POST, confirmation and bakery demo passed.",
  );
} finally {
  await b.close();
  server.close();
}
