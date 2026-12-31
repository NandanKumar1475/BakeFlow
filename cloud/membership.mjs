import {
  demand,
  digest,
  matches,
  random,
  today,
  validId,
} from "./accounts.mjs";
import { prices } from "./subscriptions.mjs";
const activeMandate = (a) =>
  a.subscription &&
  !["cancelled", "completed", "expired"].includes(a.subscription.status);
const current = (a) =>
  a.invoice && ["issued", "submitted"].includes(a.invoice.status);
export const invoiceOpen = current;
export function merchantInfo(row) {
  const m = row?.data;
  return m?.enabled
    ? {
        name: "IcingDesk",
        support: "bakeflowindia@gmail.com",
        vpa: m.vpa,
        payee: m.payee,
        policy: m.policy,
        version: m.version,
      }
    : null;
}
export async function configure(store, admin, x) {
  const previous = await store.getWithMetadata("merchant", { type: "json" });
  demand(
    x.version === (previous?.data.version || 0),
    "Payment settings changed. Refresh first.",
    409,
  );
  demand(
    typeof x.password === "string" &&
      x.password.length <= 128 &&
      (await matches(x.password, admin.secret)),
    "Check your platform password.",
    403,
  );
  demand(typeof x.enabled === "boolean");
  const data = { enabled: x.enabled, version: x.version + 1 };
  if (x.enabled) {
    demand(
      x.verified === true &&
        typeof x.vpa === "string" &&
        x.vpa === x.confirmVpa &&
        /^[a-zA-Z0-9._-]{2,128}@[a-zA-Z][a-zA-Z0-9]{1,63}$/.test(x.vpa),
      "Confirm your merchant UPI ID twice.",
    );
    demand(
      typeof x.payee === "string" &&
        x.payee.trim().length >= 2 &&
        x.payee.length <= 60 &&
        !/[\r\n]/.test(x.payee),
      "Enter the name shown by the receiving bank.",
    );
    demand(
      typeof x.policy === "string" &&
        x.policy.trim().length >= 30 &&
        x.policy.length <= 1600,
      "Enter your complete cancellation and refund policy.",
    );
    Object.assign(data, {
      vpa: x.vpa,
      payee: x.payee.trim(),
      policy: x.policy.trim(),
    });
  }
  const result = await store.setJSON(
    "merchant",
    data,
    previous ? { onlyIfMatch: previous.etag } : { onlyIfNew: true },
  );
  demand(result.modified, "Settings changed. Refresh first.", 409);
  return { enabled: data.enabled };
}
function nextExpiry(expiry) {
  const day = today();
  const start =
    expiry && expiry >= day
      ? new Date(Date.parse(expiry) + 86400000)
      : new Date(day);
  const end = new Date(start);
  end.setUTCDate(1);
  end.setUTCMonth(end.getUTCMonth() + 1);
  const lastDay = new Date(
    Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0),
  ).getUTCDate();
  end.setUTCDate(Math.min(start.getUTCDate(), lastDay) - 1);
  return end.toISOString().slice(0, 10);
}
export async function membership({ op, a, x, store, save }) {
  demand(
    validId(a.slug) && x.slug === a.slug && x.revision === a.revision,
    "Account changed. Reload first.",
    409,
  );
  const invoice = a.invoice;
  if (op === "invoice") {
    const merchant = merchantInfo(
      await store.getWithMetadata("merchant", { type: "json" }),
    );
    demand(
      merchant && merchant.version === x.version && x.accept === true,
      "Payment setup has changed. Reload first.",
      409,
    );
    demand(
      a.approved &&
        a.active &&
        Object.hasOwn(prices, a.plan) &&
        !activeMandate(a) &&
        !current(a),
      "Payment unavailable for this account.",
      409,
    );
    demand(
      !a.expiry || Date.parse(a.expiry) - Date.parse(today()) <= 7 * 86400000,
      "Renewal opens seven days before expiry.",
      409,
    );
    a.invoice = {
      id:
        "BF" +
        random()
          .replace(/[^a-zA-Z0-9]/g, "")
          .slice(0, 14),
      status: "issued",
      plan: a.plan,
      amount: prices[a.plan] / 100,
      merchant,
      created: today(),
      issuedAt: Date.now(),
    };
  } else {
    demand(
      current(a) && invoice.id === x.invoice,
      "This request has already been handled.",
      409,
    );
    if (op === "void-invoice") {
      demand(
        invoice.status === "issued" && x.unpaid === true,
        "Submitted payments require bank review.",
        409,
      );
      invoice.status = "void";
    } else if (op === "payment-reference") {
      demand(
        invoice.status === "issued" &&
          typeof x.reference === "string" &&
          /^\d{12}$/.test(x.reference) &&
          x.paid === true,
        "Enter the 12-digit UPI reference from a successful transfer.",
      );
      invoice.status = "submitted";
      invoice.reference = x.reference;
      invoice.submitted = today();
    } else {
      demand(
        op === "review-payment" &&
          invoice.status === "submitted" &&
          ["approve", "reject"].includes(x.decision),
        "Unknown review request.",
        409,
      );
      if (x.decision === "approve") {
        demand(
          x.bankVerified === true &&
            x.reference === invoice.reference &&
            x.amount === invoice.amount &&
            a.approved &&
            a.active &&
            a.plan === invoice.plan &&
            prices[a.plan] === invoice.amount * 100 &&
            !activeMandate(a),
          "Verify the matching bank credit, account and plan first.",
          409,
        );
        const key = "receipt/" + digest(invoice.reference);
        // The bank reference is claimed once globally. A failed account save can retry the same invoice.
        const claim = { slug: a.slug, invoice: invoice.id };
        const result = await store.setJSON(key, claim, { onlyIfNew: true });
        const owner = result.modified
          ? claim
          : await store.get(key, { type: "json" });
        demand(
          owner?.slug === a.slug && owner?.invoice === invoice.id,
          "This reference was already applied elsewhere.",
          409,
        );
        a.expiry = nextExpiry(a.expiry);
        a.payments.push({ date: today(), amount: invoice.amount });
        invoice.status = "approved";
        invoice.through = a.expiry;
      } else {
        demand(
          typeof x.reason === "string" &&
            x.reason.trim().length >= 4 &&
            x.reason.length <= 240,
          "Explain the mismatch to the bakery.",
        );
        invoice.status = "rejected";
        invoice.reason = x.reason.trim();
      }
      invoice.reviewed = today();
      a.receipts = [...(a.receipts || []), { ...invoice }];
    }
  }
  a.revision++;
  await save();
  return { status: a.invoice.status };
}
