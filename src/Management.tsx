import { customerDetails } from "./fulfilment.mjs";
import { ui } from "./locale";
import { changes, costOf } from "./production.mjs";
import React, { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Copy,
  Printer,
  IndianRupee,
  ShoppingBag,
  Wallet,
  TrendingUp,
} from "lucide-react";
export const today = () =>
  new Date(Date.now() + 19800000).toISOString().slice(0, 10);
type Order = {
  name: string;
  phone?: string;
  product?: string;
  date: string;
  time?: string;
  detail: string;
  amount: number;
  paid: number;
  status: string;
};
const money = (v: number) =>
  "₹" + v.toLocaleString("en-IN", { maximumFractionDigits: 2 });
export function Month({
  orders,
  onDay,
  value,
}: {
  orders: Order[];
  onDay: (day: string) => void;
  value: string;
}) {
  const [month, M] = useState((value || today()).slice(0, 7));
  const [y, m] = month.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const start = (first.getDay() + 6) % 7,
    count = new Date(y, m, 0).getDate();
  const shift = (n: number) => {
    const next = new Date(Date.UTC(y, m - 1 + n, 1));
    M(next.toISOString().slice(0, 7));
    onDay("");
  };
  return (
    <section className="panel month">
      <div className="row">
        <button aria-label={ui("Previous month")} onClick={() => shift(-1)}>
          <ChevronLeft />
        </button>
        <b>
          {first.toLocaleString(document.documentElement.lang + "-IN", {
            month: "long",
            year: "numeric",
          })}
        </b>
        <button aria-label={ui("Next month")} onClick={() => shift(1)}>
          <ChevronRight />
        </button>
      </div>
      <div className="weeks">
        {ui("Mon Tue Wed Thu Fri Sat Sun")
          .split(" ")
          .map((d) => (
            <span key={d}>{d}</span>
          ))}
        {Array.from({ length: start }, (_, i) => (
          <span key={"empty" + i} />
        ))}
        {Array.from({ length: count }, (_, i) => {
          const date = month + "-" + String(i + 1).padStart(2, "0"),
            n = orders.filter(
              (x) => x.date === date && x.status !== "Cancelled",
            ).length;
          return (
            <button
              key={date}
              aria-label={date + " · " + n + ui(" active")}
              aria-pressed={value === date}
              className={date === today() ? "today" : ""}
              onClick={() => onDay(value === date ? "" : date)}
            >
              {i + 1}
              {n > 0 && <span>{n}</span>}
            </button>
          );
        })}
      </div>
      <p>
        {ui(
          "Counts include open enquiries and exclude cancellations. Select a date to filter the list below.",
        )}
      </p>
    </section>
  );
}
export function Responses({
  order: o,
  bakery,
}: {
  order: Order;
  bakery: string;
}) {
  const [template, set] = useState("Order summary"),
    [copy, C] = useState("");
  let due = Math.max(0, o.amount - o.paid);
  const when = o.date + (o.time ? " · " + o.time + " IST" : "");
  const greeting = ui("Hello ") + o.name + ", ";
  const replies: Record<string, string> = {
    "Order summary":
      greeting +
      ui("here is your order update from ") +
      bakery +
      ".\n" +
      when +
      "\n" +
      (o.product || "") +
      " " +
      customerDetails(o.detail) +
      ui("\nStatus · ") +
      ui(o.status) +
      ui("\nTotal ") +
      money(o.amount) +
      ui(" · Received ") +
      money(o.paid) +
      (o.status === "Cancelled" ? "" : ui(" · Balance ") + money(due)),
    "Check details":
      greeting +
      ui("please check the details for ") +
      when +
      ".\n" +
      customerDetails(o.detail) +
      ui("\nEstimated price ") +
      money(o.amount) +
      ui(". We will confirm availability separately.\n") +
      bakery,
    "Request inspiration":
      greeting +
      ui("could you send a reference photo and the exact cake message for ") +
      when +
      ui("? We’ll check the design and final price.\n") +
      bakery,
  };
  if (
    due &&
    ["Confirmed", "Preparing", "Ready", "Delivered"].includes(o.status)
  )
    replies["Payment reminder"] =
      greeting +
      ui("the remaining balance for ") +
      when +
      ui(" is ") +
      money(due) +
      ui(". If you have already paid, please let us know. Thank you, ") +
      bakery +
      ".";
  const msg = replies[template];
  return (
    <div className="printable">
      <label>
        {ui("Reply template")}
        <select
          aria-label={ui("Reply template")}
          value={template}
          onChange={(e) => {
            set(e.target.value);
            C("");
          }}
        >
          {Object.keys(replies).map((k) => (
            <option key={k} value={k}>
              {ui(k)}
            </option>
          ))}
        </select>
      </label>
      <pre>{msg}</pre>
      <div className="tabs">
        <button onClick={() => window.print()}>
          <Printer size={16} />
          {ui("Print")}
        </button>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(msg);
              C("Copied");
            } catch {
              C("Select and copy the message above.");
            }
          }}
        >
          <Copy size={16} />
          {ui("Copy")}
        </button>
        {o.phone && (
          <a
            href={
              "https://wa.me/91" + o.phone + "?text=" + encodeURIComponent(msg)
            }
          >
            {ui("Review in WhatsApp ↗")}
          </a>
        )}
      </div>
      <output>{copy}</output>
    </div>
  );
}
export function Trends({ orders }: { orders: Order[] }) {
  const months = Array.from({ length: 6 }, (_, i) => {
    let [y, m] = today().split("-").map(Number);
    let date = new Date(Date.UTC(y, m - 6 + i, 1)),
      month = date.toISOString().slice(0, 7);
    let total = orders
      .filter((x) => x.status === "Delivered" && x.date.startsWith(month))
      .reduce((s, x) => s + x.amount, 0);
    return { date, total };
  });
  const max = Math.max(1, ...months.map((x) => x.total));
  const top = new Map<string, number>();
  orders
    .filter((x) => x.status === "Delivered" && x.product)
    .forEach((x) => top.set(x.product!, 1 + (top.get(x.product!) || 0)));
  const ranked = [...top].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const upcoming = orders
    .filter(
      (o) =>
        o.date >= today() &&
        ["Confirmed", "Preparing", "Ready"].includes(o.status),
    )
    .sort((a, b) =>
      (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")),
    )
    .slice(0, 4);
  return (
    <div className="two insights">
      <section className="panel">
        <h3>{ui("Delivered sales")}</h3>
        <p>{ui("Last six months by order date")}</p>
        {months.map((m) => (
          <div className="bar" key={m.date.toISOString()}>
            <span>
              {m.date.toLocaleString(document.documentElement.lang + "-IN", {
                month: "short",
              })}
            </span>
            <div>
              <i style={{ width: (100 * m.total) / max + "%" }} />
            </div>
            <b>{money(m.total)}</b>
          </div>
        ))}
        {ranked.length > 0 && (
          <>
            <h4>{ui("Most ordered · delivered only")}</h4>
            {ranked.map(([k, n]) => (
              <p key={k}>
                {k} · {n} {ui("orders")}
              </p>
            ))}
          </>
        )}
      </section>
      <section className="panel">
        <h3>{ui("Coming up")}</h3>
        <p>{ui("Confirmed, preparing and ready orders")}</p>
        {upcoming.length ? (
          upcoming.map((x, i) => (
            <p className="upcoming" key={i}>
              <CalendarDays size={18} />
              <span>
                {x.date} {x.time}
                <br />
                <b>{x.name}</b> · {ui(x.status)}
              </span>
            </p>
          ))
        ) : (
          <p className="hint">
            {ui(
              "No upcoming bookings. They’ll appear here when you confirm an order.",
            )}
          </p>
        )}
      </section>
    </div>
  );
}
export const metrics = [IndianRupee, Wallet, ShoppingBag, TrendingUp];
export function Costing({ recipes, saveBook }: any) {
  const [name, setName] = useState(""),
    [notice, say] = useState(""),
    [busy, pending] = useState(false);
  const [selected, select] = useState("");
  const load = (n: string) => {
    const r = recipes.find((x: any) => x.name === n);
    setName(n);
    select(n);
    W(r?.work ?? "");
    S(r?.sale ?? "");
    set(r?.items ?? [{ name: "", price: "", pack: "", used: "" }]);
    say("");
  };
  async function storeRecipe(remove = false) {
    if (busy) return;
    const label = name.trim();
    if (
      !remove &&
      (!label ||
        !valid ||
        !items.length ||
        items.some((i) => !i.name.trim() || !i.pack || !i.used || !i.price))
    ) {
      say(
        "Name the recipe and fill in each ingredient, price, pack size and amount used.",
      );
      return;
    }
    if (
      !remove &&
      recipes.some(
        (r: any) =>
          r.name !== selected && r.name.toLowerCase() === label.toLowerCase(),
      )
    ) {
      say(
        "That name is already saved. Choose it in Saved recipes to update it.",
      );
      return;
    }
    if (
      remove &&
      !confirm(ui("Remove ") + selected + ui(" from saved recipes?"))
    )
      return;
    pending(true);
    try {
      const next = recipes.filter((r: any) => r.name !== selected);
      if (!remove)
        next.push({ name: label, work: work || "0", sale: sale || "0", items });
      if (next.length > 50) throw Error(ui("Up to 50 recipes can be saved."));
      const prior = recipes.find((r: any) => r.name === selected);
      const latest = next.at(-1);
      const higher = remove ? [] : changes(prior, latest);
      await saveBook(next);
      if (remove) load("");
      else {
        select(label);
        setName(label);
      }
      say(
        remove
          ? "Recipe removed."
          : higher.length
            ? "Price increase · " +
              higher.join(", ") +
              ". Batch cost " +
              money(costOf(prior)) +
              " → " +
              money(costOf(latest)) +
              ". Review your selling price in Studio."
            : "Recipe saved.",
      );
    } catch (e) {
      say(String(e));
    } finally {
      pending(false);
    }
  }
  const [items, set] = useState([{ name: "", price: "", pack: "", used: "" }]),
    [work, W] = useState(""),
    [sale, S] = useState("");
  const cost = items.reduce(
    (sum, x) =>
      sum +
      (Number(x.pack) > 0
        ? (Number(x.price) * Number(x.used)) / Number(x.pack)
        : 0),
    Number(work),
  );
  const valid =
    items.every(
      (x) =>
        !(x.name || x.pack || x.price || x.used) ||
        (Number(x.pack) > 0 &&
          x.used !== "" &&
          Number(x.used) >= 0 &&
          x.price !== "" &&
          Number(x.price) >= 0),
    ) &&
    Number(work) >= 0 &&
    Number(sale) >= 0;
  return (
    <section className="panel">
      <h3>{ui("Recipe calculator")}</h3>
      <p>
        {ui(
          "Use the same unit for pack size and amount used. Save a recipe to keep costs private in your workspace.",
        )}
      </p>
      <div className="two">
        <label>
          {ui("Saved recipes")}
          <select
            disabled={busy}
            value={selected}
            onChange={(e) => load(e.target.value)}
          >
            <option value="">{ui("New recipe")}</option>
            {recipes.map((r: any) => (
              <option key={r.name}>{r.name}</option>
            ))}
          </select>
        </label>
        <label>
          {ui("Recipe name")}
          <input
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
      </div>
      {items.map((item, i) => (
        <div className="ingredient" key={i}>
          {Object.entries({
            name: "Ingredient",
            price: "Pack price (₹)",
            pack: "Pack size",
            used: "Amount used",
          }).map(([k, v]) => (
            <label key={k}>
              {ui(v)}
              <input
                type={k === "name" ? "text" : "number"}
                min="0"
                step="any"
                value={item[k as keyof typeof item]}
                onChange={(e) =>
                  set(
                    items.map((x, j) =>
                      j === i ? { ...x, [k]: e.target.value } : x,
                    ),
                  )
                }
              />
            </label>
          ))}
          <button
            aria-label={ui("Remove ingredient ") + (i + 1)}
            onClick={() => set(items.filter((_, j) => j !== i))}
          >
            {ui("Remove")}
          </button>
        </div>
      ))}
      <button
        onClick={() =>
          set([...items, { name: "", price: "", pack: "", used: "" }])
        }
      >
        {ui("+ Cost another ingredient")}
      </button>
      <div className="two">
        <label>
          {ui("Labour, packaging and overhead (₹)")}
          <input
            type="number"
            min="0"
            value={work}
            onChange={(e) => W(e.target.value)}
          />
        </label>
        <label>
          {ui("Selling price (₹)")}
          <input
            type="number"
            min="0"
            value={sale}
            onChange={(e) => S(e.target.value)}
          />
        </label>
      </div>
      <div className="tabs">
        <button
          disabled={busy}
          className="primary"
          onClick={() => storeRecipe()}
        >
          {selected ? ui("Update recipe") : ui("Save recipe")}
        </button>
        {selected && (
          <button disabled={busy} onClick={() => storeRecipe(true)}>
            {ui("Remove recipe")}
          </button>
        )}
        <span role="status">{ui(notice)}</span>
      </div>
      <output>
        {valid
          ? ui("Recipe cost ") +
            money(cost) +
            (sale
              ? ui(" · Profit ") +
                money(Number(sale) - cost) +
                (Number(sale) > 0
                  ? ui(" · Margin ") +
                    ((1 - cost / Number(sale)) * 100).toFixed(1) +
                    "%"
                  : "")
              : "")
          : ui("Check the amounts and use a positive pack size.")}
      </output>
    </section>
  );
}
