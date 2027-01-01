import { ui } from "./locale";
import React, { useState } from "react";
import {
  CalendarDays,
  ChevronRight,
  MapPin,
  Truck,
  Clock3,
  ClipboardPaste,
  Trash2,
  ArrowRight,
  CheckCircle2,
  MessageCircle,
} from "lucide-react";
import { shipping, available, readEnquiry } from "./fulfilment.mjs";
import { list } from "./rules.mjs";
const rupee = (n: number) => "₹" + n.toLocaleString("en-IN");
export function ZoneEditor({
  zones,
  set,
}: {
  zones: Zone[];
  set: (zones: Zone[]) => void;
}) {
  function update(i: number, patch: Partial<Zone>) {
    set(zones.map((z, j) => (i === j ? { ...z, ...patch } : z)));
  }
  return (
    <div className="zones">
      <h4>
        <Truck size={18} /> {ui("Delivery by PIN code")}
      </h4>
      <p>
        {zones.length
          ? ui(
              "Only listed PIN codes can request delivery. Their zone fees replace the flat rate.",
            )
          : ui(
              "The flat fee applies to every delivery. Add zones to restrict coverage and charge by area.",
            )}
      </p>
      {zones.map((z, i) => (
        <div key={i} className="zoneRow">
          <label>
            {ui("Area")}
            <input
              required
              maxLength={60}
              value={z.area}
              onChange={(e) => update(i, { area: e.target.value })}
            />
          </label>
          <label>
            {ui("PIN codes, separated by commas")}
            <input
              required
              placeholder="560001, 560002"
              maxLength={500}
              value={z.pins}
              onChange={(e) => update(i, { pins: e.target.value })}
            />
          </label>
          <label>
            {ui("Zone fee (₹)")}
            <input
              type="number"
              required
              step=".01"
              min="0"
              value={z.fee}
              onChange={(e) => update(i, { fee: Number(e.target.value) })}
            />
          </label>
          <button
            type="button"
            aria-label={ui("Remove zone ") + (i + 1)}
            onClick={() => set(zones.filter((_, j) => j !== i))}
          >
            <Trash2 size={17} />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => set([...zones, { pins: "", area: "", fee: 0 }])}
      >
        {ui("+ Add delivery zone")}
      </button>
    </div>
  );
}
type Zone = { area: string; pins: string; fee: number };
export function Pin({ b, f, update, hi }: any) {
  const zone = shipping(b, f.pin);
  return (
    <div>
      <label>
        {hi ? "डिलीवरी पिन कोड" : ui("Delivery PIN code")}
        <input
          value={f.pin || ""}
          pattern="[1-9][0-9]{5}"
          required
          inputMode="numeric"
          placeholder="560001"
          maxLength={6}
          onChange={(e) =>
            update({ ...f, pin: e.target.value.replace(/\D/g, "") })
          }
        />
      </label>
      <div role="status">
        {zone ? (
          <p className="pinOk">
            <CheckCircle2 size={16} /> {zone.area} · {rupee(zone.fee)}
          </p>
        ) : f.pin?.length === 6 ? (
          <p className="warn">
            {hi ? "यहाँ डिलीवरी उपलब्ध नहीं है।" : ui("Outside our delivery area.")}{" "}
            {b.fulfilment !== "Delivery" &&
              (hi ? "पिकअप चुनें।" : ui("Choose pickup instead."))}
          </p>
        ) : null}
      </div>
    </div>
  );
}
function dateAfter(min: string, n: number) {
  return new Date(Date.parse(min.slice(0, 10) + "T00:00:00Z") + n * 86400000)
    .toISOString()
    .slice(0, 10);
}
function friendly(d: string, hi: boolean) {
  return new Date(d + "T00:00:00Z").toLocaleDateString(
    document.documentElement.lang + "-IN",
    {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    },
  );
}
export function ServiceStrip({ b, f, min, hi, open }: any) {
  const soon = Array.from({ length: 31 }, (_, i) => dateAfter(min, i)).find(
    (d) => available(b, d, min).length,
  );
  const hasZone = b.zones?.length;
  const zone = shipping(b, f.pin);
  const fee =
    hasZone && !zone
      ? hi
        ? "पिन कोड जाँचें"
        : "Check PIN code"
      : rupee(zone?.fee ?? b.fee);
  return (
    <button className="serviceStrip" onClick={open}>
      <span>
        <CalendarDays size={18} />
        <span>
          {f.date
            ? hi
              ? "तारीख"
              : ui("Preferred")
            : hi
              ? "अगली तारीख"
              : ui("Next available")}{" "}
          <b>
            {f.date
              ? friendly(f.date, hi) + " " + (f.time || "")
              : soon
                ? friendly(soon, hi)
                : hi
                  ? "तारीख देखें"
                  : ui("Check dates")}
          </b>
        </span>
      </span>
      <span className="lead">
        <Clock3 size={18} />
        {b.hours}
        {hi ? " घंटे पहले" : ui("h notice")}
      </span>
      {b.fulfilment !== "Pickup" && (
        <span>
          <Truck size={18} />
          <span>
            {hi ? "डिलीवरी" : ui("Delivery")} <b>{fee}</b>
          </span>
        </span>
      )}
      <span className="serviceLink">
        {hi ? "समय देखें" : ui("Plan your order")} <ChevronRight size={16} />
      </span>
    </button>
  );
}
export function Planner({ b, min, f, update, close, hi }: any) {
  const [v, set] = useState({ ...f, date: f.date || "", time: f.time || "" });
  const slots = available(b, v.date, min);
  const valid =
    slots.includes(v.time) && (v.mode !== "Delivery" || shipping(b, v.pin));
  return (
    <div className="planner">
      <p>
        {hi
          ? "अपनी तारीख और समय चुनें। बेकर पुष्टि करेंगे।"
          : ui(
              "Choose a preferred date and time. The baker confirms availability after you send your enquiry.",
            )}
      </p>
      <div className="segmented">
        {["Pickup", "Delivery"]
          .filter(
            (x) =>
              !b.fulfilment || b.fulfilment === "Both" || b.fulfilment === x,
          )
          .map((x) => (
            <button
              key={x}
              aria-pressed={x === v.mode}
              onClick={() => set({ ...v, mode: x })}
            >
              {x === "Delivery" ? <Truck size={17} /> : <MapPin size={17} />}
              {hi ? (x === "Pickup" ? "पिकअप" : "डिलीवरी") : x}
            </button>
          ))}
      </div>
      {v.mode === "Pickup" ? (
        <p>{b.pickup || b.city}</p>
      ) : b.zones?.length ? (
        <Pin b={b} f={v} update={set} hi={hi} />
      ) : (
        <p>
          {b.city} · {rupee(b.fee)}
        </p>
      )}
      <div className="pickDates">
        {Array.from({ length: 6 }, (_, i) => dateAfter(min, i)).map((d) => (
          <button
            key={d}
            disabled={!available(b, d, min).length}
            onClick={() => set({ ...v, date: d, time: "" })}
            aria-pressed={v.date === d}
          >
            {friendly(d, hi)}
          </button>
        ))}
      </div>
      <label>
        {hi ? "अन्य तारीख" : ui("Choose any date")}
        <input
          type="date"
          min={min.slice(0, 10)}
          value={v.date}
          onChange={(e) => set({ ...v, date: e.target.value, time: "" })}
        />
      </label>
      {v.date && (
        <>
          <b>
            {hi ? "समय" : ui("Available times")} {ui("· IST")}
          </b>
          <div className="pickTimes">
            {slots.map((x: string) => (
              <button
                key={x}
                aria-pressed={v.time === x}
                onClick={() => set({ ...v, time: x })}
              >
                {x}
              </button>
            ))}
          </div>
          {!slots.length && (
            <p>
              {hi
                ? "दूसरी तारीख चुनें।"
                : ui("No availability. Try a different day.")}
            </p>
          )}
        </>
      )}
      <button
        className="primary"
        disabled={!valid}
        onClick={() => {
          update(v);
          close();
        }}
      >
        {hi ? "पसंद सहेजें" : ui("Use these preferences")} <ArrowRight size={18} />
      </button>
    </div>
  );
}
export function PasteEnquiry({ orders, products, open, chat }: any) {
  const [raw, set] = useState(""),
    [err, E] = useState("");
  return (
    <>
      <p>
        {ui(
          "Paste the customer's IcingDesk message in English or Hindi. Check the price and customer details before saving. Pasting does not send a reply.",
        )}
      </p>
      <label>
        {ui("WhatsApp enquiry")}
        <textarea
          value={raw}
          onChange={(e) => {
            set(e.target.value);
            E("");
          }}
          rows={9}
          maxLength={8000}
          placeholder={ui("Hello …")}
        />
      </label>
      {chat && (
        <button
          type="button"
          disabled={!raw.trim()}
          onClick={() => open({ ...chat(raw, products), amount: 0 })}
        >
          {ui("Read ordinary chat")}
        </button>
      )}
      <p role="alert">{ui(err)}</p>
      <button
        className="primary"
        disabled={!raw.trim()}
        onClick={() => {
          try {
            open(readEnquiry(raw, orders, products));
          } catch (e) {
            E((e as Error).message);
          }
        }}
      >
        <ClipboardPaste size={17} />
        {ui("Review draft")}
      </button>
    </>
  );
}
export function WorkQueue({
  orders,
  open,
  tr = (s: string) => s,
  lang = "en",
}: any) {
  const enquiries = orders.filter(
    (x: any) => x.status === "Enquiry" || x.status === "Pending confirmation",
  );
  const due = orders.filter(
    (x: any) =>
      ["Confirmed", "Preparing", "Ready", "Delivered"].includes(x.status) &&
      x.amount > x.paid,
  );
  return (
    <section className="queue">
      <div>
        <h3>{tr("Needs attention")}</h3>
        <p>
          {lang === "en" ? (
            <>
              {enquiries.length} {ui("awaiting a reply ·")} {due.length}{" "}
              {ui("with a balance")}
            </>
          ) : (
            <>
              {tr("Enquiries")} · {enquiries.length} / {tr("Unpaid")} ·{" "}
              {due.length}
            </>
          )}
        </p>
      </div>
      <div className="flex">
        <button onClick={() => open("Awaiting reply")}>
          {tr("Enquiries")} <b>{enquiries.length}</b>
        </button>
        <button onClick={() => open("Balance due")}>
          {tr("Unpaid")} <b>{due.length}</b>
        </button>
        <button className="primary" onClick={() => open("Paste")}>
          <MessageCircle size={17} />
          {tr("Paste enquiry")}
        </button>
      </div>
    </section>
  );
}
