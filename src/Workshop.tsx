import { separateDelivery, customerDetails } from "./fulfilment.mjs";
import { ui } from "./locale";
import React, { useEffect, useRef, useState } from "react";
import { Languages } from "./locale";
import QR from "qrcode";
import { today } from "./Management";
import { capacity, orderCost } from "./production.mjs";
import { booked, available } from "./fulfilment.mjs";
import { ThemeButton } from "./Theme";
import "./workshop.css";
const money = (n: number) =>
  "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
export function FileButton({ name, text, label, csv = false }: any) {
  return (
    <button
      type="button"
      onClick={() => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
          new Blob([csv ? "\uFEFF" + text : text], {
            type: csv ? "text/csv;charset=utf-8" : "text/plain;charset=utf-8",
          }),
        );
        a.download = name + (csv ? ".csv" : ".txt");
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      }}
    >
      {ui(label)}
    </button>
  );
}
export function LinkCard({ link, label }: any) {
  const [qr, Q] = useState(""),
    [status, S] = useState("");
  useEffect(() => {
    let ok = true;
    Q("");
    S("");
    QR.toDataURL(link, { width: 400, margin: 4 })
      .then((x) => {
        if (ok) Q(x);
      })
      .catch(() => {
        if (ok) S("Share the link instead.");
      });
    return () => {
      ok = false;
    };
  }, [link]);
  return (
    <div className="passLink">
      <a href={link} target="_blank" rel="noreferrer">
        {ui(label)} ↗
      </a>
      <input
        aria-label={label + ui(" URL")}
        onFocus={(e) => e.target.select()}
        readOnly
        value={link}
      />
      <div className="tabs">
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              S("Copied");
            } catch {
              S("Select the link and copy it manually.");
            }
          }}
        >
          {ui("Copy link")}
        </button>
        {qr && (
          <a download="IcingDesk-QR.png" href={qr}>
            {ui("Download QR")}
          </a>
        )}
      </div>
      <output>{status}</output>
      {qr && <PrintSheet text={label + " · IcingDesk\n"} image={qr} />}
      {qr && <img src={qr} width="168" alt={label + ui(" QR")} />}
    </div>
  );
}
export function PassTools({ a, o, save, site, api, update }: any) {
  const [msg, S] = useState(""),
    [busy, B] = useState(false),
    [show, V] = useState(false);
  const info = a.links?.[o.ticket],
    feedback = info?.feedback;
  async function run(f: any) {
    B(true);
    S("");
    try {
      await f();
    } catch (e) {
      S(String(e));
    } finally {
      B(false);
    }
  }
  return (
    <details className="workPanel" onToggle={(e) => V(e.currentTarget.open)}>
      <summary>
        {ui("Customer tracking & feedback")}{" "}
        {feedback ? "· " + feedback.stars + "/5" : ""}
      </summary>
      <p>
        {ui(
          "Anyone with this link can see order status, handover date, time and loyalty balance for 30 days. Verify the customer and phone before sharing. Share privately.",
        )}
      </p>
      {show && info?.until > Date.now() && (
        <>
          <LinkCard
            label={ui("Track order & leave feedback")}
            link={site + "/owner#track=" + a.slug + "." + o.ticket}
          />
          <p>
            {ui("Expires")} {new Date(info.until).toLocaleDateString("en-IN")}
            {ui(". Feedback opens after delivery.")}
          </p>
        </>
      )}
      {feedback && (
        <>
          <blockquote>{feedback.text}</blockquote>
          {feedback.consent ? (
            <button
              disabled={busy}
              onClick={() =>
                run(async () =>
                  update({
                    ...a,
                    ...(await api("moderate", {
                      ticket: o.ticket,
                      show: !feedback.show,
                    })),
                  }),
                )
              }
            >
              {feedback.show
                ? ui("Hide review")
                : ui("Publish anonymous review")}
            </button>
          ) : (
            <p>{ui("Private feedback only")}</p>
          )}
        </>
      )}
      {o.ticket ? (
        <button
          disabled={busy}
          onClick={() => {
            if (confirm(ui("Revoke this link and remove its feedback?")))
              run(() => save(undefined));
          }}
        >
          {ui("Revoke link")}
        </button>
      ) : (
        <button
          disabled={busy}
          onClick={() => run(() => save(crypto.randomUUID()))}
        >
          {ui("Create private link")}
        </button>
      )}
      <output>{msg}</output>
    </details>
  );
}
export function Tracking({ api }: any) {
  const [data, D] = useState<any>(),
    [msg, S] = useState(""),
    [busy, B] = useState(false);
  const [stamp, updated] = useState(""),
    [auto, toggle] = useState(false);
  const [slug, ticket] = location.hash.slice(7).split(".");
  async function load(f?: HTMLFormElement) {
    B(true);
    S("");
    try {
      const fields = f ? new FormData(f) : null;
      D(
        await api(f ? "feedback" : "track", {
          slug,
          ticket,
          ...(fields
            ? {
                stars: Number(fields.get("stars")),
                text: fields.get("text"),
                consent: fields.has("consent"),
              }
            : {}),
        }),
      );
      updated(new Date().toLocaleTimeString());
    } catch (e) {
      updated("");
      D(null);
      S(String(e));
    } finally {
      B(false);
    }
  }
  useEffect(() => {
    document.title = "Private order · IcingDesk";
    load();
    const reload = () => location.reload();
    window.addEventListener("hashchange", reload);
    return () => window.removeEventListener("hashchange", reload);
  }, []);
  useEffect(() => {
    if (!auto || busy || !data || data.status === "Delivered") return;
    const id = setInterval(() => {
      if (!document.hidden) load();
    }, 60000);
    return () => clearInterval(id);
  }, [auto, busy, data]);
  const l = data?.loyalty;
  return (
    <main className="desk tracker">
      <div className="row">
        <small>{ui("Private order · IcingDesk")}</small>
        <Languages />
        <ThemeButton compact />
      </div>
      {data && (
        <>
          <section className="panel">
            <h1>{data.bakery}</h1>
            <h2>{ui(data.status)}</h2>
            <p>
              {ui("Handover ·")} {data.date} {data.time} IST
            </p>
            <p>
              {ui(
                "Anyone with this link can see the status and submit feedback after delivery. Keep it private. Contact the bakery for changes or review removal.",
              )}
            </p>
            <p>
              {ui("Last checked at")} {stamp}{" "}
              {ui("on this device. Refresh for the latest status.")}
            </p>
            {data.status !== "Delivered" && (
              <label>
                <input
                  type="checkbox"
                  checked={auto}
                  onChange={(e) => toggle(e.target.checked)}
                />
                {ui("Refresh every minute while open")}
              </label>
            )}
          </section>
          {l && (
            <section className="panel loyalty">
              <small>{ui("My loyalty card")}</small>
              <p>
                {ui(
                  "Orders on a shared phone number may count together. Confirm the reward with your baker before redeeming.",
                )}
              </p>
              <h2>
                {l.available} {ui("rewards available")}
              </h2>
              <progress max={l.step} value={l.stamps} />
              <p>
                {l.stamps} {ui("of")} {l.step}{" "}
                {ui(
                  "deliveries toward your next reward. Ask the bakery to redeem.",
                )}
              </p>
            </section>
          )}
          {data.rated ? (
            <p>{ui("Thank you for your feedback.")}</p>
          ) : data.status === "Delivered" ? (
            <form
              className="panel"
              onSubmit={(e) => {
                e.preventDefault();
                load(e.currentTarget);
              }}
            >
              <h2>{ui("How was your order?")}</h2>
              <label>
                {ui("Rating")}
                <select name="stars" required defaultValue="">
                  <option value="">{ui("Select a rating")}</option>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} / 5
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {ui("Feedback · no personal information")}
                <textarea name="text" required maxLength={300} />
              </label>
              <label>
                <input type="checkbox" name="consent" />{" "}
                {ui(
                  "Allow the bakery to display this review anonymously on its menu",
                )}
              </label>
              <button className="primary" disabled={busy}>
                {ui("Submit feedback")}
              </button>
            </form>
          ) : null}
        </>
      )}
      <p role="status">{busy ? ui("Checking…") : msg}</p>
      <button disabled={busy} onClick={() => load()}>
        {ui("Refresh status")}
      </button>
    </main>
  );
}
export function Poster({ b, link }: any) {
  const [height, resize] = useState(1350),
    [qr, show] = useState(false);
  const [product, P] = useState(0),
    [headline, H] = useState(ui("Festival specials")),
    [offer, O] = useState(ui("Pre-order your favourites")),
    [tone, T] = useState("#76233e"),
    [err, E] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null),
    item = b.products[product],
    photo = item?.pic || b.cover;
  useEffect(() => {
    const c = canvas.current!,
      ctx = c.getContext("2d")!,
      im = new Image();
    let valid = true;
    function draw() {
      if (!valid) return;
      ctx.fillStyle = tone;
      ctx.fillRect(0, 0, 1080, height);
      ctx.save();
      ctx.translate(0, (height - 1350) / 2);
      if (im.naturalWidth) {
        const k = Math.max(1080 / im.width, 730 / im.height);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 160, 1080, 730);
        ctx.clip();
        ctx.drawImage(
          im,
          (1080 - im.width * k) / 2,
          160 + (730 - im.height * k) / 2,
          im.width * k,
          im.height * k,
        );
        ctx.restore();
      }
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff6ec";
      function line(s: string, y: number, size: number, face = "DM Sans") {
        ctx.font = size + "px " + face;
        ctx.fillText(s, 540, y, 950);
      }
      line(b.name, 105, 60, "Fraunces");
      line(headline, 1010, 88, "Fraunces");
      line(
        item
          ? item.name + " · " + money(item.price) + " / " + item.unit
          : b.city,
        1110,
        50,
      );
      line(offer, 1200, 42);
      line(b.phone ? "WhatsApp · " + b.phone : b.city, 1290, 40);
      ctx.restore();
      if (qr && link)
        QR.toCanvas(link, { width: 220, margin: 4 })
          .then((tile) => {
            if (valid) ctx.drawImage(tile, 830, 630 + (height - 1350) / 2);
          })
          .catch(() => E("Unable to create menu QR."));
    }
    im.onload = draw;
    im.onerror = () => E("Choose another photo.");
    im.src = photo;
    document.fonts.ready.then(draw);
    return () => {
      valid = false;
    };
  }, [photo, headline, offer, tone, item, b, height, link, qr]);
  return (
    <div className="poster">
      <div>
        <label>
          {ui("Layout")}
          <select value={height} onChange={(e) => resize(+e.target.value)}>
            <option value={1350}>{ui("Feed · 4:5")}</option>
            <option value={1920}>{ui("Story · 9:16")}</option>
          </select>
        </label>
        {link && (
          <label>
            <input
              type="checkbox"
              checked={qr}
              onChange={(e) => show(e.target.checked)}
            />
            {ui("Include storefront QR")}
          </label>
        )}
        <label>
          {ui("Featured product")}
          <select value={product} onChange={(e) => P(+e.target.value)}>
            {b.products.map((x: any, i: number) => (
              <option key={i} value={i}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {ui("Festival headline")}
          <input
            value={headline}
            maxLength={45}
            onChange={(e) => H(e.target.value)}
          />
        </label>
        <label>
          {ui("Offer or deadline")}
          <input
            value={offer}
            maxLength={65}
            onChange={(e) => O(e.target.value)}
          />
        </label>
        <label>
          {ui("Poster colour")}
          <select value={tone} onChange={(e) => T(e.target.value)}>
            <option value="#76233e">{ui("Rose")}</option>
            <option value="#164b42">{ui("Emerald")}</option>
            <option value="#573724">{ui("Cocoa")}</option>
          </select>
        </label>
        <p>
          {ui(
            "Check availability, price and contact details before sharing. Use only photos you own or have permission to share.",
          )}
        </p>
        <button
          className="primary"
          onClick={() => {
            try {
              const a = document.createElement("a");
              a.download = "Festival.png";
              a.href = canvas.current!.toDataURL("image/png");
              a.click();
            } catch {
              E("Use a locally uploaded photo.");
            }
          }}
        >
          {ui("Download poster")}
        </button>
        <output>{ui(err)}</output>
      </div>
      <canvas
        ref={canvas}
        width="1080"
        height={height}
        aria-label={ui("Festival poster preview")}
      />
    </div>
  );
}

import { minimum } from "./production.mjs";
import { conflict, fullDates } from "./fulfilment.mjs";
import { cash, validDay } from "./rules.mjs";
export function chatFields(text: string, products: any[]) {
  const msg = text
    .replace(/^\[\d{1,2}:\d{2}(?:\s*[ap]m)?\]\s*/gim, "")
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 2406))
    .replace(/(^|\s)कल(?=\s|$)/gu, " tomorrow ")
    .replace(/(^|\s)आज(?=\s|$)/gu, " today ")
    .replaceAll("किलो", "kg ")
    .replaceAll("चॉकलेट", "chocolate")
    .replace(/बजट|बजेट/g, " budget ")
    .replace(/उद्या/g, " tomorrow ")
    .replace(/शनिवार(?:ी)?/g, " Saturday ")
    .replace(/रविवार(?:ी)?/g, " Sunday ")
    .replace(/अंडेविरहित|बिना अंडे का/g, " eggless ")
    .replace(/संध्याकाळी/g, "शाम")
    .replace(/सकाळी/g, "सुबह")
    .replace(/वाजता/g, "बजे")
    .replace(
      /(शाम|रात|सुबह)\s*(\d{1,2})\s*बजे/g,
      (_, part, h) => " " + h + (part === "सुबह" ? " am " : " pm "),
    )
    .replace(
      /^\[?\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4},?\s+\d+:\d+[^\n]*?[-\]]\s*/gm,
      "",
    );
  const pick = (re: RegExp) => Array.from(msg.matchAll(re)).at(-1);
  const when =
    pick(/\b(20\d\d-\d\d-\d\d|\d{1,2}[\/-]\d{1,2}[\/-]20\d\d)\b/g)?.[1] || "";
  let day =
    when.startsWith("20") && when[4] === "-"
      ? when
      : when
          .split(/[\/-]/)
          .reverse()
          .map((x) => x.padStart(2, "0"))
          .join("-");
  const weekday = pick(
    /\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday|tomorrow|today)\b/gi,
  )?.[1].toLowerCase();
  if (!when && weekday) {
    const d = new Date(today() + "T00:00:00Z");
    const delta =
      weekday === "tomorrow"
        ? 1
        : weekday === "today"
          ? 0
          : (7 +
              "sunday monday tuesday wednesday thursday friday saturday"
                .split(" ")
                .indexOf(weekday) -
              d.getUTCDay()) %
              7 || 7;
    day = new Date(+d + delta * 86400000).toISOString().slice(0, 10);
  }
  const h = pick(
    /\b(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*(am|pm)\b|\b([01]?\d|2[0-3]):([0-5]\d)\b/gi,
  );
  const price = pick(
    /\bbudget\s*(?:is|of|:|=)?\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k\b)?/gi,
  );
  const flavor = Array.from(
    msg.matchAll(
      /\b(chocolate|vanilla|red velvet|black forest|butterscotch|pineapple|strawberry|mango|lemon)\b/gi,
    ),
  )
    .filter((m) => !/(?:no|not|without|skip)\s+$/i.test(msg.slice(0, m.index)))
    .at(-1)?.[0];
  const product = products
    .filter(
      (p) =>
        p.available &&
        msg.toLowerCase().includes(p.name.toLowerCase()) &&
        (!flavor || p.name.toLowerCase().includes(flavor.toLowerCase())),
    )
    .sort((a, b) => b.name.length - a.name.length)[0];
  const constraints = Array.from(
    separateDelivery(msg).publicText.matchAll(
      /(?:\b(?:no|without|avoid|allerg(?:y|ies|ic)|exclude|do not|must|please write)\b|बिना|नहीं)[^.;!?\n।]*/gi,
    ),
    (m) => m[0].trim().replace(/,$/, ""),
  );
  return {
    privateNote: separateDelivery(text).privateNote || undefined,
    date: validDay(day) ? day : "",
    time: h
      ? String(
          h[4] ? +h[4] : (+h[1] % 12) + (h[3].toLowerCase() === "pm" ? 12 : 0),
        ).padStart(2, "0") +
        ":" +
        (h[5] || h[2] || "00")
      : "",
    name:
      pick(/(?:my name is|name:|i am)\s+([\p{L} ]{2,40})/giu)?.[1]?.trim() ||
      "",
    phone: pick(/\b([6-9]\d{9})\b/g)?.[1] || "",
    amount: price
      ? Number(price[1].replaceAll(",", "")) * (price[2] ? 1000 : 1)
      : 0,
    product: product?.name || "",
    paid: 0,
    status: "Enquiry",
    detail: [
      product?.name || "Custom cake",
      pick(/\d+(?:\.\d+)?\s*(kg|g)\b/gi)?.[0],
      flavor && !product?.name.toLowerCase().includes(flavor.toLowerCase())
        ? flavor
        : "",
      ...["eggless", "birthday", "anniversary", "pickup"].filter((v) =>
        msg.toLowerCase().includes(v),
      ),
      /deliver/i.test(msg) ? "Delivery" : "",
      ...constraints,
    ]
      .filter(Boolean)
      .join(" · "),
  };
}
export function ChatDesk({ a, create, cache }: any) {
  const saved = cache.current;
  const [raw, R] = useState(
      saved?.raw ??
        (a.sandbox
          ? "Hi, I am Asha. I need a 2 kg eggless chocolate cake on Saturday at 5 pm. Budget ₹1,800."
          : ""),
    ),
    [o, D] = useState<any>(saved?.o),
    [cost, C] = useState(saved?.cost ?? ""),
    [margin, M] = useState(saved?.margin ?? "30"),
    [extra, X] = useState(saved?.extra ?? ""),
    [designs, describe] = useState<string[]>(saved?.designs ?? ["", "", ""]);
  const [custom, customize] = useState(false);
  const { b, l } = a;
  const [checked, check] = useState(false),
    [skip, omit] = useState<string[]>(saved?.skip ?? []),
    [allow, permit] = useState(false),
    [address, addressSet] = useState<string>(saved?.address ?? "");
  const [up, V] = useState<string[]>(saved?.up ?? ["", ""]);
  useEffect(() => {
    cache.current = { raw, o, cost, margin, extra, designs, skip, address, up };
  }, [raw, o, cost, margin, extra, designs, skip, address, up, cache]);
  const [clock, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const minimumTime = new Date(clock + (5.5 + Number(b.hours || 0)) * 3600000)
    .toISOString()
    .slice(0, 16);
  const schedule = { ...b, full: fullDates(b, l.orders) };
  const valid =
    [cost, extra, ...up].every((x) => cash(Number(x))) &&
    cost !== "" &&
    +cost > 0 &&
    +cost <= 1e7 &&
    +margin >= 0 &&
    +margin <= 90 &&
    margin !== "" &&
    up.every((x) => +x >= 0 && +x <= 1e6) &&
    (!up[1] || +up[1] > +up[0]) &&
    +extra >= 0 &&
    +extra <= 1000000;
  const options = valid
    ? [0, ...up.map(Number)]
        .map((n, i) => ({
          index: i,
          design: designs[i].trim(),
          price: minimum(+cost + n + Number(extra), Number(margin)),
          cost: +cost + n + Number(extra),
          name: ["Classic", "Celebration", "Signature"][i],
        }))
        .filter((x, i, all) => !i || (up[i - 1] && x.price > all[i - 1].price))
    : [];
  const canBook = (time: string) =>
    !conflict(b, [...l.orders, { ...o, status: "Confirmed", time }], l.orders);
  const slots = o?.date
    ? available(schedule, o.date, minimumTime).filter(canBook)
    : [];
  const standard = !!o?.time && slots.includes(o.time);
  const exception =
    !!o?.date &&
    !!o.time &&
    !standard &&
    available({ ...schedule, slots: o.time }, o.date, minimumTime).includes(
      o.time,
    ) &&
    canBook(o.time);
  const included = options.filter((x) => !skip.includes(x.name));
  const over = (price: number) => o.amount > 0 && price > o.amount;
  const complete =
    o &&
    o.detail.trim() &&
    o.date >= today() &&
    validDay(o.date) &&
    o.time &&
    o.amount >= 0 &&
    o.amount <= 1e7 &&
    o.detail.length + Math.max(...designs.map((v) => v.length)) < 1450 &&
    address.length <= 400;
  const ready =
    checked &&
    complete &&
    (standard || (exception && custom)) &&
    included.every((x) => cash(x.price)) &&
    included.length > 0 &&
    (allow || !included.some((x) => over(x.price)));
  const advance = raw.match(
    /(?:advance|deposit|paid|अग्रिम)\s*(?:of|:|is)?\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?k?)/i,
  )?.[1];
  const privateNote = address.trim() || undefined;
  const quote = o
    ? [
        b.name + ui(" · Cake options"),
        customerDetails(o.detail),
        o.date + " " + o.time + ui(" IST"),
        ...included.map(
          (x) =>
            ui(x.name) +
            " · " +
            money(x.price) +
            (x.design ? " · " + x.design : "") +
            (over(x.price)
              ? ui(" · Above budget by ") + money(x.price - o.amount)
              : ""),
        ),
        ui(
          "Please choose a design. Final availability and booking require confirmation.",
        ),
      ].join("\n")
    : "";
  return (
    <div
      className="workPanel"
      onChangeCapture={(e) => {
        const input = e.target as HTMLInputElement;
        if (input.type === "date" || input.type === "time") customize(false);
        if (input.type === "number") permit(false);
        if (!(e.target as HTMLElement).hasAttribute("data-confirm"))
          check(false);
      }}
    >
      <p>
        {ui(
          "Paste a conversation with permission. Pattern matching runs on this device. Check dates, prices and details. The original chat is not saved.",
        )}
      </p>
      <label>
        {ui("Conversation")}
        <textarea
          maxLength={8000}
          value={raw}
          onChange={(e) => {
            check(false);
            customize(false);
            permit(false);
            addressSet("");
            R(e.target.value);
            D(null);
          }}
          placeholder={ui(
            "2 kg eggless chocolate cake for Saturday at 5 pm. Budget ₹1,800.",
          )}
        />
      </label>
      <button
        disabled={!raw.trim()}
        onClick={() => {
          const { privateNote, ...parsed } = chatFields(raw, b.products);
          D(parsed);
          check(false);
          omit([]);
          permit(false);
          customize(false);
          addressSet(privateNote || "");
          C(a.sandbox ? "850" : "");
          V(a.sandbox ? ["150", "350"] : ["", ""]);
          X(a.sandbox ? "100" : "");
          describe(
            a.sandbox
              ? [ui("Buttercream"), ui("With topper"), ui("Fresh flowers")]
              : ["", "", ""],
          );
        }}
      >
        {ui("Read conversation")}
      </button>
      {raw && (
        <div className="draftNotice">
          <small>
            {ui("Draft stays in this tab until you save, refresh or sign out.")}
          </small>
          <button
            onClick={() => {
              if (confirm(ui("Clear this conversation and quote?"))) {
                R("");
                D(null);
                addressSet("");
                describe(["", "", ""]);
                check(false);
                cache.current = null;
              }
            }}
          >
            {ui("Clear draft")}
          </button>
        </div>
      )}
      {o && (
        <>
          <p>
            {ui(
              "Use English, Hindi or Marathi. Check every suggestion. A budget is not a sale.",
            )}{" "}
            {advance && (
              <b>
                {ui("Reported advance ₹")}
                {advance}.{" "}
              </b>
            )}
            {ui("No payment recorded. Verify receipts separately.")}
          </p>
          <div className="workGrid">
            {[
              ["name", "Customer", "text"],
              ["phone", "Phone", "tel"],
              ["date", "Requested date", "date"],
              ["time", "Requested time", "time"],
              ["amount", "Budget (₹)", "number"],
              ["detail", "Cake brief", "text"],
            ].map(([k, label, type]) => (
              <label key={k}>
                {ui(label)}
                <input
                  type={type}
                  value={o[k]}
                  onChange={(e) =>
                    D({
                      ...o,
                      [k]: type === "number" ? +e.target.value : e.target.value,
                    })
                  }
                />
              </label>
            ))}
          </div>
          <label>
            {ui("Private delivery instructions (excluded from quote)")}
            <textarea
              maxLength={400}
              value={address}
              onChange={(e) => addressSet(e.target.value)}
            />
          </label>
          <p>
            {ui(
              "Only share the cake brief and design descriptions. Remove personal details and confirm allergies directly with the customer.",
            )}
          </p>
          <p>
            {ui("Possible slots ·")}{" "}
            {!slots.length && ui("Check the date and store hours")}{" "}
            {o.date &&
              " · " +
                capacity(l.orders, o.date).minutes +
                ui(" minutes already booked")}
          </p>

          <div className="tabs slotChoices">
            {slots.map((time: string) => (
              <button
                type="button"
                key={time}
                aria-pressed={o.time === time}
                onClick={() => {
                  D({ ...o, time });
                  check(false);
                  customize(false);
                }}
              >
                {time}
              </button>
            ))}
          </div>
          {o.time && o.date && !standard && (
            <div className="slotNotice" role="status">
              {exception ? (
                <label>
                  <input
                    type="checkbox"
                    data-custom=""
                    checked={custom}
                    onChange={(e) => customize(e.target.checked)}
                  />
                  {ui("Use this custom time outside menu hours")} · {o.time} IST
                </label>
              ) : (
                ui(
                  "Unavailable. Check preparation time, closures and capacity. Choose another date or time.",
                )
              )}
            </div>
          )}
          <h3>{ui("Build a quote")}</h3>
          {a.sandbox && (
            <p>
              {ui(
                "Practice prices and descriptions are examples. Replace them with your own costs.",
              )}
            </p>
          )}
          <p>
            {ui(
              "Include labour and overhead. Enter the cost of each upgrade above the base. Leave upgrades empty for one option.",
            )}
          </p>
          <div className="workGrid">
            {[
              [cost, C, "Base cost (₹)"],
              [extra, X, "Delivery and extras (₹)"],
              [margin, M, "Margin (%)"],
              ...up.map((v, i) => [
                v,
                (s: string) => V(up.map((x, j) => (i === j ? s : x))),
                ["Celebration upgrade (₹)", "Signature upgrade (₹)"][i],
              ]),
            ].map(([v, fn, label]: any) => (
              <label key={label}>
                {ui(label)}
                <input
                  type="number"
                  value={v}
                  onChange={(e) => fn(e.target.value)}
                />
              </label>
            ))}
          </div>

          {!valid && (
            <p>
              {ui(
                "Enter a positive base cost, margin up to 90% and upgrades in increasing order.",
              )}
            </p>
          )}
          <h3>{ui("Review before sending")}</h3>
          {!complete && (
            <p role="status">
              {ui(
                "Check the date, time, brief and budget. Keep combined notes under 1,450 characters.",
              )}
            </p>
          )}
          {included.some((x) => over(x.price)) && (
            <label className="row">
              <input
                type="checkbox"
                checked={allow}
                onChange={(e) => permit(e.target.checked)}
              />
              {ui("Include above-budget prices")}
            </label>
          )}
          <label className="row">
            <input
              data-confirm=""
              type="checkbox"
              checked={checked}
              onChange={(e) => check(e.target.checked)}
            />
            {ui(
              "I checked the brief, allergies, date, time, prices and privacy",
            )}
          </label>
          <button
            disabled={!checked || !complete}
            onClick={() => create({ ...o, privateNote, amount: 0 })}
          >
            {ui("Review enquiry draft")}
          </button>
          {options.map((x) => (
            <div key={x.name} className="workLine">
              <label>
                <input
                  type="checkbox"
                  checked={!skip.includes(x.name)}
                  onChange={(e) =>
                    omit(
                      e.target.checked
                        ? skip.filter((v) => v !== x.name)
                        : [...skip, x.name],
                    )
                  }
                />
                {ui("Include")} {ui(x.name)}
              </label>
              {!skip.includes(x.name) && (
                <label>
                  {ui(x.name)} · {ui("Design details")}
                  <input
                    maxLength={300}
                    value={designs[x.index]}
                    onChange={(e) =>
                      describe(
                        designs.map((v, i) =>
                          x.index === i ? e.target.value : v,
                        ),
                      )
                    }
                  />
                </label>
              )}
              <b>
                {ui(x.name)} · {money(x.price)}
              </b>{" "}
              {ui("· profit")} {money(x.price - x.cost)} {ui("· 50% advance")}{" "}
              {money(x.price / 2)} ·{" "}
              {!o.amount
                ? ui("No budget given")
                : x.price <= o.amount
                  ? ui("within budget")
                  : ui("above budget")}{" "}
              <button
                disabled={!ready || skip.includes(x.name)}
                onClick={() =>
                  create({
                    ...o,
                    amount: x.price,
                    privateNote,
                    detail: [o.detail, ui(x.name), x.design]
                      .filter(Boolean)
                      .join(" · "),
                    job: {
                      base: 0,
                      extra: Number(x.cost.toFixed(2)),
                      minutes: 0,
                      batches: 1,
                      materials: [],
                      recipe: "",
                      track: false,
                      drawn: false,
                      delivery:
                        Boolean(privateNote) || /deliver/i.test(o.detail),
                    },
                  })
                }
              >
                {ui("Draft")} {ui(x.name)}
              </button>
            </div>
          ))}
          {valid && (
            <>
              {!included.length ? (
                <p role="status">{ui("Select at least one option.")}</p>
              ) : (
                <>
                  <h3>{ui("Customer preview")}</h3>
                  <pre>{quote}</pre>
                </>
              )}
              <fieldset disabled={!ready} className="quoteActions">
                <FileButton
                  text={quote}
                  name="Cake-options"
                  label={ui("Download customer quote")}
                />
                <button
                  onClick={() => {
                    navigator.clipboard
                      ?.writeText(quote)
                      .catch(() => prompt(ui("Copy quote"), quote)) ??
                      prompt(ui("Copy quote"), quote);
                  }}
                >
                  {ui("Copy reply")}
                </button>
                <PrintSheet text={quote} />
              </fieldset>
            </>
          )}
        </>
      )}
    </div>
  );
}
function PrintSheet({ text, image }: any) {
  return (
    <button
      type="button"
      onClick={() => {
        const el = document.createElement("section");
        el.className = "printSheet";
        el.textContent = text;
        if (image) {
          const img = new Image();
          img.src = image;
          img.width = 300;
          el.append(img);
        }
        document.body.append(el);
        try {
          window.print();
        } finally {
          el.remove();
        }
      }}
    >
      {ui("Print / Save PDF")}
    </button>
  );
}
export function Health({ l }: any) {
  const [month, M] = useState(today().slice(0, 7));
  const list = l.orders.filter(booked),
    late = list.filter((o: any) => o.date < today() && o.paid < o.amount),
    low = l.stock.filter((s: any) => s.amount <= s.paid);
  const done = list.filter(
      (o: any) => o.status === "Delivered" && o.date.startsWith(month),
    ),
    costed = done.filter((o: any) => o.job && (o.job.recipe || o.job.extra));
  const sum = (rows: any[], fn: any) =>
    rows.reduce((v: number, x: any) => v + fn(x), 0);
  const thin = costed.filter(
    (o: any) => o.amount === 0 || (o.amount - orderCost(o)!) / o.amount < 0.2,
  );
  const missing = done.length - costed.length,
    expenses = l.expenses.filter((e: any) => e.date.startsWith(month));
  const report = [
    ui("Monthly report · ") + month,
    ui("Delivered orders · ") + done.length,
    ui("Sales · ") + money(sum(done, (o: any) => o.amount)),
    ui("Unpaid on deliveries · ") +
      money(sum(done, (o: any) => o.amount - o.paid)),
    ui("Expenses logged · ") + money(sum(expenses, (e: any) => e.amount)),
    ui("Profit on ") +
      costed.length +
      ui(" costed orders · ") +
      money(sum(costed, (o: any) => o.amount - orderCost(o)!)),
    ui("Missing costs · ") + missing,
    ui("Below 20% margin · ") + thin.length,
    ui("Expenses shown separately to avoid double-counting."),
    ui("\nCurrent alerts · all dates\nPast handover with a balance · ") +
      late.length,
    ui("Low stock items · ") + low.length,
  ];
  return (
    <div className="workPanel">
      <label>
        {ui("Report month")}
        <input type="month" value={month} onChange={(e) => M(e.target.value)} />
      </label>
      <h3>
        {done.length < 5
          ? ui("Building history · ") + done.length + ui(" of 5 deliveries")
          : costed.length + ui(" of ") + done.length + ui(" deliveries costed")}
      </h3>
      <p>
        {ui(
          "Profit covers only orders with costs. Check these items before judging this month.",
        )}
      </p>
      {(
        [
          ["Missing costs", done.filter((o: any) => !costed.includes(o))],
          ["Below 20% margin", thin],
          ["Overdue · all dates", late],
          ["Low stock · now", low],
        ] as const
      ).map(([title, rows]) =>
        rows.length ? (
          <details key={title}>
            <summary>
              {ui(title)} · {rows.length}
            </summary>
            {rows.map((r: any, i: number) => (
              <p key={i}>
                {r.date} · {r.name} · {r.detail}
              </p>
            ))}
          </details>
        ) : null,
      )}
      {month && (
        <>
          <PrintSheet text={report.join("\n")} />
          <FileButton
            csv
            label={ui("Export deliveries CSV")}
            name={"IcingDesk-deliveries-" + month}
            text={[
              ui("Date,Sales INR,Received INR,Cost INR,Gross profit INR"),
              ...done.map((o: any) =>
                [
                  o.date,
                  o.amount,
                  o.paid,
                  ...(costed.includes(o)
                    ? [orderCost(o), (o.amount - orderCost(o)!).toFixed(2)]
                    : ["", ""]),
                ].join(","),
              ),
            ].join("\r\n")}
          />
          <pre>{report.join("\n")}</pre>
          <FileButton
            name={"IcingDesk-" + month}
            label={ui("Download monthly report")}
            text={report.join("\n")}
          />
        </>
      )}
    </div>
  );
}

export function FirstMenu({ a, Photo, write, lang }: any) {
  const [open, O] = useState(false);
  return (
    <section className="workPanel firstMenu">
      <h2>{ui("Start with one cake")}</h2>
      <p>
        {ui(
          "WhatsApp number → Cake and price → Pickup times. Your menu stays private.",
        )}
      </p>
      <button className="primary" aria-expanded={open} onClick={() => O(!open)}>
        {barLabel(lang, "Guided setup")}
      </button>
      <div hidden={!open}>
        <Setup Photo={Photo} b={a.b} save={(b: any) => write(b, a.l)} />
      </div>
    </section>
  );
}
export function Setup({ Photo, b, save }: any) {
  const [item, setItem] = useState(""),
    [saving, lock] = useState(false);
  const [pic, setPic] = useState(""),
    [summary, setSummary] = useState("");
  const [step, S] = useState(1),
    [msg, M] = useState("");
  return (
    <form
      className="workPanel"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        if (step === 2)
          setSummary(
            String(f.get("item")) + " · ₹" + f.get("price") + " / 500 g",
          );
        if (step < 3) return S(step + 1);
        if (saving) return;
        lock(true);
        M("");
        try {
          await save({
            ...b,
            phone: f.get("phone"),
            slots: f.get("slots"),
            products: [
              {
                name: String(f.get("item")).trim(),
                category: "Cakes",
                unit: "500 g",
                cake: true,
                price: Number(f.get("price")),
                available: true,
                pic: pic || b.cover,
                extra: "",
              },
            ],
          });
        } catch (e) {
          M(String(e));
        } finally {
          lock(false);
        }
      }}
    >
      <small>
        {ui("First listing ·")} {step} / 3
      </small>
      <div hidden={step !== 1}>
        <label>
          {ui("Business WhatsApp")}
          <input
            required
            name="phone"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="9876543210"
            pattern="[6-9][0-9]{9}"
            defaultValue={b.phone}
            maxLength={10}
          />
        </label>
      </div>
      <div hidden={step !== 2}>
        <div className="tabs">
          {[
            ui("Chocolate cake"),
            ui("Vanilla cake"),
            ui("Red velvet cake"),
          ].map((n) => (
            <button type="button" key={n} onClick={() => setItem(n)}>
              {n}
            </button>
          ))}
        </div>
        <label>
          {ui("First cake")}
          <input
            name="item"
            value={item}
            onChange={(e) => setItem(e.target.value)}
            required={step >= 2}
            pattern=".*\S.*"
            maxLength={80}
          />
        </label>
        <label>
          {ui("Price per 500 g")}
          <input
            name="price"
            type="number"
            min="1"
            max="1000000"
            required={step >= 2}
          />
        </label>
      </div>
      <div hidden={step !== 3}>
        <label>
          {ui("Pickup times (IST)")}
          <select name="slots">
            <option>10:00,13:00,16:00,18:00</option>
            <option>09:00,12:00,15:00</option>
            <option>16:00,18:00,20:00</option>
          </select>
        </label>
        <p>{summary}</p>
        <Photo label={ui("First cake photo")} set={setPic} />
        <img
          style={{ maxWidth: "100%", borderRadius: 12 }}
          width="240"
          src={pic || b.cover}
          alt={ui("First listing preview")}
        />
        <p>
          {pic
            ? ui("Check your preview before saving.")
            : ui(
                "Your cover photo will be used. Replace sample photos before requesting approval.",
              )}
        </p>
      </div>
      <div className="tabs">
        {step > 1 && (
          <button type="button" onClick={() => S(step - 1)}>
            {ui("Previous step")}
          </button>
        )}
        <button className="primary" disabled={saving}>
          {step === 3 ? ui("Save private menu") : ui("Continue setup")}
        </button>
      </div>
      <output>{msg}</output>
    </form>
  );
}
export function Network({ a, api, update, site }: any) {
  const [text, T] = useState(a.story || ""),
    [msg, M] = useState(""),
    [open, O] = useState(false);
  return (
    <details className="workPanel" onToggle={(e) => O(e.currentTarget.open)}>
      <summary>
        {ui("Invite a baker & share your experience")}
        {a.live &&
          !a.story &&
          a.l.orders.some((o: any) => o.status === "Delivered") && (
            <p>
              {ui(
                "First delivery complete? Tell other bakers what worked and what you would improve.",
              )}
            </p>
          )}
      </summary>
      <p>
        {a.invites || 0} {ui("registrations ·")} {a.activated || 0}{" "}
        {ui("first publications tracked ·")}{" "}
        {a.invites >= 3
          ? ui("Community mentor")
          : a.invites
            ? ui("Community guide")
            : ui("Your first referral earns the Community guide badge")}
        {ui(". Three registrations unlock mentor status. Recognition only.")}
      </p>
      {open && a.live ? (
        <LinkCard
          link={site + "/register?via=" + a.slug}
          label={ui("Invite a baker")}
        />
      ) : (
        !a.live && <p>{ui("Publish your bakery to invite bakers.")}</p>
      )}
      {(a.live || a.story) && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              update({
                ...a,
                ...(await api("story", {
                  revision: a.revision,
                  text,
                  consent: !!text,
                })),
              });
              M(text ? "Submitted for review" : "Removed");
            } catch (e) {
              M(String(e));
            }
          }}
        >
          <label>
            {ui("Your experience with IcingDesk")}
            <textarea
              value={text}
              onChange={(e) => T(e.target.value)}
              maxLength={260}
            />
          </label>
          {text && (
            <label>
              <input key={text} type="checkbox" required />{" "}
              {ui(
                "I agree to display this quote, bakery name and store link on the IcingDesk homepage after review.",
              )}
            </label>
          )}
          <p>
            {ui(
              "Leave blank and save to withdraw permission. Omit personal information.",
            )}
          </p>
          <button>{text ? ui("Submit story") : ui("Withdraw story")}</button>
          <output>{msg}</output>
        </form>
      )}
    </details>
  );
}
export function Workshop({
  cache,
  Photo,
  lang,
  a,
  api,
  update,
  site,
  write,
  create,
}: any) {
  const [tool, T] = useState(cache.current?.raw ? "Chat & quotes" : "");
  const tools = ["Chat & quotes", "Health & reports", "Festival poster"];
  return (
    <section className="workPanel">
      <small>{barLabel(lang, "Bakery tools")}</small>
      <div className="tabs">
        {tools.map((name) => (
          <button
            key={name}
            aria-pressed={tool === name}
            onClick={() => T(tool === name ? "" : name)}
          >
            {barLabel(lang, name)}
          </button>
        ))}
      </div>
      {tool === tools[0] && <ChatDesk a={a} create={create} cache={cache} />}
      {tool === tools[1] && <Health l={a.l} />}
      {tool === tools[2] && (
        <Poster
          b={a.b}
          link={a.live && !a.sandbox ? site + "/s/" + a.slug : ""}
        />
      )}

      {!a.sandbox && <Network {...{ a, api, update, site }} />}
    </section>
  );
}
const steps = [
  ["Name your bakery", "Try a name and colour palette with the sample menu."],
  [
    "Try an order",
    "Open the dashboard and explore a sample booking. Try Chat & quotes to turn a conversation into an enquiry.",
  ],
  [
    "Plan the bake",
    "Open Studio → Kitchen to check batches and ingredient needs.",
  ],
  [
    "Check the numbers",
    "Use Health & reports to review sales, outstanding balances and margins.",
  ],
];
export function Welcome({ sample, api }: any) {
  const [name, N] = useState(""),
    [theme, T] = useState("Rose"),
    [stories, S] = useState<any[]>([]),
    [loaded, loadedSet] = useState(false),
    [tour, P] = useState(-1);
  useEffect(() => {
    try {
      if (name || theme !== "Rose")
        sessionStorage.setItem(
          "icingdesk.preview",
          JSON.stringify({ name: name.trim(), theme }),
        );
    } catch {}
  }, [name, theme]);
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (tour < 0 || tour >= steps.length) return;
    const id = setTimeout(() => P(tour + 1), 15000);
    return () => clearTimeout(id);
  }, [tour]);
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        observer.disconnect();
        api("showcase")
          .then((rows: any) => {
            if (Array.isArray(rows)) {
              S(rows);
              loadedSet(true);
            }
          })
          .catch(() => {});
      }
    });
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <section className="launchPad" ref={box} id="preview-menu">
      <div>
        <small>{ui("Try it without signing up")}</small>
        <h2>{ui("Picture your bakery here.")}</h2>
        <label>
          {ui("Preview name")}
          <input
            value={name}
            maxLength={60}
            placeholder={ui("Your bakery")}
            onChange={(e) => N(e.target.value)}
          />
        </label>
        <div className="choice">
          {["Rose", "Pistachio", "Cocoa"].map((t) => (
            <button key={t} aria-pressed={theme === t} onClick={() => T(t)}>
              {ui(t)}
            </button>
          ))}
        </div>
        <div className="tabs">
          <a
            className="primary"
            href={
              "/demo/#" +
              new URLSearchParams({
                brand: name.trim() || sample.name,
                palette: theme,
              })
            }
          >
            {ui("Open full preview ↗")}
          </a>
          {name.trim() && (
            <a href="/register">{ui("Start with these settings →")}</a>
          )}
          <a href="/demo/#practice">{ui("Try dashboard ↗")}</a>
        </div>
        <button onClick={() => P(tour >= 0 && tour < 4 ? -1 : 0)}>
          {tour >= 0 && tour < 4 ? ui("End tour") : ui("60-second tour")}
        </button>
        {tour >= 0 && tour < 4 && (
          <div className="tour" aria-live="polite">
            <progress value={tour + 1} max={4} />
            <h3>{ui(steps[tour][0])}</h3>
            <p>{ui(steps[tour][1])}</p>
            <button onClick={() => P(tour + 1)}>{ui("Next step →")}</button>
          </div>
        )}
        {tour === 4 && <a href="/register">{ui("Start your workspace →")}</a>}
      </div>
      <div className="sampleMenu" data-theme={theme}>
        <small>
          {tour > 0 && tour < 4
            ? ui("Sample dashboard")
            : ui("Sample storefront")}
        </small>
        <h2>{name.trim() || sample.name}</h2>
        {tour > 0 && tour < 4 ? (
          <div className="tourDemo">
            <h3>
              {ui(
                ["", "Saturday orders", "Production run", "This month"][tour],
              )}
            </h3>
            {[
              [],
              [
                "10 am · Delivered · ₹1,200",
                "4 pm · Confirmed · ₹500 advance",
                "6 pm · Enquiry · ₹1,200",
              ],
              [
                "1 batch · 60 minutes",
                "Need 300 g of flour",
                "500 g in stock · Covered",
              ],
              [
                "Delivered sales · ₹1,200",
                "Recipe cost · ₹444",
                "Estimated profit · ₹756",
              ],
            ][tour].map((line) => (
              <p key={line}>{ui(line)}</p>
            ))}
          </div>
        ) : (
          <>
            {sample.products.slice(0, 3).map((x: any) => (
              <div className="sampleLine" key={x.name}>
                <img loading="lazy" src={x.pic} alt="" />
                <span>{x.name}</span>
                <b>{money(x.price)}</b>
              </div>
            ))}
            <p>
              {ui(
                "Sample products and base prices. Only use a public business name.",
              )}
            </p>
          </>
        )}
      </div>
      {loaded && !stories.length && (
        <div className="stories">
          <h3>{ui("From published bakeries")}</h3>
          <p>
            {ui(
              "No published stories yet. Pilot bakers can share an honest review from Overview after publishing.",
            )}
          </p>
        </div>
      )}
      {!!stories.length && (
        <div className="stories">
          <h3>{ui("From published bakeries")}</h3>
          {stories.map((s) => (
            <blockquote key={s.slug}>
              {s.text}
              <br />
              <a href={"/s/" + s.slug}>{s.name} ↗</a>
            </blockquote>
          ))}
        </div>
      )}
    </section>
  );
}
export function Comparison() {
  return (
    <section className="workPanel">
      <h3>{ui("Free or paid?")}</h3>
      <div className="workGrid">
        {[
          [
            "Free workspace",
            "Manage orders, costs and stock yourself. Publish eight items after approval.",
          ],
          [
            "One-time design",
            "We prepare a menu file for you. Hosting is separate. Workspace limits stay the same.",
          ],
          [
            "Monthly help",
            "Get ongoing assistance at the level you choose. Confirm scope and renewal by enquiry.",
          ],
        ].map(([title, s]) => (
          <div key={title}>
            <b>{ui(title)}</b>
            <p>{ui(s)}</p>
          </div>
        ))}
      </div>
      <details>
        <summary>{ui("What happens after I enquire?")}</summary>
        <p>
          {ui(
            "We reply by email to agree on scope, delivery and price. Confirm cancellation and refund terms in writing before commissioning any work. No payment is collected here. Contact",
          )}{" "}
          <a href="mailto:bakeflowindia@gmail.com">bakeflowindia@gmail.com</a>{" "}
          {ui("to change or cancel an enquiry.")}
        </p>
      </details>
    </section>
  );
}

const labels = [
  ["Status", "स्थिति", "स्थिती"],
  ["All", "सभी", "सर्व"],
  ["Awaiting reply", "जवाब बाकी", "उत्तर बाकी"],
  ["Enquiry", "पूछताछ", "चौकशी"],
  ["Pending confirmation", "पुष्टि बाकी", "पुष्टी बाकी"],
  ["Confirmed", "पुष्टि हुई", "पुष्टी झाली"],
  ["Preparing", "तैयारी जारी", "तयारी सुरू"],
  ["Ready", "तैयार", "तयार"],
  ["Delivered", "पहुँचा दिया", "पोहोचवले"],
  ["Cancelled", "रद्द", "रद्द"],
  ["Add order", "ऑर्डर जोड़ें", "ऑर्डर जोडा"],
  ["Add ingredient", "सामग्री जोड़ें", "साहित्य जोडा"],
  ["Add expense", "खर्च जोड़ें", "खर्च जोडा"],
  ["Export CSV", "CSV डाउनलोड", "CSV डाउनलोड"],
  ["Search by name or phone", "नाम या फोन से खोजें", "नाव किंवा फोनने शोधा"],
  ["Search by name", "नाम से खोजें", "नावाने शोधा"],
  ["Filter date", "तारीख चुनें", "तारीख निवडा"],
  ["Filter orders", "ऑर्डर छाँटें", "ऑर्डर निवडा"],
  ["Needs attention", "ध्यान दें", "लक्ष द्या"],
  ["Enquiries", "पूछताछ", "चौकशी"],
  ["Unpaid", "बकाया", "थकबाकी"],
  ["Paste enquiry", "संदेश पेस्ट करें", "संदेश पेस्ट करा"],
  ["Your menu is live", "आपका मेन्यू प्रकाशित है", "तुमचा मेनू प्रकाशित आहे"],
  ["Finish your menu", "मेन्यू पूरा करें", "मेनू पूर्ण करा"],
  ["Set up store", "दुकान तैयार करें", "दुकान तयार करा"],
  ["Share menu", "मेन्यू साझा करें", "मेनू शेअर करा"],
  ["Public storefront", "सार्वजनिक दुकान", "सार्वजनिक दुकान"],
  ["Private storefront", "निजी दुकान", "खाजगी दुकान"],
  ["Results by fulfilment month", "महीने के नतीजे", "महिन्याचे निकाल"],
  [
    "Budget quotes · Kitchen plan · Repeat sales",
    "भाव · रसोई की योजना · दोबारा बिक्री",
    "दर · स्वयंपाकघराचे नियोजन · पुन्हा विक्री",
  ],
  ["Overview", "सारांश", "आढावा"],
  ["Studio", "स्टूडियो", "स्टुडिओ"],
  ["Orders", "ऑर्डर", "ऑर्डर"],
  ["Calendar", "कैलेंडर", "दिनदर्शिका"],
  ["Customers", "ग्राहक", "ग्राहक"],
  ["Expenses", "खर्च", "खर्च"],
  ["Ingredients", "सामग्री", "साहित्य"],
  ["Store", "दुकान", "दुकान"],
  ["Plan", "योजना", "योजना"],
  ["Visit store", "दुकान देखें", "दुकान पहा"],
  ["Open Studio", "स्टूडियो खोलें", "स्टुडिओ उघडा"],
  ["Upcoming", "बाकी डिलीवरी", "बाकी डिलिव्हरी"],
  ["Stock reminders", "स्टॉक अलर्ट", "साठा सूचना"],
  ["Edit", "बदलें", "बदला"],
  ["Delivered sales", "पूरी हुई बिक्री", "पूर्ण विक्री"],
  ["Balance due", "बकाया", "येणे बाकी"],
  ["Profit estimate", "अनुमानित लाभ", "अंदाजित नफा"],
  ["Download summary", "सारांश डाउनलोड करें", "सारांश डाउनलोड करा"],
  ["Chat & quotes", "चैट और भाव", "चॅट आणि दर"],
  ["Health & reports", "व्यापार रिपोर्ट", "व्यवसाय अहवाल"],
  ["Festival poster", "त्योहार पोस्टर", "सणाचे पोस्टर"],
  ["Guided setup", "दुकान बनाएँ", "दुकान तयार करा"],
  ["Bakery tools", "बेकरी के साधन", "बेकरी साधने"],
];
export const barLabel = (lang: string, k: string) =>
  labels.find((x) => x[0] === k)?.[lang === "hi" ? 1 : lang === "mr" ? 2 : 0] ||
  k;
