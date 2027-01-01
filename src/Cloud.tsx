import { ReviewTime } from "./Pilot";
import { ui } from "./locale";
import { Languages } from "./locale";
import { ThemeButton } from "./Theme";
import React, { useEffect, useState } from "react";
import QR from "qrcode";
import { workspacePlans, freeItems } from "./rules.mjs";
import { Membership } from "./Billing";
import {
  Copy,
  Download,
  Eye,
  EyeOff,
  ArrowRight,
  Store,
  QrCode,
  LockKeyhole,
  CircleCheck,
  CalendarDays,
} from "lucide-react";
import { today } from "./Management";
export const cloud = !!(window as any).bakeCloud;
export const publicSite =
  cloud &&
  ["bakeflowindia.netlify.app", "bakeflow.bakeflowindia.workers.dev"].includes(
    location.hostname,
  )
    ? "https://icingdesk.bakeflowindia.workers.dev"
    : location.origin;
export const endpoint = (op: string, id = "") =>
  ((window as any).bakeWorker
    ? "/api/workspace?op="
    : "/.netlify/functions/workspace?op=") +
  encodeURIComponent(op) +
  (id ? "&id=" + encodeURIComponent(id) : "");
const rupees = (v: number) =>
  "₹" + v.toLocaleString("en-IN", { maximumFractionDigits: 2 });
function RecoveryTools({ code, slug }: { code: string; slug: string }) {
  const [visible, show] = useState(false),
    [status, say] = useState("");
  useEffect(() => {
    const hide = () => {
      if (document.hidden) show(false);
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      say("Code copied. Paste it into your password manager.");
    } catch {
      show(true);
      say("Clipboard unavailable. Select the code above and copy it manually.");
    }
  }
  function download() {
    const contents = [
      ui("IcingDesk | Private account recovery"),
      ui("Account ID: ") + slug,
      ui("One-time code: ") + code,
      ui("Recover access: ") + publicSite + "/recover",
      "",
      ui("Keep this file private. A new code replaces the old one."),
    ].join("\r\n");
    const href = URL.createObjectURL(
      new Blob([contents], { type: "text/plain;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = href;
    a.download = "IcingDesk-recovery.txt";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 30000);
    say(
      "Download requested. Check your downloads and move the file somewhere private.",
    );
  }
  return (
    <div className="recoveryTools">
      <div className="privateCode">
        {visible ? (
          <code>{code}</code>
        ) : (
          <span>{ui("Code hidden for privacy")}</span>
        )}
        <button
          type="button"
          aria-expanded={visible}
          onClick={() => show(!visible)}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
          {visible ? ui("Hide code") : ui("Show code")}
        </button>
      </div>
      <div className="recoveryButtons">
        <button type="button" onClick={copy}>
          <Copy size={17} />
          {ui("Copy code")}
        </button>
        <button type="button" onClick={download}>
          <Download size={17} />
          {ui("Download .txt")}
        </button>
      </div>
      <p role="status">{ui(status)}</p>
      <p>
        {ui(
          "The file contains your ID and code in plain text. Avoid shared devices. You won’t see this code again after leaving.",
        )}
      </p>
    </div>
  );
}
export function Onboarding({ api, recover = false }: any) {
  const [busy, setBusy] = useState(false),
    [problem, report] = useState(""),
    [code, setCode] = useState(""),
    [slug, id] = useState("");
  const [saved, save] = useState(false);
  const [preview] = useState(() => {
    try {
      const v = JSON.parse(sessionStorage.getItem("icingdesk.preview") || "{}");
      return {
        name: typeof v.name === "string" ? v.name.slice(0, 60) : "",
        theme: ["Rose", "Pistachio", "Cocoa"].includes(v.theme)
          ? v.theme
          : "Rose",
      };
    } catch {
      return { name: "", theme: "Rose" };
    }
  });
  const via = new URLSearchParams(location.search).get("via");
  const address = publicSite + "/s/" + (slug || "your-bakery");
  return (
    <main className="desk cloudAuth">
      <header className="row">
        <a href="/">
          <img src="/logo.svg" alt="IcingDesk" width={158} />
        </a>
        <div className="flex">
          <Languages />
          <ThemeButton compact />
          <a href="/owner">{ui("Sign in →")}</a>
        </div>
      </header>
      <div className="cloudIntro">
        <section>
          <small>
            <Store size={18} /> {ui("Baker workspace")}
          </small>
          <h1>{recover ? ui("Recover access") : ui("Your bakery, online.")}</h1>
          <p>
            {recover
              ? ui(
                  "Use your private recovery code to replace your password and sign out every device.",
                )
              : ui(
                  "Set up your menu in private. Add your cakes, choose pickup times and set your delivery fees before anyone can order.",
                )}
          </p>
          {!recover && (
            <div className="addressCard">
              <small>{ui("Your storefront link")}</small>
              <b>{address}</b>
              <p>
                {ui(
                  "Only you can publish after IcingDesk approves your store. Creating a draft is free.",
                )}
              </p>
            </div>
          )}
        </section>
        {code ? (
          <section className="panel recovery">
            <small>
              <LockKeyhole size={17} /> {ui("Keep this private")}
            </small>
            <h2>{ui("Save your recovery code")}</h2>
            <p>
              {ui("Your account ID is")} <b>{slug}</b>
              {ui(
                ". Store this one-time code in your password manager. It replaces any previous code.",
              )}
            </p>
            <RecoveryTools slug={slug} code={code} />
            <label>
              <input
                type="checkbox"
                checked={saved}
                onChange={(e) => save(e.target.checked)}
              />
              {ui("I saved my ID and recovery code")}
            </label>
            <button
              className="primary"
              disabled={!saved}
              onClick={() => location.replace("/owner")}
            >
              {ui("Open workspace")} <ArrowRight size={17} />
            </button>
          </section>
        ) : (
          <form
            className="panel"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              const fields = Object.fromEntries(new FormData(e.currentTarget));
              setBusy(true);
              report("");
              try {
                const result = await api(recover ? "recover" : "register", {
                  ...fields,
                  consent: fields.consent === "yes",
                  via: fields.credit === "yes" ? via : undefined,
                });
                setCode(result.recovery);
                if (!recover) {
                  try {
                    sessionStorage.removeItem("icingdesk.preview");
                  } catch {}
                }
              } catch (err) {
                report(String(err));
              } finally {
                setBusy(false);
              }
            }}
          >
            <h2>
              {recover ? ui("Reset your password") : ui("Create a bakery")}
            </h2>
            {!recover && (
              <>
                <label>
                  {ui("Bakery name")}
                  <input
                    name="name"
                    defaultValue={preview.name}
                    autoComplete="organization"
                    required
                    maxLength={100}
                  />
                </label>
                <div className="two">
                  <label>
                    {ui("City")}
                    <input
                      name="city"
                      autoComplete="address-level2"
                      required
                      maxLength={80}
                    />
                  </label>
                  <label>
                    {ui("Menu theme")}
                    <select name="theme" defaultValue={preview.theme}>
                      <option value="Rose">{ui("Rose")}</option>
                      <option value="Pistachio">{ui("Pistachio")}</option>
                      <option value="Cocoa">{ui("Cocoa")}</option>
                    </select>
                  </label>
                </div>
              </>
            )}
            <label>
              {ui("Account ID")}
              <input
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="username"
                name="slug"
                pattern="[a-z][a-z0-9\-]{2,39}"
                title={ui(
                  "Start with a letter. Use 3–40 lowercase letters, numbers or hyphens.",
                )}
                value={slug}
                onChange={(e) => id(e.target.value.toLowerCase())}
                required
                maxLength={40}
                placeholder={ui("your-bakery")}
              />
            </label>
            {recover && (
              <label>
                {ui("Recovery code")}
                <input
                  name="code"
                  type="password"
                  autoComplete="off"
                  required
                  maxLength={100}
                />
              </label>
            )}
            <label>
              {recover ? ui("New password") : ui("Password")}
              <input
                name="password"
                type="password"
                minLength={12}
                maxLength={128}
                autoComplete="new-password"
                placeholder={ui("At least 12 characters")}
                required
              />
            </label>
            {!recover && (
              <>
                <p>
                  {ui(
                    "IcingDesk uses Cloudflare and Netlify to store your account, menu, private records and payment references. Platform admins can review your profile, verify billing and reset access. Publish only details intended for customers.",
                  )}{" "}
                  <a href="/#privacy" target="_blank" rel="noreferrer">
                    {ui("Privacy and support")}
                  </a>{" "}
                  ·{" "}
                  <a href="/#terms" target="_blank" rel="noreferrer">
                    {ui("Terms of use")}
                  </a>
                </p>
                {via && /^[a-z][a-z0-9-]{2,39}$/.test(via) && (
                  <label>
                    <input type="checkbox" name="credit" value="yes" />@{via}{" "}
                    {ui(
                      "with this referral. Only signup and first publication counts are shared.",
                    )}
                  </label>
                )}
                <label>
                  <input name="consent" type="checkbox" value="yes" required />
                  {ui("I agree to this use of my information.")}
                </label>
              </>
            )}
            {problem && <p role="alert">{ui(problem)}</p>}
            <button disabled={busy} className="primary">
              {busy
                ? ui("Saving…")
                : recover
                  ? ui("Reset password")
                  : ui("Create private workspace")}{" "}
              <ArrowRight size={16} />
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
export const requestLabel = (r: any) =>
  r?.kind === "publish"
    ? ui("Menu approval")
    : r?.kind === "plan"
      ? ui("Change to ") + r.plan
      : ui("Account deletion");
function ReviewRequest({ a, api, update, menu = false }: any) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function send(kind: string, extra: any = {}) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await api("request-review", {
        slug: a.slug,
        revision: a.revision,
        kind,
        ...extra,
      });
      update({ ...a, ...result });
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  if (a.request)
    return (
      <div className="reviewBox">
        {a.request.kind === "publish" ? (
          <ReviewTime date={a.request.at} />
        ) : (
          <p role="status">
            <b>
              {requestLabel(a.request)} {ui("requested")}
            </b>{" "}
            · {a.request.at}
          </p>
        )}
        <p>
          {ui("Refresh to check for updates. Questions?")}{" "}
          <a href="mailto:bakeflowindia@gmail.com">{ui("Contact support")}</a>.
        </p>
        <button disabled={busy} onClick={() => send("withdraw")}>
          {ui("Withdraw request")}
        </button>
        {error && <p role="alert">{ui(error)}</p>}
      </div>
    );
  return (
    <div className="reviewBox">
      {menu ? (
        <>
          <p>
            {ui(
              "We’ll review your menu and WhatsApp number. You decide when to publish.",
            )}
          </p>
          <p>
            {ui(
              "Check back in two days. Contact support if you are still waiting.",
            )}
          </p>
          <button
            className="primary"
            disabled={busy}
            onClick={() => send("publish")}
          >
            {ui("Request menu approval")}
          </button>
        </>
      ) : (
        <>
          <details>
            <summary>{ui("Request a plan change")}</summary>
            <p>
              {ui(
                "This sends a request for review. It does not change access or authorise a payment.",
              )}
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send("plan", {
                  plan: new FormData(e.currentTarget).get("plan"),
                });
              }}
            >
              <label>
                {ui("Requested plan")}
                <select name="plan">
                  {workspacePlans
                    .filter((p) => p !== a.plan)
                    .map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                </select>
              </label>
              <button disabled={busy}>{ui("Send plan request")}</button>
            </form>
          </details>
          <details>
            <summary>{ui("Request account deletion")}</summary>
            <p>
              {ui(
                "Download a backup first. We’ll confirm ownership and the scope of removal before deleting anything. This request can be withdrawn until we process it.",
              )}
            </p>
            {a.published ? (
              <p>{ui("Unpublish from Overview first.")}</p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = e.currentTarget;
                  const password = new FormData(f).get("password");
                  f.reset();
                  send("delete", { password });
                }}
              >
                <label>
                  {ui("Confirm your password")}
                  <input
                    required
                    name="password"
                    type="password"
                    maxLength={128}
                    autoComplete="current-password"
                  />
                </label>
                <button disabled={busy}>{ui("Send deletion request")}</button>
              </form>
            )}
          </details>
        </>
      )}
      {error && <p role="alert">{ui(error)}</p>}
    </div>
  );
}
export function AccessPanel({
  a,
  api,
  update,
  edit,
  share,
  tr = (s: string) => s,
}: any) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const ready = !!a.b.phone && a.b.products.some((p: any) => p.available);
  const expired = a.expiry && a.expiry < today();
  async function publish() {
    setBusy(true);
    setError("");
    try {
      const result = await api("publish", {
        slug: a.slug,
        revision: a.revision,
        publish: !a.published,
      });
      update({ ...a, ...result });
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel launch">
      <details className="pilotSteps">
        <summary>{ui("Pilot checklist")}</summary>
        <ol>
          <li>
            {ui(
              "Preview your menu on a phone. Check the photo, price, allergens and pickup hours.",
            )}
          </li>
          <li>
            {ui(
              "We’ll review your menu and WhatsApp number. You decide when to publish.",
            )}
          </li>
          <li>
            {ui(
              "Confirm the first order with your customer and check any advance in your bank.",
            )}
          </li>
          <li>
            {ui("After delivery, ask for feedback and save a private backup.")}
          </li>
        </ol>
        <a href="mailto:bakeflowindia@gmail.com?subject=IcingDesk%20pilot%20feedback">
          {ui("Send pilot feedback")}
        </a>
      </details>
      <div className="row">
        <div>
          <small>
            <Store size={16} />
            {tr(a.live ? "Public storefront" : "Private storefront")}
          </small>
          <h3>
            {a.live
              ? tr("Your menu is live")
              : !ready
                ? tr("Finish your menu")
                : expired
                  ? ui("Renew to reopen your shop")
                  : !a.approved
                    ? a.request?.kind === "publish"
                      ? ui("Menu approval requested")
                      : ui("Ready for review")
                    : ui("Ready to publish")}
          </h3>
        </div>
        <div className="tabs">
          {!ready && (
            <button className="primary" onClick={edit}>
              {tr("Set up store")} <ArrowRight size={16} />
            </button>
          )}
          {a.live && (
            <button onClick={share}>
              <QrCode size={17} />
              {tr("Share menu")}
            </button>
          )}
          {(a.published || (a.approved && ready && !expired)) && (
            <button disabled={busy} onClick={publish}>
              {a.published ? ui("Unpublish") : ui("Publish menu")}
            </button>
          )}
        </div>
      </div>
      {a.live ? (
        <a href={publicSite + "/s/" + a.slug}>
          {publicSite}/s/{a.slug} ↗
        </a>
      ) : (
        <>
          <div className="steps">
            {[
              [!!a.b.phone, "WhatsApp number"],
              [a.b.products.some((p: any) => p.available), "Available item"],
              [a.approved, "IcingDesk approval"],
            ].map(([ok, title]) => (
              <span key={title as string} className={ok ? "done" : ""}>
                {ok ? (
                  <CircleCheck size={15} aria-label={ui("Done")} />
                ) : (
                  <span className="todoRing" aria-label={ui("To do")} />
                )}
                {ui(title as string)}
              </span>
            ))}
          </div>
          {a.plan === "Free" && (
            <p>
              {ui("Free pilot ·")}{" "}
              {a.b.products.filter((p: any) => p.available).length} {ui("of")}{" "}
              {freeItems} {ui("available items")}
            </p>
          )}
          {a.request || (!a.approved && ready) ? (
            <ReviewRequest {...{ a, api, update }} menu />
          ) : (
            <p>
              {a.approved
                ? ui(
                    "Publishing makes your menu, business phone and pickup details public.",
                  )
                : ui(
                    "Add your WhatsApp number and one item to request a review here.",
                  )}
            </p>
          )}
        </>
      )}
      {error && <p role="alert">{ui(error)}</p>}
    </section>
  );
}
export function Plan({ a, api, update }: any) {
  const [error, report] = useState(""),
    [busy, setBusy] = useState(false);
  const active =
    a.subscription &&
    !["completed", "cancelled", "expired"].includes(a.subscription);
  const amount = ({ Basic: 199, Professional: 399, Business: 699 } as any)[
    a.plan
  ];
  const expired = a.expiry && a.expiry < today();
  async function change(cancel: boolean) {
    if (
      !confirm(
        cancel
          ? ui(
              "Cancel future renewals immediately? The recorded expiry stays unchanged.",
            )
          : ui(
              "Open Razorpay to review and authorize 12 monthly payments of ",
            ) +
              rupees(amount) +
              ui("? You can cancel future renewals here."),
      )
    )
      return;
    setBusy(true);
    try {
      const result = await api(cancel ? "cancel-subscription" : "subscribe", {
        slug: a.slug,
        revision: a.revision,
        accept: true,
      });
      if (result.url) location.assign(result.url);
      else location.reload();
    } catch (e) {
      report(String(e));
      setBusy(false);
    }
  }
  return (
    <section className="panel launch">
      <small>
        <CalendarDays size={16} />
        {ui("Membership")}
      </small>
      <h3>
        {a.plan}
        {a.plan === "Free"
          ? ui(" · Private beta")
          : amount
            ? " · " + rupees(amount) + ui(" / month")
            : ui(" · One-time setup")}
      </h3>
      <p>
        {a.expiry
          ? (expired ? ui("Expired ") : ui("Valid through ")) +
            a.expiry +
            ui(" IST. ")
          : ui("No expiry set. ")}
        {active
          ? ui("Subscription status · ") + a.subscription
          : ui("Automatic renewal is off.")}
      </p>
      <p>
        {ui(
          "A lapsed plan pauses the public menu. You keep access to your records unless your account is suspended.",
        )}
      </p>
      {amount && !active && !a.billing && !a.merchant ? (
        <p>
          {ui(
            "Listed service price only. No automatic charge or payment is due here.",
          )}
        </p>
      ) : null}
      {a.billing && active && a.subscriptionUrl && (
        <a className="primary" href={a.subscriptionUrl}>
          {ui("Continue on Razorpay")}
        </a>
      )}
      {a.billing && (active || !a.expiry || expired) && (
        <button disabled={busy} onClick={() => change(active)}>
          {active ? ui("Cancel subscription") : ui("Set up monthly renewal")}
        </button>
      )}
      {!active && !a.billing && <Membership a={a} api={api} amount={amount} />}
      {a.plan === "Free" && (
        <p>
          {ui("No payment required. Publish up to")} {freeItems}{" "}
          {ui(
            "available items after approval. You can keep other products private.",
          )}
        </p>
      )}
      <ReviewRequest {...{ a, api, update }} />
      <p>
        <a href="/#terms" target="_blank" rel="noreferrer">
          {ui("Terms of use")}
        </a>{" "}
        ·{" "}
        <a href="mailto:bakeflowindia@gmail.com?subject=IcingDesk%20feedback">
          {ui("Help and feedback")}
        </a>
      </p>
      {error && <p role="alert">{ui(error)}</p>}
      <h3>{ui("Payments recorded")}</h3>
      {a.payments.length ? (
        a.payments.map((x: any, i: number) => (
          <p key={i}>
            {x.date} · {rupees(x.amount)}
          </p>
        ))
      ) : (
        <p>{ui("No payments recorded yet.")}</p>
      )}
    </section>
  );
}
export function PaymentRequest({ order, bakery }: any) {
  const [vpa, setVpa] = useState(""),
    [qr, setQr] = useState(""),
    [error, report] = useState("");
  const due = Math.max(0, Math.round(100 * (order.amount - order.paid)));
  const half = Math.max(
    0,
    Math.ceil(order.amount * 50) - Math.round(order.paid * 100),
  );
  const [value, setValue] = useState((due / 100).toFixed(2));
  const amount = Math.round(Number(value) * 100);
  const id = vpa.trim();
  const valid =
    /^[a-zA-Z0-9._-]{2,128}@[a-zA-Z][a-zA-Z0-9]{1,63}$/.test(id) &&
    amount > 0 &&
    amount <= due &&
    /^\d+(\.\d{1,2})?$/.test(value);
  const uri =
    "upi://pay?pa=" +
    encodeURIComponent(id) +
    "&pn=" +
    encodeURIComponent(bakery.slice(0, 50)) +
    "&am=" +
    (amount / 100).toFixed(2) +
    "&cu=INR&tn=" +
    encodeURIComponent(order.ref || "Bakery order");
  useEffect(() => {
    let active = true;
    setQr("");
    report("");
    if (valid)
      QR.toDataURL(uri, { width: 640, margin: 4, errorCorrectionLevel: "M" })
        .then((r) => {
          if (active) setQr(r);
        })
        .catch(() => report(ui("Could not generate QR.")));
    return () => {
      active = false;
    };
  }, [uri, valid]);
  return (
    <div className="collect">
      <p>
        {order.name} {ui("· Due")} <b>{rupees(due / 100)}</b>
      </p>
      <div className="tabs">
        {half > 0 && (
          <button onClick={() => setValue((half / 100).toFixed(2))}>
            {ui("Reach 50% advance")}
          </button>
        )}
        <button onClick={() => setValue((due / 100).toFixed(2))}>
          {ui("Full balance")}
        </button>
      </div>
      <label>
        {ui("Request amount (₹)")}
        <input
          type="number"
          min="0.01"
          max={due / 100}
          step="0.01"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      <label>
        {ui("Bakery UPI ID")}
        <input
          value={vpa}
          autoComplete="off"
          spellCheck={false}
          placeholder="bakery@bank"
          onChange={(e) => setVpa(e.target.value)}
        />
      </label>
      <p>
        {ui(
          "This ID stays on this device. Confirm the recipient in the payment app before paying. Only record money received after checking your bank.",
        )}
      </p>
      {qr && valid ? (
        <>
          <img width="230" src={qr} alt={ui("UPI payment request")} />
          <b>
            {rupees(amount / 100)} · {id}
          </b>
          <a className="primary" download="bakery-payment.png" href={qr}>
            {ui("Save payment QR")}
          </a>
        </>
      ) : (
        vpa && <p role="alert">{ui("Check the UPI ID and amount due.")}</p>
      )}
      {error && <p>{ui(error)}</p>}
    </div>
  );
}
