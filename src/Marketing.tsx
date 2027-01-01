import { ui } from "./locale";
import { Welcome, Comparison } from "./Workshop";
import { Languages } from "./locale";
import { ThemeButton } from "./Theme";
import { Match } from "./Studio";
import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  MessageCircle,
  ClipboardCheck,
  CalendarDays,
  Store,
  Truck,
} from "lucide-react";
import { plans, cakePrice, freeItems } from "./rules.mjs";
const price = (v: number) => "₹" + v.toLocaleString("en-IN");
function Walkthrough({ sample }: any) {
  const [kg, K] = useState("1"),
    [delivery, D] = useState(false),
    [draft, show] = useState(false);
  const cake = sample.products[0],
    amount =
      cakePrice(sample, cake, {
        Kg: kg,
        Shape: "Round",
        Design: "Birthday",
        Recipe: "Eggless",
      }) + (delivery ? sample.fee : 0);
  return (
    <section className="walkthrough" id="walkthrough">
      <div>
        <small>{ui("Interactive example")}</small>
        <h2>{ui("See what lands in your inbox.")}</h2>
        <p>
          {ui(
            "Change the weight or delivery choice. Then see how the baker turns the message into a draft.",
          )}
        </p>
        <div className="demoItem">
          <img src={cake.pic} alt={ui("Chocolate cake")} />
          <div>
            <b>{cake.name}</b>
            <p>{ui("Eggless · Birthday")}</p>
          </div>
        </div>
        <div className="choice">
          {["0.5", "1", "1.5", "2"].map((x) => (
            <button
              key={x}
              aria-pressed={kg === x}
              onClick={() => {
                K(x);
                show(false);
              }}
            >
              {x} {ui("kg")}
            </button>
          ))}
        </div>
        <div className="choice">
          <button
            aria-pressed={!delivery}
            onClick={() => {
              D(false);
              show(false);
            }}
          >
            <Store size={16} />
            {ui("Pickup")}
          </button>
          <button
            aria-pressed={delivery}
            onClick={() => {
              D(true);
              show(false);
            }}
          >
            <Truck size={16} />
            {ui("Delivery +")}
            {price(sample.fee)}
          </button>
        </div>
      </div>
      <div className="mock">
        <small>
          {draft ? <ClipboardCheck size={18} /> : <MessageCircle size={18} />}
          {draft ? ui("Owner draft") : ui("WhatsApp preview")}
        </small>
        {draft ? (
          <>
            <h3>{ui("Enquiry")}</h3>
            <p>
              {cake.name} · {kg} {ui("kg")}
              <br />
              {ui("Eggless · Birthday ·")}{" "}
              {delivery ? ui("Delivery") : ui("Pickup")}
            </p>
            <div className="row">
              {ui("Estimate")} <b>{price(amount)}</b>
            </div>
            <div className="row">
              {ui("Received")} <b>₹0</b>
            </div>
            <p>
              {ui(
                "Check the estimate before saving. Confirm only once you are ready.",
              )}
            </p>
          </>
        ) : (
          <>
            <p>
              {ui("Hello Butter & Bloom! Can you make a")} {kg}{" "}
              {ui("kg eggless")} {cake.name} {ui("cake for a birthday?")}
            </p>
            <p>{ui("“Happy birthday, Asha!”")}</p>
            <p className="flex">
              <CalendarDays size={17} />
              {delivery ? ui("Delivery") : ui("Pickup")}{" "}
              {ui("· Saturday · 4 pm")}
            </p>
            <div className="row">
              {ui("Estimated total")} <b>{price(amount)}</b>
            </div>
          </>
        )}
        <button className="primary" onClick={() => show(!draft)}>
          {draft ? ui("Back to preview") : ui("Preview imported draft")}{" "}
          <ArrowRight size={17} />
        </button>
        <span>{ui("Illustration only. No message is sent or saved.")}</span>
      </div>
    </section>
  );
}
const packages = [
  [
    "One small menu update each month",
    "Keep existing listings current",
    "Manual renewal",
  ],
  [
    "Menu update support",
    "Order tracker setup",
    "Help with balances and advances",
  ],
  [
    "Menu and ledger support",
    "Monthly reporting assistance",
    "A review of your direct orders",
  ],
  [
    "Up to 5 listings",
    "WhatsApp enquiry builder",
    "A QR code for your counter",
  ],
  [
    "Up to 15 listings",
    "Your photos, logo and palette",
    "Delivery fees by PIN code",
  ],
  [
    "Up to 30 listings",
    "Your branded menu and QR",
    "Guided handover and training",
  ],
];
const rates = [199, 399, 699, 799, 1499, 2999];
const undecided = "Help me choose";

const descriptions = [
  [
    "Occasional menu edits",
    "Send a small price, flavour or availability change each month. Choose this if you already handle your own orders.",
  ],
  [
    "Keeping track of deposits",
    "Get help setting up an order tracker and recording advances and outstanding balances. You still confirm payments yourself.",
  ],
  [
    "Reviewing monthly sales",
    "Review direct orders and your ledger with reporting assistance. Bring your order history and recorded expenses.",
  ],
  [
    "A small launch menu",
    "Send up to five items with prices and your WhatsApp number. Share the menu QR at your counter or in a delivery box.",
  ],
  [
    "A branded menu with local delivery",
    "Send up to 15 listings, photos, your logo and a list of delivery PIN codes with fees. Customers can check their area before enquiring on WhatsApp.",
  ],
  [
    "A larger catalogue and guided setup",
    "Prepare up to 30 items, your photos and brand details. Learn how to use the finished menu in a guided handover.",
  ],
];
function PackagePicker({
  publicDemo,
  hosted,
  plan,
  select,
}: {
  publicDemo: boolean;
  hosted: boolean;
  plan: string;
  select: (value: string) => void;
}) {
  const [monthly, setMonthly] = useState(false);
  const [open, expand] = useState(-1);
  const [profit, setProfit] = useState("300");
  const [count, setCount] = useState("6");
  const [goal, setGoal] = useState(hosted ? "self" : "setup");
  const [need, setNeed] = useState("0");
  const n = Number(count);
  const valid = Number.isSafeInteger(n) && n > 0 && n <= 100000;
  const free = hosted && goal === "self" && n <= freeItems;
  const fit = monthly
    ? Number(need)
    : !valid
      ? -1
      : free
        ? -2
        : n > 30
          ? -3
          : goal === "training" || n > 15
            ? 5
            : goal === "delivery" || n > 5
              ? 4
              : 3;
  const margin = Number(profit);
  const good = margin > 0 && margin <= 1e7 && /^\d+(\.\d{1,2})?$/.test(profit);
  function choose(i: number) {
    expand(i);
    select(plans[i]);
  }
  function mode(next: boolean) {
    if (next === monthly) return;
    setMonthly(next);
    expand(-1);
    select(publicDemo ? undecided : plans[next ? 0 : 3]);
  }
  const [help, show] = useState(false);
  return (
    <section id="pricing">
      <small>{ui("Pricing")}</small>
      <div className="row">
        <h2>{ui("Choose your setup.")}</h2>
        <div className="choice">
          <button aria-pressed={!monthly} onClick={() => mode(false)}>
            {ui("One-time menu")}
          </button>
          <button aria-pressed={monthly} onClick={() => mode(true)}>
            {ui("Monthly support")}
          </button>
        </div>
      </div>
      {hosted && (
        <p className="freePath">
          <a href="/register">
            {ui("Start free · ₹0")} <ArrowRight size={16} />
          </a>{" "}
          {ui("Publish up to")} {freeItems}{" "}
          {ui(
            "available items after approval. Paid services are optional. Online membership payments are paused.",
          )}
        </p>
      )}
      <p>
        {monthly
          ? ui(
              "Get help with an existing menu. Confirm setup and manual renewal by enquiry. No automatic charges.",
            )
          : ui(
              "Each setup includes a standalone menu file, WhatsApp enquiries and a QR code. Hosting and domain are separate. Workspace limits stay the same.",
            )}
      </p>
      <div className="planGuide">
        <button
          className="guideToggle"
          aria-expanded={help}
          aria-controls="guideInputs"
          onClick={() => show(!help)}
        >
          <span>{ui("Which option fits my bakery?")}</span>
          <span aria-hidden>{help ? "−" : "+"}</span>
        </button>
        <div id="guideInputs" hidden={!help}>
          <div className="fitInputs">
            {monthly ? (
              <label>
                {ui("Where do you need help?")}
                <select value={need} onChange={(e) => setNeed(e.target.value)}>
                  <option value="0">{ui("Small menu changes")}</option>
                  <option value="1">
                    {ui("Tracking orders and advances")}
                  </option>
                  <option value="2">
                    {ui("Ledger and monthly reporting")}
                  </option>
                </select>
              </label>
            ) : (
              <>
                <label>
                  {ui("Items on your menu")}
                  <input
                    type="number"
                    min="1"
                    max="100000"
                    value={count}
                    onChange={(e) => setCount(e.target.value)}
                  />
                </label>
                <label>
                  {ui("What do you need?")}
                  <select
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                  >
                    {hosted && (
                      <option value="self">
                        {ui("I can build my own menu")}
                      </option>
                    )}
                    <option value="setup">
                      {ui("A ready-made menu file")}
                    </option>
                    <option value="delivery">
                      {ui("Branding and PIN code fees")}
                    </option>
                    <option value="training">
                      {ui("Guided handover and training")}
                    </option>
                  </select>
                </label>
              </>
            )}
            <label>
              {ui("Profit per extra order (₹)")}
              <input
                type="number"
                step=".01"
                min=".01"
                value={profit}
                onChange={(e) => setProfit(e.target.value)}
              />
            </label>
          </div>
          {!monthly && goal === "self" && valid && n > freeItems && (
            <p>
              {ui("For a free storefront, feature your top")} {freeItems}{" "}
              {ui(
                "items. To display your whole range, the options below are standalone files you host separately.",
              )}
            </p>
          )}
          <div className="fitResult" aria-live="polite">
            {fit === -1 ? (
              ui("Enter a positive whole number of menu items.")
            ) : fit === -2 ? (
              <>
                <b>{ui("The free workspace fits your menu.")}</b>{" "}
                {ui("Build it yourself and publish after approval.")}{" "}
                <a href="/register">{ui("Start free")}</a>
              </>
            ) : fit === -3 ? (
              <>
                {ui("Above 30 items?")}{" "}
                <a
                  href="#request"
                  onClick={() => select(publicDemo ? undecided : plans[5])}
                >
                  {ui("Ask for a custom scope")}
                </a>{" "}
                {ui("before choosing a package.")}
              </>
            ) : (
              <>
                <b>
                  {ui("Suggested ·")} {plans[fit]} {price(rates[fit])}
                  {monthly ? ui(" per month") : ui(" once")}
                </b>
                <button
                  onClick={() => {
                    choose(fit);
                    const card = document.getElementById("package-" + fit);
                    card?.focus({ preventScroll: true });
                    card?.scrollIntoView({ block: "center" });
                  }}
                >
                  {ui("View")} {plans[fit]} {ui("details")}{" "}
                  <ArrowRight size={16} />
                </button>
              </>
            )}
          </div>
          <p>
            {good
              ? ui(
                  "Order estimates use your profit after costs. They cover the listed fee only and assume each extra order earns the same profit.",
                )
              : ui(
                  "Enter a positive profit with up to two decimal places to estimate orders.",
                )}{" "}
            {ui("Your profit figure stays on this page.")}
          </p>
        </div>
      </div>
      <div className="plans">
        {[0, 1, 2].map((pos) => {
          const i = pos + (monthly ? 0 : 3),
            title = plans[i],
            active = plan === title,
            expanded = active && open === i;
          const orders = good
            ? Math.ceil((rates[i] * 100) / Math.round(margin * 100))
            : 0;
          return (
            <section key={title} className={active ? "chosen" : ""}>
              <button
                className="planPick"
                id={"package-" + i}
                aria-expanded={expanded}
                aria-controls={"features-" + i}
                onClick={() => (expanded ? expand(-1) : choose(i))}
              >
                <span className="planTitle">
                  {title}
                  {active && (
                    <span>
                      <Check size={15} /> {ui("Selected")}
                    </span>
                  )}
                </span>
                <span className="planPrice">
                  {price(rates[i])}
                  <span>{monthly ? ui(" / month") : ui(" once")}</span>
                </span>
                {packages[i].map((x) => (
                  <span className="benefit" key={x}>
                    <Check size={17} />
                    {ui(x)}
                  </span>
                ))}
                {help && good && (
                  <span className="orderCount">
                    {orders} {ui("extra")}{" "}
                    {orders === 1 ? ui("order") : ui("orders")}
                    {monthly ? ui(" / month") : ""} {ui("to cover the fee")}
                  </span>
                )}
                <span className="viewPlan">
                  {expanded ? ui("Hide details") : ui("View details")}{" "}
                  <span aria-hidden>{expanded ? "−" : "+"}</span>
                </span>
              </button>
              <div
                className="planDetails"
                id={"features-" + i}
                hidden={!expanded}
              >
                <b>{ui(descriptions[i][0])}</b>
                <p>{ui(descriptions[i][1])}</p>
              </div>
              <a href="#request" onClick={() => choose(i)}>
                {publicDemo ? ui("Enquire about") : ui("Explore")} {title}{" "}
                <ArrowRight size={16} />
              </a>
            </section>
          );
        })}
      </div>
    </section>
  );
}
function WebsiteEnquiry({
  plan,
  selectPlan,
}: {
  plan: string;
  selectPlan: (value: string) => void;
}) {
  const [status, setStatus] = useState<"idle" | "busy" | "sent" | "error">(
    "idle",
  );
  const busy = status === "busy";
  const panel = useRef<HTMLElement>(null);
  const success = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (location.hash === "#request")
      panel.current?.scrollIntoView({ behavior: "instant" });
  }, []);
  useEffect(() => {
    if (status === "sent") success.current?.focus();
  }, [status]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    if (fields.get("bot-field")) return;
    const body = new URLSearchParams();
    fields.forEach((value, name) => body.append(name, String(value).trim()));
    setStatus("busy");
    try {
      const response = await fetch(
        (window as any).bakeWorker ? "/api/enquiry" : "/",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body,
          signal: AbortSignal.timeout(20000),
        },
      );
      if (!response.ok) throw new Error("Enquiry submission failed");
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }
  return (
    <section
      ref={panel}
      id="request"
      className="websiteLead"
      aria-labelledby="enquiryTitle"
    >
      {status === "sent" ? (
        <div className="enquirySuccess" role="status">
          <Check size={32} aria-hidden="true" />
          <h3 ref={success} id="enquiryTitle" tabIndex={-1}>
            {ui("Enquiry sent")}
          </h3>
          <p>
            {ui(
              "Thanks for telling us about your bakery. We’ll reply by email with the next steps.",
            )}
          </p>
          <a className="primary" href="/demo/">
            {ui("Explore the sample bakery")} <ArrowRight size={18} />
          </a>
        </div>
      ) : (
        <form
          name="website-enquiry"
          method="post"
          action="/"
          onSubmit={submit}
          aria-busy={busy}
        >
          <input type="hidden" name="form-name" value="website-enquiry" />
          <div hidden>
            <label>
              {ui("Leave this blank")}
              <input name="bot-field" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <small>{ui("Free enquiry")}</small>
          <h3 id="enquiryTitle">{ui("Get your bakery website")}</h3>
          <p className="leadIntro">
            {ui(
              "Tell us about your menu. We’ll suggest a setup and send you a quote by email.",
            )}
          </p>
          <fieldset disabled={busy}>
            <label>
              {ui("Bakery name")}
              <input
                name="bakery"
                autoComplete="organization"
                placeholder={ui("Your bakery or brand")}
                required
                maxLength={100}
                pattern=".*\S.*"
                title={ui("Enter the name of your bakery")}
              />
            </label>
            <label>
              {ui("Reply email")}
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                maxLength={254}
                placeholder="you@example.com"
                pattern=".+@.+\..+"
                title={ui("Enter your full email address")}
              />
            </label>
            <label>
              {ui("Package")}
              <select
                name="package"
                value={plan}
                onChange={(e) => selectPlan(e.target.value)}
              >
                <option value={undecided}>{ui(undecided)}</option>
                {[3, 4, 5, 0, 1, 2].map((i) => (
                  <option key={i} value={plans[i]}>
                    {plans[i]} · {price(rates[i])}{" "}
                    {i < 3 ? ui("per month") : ui("once")}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {ui("Message")} <span>{ui("(optional)")}</span>
              <textarea
                name="message"
                rows={3}
                maxLength={750}
                placeholder={ui(
                  "How many items do you sell? What would you like customers to do on your site?",
                )}
              />
            </label>
          </fieldset>
          <p>
            {ui(
              "Netlify stores your enquiry and emails it to IcingDesk so we can reply. Please leave out customer and payment details.",
            )}
          </p>
          {status === "error" && (
            <p role="alert">
              {ui(
                "We couldn’t confirm delivery. Your details are still here. Check your connection and try again, or email",
              )}{" "}
              <a href="mailto:bakeflowindia@gmail.com">
                bakeflowindia@gmail.com
              </a>
              .
            </p>
          )}
          <button type="submit" className="primary" disabled={busy}>
            {busy ? ui("Sending…") : ui("Send enquiry")}{" "}
            <ArrowRight size={18} />
          </button>
        </form>
      )}
    </section>
  );
}

export function Business({ sample, send, publicDemo = false, api }: any) {
  const hosted = !!(window as any).bakeCloud;
  const [plan, P] = useState(publicDemo ? undecided : "Starter"),
    [name, N] = useState(""),
    [contact, C] = useState(""),
    [note, G] = useState(""),
    [busy, B] = useState(false);
  return (
    <main className="marketing wrap">
      <header className="row">
        <a href={publicDemo ? "/" : "/business"}>
          <img alt="IcingDesk" width="180" src="/logo.svg" />
        </a>
        <nav>
          <a href="#walkthrough">{ui("How it works")}</a>
          <a href="#pricing">{ui("Pricing")}</a>
          <a href="#faq">{ui("FAQ")}</a>
        </nav>
        <div className="flex">
          <Languages />
          <ThemeButton compact />
          {(!publicDemo || hosted) && <a href="/owner">{ui("Sign in")}</a>}
          <a className="primary" href={hosted ? "/register" : "#request"}>
            {hosted
              ? ui("Create bakery")
              : publicDemo
                ? ui("Get started")
                : ui("Request a demo")}
          </a>
        </div>
      </header>
      <section className="pitch">
        <div>
          <small>{ui("For independent bakers in India")}</small>
          <h1>
            {hosted ? ui("From chat") : ui("More baking.")}
            <br />
            <em>{hosted ? ui("to cake.") : ui("Less typing.")}</em>
          </h1>
          <p>
            {ui(
              "Turn WhatsApp requests into priced cake options. Plan the bake, share a tracking link and see your margin before you say yes.",
            )}
          </p>
          <div className="flex">
            <a
              className="primary"
              href={hosted ? "/register" : publicDemo ? "#request" : "/"}
            >
              {hosted
                ? ui("Start a free workspace")
                : publicDemo
                  ? ui("Get Your Bakery Website")
                  : ui("Try the storefront")}{" "}
              <ArrowRight size={18} />
            </a>
            {publicDemo ? (
              hosted ? (
                <a href="/demo/#practice">{ui("Try dashboard")}</a>
              ) : (
                <a href="/demo/">{ui("Try the storefront")}</a>
              )
            ) : (
              <a href="#pricing">{ui("From ₹799 once")}</a>
            )}
          </div>
          {hosted && (
            <a className="storeExample" href="/demo/">
              {ui("Try the storefront")}
            </a>
          )}
          {publicDemo && !hosted && (
            <a href="#pricing" className="leadRates">
              {ui("Free private workspace · See optional services")}
            </a>
          )}
        </div>
        <div className="pitchPhoto">
          <img
            src={sample.cover}
            alt={ui("Celebration cake with fresh berries")}
          />
          <div>
            <MessageCircle size={22} />
            <div>
              <b>{ui("Order enquiry")}</b>
              <p>{ui("1 kg · Eggless · Saturday pickup")}</p>
            </div>
          </div>
        </div>
      </section>
      {hosted && (
        <section id="pilot" className="pilotIntro">
          <div>
            <small>{ui("First 10 bakers")} · ₹0</small>
            <h2>{ui("Start with a private menu")}</h2>
            <p>
              {ui("Publish up to")} {freeItems}{" "}
              {ui(
                "available items for free after approval. You confirm each order and pickup time.",
              )}
            </p>
          </div>
          <div className="pilotActions">
            <a href="/register" className="primary">
              {ui("Join the free pilot")} <ArrowRight size={17} />
            </a>
            <a href="mailto:bakeflowindia@gmail.com?subject=IcingDesk%20pilot">
              {ui("Contact support")}
            </a>
          </div>
        </section>
      )}
      {hosted && <Welcome sample={sample} api={api} />}
      {hosted && (
        <details className="tryMatch">
          <summary>{ui("Try a budget quote · No sign-up required")}</summary>
          <Match recipes={[]} />
        </details>
      )}
      <Walkthrough sample={sample} />
      <PackagePicker {...{ plan, publicDemo, hosted }} select={P} />
      {hosted && <Comparison />}
      <section className="faq" id="faq">
        <div>
          <small>{ui("Questions")}</small>
          <h2>{ui("Before you start")}</h2>
          {[
            [
              "Can customers book a slot themselves?",
              "They request a time. You decide whether to confirm. Connected menus can hide full dates based on confirmed bookings. For a standalone menu, update closed dates and export again.",
            ],
            [
              "Does the app read my WhatsApp?",
              "No. Customers review the message and send it themselves. If you use the owner workspace, paste the message to create a draft. Check the amount and availability before saving.",
            ],
            [
              "Can I keep my website?",
              "Yes. One-time packages include the website files. Publish them on your own host. WhatsApp and fresh availability require connectivity.",
            ],
            [
              "Who handles payments?",
              "Customers pay the bakery directly. IcingDesk membership is separate. Membership collections are paused during the beta. A request for a plan change never triggers a debit.",
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>{ui(q)}</summary>
              <p>{ui(a)}</p>
            </details>
          ))}
        </div>
        {publicDemo ? (
          <WebsiteEnquiry plan={plan} selectPlan={P} />
        ) : (
          <form
            id="request"
            onSubmit={async (e) => {
              e.preventDefault();
              B(true);
              try {
                await send("request", { name, contact, plan });
                G("Request saved in the admin inbox.");
                C("");
              } catch (err) {
                G(String(err));
              } finally {
                B(false);
              }
            }}
          >
            <h3>{ui("Request a demo")}</h3>
            <label>
              {ui("Bakery name")}
              <input
                value={name}
                required
                maxLength={120}
                onChange={(e) => N(e.target.value)}
              />
            </label>
            <label>
              {ui("Package")}
              <select
                aria-label={ui("Package")}
                value={plan}
                onChange={(e) => P(e.target.value)}
              >
                {plans.map((x: string) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              {ui("Email or WhatsApp number")}
              <input
                value={contact}
                maxLength={120}
                required
                onChange={(e) => C(e.target.value)}
              />
            </label>
            <button
              className="primary"
              disabled={busy || !name.trim() || !contact.trim()}
            >
              {busy ? ui("Saving…") : ui("Request demo")}
            </button>
            <output role="status">{note}</output>
            <p>
              {ui(
                "These details go to the platform admin for your demo. Requests over 30 days old are removed when the inbox is next opened.",
              )}
            </p>
            <a
              href={
                "mailto:?subject=IcingDesk%20demo&body=" +
                encodeURIComponent("I'd like to see " + plan + " for " + name)
              }
            >
              {ui("Or draft an email and add a recipient")}
            </a>
          </form>
        )}
      </section>
      {hosted && (
        <section id="privacy" className="faq">
          <small>{ui("Privacy and support")}</small>
          <p>
            {ui(
              "Only share tracking links with the intended customer. Links show status, date, time and loyalty progress for 30 days. Revoke a link in Orders to remove its feedback. Feedback is private unless permission is given and the bakery publishes it. Contact the bakery for removal. Baker stories require consent and review.",
            )}
          </p>
          <h2>{ui("How IcingDesk handles your data")}</h2>
          <p>
            {ui(
              "IcingDesk uses Cloudflare and Netlify to host menus, protect accounts, keep recovery copies and run the service. Enquiries go to Netlify Forms and the IcingDesk inbox. Your public menu can include your business phone, prices and collection details. Recently published information may appear on a backup menu for up to ten minutes.",
            )}
          </p>
          <p>
            {ui(
              "Keep customer details in the private workspace and record only what you need to fulfil orders. IcingDesk uses a sign-in cookie and stores payment references for verification. Never send passwords, card details, PINs or OTPs. A WhatsApp enquiry opens in WhatsApp for you to review and send.",
            )}
          </p>
          <p>
            {ui(
              "For account access, corrections, deletion requests, payment queries or cancellations, email",
            )}{" "}
            <a href="mailto:bakeflowindia@gmail.com">bakeflowindia@gmail.com</a>
            {ui(". Include your bakery ID, without customer information.")}
          </p>
        </section>
      )}
      {hosted && (
        <section id="terms" className="faq">
          <small>{ui("Private beta · Pending legal review")}</small>
          <h2>{ui("Terms of use")}</h2>
          <p>
            {ui(
              "Use a workspace you are authorised to manage. Publish only photos and information you can share. You are responsible for food safety, allergen information, final prices, delivery, and resolving customer complaints.",
            )}
          </p>
          <p>
            {ui(
              "An enquiry does not reserve a slot or confirm an order. Check the date, payment and details with your customer. We may pause unsafe or misleading menus. The service can be interrupted, so keep a private backup of your records.",
            )}
          </p>
          <p>
            {ui(
              "To leave, unpublish your menu and download your backup in Plan. Request account deletion from that workspace. We verify ownership before removal and confirm the scope, including recovery copies. Any separate WhatsApp chats or downloaded files remain under your control.",
            )}
          </p>
          <p>
            {ui("For feedback or help, write to")}{" "}
            <a href="mailto:bakeflowindia@gmail.com?subject=IcingDesk%20feedback">
              bakeflowindia@gmail.com
            </a>
            {ui(". Do not include passwords or customer records.")}
          </p>
        </section>
      )}
      <footer>
        {hosted && (
          <>
            <a href="/register">{ui("Create a bakery")}</a>
            <a href="/owner">{ui("Owner sign in")}</a>
            <a href="#privacy">{ui("Privacy and support")}</a>
            <a href="#terms">{ui("Terms of use")}</a>
          </>
        )}
        <a href={publicDemo ? "/demo/" : "/"}>{ui("Sample bakery")}</a>
        {!publicDemo && (
          <>
            <a href="/edit">{ui("Try the editor")}</a>
            <a href="/owner">{ui("Owner sign in")}</a>
          </>
        )}
      </footer>
    </main>
  );
}
