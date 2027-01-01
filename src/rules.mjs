// Shared constraints for the configuration file, the store editor and API.
export const list = (value) =>
  value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
export const plans = [
  "Basic",
  "Professional",
  "Business",
  "Starter",
  "Standard",
  "Premium",
];
export const freeItems = 8;
export const workspacePlans = ["Free", ...plans.slice(0, 3)];
export const publishable = (plan, b) =>
  plan !== "Free" || b.products.filter((p) => p.available).length <= freeItems;
export const statuses = [
  "Enquiry",
  "Pending confirmation",
  "Confirmed",
  "Preparing",
  "Ready",
  "Delivered",
  "Cancelled",
];
export const cash = (x) =>
  Number.isFinite(x) &&
  x >= 0 &&
  x <= 1e8 &&
  Math.abs(Math.round(x * 100) - x * 100) < 0.00001;
export const str = (s, n = 180) => typeof s === "string" && s.length <= n;
export const validDay = (s) =>
  typeof s === "string" &&
  /^\d{4}-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s;
export const validTime = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
export const imageData = (s) =>
  str(s, 1800000) && /^data:image\/webp;base64,UklGR[A-Za-z0-9+/]+=*$/.test(s);
export const only = (x, keys) =>
  x &&
  typeof x === "object" &&
  !Array.isArray(x) &&
  Object.keys(x).every((k) => keys.includes(k));
const strings = [
  "name",
  "city",
  "title",
  "description",
  "phone",
  "link",
  "slots",
  "blocked",
  "closed",
  "flavours",
  "weights",
  "offer",
];
const charges = ["heart", "design", "fee", "hours"];
const filled = (s) => str(s) && s.trim().length > 0;
export function check(b) {
  if (
    !only(b, [
      ...strings,
      ...charges,
      "custom",
      "cover",
      "logo",
      "products",
      "theme",
      "recipe",
      "fulfilment",
      "eggFee",
      "pickup",
      "highlight",
      "allowExport",
      "allowStock",
      "zones",
      "dailyLimit",
      "slotLimit",
    ])
  )
    return false;
  if (
    !strings.every((k) =>
      str(b[k], ["closed", "blocked"].includes(k) ? 1500 : 180),
    ) ||
    !charges.every((k) => cash(b[k]))
  )
    return false;
  if (
    ![
      "name",
      "city",
      "title",
      "description",
      "flavours",
      "weights",
      "slots",
    ].every((k) => filled(b[k]))
  )
    return false;
  if (b.phone && !/^[6-9]\d{9}$/.test(b.phone)) return false;
  if (
    b.link &&
    (!URL.canParse(b.link) ||
      new URL(b.link).protocol !== "https:" ||
      new URL(b.link).username ||
      new URL(b.link).password)
  )
    return false;
  if (
    !Number.isInteger(b.hours) ||
    b.hours > 8760 ||
    !cash(b.eggFee ?? 0) ||
    !str(b.pickup ?? "")
  )
    return false;
  if (
    !["Both", "Eggless", "With egg"].includes(b.recipe ?? "Both") ||
    !["Both", "Pickup", "Delivery"].includes(b.fulfilment ?? "Both")
  )
    return false;
  if (
    !["Rose", "Pistachio", "Cocoa"].includes(b.theme) ||
    !["custom", "highlight", "allowExport", "allowStock"].every(
      (k) => typeof (b[k] ?? true) === "boolean",
    )
  )
    return false;
  if (!imageData(b.cover) || (b.logo !== "" && !imageData(b.logo)))
    return false;
  const validList = (k, test) => {
    const items = list(b[k]);
    return (
      items.length && items.every(test) && new Set(items).size === items.length
    );
  };
  if (
    !validList(
      "weights",
      (v) => /^\d+(?:\.\d{1,3})?$/.test(v) && Number(v) > 0 && Number(v) <= 100,
    ) ||
    !validList("flavours", (v) => filled(v)) ||
    !validList("slots", validTime)
  )
    return false;
  if (
    list(b.closed).some((d) => !validDay(d)) ||
    list(b.blocked).some(
      (d) =>
        d.length !== 16 ||
        d[10] !== " " ||
        !validDay(d.slice(0, 10)) ||
        !validTime(d.slice(11)),
    )
  )
    return false;
  return (
    Array.isArray(b.products) &&
    b.products.length <= 100 &&
    b.products.every(
      (x) =>
        only(x, [
          "name",
          "category",
          "unit",
          "price",
          "pic",
          "extra",
          "cake",
          "available",
          "pairing",
        ]) &&
        ["name", "category", "unit"].every((k) => filled(x[k])) &&
        x.category.trim() !== "All" &&
        cash(x.price) &&
        x.price >= 1 &&
        imageData(x.pic) &&
        (x.extra === "" || imageData(x.extra)) &&
        typeof x.cake === "boolean" &&
        typeof x.available === "boolean" &&
        (x.pairing === undefined ||
          ["Auto", "Featured", "Never"].includes(x.pairing)),
    )
  );
}
function recipeBook(rows) {
  const numeric = (n) =>
    str(n, 18) && /^\d+(\.\d{1,5})?$/.test(n) && Number(n) <= 10000000;
  return (
    Array.isArray(rows) &&
    rows.length <= 50 &&
    new Set(rows.map((r) => r?.name?.toLowerCase?.())).size === rows.length &&
    rows.every(
      (r) =>
        only(r, ["name", "work", "sale", "items"]) &&
        str(r.name, 80) &&
        r.name.trim() &&
        numeric(r.work) &&
        numeric(r.sale) &&
        Array.isArray(r.items) &&
        r.items.length >= 1 &&
        r.items.length <= 40 &&
        r.items.every(
          (i) =>
            only(i, ["name", "price", "pack", "used"]) &&
            str(i.name, 80) &&
            i.name.trim() &&
            numeric(i.price) &&
            numeric(i.pack) &&
            Number(i.pack) > 0 &&
            numeric(i.used),
        ),
    )
  );
}
const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
function extensions(x, k) {
  if (k !== "orders")
    return !["job", "occasion", "quote", "reward", "ticket"].some(
      (t) => t in x,
    );
  const { job: j, occasion: o, quote: q, reward: r } = x;
  return (
    (!("job" in x) ||
      (only(j, [
        "recipe",
        "base",
        "batches",
        "materials",
        "minutes",
        "extra",
        "track",
        "drawn",
        "delivery",
      ]) &&
        str(j.recipe, 80) &&
        cash(j.base) &&
        cash(j.extra) &&
        int(j.minutes, 1440) &&
        int(j.batches, 1000) &&
        j.batches > 0 &&
        [j.track, j.drawn, j.delivery].every((t) => typeof t === "boolean") &&
        Array.isArray(j.materials) &&
        j.materials.length <= 40 &&
        j.materials.every(
          (i) => only(i, ["name", "qty"]) && str(i.name, 80) && cash(i.qty),
        ))) &&
    (!("occasion" in x) ||
      (only(o, ["kind", "date", "consent"]) &&
        ["Birthday", "Anniversary"].includes(o.kind) &&
        validDay(o.date) &&
        typeof o.consent === "boolean")) &&
    (!("quote" in x) ||
      (only(q, ["code", "scope", "approved"]) &&
        str(q.code, 16) &&
        /^[A-Z0-9-]{4,16}$/.test(q.code) &&
        str(q.scope, 360) &&
        typeof q.approved === "boolean")) &&
    (x.ticket === undefined ||
      (str(x.ticket, 36) &&
        /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(
          x.ticket,
        ))) &&
    (r === undefined || typeof r === "boolean")
  );
}
export function ledger(l) {
  return (
    only(l, [
      "orders",
      "expenses",
      "stock",
      "recipes",
      "limits",
      "events",
      "loyalty",
    ]) &&
    (l.limits === undefined ||
      (only(l.limits, ["minutes", "deliveries"]) &&
        int(l.limits.minutes, 1440) &&
        int(l.limits.deliveries, 999))) &&
    (l.loyalty === undefined || (int(l.loyalty, 100) && l.loyalty > 0)) &&
    (l.events === undefined ||
      (Array.isArray(l.events) &&
        l.events.length <= 30 &&
        l.events.every(
          (e) =>
            only(e, ["name", "date", "cutoff", "offer"]) &&
            str(e.name, 60) &&
            str(e.offer, 240) &&
            validDay(e.date) &&
            validDay(e.cutoff) &&
            e.cutoff <= e.date,
        ))) &&
    (l.recipes === undefined || recipeBook(l.recipes)) &&
    ["orders", "expenses", "stock"].every(
      (k) =>
        Array.isArray(l[k]) &&
        l[k].length <= 5000 &&
        l[k].every(
          (x) =>
            only(x, [
              "name",
              "detail",
              "date",
              "amount",
              "paid",
              "status",
              "time",
              "phone",
              "product",
              "source",
              "ref",
              "job",
              "occasion",
              "quote",
              "reward",
              "ticket",
              "privateNote",
              "followUp",
            ]) &&
            extensions(x, k) &&
            filled(x.name) &&
            str(x.detail, 1500) &&
            (x.followUp === undefined ||
              (k === "orders" &&
                x.status === "Delivered" &&
                !!x.phone &&
                validDay(x.followUp) &&
                x.followUp >= x.date)) &&
            (x.privateNote === undefined ||
              (k === "orders" && str(x.privateNote, 400))) &&
            validDay(x.date) &&
            cash(x.amount) &&
            cash(x.paid) &&
            statuses.includes(x.status) &&
            (k !== "orders" || x.paid <= x.amount) &&
            (!x.time || validTime(x.time)) &&
            (!x.phone || /^[6-9]\d{9}$/.test(x.phone)) &&
            str(x.product ?? "") &&
            (!x.source || x.source === "WhatsApp") &&
            (!x.ref || /^BF-[A-F0-9]{10}$/.test(x.ref)),
        ),
    )
  );
}
export function cakePrice(b, p, o) {
  if (!p.cake) return p.price;
  return (
    Math.round(
      100 *
        (p.price * 2 * Number(o.Kg) +
          (o.Shape === "Heart" ? b.heart : 0) +
          (o.Design === "Classic" ? 0 : b.design) +
          (o.Recipe === "Eggless" ? (b.eggFee ?? 0) : 0)),
    ) / 100
  );
}
