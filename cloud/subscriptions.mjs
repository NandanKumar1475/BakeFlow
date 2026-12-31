import { createHmac, timingSafeEqual } from "node:crypto";
import { validId, demand, today } from "./accounts.mjs";
export const prices = { Basic: 19900, Professional: 39900, Business: 69900 };
const planKey = (env, a) => env["BAKE_PLAN_" + a.plan.toUpperCase()];
export const canBill = (env, a) =>
  !!(
    ["test", "live"].includes(env.BAKE_BILLING) &&
    env.BAKE_KEY_ID?.startsWith("rzp_" + env.BAKE_BILLING + "_") &&
    env.BAKE_KEY_SECRET &&
    env.BAKE_WEBHOOK_SECRET &&
    a.approved &&
    Object.hasOwn(prices, a.plan) &&
    /^plan_[a-zA-Z0-9]+$/.test(planKey(env, a))
  );
const terminal = ["cancelled", "completed", "expired"];
export async function billing({ op, a, env, fetcher, save }) {
  demand(
    canBill(env, a),
    "Automatic billing is unavailable. Arrange manual renewal.",
    409,
  );
  const request = async (path, data) => {
    const response = await fetcher("https://api.razorpay.com/v1/" + path, {
      method: data ? "POST" : "GET",
      headers: {
        Authorization:
          "Basic " +
          Buffer.from(env.BAKE_KEY_ID + ":" + env.BAKE_KEY_SECRET).toString(
            "base64",
          ),
        "Content-Type": "application/json",
      },
      body: data ? JSON.stringify(data) : undefined,
      signal: AbortSignal.timeout(12000),
    });
    demand(
      response.ok,
      "Payment provider unavailable. Check your plan with IcingDesk.",
      502,
    );
    return response.json();
  };
  const current = a.subscription;
  if (op === "cancel-subscription") {
    demand(
      current &&
        !terminal.includes(current.status) &&
        /^sub_[a-zA-Z0-9]+$/.test(current.id),
    );
    const cancelled = await request("subscriptions/" + current.id + "/cancel", {
      cancel_at_cycle_end: false,
    });
    demand(
      cancelled.status === "cancelled" && cancelled.id === current.id,
      "Check the cancellation in Razorpay.",
      502,
    );
    current.status = "cancelled";
    delete current.url;
  } else {
    demand(
      !current || terminal.includes(current.status),
      "A subscription is already in progress.",
      409,
    );
    demand(
      !a.expiry || a.expiry < today(),
      "Your current paid period has not ended.",
      409,
    );
    const planId = planKey(env, a);
    const plan = await request("plans/" + planId);
    demand(
      plan.id === planId &&
        plan.period === "monthly" &&
        plan.interval === 1 &&
        plan.item?.currency === "INR" &&
        plan.item.amount === prices[a.plan],
      "Price mismatch. Contact IcingDesk.",
      409,
    );
    const sub = await request("subscriptions", {
      plan_id: planId,
      total_count: 12,
      quantity: 1,
      customer_notify: true,
      notes: { bakery: a.slug },
      expire_by: Math.floor(Date.now() / 1000) + 86400,
    });
    demand(
      /^sub_[a-zA-Z0-9]+$/.test(sub.id) &&
        sub.plan_id === planId &&
        sub.status === "created" &&
        /^https:\/\/(rzp\.io|rzp\.to|razorpay\.com|pages\.razorpay\.com)\//.test(
          sub.short_url,
        ),
      "Could not verify the payment page.",
      502,
    );
    a.subscription = {
      id: sub.id,
      plan: planId,
      status: "created",
      url: sub.short_url,
      receipts: [],
      updated: 0,
    };
  }
  a.revision++;
  await save();
  return { url: a.subscription.url, status: a.subscription.status };
}
export async function processWebhook({ req, text, env, read, save }) {
  const sig = req.headers.get("x-razorpay-signature");
  demand(
    env.BAKE_WEBHOOK_SECRET && sig && /^[a-f0-9]{64}$/.test(sig),
    "Webhook disabled or unsigned.",
    403,
  );
  const computed = createHmac("sha256", env.BAKE_WEBHOOK_SECRET)
    .update(text)
    .digest();
  demand(
    timingSafeEqual(computed, Buffer.from(sig, "hex")),
    "Invalid signature.",
    403,
  );
  const event = JSON.parse(text),
    sub = event.payload?.subscription?.entity;
  if (
    !sub ||
    !validId(sub.notes?.bakery) ||
    !event.event?.startsWith("subscription.")
  )
    return {};
  const row = await read(sub.notes.bakery),
    a = row?.data,
    s = a?.subscription;
  if (!s || s.id !== sub.id || s.plan !== sub.plan_id) return {};
  demand(canBill(env, a) && s.plan === planKey(env, a), "Invalid plan.", 409);
  if (event.event === "subscription.charged") {
    const p = event.payload.payment?.entity;
    demand(
      p?.status === "captured" &&
        p.currency === "INR" &&
        p.amount === prices[a.plan] &&
        /^pay_[A-Za-z0-9]+$/.test(p.id) &&
        Number.isInteger(p.created_at) &&
        Number.isInteger(sub.current_end) &&
        sub.current_end > p.created_at,
      "Unverified charge.",
    );
    if (s.receipts.includes(p.id)) return {};
    s.receipts.push(p.id);
    a.payments.push({
      date: today(p.created_at * 1000),
      amount: p.amount / 100,
    });
    const end = today(sub.current_end * 1000 - 1);
    if (end > a.expiry) a.expiry = end;
  }
  if (
    !terminal.includes(s.status) &&
    Number.isInteger(event.created_at) &&
    event.created_at >= s.updated
  ) {
    s.updated = event.created_at;
    s.status = sub.status;
    if (s.status !== "created") delete s.url;
  }
  a.revision++;
  await save(a, row.etag);
  return {};
}
