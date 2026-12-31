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
import { plans, cakePrice } from "./rules.mjs";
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
        <small>Interactive example</small>
        <h2>See what lands in your inbox.</h2>
        <p>
          Change the weight or delivery choice. Then see how the baker turns the
          message into a draft.
        </p>
        <div className="demoItem">
          <img src={cake.pic} alt="Chocolate cake" />
          <div>
            <b>{cake.name}</b>
            <p>Eggless · Birthday</p>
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
              {x} kg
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
            Pickup
          </button>
          <button
            aria-pressed={delivery}
            onClick={() => {
              D(true);
              show(false);
            }}
          >
            <Truck size={16} />
            Delivery +{price(sample.fee)}
          </button>
        </div>
      </div>
      <div className="mock">
        <small>
          {draft ? <ClipboardCheck size={18} /> : <MessageCircle size={18} />}
          {draft ? "Owner draft" : "WhatsApp preview"}
        </small>
        {draft ? (
          <>
            <h3>Enquiry</h3>
            <p>
              {cake.name} · {kg} kg
              <br />
              Eggless · Birthday · {delivery ? "Delivery" : "Pickup"}
            </p>
            <div className="row">
              Estimate <b>{price(amount)}</b>
            </div>
            <div className="row">
              Received <b>₹0</b>
            </div>
            <p>
              Check the estimate before saving. Confirm only once you are ready.
            </p>
          </>
        ) : (
          <>
            <p>
              Hello Butter &amp; Bloom! Can you make a {kg} kg eggless{" "}
              {cake.name} cake for a birthday?
            </p>
            <p>“Happy birthday, Asha!”</p>
            <p className="flex">
              <CalendarDays size={17} />
              {delivery ? "Delivery" : "Pickup"} · Saturday · 4 pm
            </p>
            <div className="row">
              Estimated total <b>{price(amount)}</b>
            </div>
          </>
        )}
        <button className="primary" onClick={() => show(!draft)}>
          {draft ? "Back to preview" : "Preview imported draft"}{" "}
          <ArrowRight size={17} />
        </button>
        <span>Illustration only. No message is sent or saved.</span>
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
            Enquiry sent
          </h3>
          <p>
            Thanks for telling us about your bakery. We’ll reply by email with
            the next steps.
          </p>
          <a className="primary" href="/demo/">
            Explore the sample bakery <ArrowRight size={18} />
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
              Leave this blank
              <input name="bot-field" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <small>Free enquiry</small>
          <h3 id="enquiryTitle">Get your bakery website</h3>
          <p className="leadIntro">
            Tell us about your menu. We’ll suggest a setup and send you a quote
            by email.
          </p>
          <fieldset disabled={busy}>
            <label>
              Bakery name
              <input
                name="bakery"
                autoComplete="organization"
                placeholder="Your bakery or brand"
                required
                maxLength={100}
                pattern=".*\S.*"
                title="Enter the name of your bakery"
              />
            </label>
            <label>
              Reply email
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                maxLength={254}
                placeholder="you@example.com"
                pattern=".+@.+\..+"
                title="Enter your full email address"
              />
            </label>
            <label>
              Package
              <select
                name="package"
                value={plan}
                onChange={(e) => selectPlan(e.target.value)}
              >
                <option>{undecided}</option>
                {[3, 4, 5, 0, 1, 2].map((i) => (
                  <option key={i} value={plans[i]}>
                    {plans[i]} · {price(rates[i])}{" "}
                    {i < 3 ? "per month" : "once"}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Message <span>(optional)</span>
              <textarea
                name="message"
                rows={3}
                maxLength={750}
                placeholder="How many items do you sell? What would you like customers to do on your site?"
              />
            </label>
          </fieldset>
          <p>
            Netlify stores your enquiry and emails it to IcingDesk so we can
            reply. Please leave out customer and payment details.
          </p>
          {status === "error" && (
            <p role="alert">
              We couldn’t confirm delivery. Your details are still here. Check
              your connection and try again, or email{" "}
              <a href="mailto:bakeflowindia@gmail.com">
                bakeflowindia@gmail.com
              </a>
              .
            </p>
          )}
          <button type="submit" className="primary" disabled={busy}>
            {busy ? "Sending…" : "Send enquiry"} <ArrowRight size={18} />
          </button>
        </form>
      )}
    </section>
  );
}

export function Business({ sample, send, publicDemo = false }: any) {
  const hosted = !!(window as any).bakeCloud;
  const [recurring, R] = useState(false),
    [plan, P] = useState(publicDemo ? undecided : "Starter"),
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
          <a href="#walkthrough">How it works</a>
          <a href="#pricing">Pricing</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="flex">
          <ThemeButton compact />
          {(!publicDemo || hosted) && <a href="/owner">Sign in</a>}
          <a className="primary" href={hosted ? "/register" : "#request"}>
            {hosted
              ? "Create bakery"
              : publicDemo
                ? "Get started"
                : "Request a demo"}
          </a>
        </div>
      </header>
      <section className="pitch">
        <div>
          <small>For independent bakers in India</small>
          <h1>
            More baking.
            <br />
            <em>Less typing.</em>
          </h1>
          <p>
            Share your cake menu on WhatsApp. Turn enquiries into orders, plan
            pickups and see what each recipe earns.
          </p>
          <div className="flex">
            <a
              className="primary"
              href={hosted ? "/register" : publicDemo ? "#request" : "/"}
            >
              {hosted
                ? "Start a free workspace"
                : publicDemo
                  ? "Get Your Bakery Website"
                  : "Try the storefront"}{" "}
              <ArrowRight size={18} />
            </a>
            {publicDemo ? (
              <a href="/demo/">Try the storefront</a>
            ) : (
              <a href="#pricing">From ₹799 once</a>
            )}
          </div>
          {publicDemo && (
            <a href="#pricing" className="leadRates">
              Free private workspace · See optional services
            </a>
          )}
        </div>
        <div className="pitchPhoto">
          <img src={sample.cover} alt="Celebration cake with fresh berries" />
          <div>
            <MessageCircle size={22} />
            <div>
              <b>Order enquiry</b>
              <p>1 kg · Eggless · Saturday pickup</p>
            </div>
          </div>
        </div>
      </section>
      {hosted && (
        <details className="tryMatch">
          <summary>Try a budget quote · No sign-up required</summary>
          <Match recipes={[]} />
        </details>
      )}
      <Walkthrough sample={sample} />
      <section id="pricing">
        <small>Pilot pricing</small>
        {hosted && (
          <p>
            Set up a free workspace. After review, publish up to eight available
            items. The services below are optional. Online membership payments
            are paused.
          </p>
        )}
        <div className="row">
          <h2>Choose your setup.</h2>
          <div className="choice">
            <button aria-pressed={!recurring} onClick={() => R(false)}>
              One-time menu
            </button>
            <button aria-pressed={recurring} onClick={() => R(true)}>
              Monthly support
            </button>
          </div>
        </div>
        <p>
          {recurring
            ? hosted
              ? "Monthly support for your bakery workspace. Send an enquiry to agree on setup and renewal. No automatic charge on signup."
              : "Proposed support plans for an existing menu. No automatic billing or cloud dashboard included."
            : "Every package includes a standalone menu file, WhatsApp enquiries and a QR code. Domain and hosting are separate."}
        </p>
        <div className="plans">
          {[0, 1, 2].map((n) => {
            const i = n + (recurring ? 0 : 3),
              title = plans[i];
            return (
              <section key={title}>
                <b>{title}</b>
                <h3>
                  {price(rates[i])}
                  <span>{recurring ? " / month" : " once"}</span>
                </h3>
                {packages[i].map((x) => (
                  <p key={x}>
                    <Check size={17} />
                    {x}
                  </p>
                ))}
                <a href="#request" onClick={() => P(title)}>
                  {publicDemo ? "Enquire about" : "Explore"} {title}{" "}
                  <ArrowRight size={16} />
                </a>
              </section>
            );
          })}
        </div>
      </section>
      <section className="faq" id="faq">
        <div>
          <small>Questions</small>
          <h2>Before you start</h2>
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
              <summary>{q}</summary>
              <p>{a}</p>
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
            <h3>Request a demo</h3>
            <label>
              Bakery name
              <input
                value={name}
                required
                maxLength={120}
                onChange={(e) => N(e.target.value)}
              />
            </label>
            <label>
              Package
              <select
                aria-label="Package"
                value={plan}
                onChange={(e) => P(e.target.value)}
              >
                {plans.map((x: string) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Email or WhatsApp number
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
              {busy ? "Saving…" : "Request demo"}
            </button>
            <output role="status">{note}</output>
            <p>
              These details go to the platform admin for your demo. Requests
              over 30 days old are removed when the inbox is next opened.
            </p>
            <a
              href={
                "mailto:?subject=IcingDesk%20demo&body=" +
                encodeURIComponent("I'd like to see " + plan + " for " + name)
              }
            >
              Or draft an email and add a recipient
            </a>
          </form>
        )}
      </section>
      {hosted && (
        <section id="privacy" className="faq">
          <small>Privacy and support</small>
          <h2>How IcingDesk handles your data</h2>
          <p>
            IcingDesk uses Cloudflare and Netlify to host menus, protect
            accounts, keep recovery copies and run the service. Enquiries go to
            Netlify Forms and the IcingDesk inbox. Your public menu can include
            your business phone, prices and collection details. Recently
            published information may appear on a backup menu for up to ten
            minutes.
          </p>
          <p>
            Keep customer details in the private workspace and record only what
            you need to fulfil orders. IcingDesk uses a sign-in cookie and
            stores payment references for verification. Never send passwords,
            card details, PINs or OTPs. A WhatsApp enquiry opens in WhatsApp for
            you to review and send.
          </p>
          <p>
            For account access, corrections, deletion requests, payment queries
            or cancellations, email{" "}
            <a href="mailto:bakeflowindia@gmail.com">bakeflowindia@gmail.com</a>
            . Include your bakery ID, without customer information.
          </p>
        </section>
      )}
      {hosted && (
        <section id="terms" className="faq">
          <small>Private beta · Pending legal review</small>
          <h2>Terms of use</h2>
          <p>
            Use a workspace you are authorised to manage. Publish only photos
            and information you can share. You are responsible for food safety,
            allergen information, final prices, delivery, and resolving customer
            complaints.
          </p>
          <p>
            An enquiry does not reserve a slot or confirm an order. Check the
            date, payment and details with your customer. We may pause unsafe or
            misleading menus. The service can be interrupted, so keep a private
            backup of your records.
          </p>
          <p>
            To leave, unpublish your menu and download your backup in Plan.
            Request account deletion from that workspace. We verify ownership
            before removal and confirm the scope, including recovery copies. Any
            separate WhatsApp chats or downloaded files remain under your
            control.
          </p>
          <p>
            For feedback or help, write to{" "}
            <a href="mailto:bakeflowindia@gmail.com?subject=IcingDesk%20feedback">
              bakeflowindia@gmail.com
            </a>
            . Do not include passwords or customer records.
          </p>
        </section>
      )}
      <footer>
        {hosted && (
          <>
            <a href="/register">Create a bakery</a>
            <a href="/owner">Owner sign in</a>
            <a href="#privacy">Privacy and support</a>
            <a href="#terms">Terms of use</a>
          </>
        )}
        <a href={publicDemo ? "/demo/" : "/"}>Sample bakery</a>
        {!publicDemo && (
          <>
            <a href="/edit">Try the editor</a>
            <a href="/owner">Owner sign in</a>
          </>
        )}
      </footer>
    </main>
  );
}
