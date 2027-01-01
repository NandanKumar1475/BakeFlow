import { cash, validDay, validTime, only, str, list } from "./rules.mjs";
export const booked = (o) =>
  ["Confirmed", "Preparing", "Ready", "Delivered"].includes(o.status);
export function serviceError(b) {
  if (
    ![b.dailyLimit ?? 0, b.slotLimit ?? 0].every(
      (n) => Number.isInteger(n) && n >= 0 && n <= 999,
    )
  )
    return "Booking limits must be whole numbers from 0 to 999.";
  if (!Array.isArray(b.zones ?? []) || (b.zones ?? []).length > 50)
    return "Use up to 50 delivery zones.";
  const used = new Set();
  for (const zone of b.zones ?? []) {
    if (
      !only(zone, ["area", "fee", "pins"]) ||
      !str(zone.area, 60) ||
      !zone.area.trim() ||
      !str(zone.pins, 500) ||
      !list(zone.pins).length ||
      !cash(zone.fee)
    )
      return "Each zone needs a name, a fee and at least one six-digit PIN.";
    for (const pin of list(zone.pins)) {
      if (!/^[1-9]\d{5}$/.test(pin))
        return "Check the six-digit PIN in " + zone.area + ".";
      if (used.has(pin))
        return (
          "PIN " + pin + " appears more than once. Assign it to a single zone."
        );
      used.add(pin);
    }
  }
  return "";
}
export function shipping(b, pin) {
  if (b.fulfilment === "Pickup") return null;
  if (!b.zones?.length) return { fee: b.fee, area: b.city };
  return b.zones.find((z) => list(z.pins).includes(pin)) ?? null;
}
export function counts(orders) {
  const totals = new Map();
  for (const o of orders.filter(booked)) {
    const keys = o.time ? [o.date, o.date + " " + o.time] : [o.date];
    for (const key of keys) totals.set(key, (totals.get(key) || 0) + 1);
  }
  return totals;
}
export function fullDates(b, orders) {
  const full = [];
  for (const [key, n] of counts(orders)) {
    const limit = key.includes(" ") ? b.slotLimit : b.dailyLimit;
    if (limit && n >= limit) full.push(key);
  }
  return full;
}
export function conflict(b, orders, previous = []) {
  const before = counts(previous);
  for (const [key, n] of counts(orders)) {
    const limit = key.includes(" ") ? b.slotLimit : b.dailyLimit;
    // A newly reduced limit must not prevent editing existing bookings.
    if (limit && n > limit && n > (before.get(key) || 0))
      return (
        "Booking limit reached for " +
        key +
        ". Pick another time or adjust your limit in Store."
      );
  }
  if (
    b.slotLimit &&
    orders.filter((o) => booked(o) && !o.time).length >
      previous.filter((o) => booked(o) && !o.time).length
  )
    return "Choose the booking time to check the slot limit.";
  return "";
}
export function available(b, date, min) {
  if (
    !validDay(date) ||
    date < min.slice(0, 10) ||
    list(b.closed).includes(date) ||
    b.full?.includes(date)
  )
    return [];
  return list(b.slots)
    .filter(
      (time) =>
        date + "T" + time >= min &&
        !list(b.blocked).includes(date + " " + time) &&
        !b.full?.includes(date + " " + time),
    )
    .sort();
}
export function makeReference() {
  return (
    "BF-" +
    Array.from(crypto.getRandomValues(new Uint8Array(5)), (x) =>
      x.toString(16).padStart(2, "0"),
    )
      .join("")
      .toUpperCase()
  );
}
// A message is editable by its sender. Treat it like handwritten input, never proof of price or payment.
export function readEnquiry(raw, orders, products) {
  const lines = raw
    .trim()
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const one = (re) => {
    const found = lines.map((line) => line.match(re)).filter(Boolean);
    if (found.length !== 1)
      throw Error(
        "Paste one complete IcingDesk enquiry including its date, name and estimate.",
      );
    return found[0];
  };
  const [_, date, time] = one(
    /^(?:Delivery|Pickup|डिलीवरी|पिकअप|वितरण)\s*•\s*(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}) IST$/,
  );
  const name = one(/^(?:Name|नाम|नाव):\s*(.+)$/)[1].trim();
  const amount = Number(
    one(
      /^(?:Estimate|अनुमानित राशि|अनुमान|अंदाज):\s*₹([\d,]+(?:\.\d{1,2})?)$/,
    )[1].replaceAll(",", ""),
  );
  const refs = lines.filter((x) => /^BF-[A-F0-9]{10}$/.test(x));
  if (refs.length > 1) throw Error("Paste only one enquiry.");
  const ref = refs[0] || "";
  const item = oneItem(lines);
  if (
    !item ||
    !validDay(date) ||
    !validTime(time) ||
    !cash(amount) ||
    amount <= 0 ||
    !name ||
    name.length > 120
  )
    throw Error(
      "Check the customer, item, time and rupee total before importing.",
    );
  const detail = lines
    .filter(
      (l) =>
        !l.startsWith("Hello ") &&
        !l.startsWith("नमस्कार ") &&
        !l.startsWith("कृपया अंतिम किंमत") &&
        !l.startsWith("नमस्ते ") &&
        !/^(?:Name|नाम|नाव|Estimate|अनुमानित राशि|अनुमान|अंदाज):/.test(l) &&
        l !== ref &&
        !l.startsWith("Please confirm the final") &&
        !l.startsWith("कृपया कीमत"),
    )
    .map((line) =>
      line
        .replace(/^((?:Delivery|Pickup|डिलीवरी|पिकअप|वितरण)) • .* IST$/, "$1")
        .replace(/^(\d+ × .+) — ₹[\d,.]+$/, "$1")
        .replace(
          /^(Address: .+|पता: .+|पत्ता: .+) \((?:Delivery|डिलीवरी|वितरण) ₹[\d,.]+\)$/,
          "$1",
        ),
    )
    .join("\n");
  if (detail.length > 1500)
    throw Error("This enquiry is too long. Split it into separate orders.");
  if (
    orders.some(
      (x) =>
        (ref && x.ref === ref) ||
        (!ref && x.detail === detail && x.name === name && x.date === date),
    )
  )
    throw Error("Already imported. Find this enquiry in Orders.");
  return {
    name,
    detail,
    ref,
    date,
    time,
    phone: "",
    product: products.find((p) => p.name === item)?.name || "",
    amount,
    paid: 0,
    status: "Enquiry",
    source: "WhatsApp",
  };
}
function oneItem(lines) {
  return lines
    .map((l) => l.match(/^\d+ × (.+) — ₹[\d,.]+$/))
    .find(Boolean)?.[1];
}

export function separateDelivery(text = "") {
  const privateParts = [];
  const publicText = text.replace(
    /(?:\b(?:deliver(?:y)?\s+(?:to|at)\b|address\s*[:=-]|ship to\b|drop at\b)|(?:पता|पत्ता)\s*[:=-])[^.!?;\n।·]*?(?=,\s*(?:no\b|avoid\b|without\b|allerg|बिना|नहीं)|[.!?;\n।·]|$)/gi,
    (part) => {
      privateParts.push(part.trim());
      return "\n";
    },
  );
  return {
    publicText: publicText.replace(/\n,\s*/g, "\n"),
    privateNote: privateParts.join(" · "),
  };
}
export const customerDetails = (text) =>
  separateDelivery(text)
    .publicText.replace(/(?:,| · )\s*$/gm, "")
    .trim();
