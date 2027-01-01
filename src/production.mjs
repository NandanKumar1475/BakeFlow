// Costs are in INR. Stock uses the same unit as each named recipe ingredient.
export const round = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const key = (s) => s.trim().toLowerCase();
export function costOf(r) {
  return round(
    Number(r.work) +
      r.items.reduce(
        (v, i) => v + (Number(i.price) * Number(i.used)) / Number(i.pack),
        0,
      ),
  );
}
export function minimum(cost, margin) {
  if (
    !Number.isFinite(cost) ||
    cost < 0 ||
    !Number.isFinite(margin) ||
    margin < 0 ||
    margin >= 100
  )
    throw Error("Use a valid cost and margin below 100%.");
  return Math.ceil(Math.round(cost * 100) / (100 - margin) - 1e-9);
}
export function offers(recipes, budget, margin, extra) {
  return recipes
    .map((r) => {
      const cost = round(costOf(r) + extra),
        price = Math.max(minimum(cost, margin), Math.ceil(Number(r.sale)));
      return {
        name: r.name,
        cost,
        price,
        profit: round(price - cost),
        fits: price <= budget,
      };
    })
    .sort((a, b) => a.price - b.price);
}
export function snapshot(r, batches = 1) {
  const need = new Map();
  for (const i of r.items) {
    const k = key(i.name);
    need.set(k, (need.get(k) || 0) + Number(i.used) * batches);
  }
  return {
    recipe: r.name,
    batches,
    base: round(costOf(r) * batches),
    materials: [...need].map(([name, n]) => ({
      name,
      qty: Math.ceil(n * 100 - 1e-8) / 100,
    })),
  };
}
export function orderCost(o) {
  return o.job ? round(o.job.base + o.job.extra) : null;
}
export const inProgress = (o) =>
  ["Preparing", "Ready", "Delivered"].includes(o.status);
export const scheduled = (o) => o.status === "Confirmed" || inProgress(o);
export function applyStock(stock, order) {
  const j = order.job;
  if (!j?.track || j.drawn || !inProgress(order)) return { stock, order };
  const next = stock.map((s) => ({ ...s }));
  for (const m of j.materials) {
    if (!m.qty) continue;
    const hits = next.filter((s) => key(s.name) === m.name);
    if (hits.length !== 1)
      throw Error(
        "Use one stock row named " +
          m.name +
          " in the same unit as your recipe.",
      );
    if (hits[0].amount < m.qty)
      throw Error(
        "Restock " +
          m.name +
          " first. Short by " +
          round(m.qty - hits[0].amount) +
          " " +
          hits[0].detail,
      );
    hits[0].amount = round(hits[0].amount - m.qty);
  }
  return { stock: next, order: { ...order, job: { ...j, drawn: true } } };
}
export function shopping(l, through = "9999-12-31") {
  const totals = new Map();
  for (const o of l.orders)
    if (o.status === "Confirmed" && o.date <= through && o.job && !o.job.drawn)
      for (const m of o.job.materials)
        totals.set(m.name, round((totals.get(m.name) || 0) + m.qty));
  return [...totals]
    .map(([name, need]) => {
      const matches = l.stock.filter((s) => key(s.name) === name),
        row = matches.length === 1 ? matches[0] : null;
      return {
        name,
        need,
        unit: row?.detail || "",
        have: row?.amount ?? null,
        buy:
          matches.length > 1
            ? null
            : Math.max(0, round(need - (row?.amount || 0))),
      };
    })
    .sort((a, b) => b.buy - a.buy);
}
export function occasion(date, now) {
  const year = Number(now.slice(0, 4));
  let next = year + date.slice(4);
  if (next < now) next = year + 1 + date.slice(4);
  return Math.round((Date.parse(next) - Date.parse(now)) / 86400000);
}
export const duration = (o) => o.job?.minutes || 0;
export function capacity(orders, day) {
  const list = orders.filter((o) => o.date === day && scheduled(o));
  return {
    minutes: list.reduce((n, o) => n + duration(o), 0),
    deliveries: list.filter((o) => o.job?.delivery).length,
    unknown: list.filter((o) => !duration(o)).length,
  };
}
export function overload(l, old) {
  if (!l.limits) return "";
  const days = new Set(l.orders.filter(scheduled).map((o) => o.date));
  function grouped(rows) {
    const m = new Map();
    for (const o of rows.filter(scheduled)) {
      const v = m.get(o.date) || [0, 0];
      v[0] += duration(o);
      v[1] += o.job?.delivery ? 1 : 0;
      m.set(o.date, v);
    }
    return m;
  }
  const before = grouped(old),
    after = grouped(l.orders);
  for (const day of days)
    for (const [i, k] of ["minutes", "deliveries"].entries())
      if (
        l.limits[k] &&
        after.get(day)[i] > l.limits[k] &&
        after.get(day)[i] > (before.get(day)?.[i] || 0)
      )
        return (
          "Daily " +
          (i ? "delivery" : "production time") +
          " limit reached on " +
          day +
          ". Choose another day."
        );
  return "";
}
export function changes(old, r) {
  if (!old) return [];
  return r.items.flatMap((i) => {
    const prev = old.items.find((p) => key(p.name) === key(i.name));
    if (!prev || Number(prev.price) === 0) return [];
    const increase =
      Number(i.price) /
        Number(i.pack) /
        (Number(prev.price) / Number(prev.pack)) -
      1;
    return increase > 0.00001
      ? [i.name + " +" + (increase * 100).toFixed(1) + "%"]
      : [];
  });
}
export function rewards(rows, step) {
  const completed = rows.filter((o) => o.status === "Delivered");
  return Math.max(
    0,
    Math.floor(completed.length / step) -
      completed.filter((o) => o.reward).length,
  );
}
export function quoteText(o, name, t = (s) => s) {
  return [
    name + t(" · Quote ") + o.quote.code,
    o.product || t("Custom order"),
    o.quote.scope,
    t("For ") + o.date + " " + (o.time || "") + " IST · ₹" + o.amount,
    t("Reply APPROVE ") +
      o.quote.code +
      t(" to accept these details. Booking and payment are separate."),
  ].join("\n");
}
