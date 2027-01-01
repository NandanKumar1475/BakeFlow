import { overload } from "../src/production.mjs";
import { randomBytes, createHash, timingSafeEqual, scrypt } from "node:crypto";
import { promisify } from "node:util";
import {
  cash,
  check,
  ledger,
  only,
  plans,
  publishable,
  str,
  validDay,
} from "../src/rules.mjs";
import { serviceError, conflict, fullDates } from "../src/fulfilment.mjs";

export const random = () => randomBytes(32).toString("base64url");
export const digest = (s) => createHash("sha256").update(s).digest("hex");
export const validId = (id) =>
  typeof id === "string" &&
  /^[a-z][a-z0-9-]{2,39}$/.test(id) &&
  ![
    "admin",
    "owner",
    "demo",
    "bakeflow",
    "icingdesk",
    "support",
    "register",
    "billing",
    "netlify",
    "root",
    "api",
  ].includes(id);
export class Problem extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
export function demand(
  ok,
  message = "Please check the details.",
  status = 400,
) {
  if (!ok) throw new Problem(message, status);
}
export async function hash(password, salt = random()) {
  const key = await promisify(scrypt)(password, salt, 64, {
    N: 131072,
    r: 8,
    p: 1,
    maxmem: 192 * 1024 * 1024,
  });
  return salt + ":" + key.toString("base64url");
}
export async function matches(password, secret) {
  const actual = await hash(password, secret?.split(":")[0]);
  return !!secret && timingSafeEqual(Buffer.from(actual), Buffer.from(secret));
}
export function strong(password) {
  demand(
    str(password, 128) && password.trim().length >= 12,
    "Use 12–128 password characters.",
  );
}
export const today = (ms = Date.now()) =>
  new Date(ms + 19800000).toISOString().slice(0, 10);
export const visible = (a) =>
  !!(
    a?.active &&
    a.approved &&
    a.published &&
    (!a.expiry || a.expiry >= today())
  );
export const emptyLedger = () => ({ orders: [], expenses: [], stock: [] });
export async function newAccount(x, base, approved = false) {
  demand(
    validId(x.slug),
    "Choose an available ID using 3–40 lowercase letters, numbers or hyphens. Start with a letter.",
  );
  demand(
    str(x.name, 100) && x.name.trim().length > 0 && str(x.city ?? "", 80),
    "Check the bakery name and city.",
  );
  strong(x.password);
  demand(["Rose", "Pistachio", "Cocoa"].includes(x.theme));
  const b = {
    ...base,
    name: x.name.trim(),
    fulfilment: "Pickup",
    fee: 0,
    heart: 0,
    design: 0,
    flavours: "Original",
    city: x.city?.trim() || base.city,
    theme: x.theme,
    products: [],
    title: "Fresh from our kitchen",
    description: "Made to order. Contact us for custom requests.",
  };
  return {
    slug: x.slug,
    b,
    l: emptyLedger(),
    approved,
    published: false,
    active: true,
    secret: await hash(x.password),
    sessions: [],
    plan: "Basic",
    expiry: "",
    payments: [],
    revision: 0,
    created: today(),
  };
}
export function summary(a) {
  const {
    slug,
    request,
    plan,
    expiry,
    active,
    approved,
    published,
    revision,
    created,
    payments,
  } = a;
  return {
    slug,
    request: request ?? null,
    plan,
    expiry,
    active,
    approved,
    published,
    revision,
    created,
    payments,
    live: visible(a),
    orders: a.l.orders.length,
    subscription: a.subscription?.status,
  };
}
export function publicData(a, slotsOnly = false) {
  demand(visible(a), "This bakery is not taking enquiries.", 404);
  const { b, l } = a;
  const slots = {
    menuVersion: digest(JSON.stringify(b)),
    full: fullDates(b, l.orders),
  };
  if (slotsOnly) return slots;
  const products = b.products.filter((p) => p.available);
  let bestSeller;
  if (b.highlight) {
    const counts = products
      .map((p) => ({
        name: p.name,
        count: l.orders.filter(
          (o) => o.status === "Delivered" && o.product === p.name,
        ).length,
      }))
      .sort((a, b) => b.count - a.count);
    if (counts[0]?.count >= 3 && counts[0].count !== counts[1]?.count)
      bestSeller = counts[0].name;
  }
  const reviews = l.orders
    .filter((o) => o.status === "Delivered" && o.ticket)
    .map((o) => a.links?.[o.ticket]?.feedback)
    .filter((f) => f?.show && f.consent)
    .slice(-8)
    .map(({ stars, text }) => ({ stars, text }));
  return {
    ...b,
    products,
    ...slots,
    bestSeller,
    ...(reviews.length ? { reviews } : {}),
  };
}
function safeWebp(url) {
  // Only single-frame WebP without metadata. Read dimensions from the frame header.
  const bytes = Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
  const tag = (i) => bytes.toString("ascii", i, i + 4);
  if (
    bytes.length < 30 ||
    tag(0) !== "RIFF" ||
    tag(8) !== "WEBP" ||
    bytes.readUInt32LE(4) + 8 !== bytes.length
  )
    return false;
  let frames = 0;
  for (let i = 12; i < bytes.length;) {
    if (i + 8 > bytes.length) return false;
    const n = bytes.readUInt32LE(i + 4),
      k = tag(i),
      start = i + 8;
    if (n === 0 || start + n > bytes.length) return false;
    let w, h;
    if (k === "VP8 " && n >= 10) {
      frames++;
      w = bytes.readUInt16LE(start + 6) & 16383;
      h = bytes.readUInt16LE(start + 8) & 16383;
    } else if (k === "VP8L" && n >= 5) {
      frames++;
      const d = bytes.readUInt32LE(start + 1);
      w = (d & 16383) + 1;
      h = ((d >>> 14) & 16383) + 1;
    } else if (k === "VP8X" && n === 10) {
      w = bytes.readUIntLE(start + 4, 3) + 1;
      h = bytes.readUIntLE(start + 7, 3) + 1;
    } else if (k !== "ALPH") return false;
    if (k !== "ALPH" && (!w || !h || w > 960 || h > 960)) return false;
    i = start + n + (n % 2);
  }
  return frames === 1;
}
export function validateMenu(b) {
  demand(b && check(b), "Check prices, fields and images.");
  const err = serviceError(b);
  demand(!err, err);
  const images = [
    b.cover,
    b.logo,
    ...b.products.flatMap((p) => [p.pic, p.extra]),
  ].filter(Boolean);
  demand(
    images.every(safeWebp),
    "Use a smaller photo uploaded through the store editor.",
  );
}
export function updateAccount(a, x, admin = false) {
  demand(
    x.slug === a.slug && x.revision === a.revision,
    "Changed elsewhere. Reload before editing.",
    409,
  );
  validateMenu(x.b);
  if (admin) {
    demand(
      typeof x.approved === "boolean" &&
        typeof x.active === "boolean" &&
        (x.plan === "Free" || plans.includes(x.plan)) &&
        (!x.expiry ? x.expiry === "" : validDay(x.expiry)),
    );
    demand(
      Array.isArray(x.payments) &&
        x.payments.every(
          (p) =>
            only(p, ["date", "amount"]) &&
            validDay(p.date) &&
            cash(p.amount) &&
            p.amount > 0,
        ),
    );
    demand(
      a.payments.every(
        (p, i) =>
          p.date === x.payments[i]?.date && p.amount === x.payments[i]?.amount,
      ) && x.payments.length <= a.payments.length + 1,
      "Previous payments are read only.",
    );
    if (
      a.subscription &&
      !["cancelled", "completed", "expired"].includes(a.subscription.status)
    )
      demand(
        x.plan === a.plan && x.expiry === a.expiry,
        "Subscription billing controls the plan and expiry.",
      );
    for (const k of ["approved", "active", "plan", "payments", "expiry"])
      a[k] = x[k];
    if (!a.active) a.sessions = [];
    if (!a.approved) a.published = false;
  } else {
    demand(ledger(x.l), "Check your orders and amounts.");
    const error =
      overload(x.l, a.l.orders) || conflict(x.b, x.l.orders, a.l.orders);
    demand(!error, error, 409);
    const refs = x.l.orders.map((o) => o.ref).filter(Boolean);
    demand(refs.length === new Set(refs).size, "Duplicate enquiry reference.");
    if (a.b.allowStock === false)
      demand(
        JSON.stringify(a.l.stock) === JSON.stringify(x.l.stock),
        "Stock management is disabled.",
        403,
      );
    for (const k of ["custom", "allowExport", "allowStock"])
      x.b[k] = a.b[k] ?? true;
    if (a.b.phone && a.b.phone !== x.b.phone) {
      a.approved = false;
      a.published = false;
      if (a.request?.kind === "publish") delete a.request;
    }
    const tickets = x.l.orders.filter((o) => o.ticket);
    demand(
      tickets.length === new Set(tickets.map((o) => o.ticket)).size,
      "Each tracking link must be unique.",
    );
    const existing = new Map(
      a.l.orders.filter((o) => o.ticket).map((o) => [o.ticket, o]),
    );
    const links = {};
    for (const o of tickets) {
      const prev = existing.get(o.ticket);
      if (prev && (prev.phone !== o.phone || prev.name !== o.name)) {
        delete o.ticket;
        continue;
      }
      if (prev && a.links?.[o.ticket]) links[o.ticket] = a.links[o.ticket];
      else links[o.ticket] = { until: Date.now() + 30 * 86400000 };
    }
    if (tickets.length || a.links) a.links = links;
    a.l = x.l;
  }
  if (a.published && x.b.phone)
    demand(
      publishable(a.plan, x.b),
      "Free menus can display eight items. Mark extra items unavailable or unpublish first.",
      409,
    );
  a.b = x.b;
  if (!a.b.phone || !a.b.products.some((p) => p.available)) a.published = false;
  a.revision++;
}
