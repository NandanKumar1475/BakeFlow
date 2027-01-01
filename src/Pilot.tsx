import { Copy } from "./Studio";
import React, { useState } from "react";
import { ui } from "./locale";
import { today } from "./Management";
import { dayPlan, offsetDay, weekSummary, followUps } from "./pilot.mjs";
const amount = (n: number) =>
  "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
export function DayPlan({ orders, open }: any) {
  const day = today(),
    { count, next, due } = dayPlan(orders, day);
  return (
    <section className="pilotDay">
      <small>
        {ui("Today")} · {day} IST
      </small>
      <div className="pilotGrid">
        <button onClick={() => open(day)}>
          {ui("Due today")}
          <strong>{count}</strong>
        </button>
        <button onClick={() => open("")}>
          {ui("Unpaid")}
          <strong>{amount(due)}</strong>
        </button>
        {next ? (
          <button onClick={() => open(next.date)}>
            {ui("Next handover")}
            <strong>{next.name}</strong>
            {next.date} · {next.time || ui("Time not set")}
          </button>
        ) : (
          <p>{ui("No upcoming handovers")}</p>
        )}
      </div>
    </section>
  );
}
export function ReviewTime({ date }: any) {
  const check = offsetDay(date, 2);
  return (
    <div className="pilotStatus">
      <b>{ui("Manual review pending")}</b>
      <p>
        {ui("Submitted")} · {date} → {ui("Check back")} · {check} IST
      </p>
      <p>
        {ui(
          "This is a reminder, not a guaranteed approval date. Only you can publish.",
        )}
      </p>
      {today() >= check && (
        <a href="mailto:bakeflowindia@gmail.com?subject=IcingDesk%20menu%20review">
          {ui("Follow up with support")} ↗
        </a>
      )}
    </div>
  );
}
export function Week({ l }: any) {
  const end = today(),
    w = weekSummary(l, end);
  return (
    <details className="pilotWeek">
      <summary>
        {ui("Last 7 days")} ·{" "}
        {w.sales > 0 && !w.expenses
          ? ui("Log expenses to estimate profit")
          : ui("Estimated profit") + " " + amount(w.net)}
      </summary>
      <p>
        {w.start} — {end} IST
      </p>
      <dl>
        {[
          [ui("Delivered sales"), amount(w.sales)],
          [ui("Expenses"), amount(w.expenses)],
          [ui("Unpaid on deliveries"), amount(w.unpaid)],
          [ui("Margin on costed orders"), amount(w.margin)],
          [ui("Missing costs"), w.missing],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p>
        {ui(
          "Estimate = delivered sales minus logged expenses. Includes unpaid sales. Record all expenses. Order costs are shown separately.",
        )}
      </p>
    </details>
  );
}
export function FollowUpField({ draft, set }: any) {
  if (
    !/^[6-9]\d{9}$/.test(draft.phone || "") ||
    draft.status !== "Delivered" ||
    !draft.date
  )
    return null;
  return (
    <div className="pilotStatus">
      <label>
        <input
          type="checkbox"
          checked={!!draft.followUp}
          onChange={(e) =>
            set({
              ...draft,
              followUp: e.target.checked
                ? offsetDay(draft.date, 30)
                : undefined,
            })
          }
        />
        {ui("Customer agreed to one reorder reminder")}
      </label>
      {draft.followUp && (
        <label>
          {ui("Follow-up date")}
          <input
            required
            type="date"
            min={draft.date}
            value={draft.followUp}
            onChange={(e) =>
              set({ ...draft, followUp: e.target.value || undefined })
            }
          />
        </label>
      )}
    </div>
  );
}
export function FollowUps({ a, write, site }: any) {
  const [busy, setBusy] = useState(false),
    [error, show] = useState("");
  const rows = followUps(a.l.orders, today());
  if (!rows.length) return null;
  return (
    <details className="pilotWeek">
      <summary>
        {ui("Reorder reminders")} · {rows.length}
      </summary>
      <p>
        {ui(
          "Confirm permission before copying. Nothing is sent automatically. Clear after contact or withdrawal.",
        )}
      </p>
      {rows.map((o) => {
        const text =
          ui("Hi ") +
          o.name +
          ui(", would you like to order again from ") +
          a.b.name +
          "? " +
          (a.live ? site + "/s/" + a.slug : "");
        return (
          <div className="pilotStatus" key={o.phone}>
            <b>
              {o.name} · {o.followUp} · •••{o.phone.slice(-4)}
            </b>
            <p>{text}</p>
            <Copy text={text} />
            <button
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                show("");
                try {
                  await write(a.b, {
                    ...a.l,
                    orders: a.l.orders.map((x: any) =>
                      x.phone === o.phone ? { ...x, followUp: undefined } : x,
                    ),
                  });
                } catch (e) {
                  show(String(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              {ui("Clear reminders for this number")}
            </button>
          </div>
        );
      })}
      <p role="alert">{error}</p>
    </details>
  );
}
