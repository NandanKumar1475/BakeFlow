import { ui } from "./locale";
import React, { useState } from "react";
import { ChefHat, CalendarDays, ArrowRight, Heart } from "lucide-react";
import {
  capacity,
  costOf,
  occasion,
  offers,
  orderCost,
  quoteText,
  rewards,
  shopping,
  snapshot,
} from "./production.mjs";
import { today } from "./Management";
import "./studio.css";

const money = (n: number) =>
  "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const when = (o: any) => o.date + " " + (o.time || "");
const pretty = (n: number) => Math.floor(n / 60) + "h " + (n % 60) + "m";
export function Copy({ text }: any) {
  const [msg, set] = useState("");
  return (
    <>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            set("Copied");
          } catch {
            set("Select the text above to copy.");
          }
        }}
      >
        {ui("Copy text")}
      </button>{" "}
      <span role="status">{msg}</span>
    </>
  );
}
function Metric({ title, amount }: any) {
  return (
    <div>
      <small>{title}</small>
      <strong>{amount}</strong>
    </div>
  );
}
export function Match({ recipes, create }: any) {
  const [budget, B] = useState("1500"),
    [margin, M] = useState("30"),
    [extra, E] = useState("0"),
    [base, S] = useState("840");
  const sample = !recipes.length;
  const valid =
    [budget, extra, margin, ...(sample ? [base] : [])].every(
      (v) =>
        v !== "" &&
        Math.abs(+v * 100 - Math.round(+v * 100)) < 0.000001 &&
        +v >= 0 &&
        +v <= 1000000,
    ) &&
    +margin <= 90 &&
    +budget > 0;
  const rows = valid
    ? offers(
        sample
          ? ["Classic", "Celebration", "Signature"].map((name, i) => ({
              name,
              work: +base + [0, 210, 490][i],
              items: [],
              sale: 0,
            }))
          : recipes,
        +budget,
        +margin,
        +extra,
      )
    : [];
  const fit = rows.filter((o: any) => o.fits);
  const [pick, P] = useState("");
  const choice = fit.find((x: any) => x.name === pick) || fit.at(-1);
  const txt = !valid
    ? ""
    : choice
      ? ui("I can offer ") +
        choice.name +
        ui(" for ") +
        money(choice.price) +
        ui(
          ". Please confirm the design, date and pickup time so I can check availability.",
        )
      : ui("My closest option is ") +
        rows[0].name +
        ui(" at ") +
        money(rows[0].price) +
        ui(". Would you like a different size or budget?");
  return (
    <div className="studio">
      <section className="studioHero">
        <small>
          {sample
            ? ui("Sample pricing · Try it here")
            : ui("Private costing · One recipe batch")}
        </small>
        <h2>{ui("What fits their budget?")}</h2>
        <p>
          {sample
            ? ui(
                "Try three designs with sample upgrades of ₹210 and ₹490. Save recipes in Overview to use your own prices.",
              )
            : ui(
                "Compare saved recipes at your target margin. Existing selling prices are the minimum.",
              )}
        </p>
        <div className="kitGrid">
          {[
            [budget, B, "Customer budget (₹)"],
            [margin, M, "Target margin (%)"],
            [extra, E, "Extra costs (₹)"],
            ...(sample ? [[base, S, "Sample base cost (₹)"]] : []),
          ].map(([v, set, label]: any) => (
            <label key={label}>
              {ui(label)}
              <input
                type="number"
                step=".01"
                min="0"
                max={set === M ? 90 : 1000000}
                value={v}
                onChange={(e) => set(e.target.value)}
              />
            </label>
          ))}
        </div>
      </section>
      <p role="status">
        {valid
          ? fit.length +
            ui(" of ") +
            rows.length +
            ui(" options fit · prices rounded up to whole rupees.")
          : ui(
              "Enter a positive budget, non-negative costs and a margin of 0–90%.",
            )}
      </p>
      <div className="offerGrid">
        {rows.map((o: any) => (
          <button
            type="button"
            key={o.name}
            disabled={!o.fits}
            aria-pressed={choice === o}
            onClick={() => P(o.name)}
          >
            <small>
              {o.fits
                ? choice === o
                  ? ui("✓ Selected")
                  : ui("Fits budget")
                : money(o.price - Number(budget)) + ui(" over")}
            </small>
            <h3>{o.name}</h3>
            <strong>{money(o.price)}</strong>
            <span>
              {ui("Cost")} {money(o.cost)} {ui("· profit")} {money(o.profit)}
            </span>
          </button>
        ))}
      </div>
      {valid && (
        <section className="panel">
          <small>
            {sample
              ? ui("Sample reply")
              : ui("Customer reply · review before sharing")}
          </small>
          <p>{txt}</p>
          {!sample && (
            <div className="tabs">
              <Copy text={txt} />
              {choice && (
                <button
                  className="primary"
                  onClick={() => create(choice, +extra)}
                >
                  {ui("Draft order")} <ArrowRight size={16} />
                </button>
              )}
            </div>
          )}
        </section>
      )}
      <p className="hint">
        {ui(
          "Price floor = cost ÷ (1 − margin). Include labour, packaging, delivery and overhead exactly once. Confirm serving size and availability separately.",
        )}
      </p>
    </div>
  );
}
export function jobFor(r: any, extra = 0) {
  return {
    ...(r ? snapshot(r) : { recipe: "", base: 0, batches: 1, materials: [] }),
    extra,
    minutes: 0,
    track: false,
    drawn: false,
    delivery: false,
  };
}
export function JobFields({ o, set, l, stock }: any) {
  const j = o.job,
    update = (patch: any) =>
      set({ ...o, job: { ...(j || jobFor(null)), ...patch } });
  const event = o.occasion;
  return (
    <div className="studio">
      <details open={!!j}>
        <summary>{ui("Costs, stock & workload")}</summary>
        <label>
          {ui("Costing recipe")}
          <select
            disabled={j?.drawn}
            value={j?.recipe || ""}
            onChange={(e) => {
              const r = l.recipes?.find((v: any) => v.name === e.target.value);
              update({
                ...jobFor(r, j?.extra || 0),
                minutes: j?.minutes || 0,
                delivery: j?.delivery || false,
              });
            }}
          >
            <option value="">{ui("Manual costs only")}</option>
            {j?.recipe && !l.recipes?.some((v: any) => v.name === j.recipe) && (
              <option>{j.recipe}</option>
            )}
            {l.recipes?.map((v: any) => (
              <option key={v.name}>{v.name}</option>
            ))}
          </select>
        </label>
        {j?.recipe && (
          <label>
            {ui("Recipe batches")}
            <input
              type="number"
              min="1"
              max="1000"
              value={j.batches}
              disabled={
                j.drawn || !l.recipes?.some((v: any) => v.name === j.recipe)
              }
              onChange={(e) =>
                update(
                  snapshot(
                    l.recipes.find((v: any) => v.name === j.recipe),
                    Number(e.target.value),
                  ),
                )
              }
            />
          </label>
        )}
        <label>
          {j?.recipe
            ? ui("Extra costs (₹)")
            : ui("Total cost including labour (₹)")}
          <input
            type="number"
            min="0"
            max="100000000"
            step=".01"
            value={j?.extra ?? ""}
            onChange={(e) => update({ extra: +e.target.value })}
          />
        </label>
        <label>
          {ui("Hands-on minutes")}
          <input
            type="number"
            min="0"
            max="1440"
            value={j?.minutes ?? ""}
            onChange={(e) => update({ minutes: +e.target.value })}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={!!j?.delivery}
            onChange={(e) => update({ delivery: e.target.checked })}
          />{" "}
          {ui("Delivery run")}
        </label>
        {stock && j?.recipe && (
          <>
            <label>
              <input
                type="checkbox"
                checked={j.track}
                disabled={j.drawn}
                onChange={(e) => update({ track: e.target.checked })}
              />{" "}
              {ui("Deduct ingredients when preparing")}
            </label>
            <p>
              {ui(
                "Use identical names and units in Ingredients. Confirmed batches appear on the shopping list. Preparing, Ready or Delivered deducts once. Record waste or returns manually.",
              )}
            </p>
          </>
        )}
        {j && (
          <p>
            {ui("Batch cost")} {money(j.base)} {ui("· Order cost")}{" "}
            {money(orderCost(o)!)}
          </p>
        )}
      </details>
      <details open={!!event}>
        <summary>{ui("Birthday & anniversary")}</summary>
        <label>
          {ui("Occasion")}
          <select
            value={event?.kind || ""}
            onChange={(e) =>
              set({
                ...o,
                occasion: e.target.value
                  ? { kind: e.target.value, date: o.date, consent: false }
                  : undefined,
              })
            }
          >
            <option value="">{ui("None")}</option>
            <option value="Birthday">{ui("Birthday")}</option>
            <option value="Anniversary">{ui("Anniversary")}</option>
          </select>
        </label>
        {event && (
          <>
            <label>
              {ui("Occasion date")}
              <input
                type="date"
                required
                value={event.date}
                onChange={(e) =>
                  set({ ...o, occasion: { ...event, date: e.target.value } })
                }
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={event.consent}
                onChange={(e) =>
                  set({
                    ...o,
                    occasion: { ...event, consent: e.target.checked },
                  })
                }
              />{" "}
              {ui("Customer agreed to annual reminders")}
            </label>
          </>
        )}
      </details>
    </div>
  );
}
export function Margin({ order: o, recipes }: any) {
  if (!o.job || o.status === "Cancelled") return null;
  const j = o.job,
    cost = orderCost(o)!,
    gain = o.amount - cost;
  if (!j.recipe && !cost)
    return <div className="gain">{ui("Enter costs to estimate profit.")}</div>;
  const recipe = recipes?.find((r: any) => r.name === j.recipe);
  return (
    <div className="gain">
      <b>
        {o.status === "Delivered" ? ui("Recorded") : ui("Estimated")}{" "}
        {ui("profit")} {money(gain)}
      </b>{" "}
      {ui("· cost")} {money(cost)}{" "}
      {j.minutes > 0
        ? " · " + money((gain * 60) / j.minutes) + ui("/hour")
        : ""}
      {j.drawn ? ui(" · Stock deducted") : ""}
      {recipe && costOf(recipe) * j.batches > j.base + 0.005 && (
        <p>
          {ui("Recipe cost increased to")} {money(costOf(recipe) * j.batches)}
          {ui(". Review before repeating this order.")}
        </p>
      )}
    </div>
  );
}
function Kitchen({ l, save, edit, b }: any) {
  const [day, setDay] = useState(today()),
    [msg, say] = useState("");
  const tasks = l.orders
    .map((o: any, i: number) => ({ ...o, i }))
    .filter(
      (o: any) =>
        o.date === day &&
        ["Confirmed", "Preparing", "Ready"].includes(o.status),
    )
    .sort((a: any, b: any) => when(a).localeCompare(when(b)));
  const usage = capacity(l.orders, day),
    needs = shopping(l, day);
  const grouped = new Map<string, number>();
  for (const o of tasks)
    if (o.job?.recipe)
      grouped.set(
        o.job.recipe,
        (grouped.get(o.job.recipe) || 0) + o.job.batches,
      );
  return (
    <div className="studio">
      <section className="studioHero">
        <small>{ui("Production planner · IST")}</small>
        <h2>{ui("In the kitchen")}</h2>
        <label>
          {ui("Production date")}
          <input
            type="date"
            value={day}
            onChange={(e) => setDay(e.target.value)}
          />
        </label>
        <div className="kitGrid">
          <Metric title={ui("Open jobs")} amount={tasks.length} />
          <Metric
            title={ui("Booked labour")}
            amount={
              pretty(usage.minutes) +
              (l.limits?.minutes ? " / " + pretty(l.limits.minutes) : "")
            }
          />
          <Metric
            title={ui("Delivery runs")}
            amount={
              usage.deliveries +
              (l.limits?.deliveries ? " / " + l.limits.deliveries : "")
            }
          />
        </div>
        {!!usage.unknown && (
          <p>
            {usage.unknown}{" "}
            {usage.unknown === 1 ? ui("booking has") : ui("bookings have")}{" "}
            {ui("no time estimate. Edit them before accepting more work.")}
          </p>
        )}
      </section>
      <section className="panel">
        <h3>{ui("Production run")}</h3>
        <p>
          {[...grouped].map(([k, n]) => k + " × " + n).join(" · ") ||
            ui("Link a recipe in an order to group batches.")}
        </p>
        {!tasks.length && <p>{ui("No open bookings for this date.")}</p>}
        {tasks.map((o: any) => (
          <div className="workLine" key={o.i}>
            <div>
              <b>
                {o.time || ui("Time needed")} · {o.name}
              </b>
              <br />
              {o.product || o.job?.recipe || ui("Custom order")} ·{" "}
              {ui(o.status)} {o.job?.minutes ? pretty(o.job.minutes) : ""}{" "}
              {o.job?.delivery ? ui(" · Delivery") : ""}
            </div>
            <button onClick={() => edit(o)}>{ui("Open job")}</button>
          </div>
        ))}
      </section>
      {b.allowStock !== false && (
        <section className="panel">
          <small>
            {ui("Confirmed orders through")} {day}
          </small>
          <h3>{ui("Shopping list")}</h3>
          <p>
            {ui(
              "Includes earlier outstanding orders. Match recipe and stock names and units. Stock is physically deducted only for linked orders with deduction enabled.",
            )}
          </p>
          {needs.map((n: any) => (
            <div key={n.name} className="workLine">
              <span>
                <b>{n.name}</b>
                <br />
                {ui("Need")} {n.need} {ui("· on hand")} {n.have ?? "unknown"}{" "}
                {n.unit}
              </span>
              <b>
                {n.buy === null
                  ? ui("Check duplicate stock rows")
                  : n.buy
                    ? ui("Buy ") + n.buy + " " + n.unit
                    : ui("Covered")}
              </b>
            </div>
          ))}
          {needs.length ? (
            <Copy
              text={
                needs
                  .filter((n: any) => n.buy)
                  .map((n: any) => n.name + " · " + n.buy + " " + n.unit)
                  .join("\n") || "No tracked shortages"
              }
            />
          ) : (
            <p>{ui("No reserved ingredients yet.")}</p>
          )}
        </section>
      )}
      <details>
        <summary>{ui("Daily workload limits")}</summary>
        <p>
          {ui(
            "Use 0 for unlimited. Limits apply to recorded minutes and delivery runs at booking. Set customer slot counts in Store.",
          )}
        </p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            try {
              await save({
                ...l,
                limits: {
                  minutes: Number(f.get("minutes")),
                  deliveries: Number(f.get("deliveries")),
                },
              });
              say("Daily limits saved.");
            } catch (e) {
              say(String(e));
            }
          }}
        >
          <label>
            {ui("Minutes per day")}
            <input
              name="minutes"
              type="number"
              min="0"
              max="1440"
              required
              defaultValue={l.limits?.minutes || 0}
            />
          </label>
          <label>
            {ui("Deliveries per day")}
            <input
              name="deliveries"
              type="number"
              min="0"
              max="999"
              required
              defaultValue={l.limits?.deliveries || 0}
            />
          </label>
          <button>{ui("Save limits")}</button>
          <output>{msg}</output>
        </form>
      </details>
    </div>
  );
}
export function Studio({ a, save, edit, create, link }: any) {
  const [mode, set] = useState("Quotes");
  return (
    <div className="studio">
      <div className="studioNav">
        {[
          ["Quotes", ChefHat],
          ["Kitchen", CalendarDays],
          ["Growth", Heart],
        ].map(([name, Icon]: any) => (
          <button
            key={name}
            aria-pressed={mode === name}
            onClick={() => set(name)}
          >
            <Icon size={16} />
            {ui(name)}
          </button>
        ))}
      </div>
      {mode === "Quotes" ? (
        <Match recipes={a.l.recipes || []} create={create} />
      ) : mode === "Kitchen" ? (
        <Kitchen {...{ l: a.l, save, edit, b: a.b }} />
      ) : (
        <Growth {...{ a, save, link }} />
      )}
    </div>
  );
}
export function Approval({ o, b, save }: any) {
  const [err, say] = useState(""),
    [busy, set] = useState(false);
  const q = o.quote;
  async function update(quote: any) {
    set(true);
    try {
      await save(quote);
      say("");
    } catch (e) {
      say(String(e));
    } finally {
      set(false);
    }
  }
  return (
    <details className="approval">
      <summary>
        {ui("Quote approval")}{" "}
        {q?.approved ? ui("· Reply verified") : q ? ui("· Awaiting reply") : ""}
      </summary>
      {!q ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const scope = String(
              new FormData(e.currentTarget).get("scope"),
            ).trim();
            if (!scope) return;
            update({
              scope,
              approved: false,
              code: crypto.randomUUID().slice(0, 8).toUpperCase(),
            });
          }}
        >
          <label>
            {ui("Customer-facing design and handover details")}
            <textarea name="scope" required maxLength={360} />
          </label>
          <button disabled={busy}>{ui("Create approval request")}</button>
        </form>
      ) : (
        <>
          <p style={{ whiteSpace: "pre-wrap" }}>{quoteText(o, b.name, ui)}</p>
          <Copy text={quoteText(o, b.name, ui)} />
          {!q.approved && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const text = String(new FormData(e.currentTarget).get("reply"))
                  .trim()
                  .toUpperCase();
                if (text !== "APPROVE " + q.code)
                  return say("Reply must match APPROVE " + q.code);
                update({ ...q, approved: true });
              }}
            >
              <label>
                {ui("Paste verified customer reply")}
                <input required name="reply" />
              </label>
              <label>
                <input required type="checkbox" />{" "}
                {ui("I checked the sender in WhatsApp")}
              </label>
              <button disabled={busy}>{ui("Record approval")}</button>
            </form>
          )}
          <p>
            {ui(
              "Manual record only. Changes to the quote invalidate this reply. No booking or payment is made.",
            )}
          </p>
          <button disabled={busy} onClick={() => update(undefined)}>
            {ui("Discard quote")}
          </button>
        </>
      )}
      {err && <p role="alert">{ui(err)}</p>}
    </details>
  );
}
function Growth({ a, save, link }: any) {
  const l = a.l,
    events = l.events || [],
    now = today(),
    [msg, say] = useState(""),
    [busy, pending] = useState(false);
  const reminders = l.orders
    .filter((o: any) => o.occasion?.consent && o.status !== "Cancelled")
    .map((o: any) => ({ ...o, days: occasion(o.occasion.date, now) }))
    .sort((x: any, y: any) => x.days - y.days);
  async function change(patch: any) {
    pending(true);
    try {
      await save({ ...l, ...patch });
      say("Saved.");
      return true;
    } catch (e) {
      say(String(e));
    } finally {
      pending(false);
    }
  }
  return (
    <div className="studio">
      <section className="studioHero">
        <small>{ui("Customer care")}</small>
        <h2>{ui("Give them a reason to return.")}</h2>
        <p>
          {ui(
            "Only contact customers who opted in. Review each draft before sharing. No automatic messages.",
          )}
        </p>
      </section>
      <section className="panel">
        <h3>{ui("Occasions")}</h3>
        {!reminders.length && (
          <p>
            {ui(
              "Add a birthday or anniversary and permission in the order editor.",
            )}
          </p>
        )}
        {reminders.map((o: any, i: number) => {
          const text =
            ui("Hi ") +
            o.name +
            ui("! Planning a cake for your ") +
            ui(o.occasion.kind).toLowerCase() +
            ui("? We’d love to help. ") +
            (a.live ? link : "");
          return (
            <details key={i}>
              <summary>
                {o.name} · {ui(o.occasion.kind)} ·{" "}
                {o.days ? o.days + ui(" days") : ui("Today")}
              </summary>
              <p>{text}</p>
              <Copy text={text} />
            </details>
          );
        })}
      </section>
      <section className="panel">
        <small>{ui("Seasonal campaigns")}</small>
        <h3>{ui("Festival planner")}</h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const f = e.currentTarget;
            const x: any = Object.fromEntries(new FormData(f));
            if (x.cutoff > x.date)
              return say("Order cutoff must be on or before the handover.");
            if (await change({ events: [...events, x] })) f.reset();
          }}
        >
          <label>
            {ui("Festival or occasion")}
            <input
              name="name"
              placeholder={ui("Diwali gift boxes")}
              required
              maxLength={60}
            />
          </label>
          <div className="kitGrid">
            <label>
              {ui("Order cutoff")}
              <input name="cutoff" type="date" required />
            </label>
            <label>
              {ui("Handover date")}
              <input name="date" type="date" required />
            </label>
          </div>
          <label>
            {ui("Offer details")}
            <textarea name="offer" required maxLength={240} />
          </label>
          <button disabled={busy || events.length >= 30}>
            {ui("Save campaign")}
          </button>
        </form>
        {events.map((v: any, i: number) => {
          const txt =
            v.name +
            " · " +
            v.offer +
            " · Order by " +
            v.cutoff +
            " for " +
            v.date +
            ". " +
            (a.live ? link : "");
          return (
            <div className="workLine" key={i}>
              <div>
                <b>
                  {v.cutoff < now ? ui("Closed") : ui("Open until ") + v.cutoff}
                </b>
                <p>{txt}</p>
                {v.cutoff >= now && <Copy text={txt} />}
              </div>
              <button
                disabled={busy}
                onClick={() =>
                  change({
                    events: events.filter((_: any, j: number) => j !== i),
                  })
                }
              >
                {ui("Remove")}
              </button>
            </div>
          );
        })}
      </section>
      <section className="panel">
        <h3>{ui("Loyalty rewards")}</h3>
        <p>
          {ui(
            "One complimentary extra per milestone. Check balances and record rewards under Customers. Only delivered orders with a phone count. Changing the milestone recalculates all balances.",
          )}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            change({
              loyalty: Number(new FormData(e.currentTarget).get("step")),
            });
          }}
        >
          <label>
            {ui("Delivered orders per reward")}
            <input
              name="step"
              type="number"
              min="1"
              max="100"
              required
              defaultValue={l.loyalty || 5}
            />
          </label>
          <button disabled={busy}>{ui("Save reward rule")}</button>
        </form>
      </section>
      <p role="status">{msg}</p>
    </div>
  );
}
export function Loyalty({ rows, step, redeem }: any) {
  const [err, say] = useState(""),
    [busy, set] = useState(false);
  const n = rewards(rows, step);
  return (
    <div className="gain">
      {ui("Every")} {step} {ui("deliveries ·")} {n} {ui("reward(s) available")}{" "}
      {n > 0 && (
        <button
          disabled={busy}
          onClick={async () => {
            if (
              !confirm(
                ui("Record a complimentary extra given to this customer?"),
              )
            )
              return;
            set(true);
            try {
              await redeem(
                rows.find((r: any) => r.status === "Delivered" && !r.reward),
              );
            } catch (e) {
              say(String(e));
            } finally {
              set(false);
            }
          }}
        >
          {ui("Record reward")}
        </button>
      )}
      {err}
    </div>
  );
}
export function Gallery({ products, open, hi }: any) {
  const [expanded, toggle] = useState(false);
  const cakes = products.filter((p: any) => p.cake && p.pic);
  if (!cakes.length) return null;
  return (
    <details
      className="designBook"
      onToggle={(e) => toggle(e.currentTarget.open)}
    >
      <summary>{hi ? "केक डिज़ाइन देखें" : ui("Cake design gallery")}</summary>
      <p>
        {hi
          ? "अपना डिज़ाइन चुनें"
          : ui("Pick a starting design, then personalise it.")}
      </p>
      <div>
        {expanded &&
          cakes.flatMap((c: any) =>
            [c.pic, c.extra].filter(Boolean).map((pic: any, i: number) => (
              <button key={c.name + i} onClick={() => open(c, true, i === 1)}>
                <img loading="lazy" src={pic} alt="" />
                {c.name} {i ? "· 2" : ""}
              </button>
            )),
          )}
      </div>
    </details>
  );
}
