import test from "node:test";
import assert from "node:assert/strict";
import {
  changes,
  snapshot,
  applyStock,
  capacity,
  shopping,
  offers,
  minimum,
  occasion,
  orderCost,
  overload,
  quoteText,
  rewards,
} from "../src/production.mjs";
import { ledger } from "../src/rules.mjs";
const r = {
  name: "Velvet",
  items: [{ name: "Flour", price: "100", pack: "500", used: "125" }],
  sale: "100",
  work: "45",
};
const day = "2027-01-01",
  o = {
    date: day,
    name: "Alice",
    amount: 200,
    paid: 0,
    detail: "Private",
    status: "Confirmed",
    job: {
      ...snapshot(r, 2),
      minutes: 90,
      extra: 10,
      delivery: true,
      track: true,
      drawn: false,
    },
  };
const l = {
  orders: [o],
  expenses: [],
  stock: [],
  recipes: [r],
  limits: { minutes: 100, deliveries: 1 },
};
test("Price floor preserves margin and respects a higher selling price", () => {
  assert.equal(minimum(70, 30), 100);
  assert.throws(() => minimum(70, 100));
  assert.deepEqual(offers([r], 114, 30, 10)[0], {
    name: r.name,
    cost: 80,
    price: 115,
    profit: 35,
    fits: false,
  });
  assert.equal(offers([r], 100, 10, 0)[0].price, 100);
  assert.equal(orderCost(o), 150);
  assert.deepEqual(changes(r, { items: [{ ...r.items[0], pack: "250" }] }), [
    "Flour +100.0%",
  ]);
});
test("Reservations aggregate, shortage is atomic, stock draws once", () => {
  const stock = [{ name: " FLOUR ", amount: 300, detail: "g" }];
  const job = { ...o, status: "Preparing" };
  assert.equal(shopping({ ...l, stock, orders: [o, o] }, day)[0].buy, 200);
  assert.deepEqual(shopping(l, "2026-12-31"), []);
  assert.throws(() => applyStock([...stock, ...stock], job));
  assert.throws(() => applyStock([{ ...stock[0], amount: 20 }], job));
  const result = applyStock(stock, job);
  assert.equal(stock[0].amount, 300);
  assert.equal(
    applyStock(result.stock, { ...result.order, status: "Delivered" }).stock[0]
      .amount,
    50,
  );
  assert.equal(applyStock(stock, o).stock, stock);
});
test("Capacity blocks new overscheduling and allows existing updates", () => {
  assert.deepEqual(capacity([o, { ...o, status: "Cancelled" }], day), {
    minutes: 90,
    deliveries: 1,
    unknown: 0,
  });
  assert.match(overload({ ...l, orders: [o, o] }, [o]), /production/);
  assert.match(
    overload({ ...l, orders: [o, o], limits: { deliveries: 1 } }, [o]),
    /delivery/,
  );
  assert.equal(overload({ ...l, orders: [o, o] }, [o, o]), "");
});
test("Opt-in dates, quote privacy and rewards", () => {
  assert.equal(occasion("2025-01-01", "2026-12-31"), 1);
  assert.equal(occasion("2024-02-29", "2027-02-28"), 1);
  const d = { ...o, status: "Delivered" };
  assert.equal(rewards([o, d, d], 2), 1);
  assert.equal(rewards([d, { ...d, reward: true }], 2), 0);
  const msg = quoteText(
    { ...o, quote: { code: "1234", scope: "Roses" } },
    "Baker",
  );
  assert.match(msg, /APPROVE 1234/);
  assert.doesNotMatch(msg, /Private|Flour|150/);
});
test("Reject malformed extensions without invalidating old workspaces", () => {
  assert(ledger(l));
  assert(!ledger({ ...l, loyalty: -1 }));
  assert(
    !ledger({
      ...l,
      events: [
        { date: day, cutoff: "2028-01-01", offer: "Offer", name: "Sale" },
      ],
    }),
  );
  assert(!ledger({ ...l, orders: [{ ...o, job: { ...o.job, minutes: -1 } }] }));
});

import { separateDelivery, customerDetails } from "../src/fulfilment.mjs";
test("Private delivery labels stay out of customer details without losing restrictions", () => {
  for (const marker of [
    "Deliver to",
    "Delivery at",
    "Address:",
    "पता:",
    "पत्ता:",
  ]) {
    const detail =
      "No nuts, " + marker + " PrivateLane 47, without milk · Classic";
    assert.match(separateDelivery(detail).privateNote, /PrivateLane/);
    const pub = customerDetails(detail);
    assert.doesNotMatch(pub, /PrivateLane/);
    assert.match(pub, /No nuts/);
    assert.match(pub, /without milk/);
  }
  assert.equal(customerDetails("Deliver tomorrow"), "Deliver tomorrow");
});

import { dayPlan, weekSummary, followUps, offsetDay } from "../src/pilot.mjs";
test("Daily queue and rolling seven-day totals distinguish sales, expenses, balances and margin", () => {
  const done = { ...o, status: "Delivered", paid: 40 };
  const first = { ...done, date: offsetDay(day, -6), job: undefined };
  const late = { ...done, date: offsetDay(day, -7) };
  const future = { ...o, date: offsetDay(day, 1) };
  const cancel = { ...o, status: "Cancelled" };
  const orders = [done, first, late, future, cancel, o];
  assert.deepEqual(dayPlan(orders, day), { count: 1, next: o, due: 880 });
  const summary = weekSummary(
    {
      orders,
      expenses: [
        { date: day, amount: 70 },
        { date: late.date, amount: 99 },
      ],
    },
    day,
  );
  assert.equal(summary.start, "2026-12-26");
  assert.equal(summary.sales, 400);
  assert.equal(summary.expenses, 70);
  assert.equal(summary.net, 330);
  assert.equal(summary.unpaid, 320);
  assert.equal(summary.missing, 1);
  assert.equal(summary.margin, 200 - orderCost(done));
});
test("Reorders require explicit per-order permission, valid phone, delivery and due date", () => {
  const consent = {
    ...o,
    phone: "9123456789",
    status: "Delivered",
    followUp: offsetDay(day, 2),
  };
  const due = consent.followUp;
  assert(ledger({ ...l, orders: [consent] }));
  for (const patch of [
    { status: "Cancelled" },
    { phone: "" },
    { followUp: "invalid" },
    { followUp: offsetDay(day, -1) },
  ])
    assert(!ledger({ ...l, orders: [{ ...consent, ...patch }] }));
  assert.deepEqual(followUps([consent], day), []);
  assert.deepEqual(followUps([consent, consent], due), [consent]);
  assert.deepEqual(
    followUps([consent, { ...o, date: due, phone: consent.phone }], due),
    [],
  );
  assert.deepEqual(followUps([{ ...consent, followUp: undefined }], due), []);
});
