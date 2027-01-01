import { booked } from "./fulfilment.mjs";
import { orderCost } from "./production.mjs";
const dayMS = 86400000;
export const offsetDay = (day, offset) =>
  new Date(Date.parse(day) + offset * dayMS).toISOString().slice(0, 10);
export function weekSummary(l, day) {
  const start = offsetDay(day, -6),
    inside = (x) => x.date >= start && x.date <= day;
  const done = l.orders.filter((o) => o.status === "Delivered" && inside(o));
  const sum = (rows, fn = (x) => x.amount) =>
    Math.round(rows.reduce((v, x) => v + fn(x), 0) * 100) / 100;
  const sales = sum(done),
    expenses = sum(l.expenses.filter(inside)),
    costed = done.filter((o) => o.job && (o.job.recipe || orderCost(o) > 0));
  return {
    start,
    sales,
    expenses,
    net: sales - expenses,
    unpaid: sum(done, (o) => o.amount - o.paid),
    missing: done.length - costed.length,
    margin: sum(costed, (o) => o.amount - orderCost(o)),
  };
}
export function dayPlan(orders, day) {
  const active = orders
    .filter((o) => booked(o) && o.status !== "Delivered" && o.date >= day)
    .sort((a, b) =>
      (a.date + (a.time || "24:00")).localeCompare(
        b.date + (b.time || "24:00"),
      ),
    );
  return {
    count: active.filter((o) => o.date === day).length,
    next: active[0],
    due: orders.reduce((n, o) => (booked(o) ? n + o.amount - o.paid : n), 0),
  };
}
// One explicit permission per order. A newer booking supersedes a reminder.
export function followUps(orders, day) {
  const latest = new Map();
  for (const o of orders) {
    if (!o.phone || o.status === "Cancelled") continue;
    const previous = latest.get(o.phone);
    if (
      !previous ||
      o.date > previous.date ||
      (o.date === previous.date && !o.followUp)
    )
      latest.set(o.phone, o);
  }
  return [...latest.values()]
    .filter(
      (o) =>
        o.status === "Delivered" &&
        o.followUp &&
        o.followUp >= o.date &&
        o.followUp <= day,
    )
    .sort((a, b) => a.followUp.localeCompare(b.followUp));
}
