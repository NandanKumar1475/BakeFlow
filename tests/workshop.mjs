import assert from "node:assert/strict";
import fs from "node:fs";
import { themes } from "./themes.mjs";
export async function workshopTest({
  newPage,
  origin,
  post,
  pass,
  click,
  fill,
  wait,
  store,
  handler,
  admin,
  errors,
}) {
  const demo = await newPage(),
    p = await newPage(),
    c = await newPage(),
    via = await newPage();
  await demo.goto(origin + "/");
  await fill(demo, "Preview name", "Lime Bakery");
  await click(demo, "Pistachio");
  const preview = await demo
    .getByText("Open full preview", { exact: false })
    .getAttribute("href");
  await demo.goto(origin + preview);
  await demo
    .locator('.shop[data-theme="Pistachio"] header strong')
    .filter({ hasText: "Lime Bakery" })
    .waitFor();
  await demo.locator(".product").first().click();
  await demo
    .getByText(/Add to bag/)
    .first()
    .click();
  await demo.locator(".suggestions button").first().click();
  await demo.keyboard.press("Escape");
  await demo.goto(origin + "/register");
  assert.equal(
    await demo.getByLabel("Bakery name").inputValue(),
    "Lime Bakery",
  );
  assert.equal(await demo.getByLabel("Menu theme").inputValue(), "Pistachio");
  await demo.goto(origin + "/");
  await demo
    .getByRole("link", { name: "Try dashboard", exact: true })
    .first()
    .click();
  await wait(demo, "Reset demo");
  await click(demo, "Chat & quotes");
  for (const [text, time, budget, brief] of [
    [
      "1 kg chocolate cake tomorrow at 6pm. Budget ₹1500. Sorry, make that 2 kg vanilla instead, no chocolate. 7pm works. Advance ₹500 paid.",
      "19:00",
      "1500",
      /2 kg.*vanilla.*no chocolate/,
    ],
    [
      "My name is Priya. 2 kg red velvet cake Friday 18:30. Budget 2k. No nuts. Deliver to Indiranagar.",
      "18:30",
      "2000",
      /red velvet.*No nuts/i,
    ],
    [
      "कल शाम 6 बजे 1 किलो चॉकलेट केक चाहिए। बजट ₹1200",
      "18:00",
      "1200",
      /1 kg.*chocolate/,
    ],
  ]) {
    await demo
      .getByRole("textbox", { name: "Conversation", exact: true })
      .fill(text);
    await click(demo, "Read conversation");
    assert.equal(await demo.getByLabel("Requested time").inputValue(), time);
    assert.equal(await demo.getByLabel("Budget (₹)").inputValue(), budget);
    assert.match(
      await demo.getByLabel("Cake brief", { exact: true }).inputValue(),
      brief,
    );
    assert(
      await demo
        .getByRole("button", { name: "Download customer quote" })
        .isDisabled(),
    );
  }
  await demo
    .getByRole("textbox", { name: "Conversation", exact: true })
    .fill(
      "I am Asha. 2 kg eggless chocolate cake for Saturday at 5 pm. No nuts, deliver to PrivateLane 47. Budget ₹1,800",
    );
  await click(demo, "Read conversation");
  assert.equal(await demo.getByLabel("Requested time").inputValue(), "17:00");
  assert.equal(await demo.getByLabel("Budget (₹)").inputValue(), "1800");
  await fill(demo, "Base cost (₹)", "1000");
  await fill(demo, "Celebration upgrade (₹)", "200");
  await fill(demo, "Signature upgrade (₹)", "400");
  assert.doesNotMatch(
    await demo.getByLabel("Cake brief", { exact: true }).inputValue(),
    /PrivateLane/,
  );
  assert.match(
    await demo.getByLabel(/Private delivery/).inputValue(),
    /PrivateLane/,
  );
  await demo.getByLabel("Include Signature", { exact: true }).uncheck();
  assert.doesNotMatch(
    await demo.locator(".workPanel pre").first().innerText(),
    /Signature|Fresh flowers|PrivateLane/,
  );
  await demo.getByLabel("Include Signature", { exact: true }).check();
  await demo
    .getByLabel("Requested date")
    .fill(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  await demo.getByLabel("Requested time").fill("02:15");
  await demo.getByLabel("Include above-budget prices").check();
  await demo.getByLabel(/I checked the brief/).check();
  assert(
    await demo
      .getByRole("button", { name: "Download customer quote" })
      .isDisabled(),
  );
  await click(demo, "Health & reports");
  await click(demo, "Chat & quotes");
  assert.match(
    await demo.getByLabel(/Private delivery/).inputValue(),
    /PrivateLane/,
  );
  assert(!(await demo.getByLabel(/I checked the brief/).isChecked()));
  await themes(demo, "chat");
  await demo.locator(".slotChoices button").first().click();
  await demo.getByLabel("Include above-budget prices").check();
  await demo.getByLabel(/I checked the brief/).check();
  const quote = demo.waitForEvent("download");
  await click(demo, "Download customer quote");
  const txt = fs.readFileSync(await (await quote).path(), "utf8");
  assert(
    txt.includes("Above budget") &&
      txt.includes("Signature") &&
      !txt.includes("PrivateLane") &&
      !txt.includes("profit"),
  );
  await click(demo, "Draft Celebration");
  assert.doesNotMatch(
    await demo.locator("dialog textarea").first().inputValue(),
    /PrivateLane/,
  );
  assert.match(
    await demo
      .locator("dialog")
      .getByLabel(/Private delivery/)
      .inputValue(),
    /PrivateLane/,
  );
  await click(demo, "Save record");
  await demo
    .getByText("Record details", { exact: true })
    .waitFor({ state: "hidden" });
  await click(demo, "Orders");
  const savedOrder = demo
    .getByText("Asha", { exact: true })
    .first()
    .locator('xpath=ancestor::*[.//button[normalize-space()="View quote"]][1]');
  for (const name of ["View quote", "Print / reply"]) {
    await savedOrder.getByRole("button", { name }).click();
    assert.doesNotMatch(
      await demo.locator("dialog").innerText(),
      /PrivateLane/,
    );
    await demo.keyboard.press("Escape");
  }
  await click(demo, "Overview");
  await click(demo, "Health & reports");
  const report = demo.waitForEvent("download");
  await click(demo, "Download monthly report");
  assert(
    fs
      .readFileSync(await (await report).path(), "utf8")
      .includes("Delivered orders"),
  );
  await click(demo, "Festival poster");
  await themes(demo, "poster");
  const pic = demo.waitForEvent("download");
  await click(demo, "Download poster");
  assert(fs.statSync(await (await pic).path()).size > 10000);
  await demo.getByLabel("Dashboard language").selectOption("hi");
  await click(demo, "ऑर्डर");
  await demo.getByLabel("Dashboard language").selectOption("mr");
  await click(demo, "आढावा");
  await demo.reload();
  await wait(demo, "Reset demo");
  await demo.close();
  console.log(
    "Practice, shop preview, upsells, chat, quotes, reports, PNG and languages passed",
  );
  await post(admin, "login", { slug: "admin", password: pass });
  const signup = {
    slug: "limes",
    name: "Lime Bakery",
    theme: "Rose",
    city: "Pune",
    consent: true,
    password: pass,
  };
  await post(p, "register", signup);
  await p.goto(origin + "/owner");
  await click(p, "Guided setup");
  await fill(p, "Business WhatsApp", "9123456780");
  await click(p, "Continue setup");
  await click(p, "Vanilla cake");
  assert.equal(
    await p.getByLabel("First cake", { exact: true }).inputValue(),
    "Vanilla cake",
  );
  await fill(p, "First cake", "Lemon");
  await fill(p, "Price per 500 g", "800");
  await click(p, "Continue setup");
  await p.getByLabel("First cake photo").setInputFiles("docs/IcingDesk-QR.png");
  await p.waitForFunction(() =>
    document
      .querySelector('img[alt="First listing preview"]')
      .src.startsWith("data:image/webp"),
  );
  await click(p, "Save private menu");
  await p
    .getByText("Guided setup", { exact: true })
    .waitFor({ state: "hidden" });
  await click(p, "Request menu approval");
  await p.locator(".pilotStatus").getByText("Manual review pending").waitFor();
  await click(p, "Withdraw request");
  await p.getByRole("button", { name: "Request menu approval" }).waitFor();
  const account = await post(admin, "client", { slug: "limes" });
  assert.notEqual(account.b.products[0].pic, account.b.cover);
  await post(admin, "manage", { ...account, approved: true });
  let data = await post(p, "me");
  await post(p, "publish", {
    slug: "limes",
    revision: data.revision,
    publish: true,
  });
  data = await post(p, "me");
  const order = {
    name: "Private Name",
    phone: "9123456789",
    detail: "secret notes",
    date: "2026-01-01",
    amount: 800,
    paid: 600,
    status: "Delivered",
    time: "10:00",
  };
  await post(p, "save", { ...data, l: { ...data.l, orders: [order] } });
  await p.reload();
  await click(p, "Orders");

  await click(p, "Edit");
  await p.getByLabel("Customer agreed to one reorder reminder").check();
  await click(p, "Save record");
  await p.locator("dialog").waitFor({ state: "hidden" });
  await click(p, "Overview");
  await p.locator(".pilotGrid").getByText("₹200").waitFor();
  await p
    .getByText(/Last 7 days/)
    .first()
    .click();
  await p.getByText(/Estimate =/).waitFor();
  await click(p, "Share menu");
  const card = p.waitForEvent("download");
  await click(p, "Download branded QR card");
  assert.equal((await card).suggestedFilename(), "IcingDesk-menu.png");
  await p.keyboard.press("Escape");
  await p.getByText(/Reorder reminders/).click();
  await p.getByText(/would you like to order again/).waitFor();
  await click(p, "Clear reminders for this number");
  await p.getByText(/Reorder reminders/).waitFor({ state: "hidden" });
  await click(p, "Orders");
  await p.getByText("Customer tracking & feedback", { exact: true }).click();
  await click(p, "Create private link");
  const url = await p.locator(".passLink input").inputValue();
  const ticket = url.split(".").at(-1),
    payload = { slug: "limes", ticket };
  await post(c, "track", { ...payload, ticket: "expired" }, 404);
  const details = await post(c, "track", payload);
  assert.deepEqual(Object.keys(details).sort(), [
    "bakery",
    "date",
    "loyalty",
    "rated",
    "status",
    "time",
  ]);
  await c.goto(url);
  await wait(c, "My loyalty card");
  await themes(c, "track");
  await c.locator("select[name=stars]").selectOption("5");
  await c.locator("textarea").fill("Fresh and delicious");
  await c.getByRole("checkbox").check();
  await click(c, "Submit feedback");
  await wait(c, "Thank you for your feedback.");
  await post(
    c,
    "feedback",
    { ...payload, stars: 5, text: "Again", consent: true },
    409,
  );
  const menu = async () =>
    await (await c.request.get(origin + handler + "shop&id=limes")).json();
  assert(!(await menu()).reviews);
  await post(p, "moderate", { ticket, show: true });
  assert.equal((await menu()).reviews[0].stars, 5);
  data = await post(p, "me");
  const text = "Planning orders is easier.";
  await post(p, "story", { revision: data.revision, text, consent: true });
  assert.equal((await post(c, "showcase")).length, 0);
  await post(admin, "feature", { slug: "limes", text, show: true });
  assert.equal((await post(c, "showcase"))[0].text, text);
  await post(via, "register", { ...signup, slug: "guestbaker", via: "limes" });
  data = await post(p, "me");
  assert.equal(data.invites, 1);
  const row = await store.get("shops/limes", { type: "json" });
  row.links[ticket].until = 1;
  await store.setJSON("shops/limes", row);
  await post(c, "track", payload, 404);
  await post(p, "save", { ...data, l: { ...data.l, orders: [order] } });
  assert(!Object.keys((await post(p, "me")).links).length);
  assert(!(await menu()).reviews);
  assert.deepEqual(errors, []);
  console.log(
    "Guided setup, referral, tracking privacy, loyalty, feedback, consent, moderation, expiry and revocation passed",
  );
}
