import {
  demand,
  digest,
  hash,
  matches,
  newAccount,
  Problem,
  publicData,
  random,
  strong,
  summary,
  today,
  updateAccount,
  visible,
  validId,
} from "./accounts.mjs";
import { str, workspacePlans, publishable } from "../src/rules.mjs";
import { billing, processWebhook, canBill } from "./subscriptions.mjs";
import {
  configure,
  invoiceOpen,
  membership,
  merchantInfo,
} from "./membership.mjs";
const json = { type: "json" };
const record = (id) => (id === "admin" ? "platform-admin" : "shops/" + id);
const maxSize = 3850000;
const fail = "Changed elsewhere. Reload before editing.";
async function write(store, a, etag) {
  const data = JSON.stringify(a);
  demand(
    Buffer.byteLength(data) <= maxSize,
    "Workspace storage full. Back up and reduce photos or archive old records.",
    413,
  );
  const { modified } = await store.set(
    record(a.slug),
    data,
    etag ? { onlyIfMatch: etag } : { onlyIfNew: true },
  );
  demand(
    modified,
    etag ? fail : "This bakery ID is taken. Try another one.",
    409,
  );
}
async function limit(store, ip, kind, cap) {
  // Bound the number of counters and store no raw IP addresses.
  const key = "limits/" + kind + "/" + digest(ip).slice(0, 5);
  for (let i = 0; i < 3; i++) {
    const row = await store.getWithMetadata(key, json),
      now = Date.now();
    const value = row?.data.end > now ? row.data : { n: 0, end: now + 60000 };
    demand(++value.n <= cap, "Please wait a minute before trying again.", 429);
    if (
      (
        await store.setJSON(
          key,
          value,
          row ? { onlyIfMatch: row.etag } : { onlyIfNew: true },
        )
      ).modified
    )
      return;
  }
  throw new Problem("Try again shortly.", 429);
}
export async function workspace(
  req,
  {
    store,
    base,
    ip,
    origin,
    env = {},
    fetcher = fetch,
    testCollection = false,
  },
) {
  const url = new URL(req.url);
  const op = url.searchParams.get("op");
  // The emulator opts in explicitly. Neither production adapter enables collection.
  const collection = testCollection;

  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
  });
  const reply = (data = {}, status = 200) =>
    new Response(JSON.stringify(data), { status, headers });
  const cookie = (value, age) =>
    headers.set(
      "Set-Cookie",
      "__Host-bf=" +
        value +
        "; Path=/; Max-Age=" +
        age +
        "; SameSite=Strict; Secure; HttpOnly",
    );
  const read = (slug) => store.getWithMetadata(record(slug), json);
  try {
    demand(url.origin === origin, "Use the production site.", 403);
    if (req.method === "GET") {
      const id = url.searchParams.get("id");
      demand(
        ["shop", "slots"].includes(op) && validId(id),
        "Store unavailable",
        404,
      );
      return reply(publicData((await read(id))?.data, op === "slots"));
    }
    demand(
      req.method === "POST" &&
        req.headers.get("content-type")?.split(";")[0] === "application/json",
      "Unsupported request.",
      415,
    );
    if (op !== "webhook")
      demand(req.headers.get("origin") === origin, "Origin rejected.", 403);
    const text = await req.text();
    demand(
      Buffer.byteLength(text) <=
        (["save", "manage"].includes(op) ? 4200000 : 64000),
      "Please reduce the image sizes.",
      413,
    );
    if (
      !collection &&
      [
        "webhook",
        "invoice",
        "subscribe",
        "cancel-subscription",
        "merchant-save",
        "review-payment",
        "payment-reference",
        "void-invoice",
      ].includes(op)
    )
      return reply({ error: "Membership payments are paused." }, 403);
    if (op === "webhook")
      return reply(
        await processWebhook({
          req,
          text,
          env,
          read,
          save: (a, etag) => write(store, a, etag),
        }),
      );
    let x;
    try {
      x = JSON.parse(text);
    } catch {
      throw new Problem("Invalid JSON.");
    }
    demand(x && typeof x === "object" && !Array.isArray(x));
    const now = Date.now();
    const [id, token] = (
      req.headers
        .get("cookie")
        ?.match(
          /(?:^|;\s*)__Host-bf=([a-z0-9-]+\.[a-zA-Z0-9_-]{43})(?:;|$)/,
        )?.[1] || ""
    ).split(".");
    const issue = (a) => {
      const raw = random();
      a.sessions = [
        ...a.sessions
          .filter((s) => s.until > now && s.key !== digest(token || ""))
          .slice(-4),
        { key: digest(raw), until: now + 28800000 },
      ];
      cookie(a.slug + "." + raw, 28800);
    };
    if (op === "track" || op === "feedback") {
      await limit(store, ip, "tracking", op === "track" ? 80 : 40);
      const gone = "Tracking unavailable. Ask the bakery for a fresh link.";
      demand(
        validId(x.slug) && str(x.ticket, 36) && x.ticket.length === 36,
        gone,
        404,
      );
      const row = await read(x.slug),
        shop = row?.data;
      const order = shop?.l.orders.find((o) => o.ticket === x.ticket),
        link = shop?.links?.[x.ticket];
      demand(visible(shop) && order && link?.until > now, gone, 404);
      if (op === "feedback") {
        demand(
          order.status === "Delivered" && !link.feedback,
          "Feedback is closed.",
          409,
        );
        demand(
          Number.isInteger(x.stars) &&
            x.stars >= 1 &&
            x.stars <= 5 &&
            str(x.text, 300) &&
            x.text.trim() &&
            typeof x.consent === "boolean",
          "Check rating and feedback.",
        );
        link.feedback = {
          stars: x.stars,
          text: x.text.trim(),
          consent: x.consent,
        };
        await write(store, shop, row.etag);
      }
      const done = order.phone
        ? shop.l.orders.filter(
            (o) => o.phone === order.phone && o.status === "Delivered",
          )
        : [];
      const step = shop.l.loyalty || 5;
      return reply({
        bakery: shop.b.name,
        status: order.status,
        date: order.date,
        time: order.time || "",
        rated: !!link.feedback,
        loyalty: order.phone
          ? {
              step,
              stamps: done.length % step,
              available: Math.max(
                0,
                Math.floor(done.length / step) -
                  done.filter((o) => o.reward).length,
              ),
            }
          : null,
      });
    }
    if (op === "showcase") {
      const featured = (await read("admin"))?.data?.featured || {};
      const cards = await Promise.all(
        Object.entries(featured)
          .slice(0, 4)
          .map(async ([slug, key]) => {
            const shop = (await read(slug))?.data;
            if (!visible(shop) || !shop.story || digest(shop.story) !== key)
              return null;
            return { slug, name: shop.b.name, text: shop.story };
          }),
      );
      return reply(cards.filter(Boolean));
    }
    if (op === "register") {
      await limit(store, ip, "register", 3);
      demand(
        str(x.city, 80) && x.city.trim() && x.consent === true,
        "Enter a city and accept the privacy notice.",
      );
      const a = await newAccount(x, base);
      a.plan = "Free";
      if (
        validId(x.via) &&
        x.via !== a.slug &&
        visible((await read(x.via))?.data)
      )
        a.via = x.via;
      const recovery = random();
      a.recovery = digest(recovery);
      issue(a);
      await write(store, a);
      if (a.via) {
        // A failed referral counter must never break registration or lose the recovery code.
        try {
          for (let i = 0; i < 3; i++) {
            const row = await read(a.via);
            if (!visible(row?.data)) break;
            row.data.invites = (row.data.invites || 0) + 1;
            try {
              await write(store, row.data, row.etag);
              break;
            } catch (err) {
              if (err.status !== 409) break;
            }
          }
        } catch {}
      }
      return reply({ recovery });
    }
    if (op === "recover") {
      await limit(store, ip, "recover", 5);
      demand(validId(x.slug) && str(x.code, 100) && x.code);
      const row = await read(x.slug);
      demand(
        row?.data.recovery === digest(x.code.trim()) && row.data.active,
        "Invalid recovery details.",
        401,
      );
      strong(x.password);
      const a = row.data,
        recovery = random();
      a.secret = await hash(x.password);
      a.recovery = digest(recovery);
      a.sessions = [];
      a.revision++;
      issue(a);
      await write(store, a, row.etag);
      return reply({ recovery });
    }
    if (op === "login") {
      await limit(store, ip, "login", 10);
      demand(
        (x.slug === "admin" || validId(x.slug)) && str(x.password, 128),
        "Check your account ID and password.",
        401,
      );
      const row = await read(x.slug);
      const ok = await matches(x.password, row?.data.secret);
      demand(ok && row.data.active, "Invalid login or inactive account.", 401);
      issue(row.data);
      await write(store, row.data, row.etag);
      return reply({ slug: x.slug });
    }
    const current = id === "admin" || validId(id) ? await read(id) : null;
    const a = current?.data;
    const valid =
      a?.active &&
      a.sessions.some((s) => s.until > now && s.key === digest(token));
    if (op === "session" && !valid) return reply(null);
    if (op === "logout") {
      cookie("", 0);
      if (valid) {
        a.sessions = a.sessions.filter((s) => s.key !== digest(token));
        await write(store, a, current.etag);
      }
      return reply();
    }
    demand(valid, "Please sign in again.", 401);
    const admin = id === "admin";
    if (op === "me" || op === "session")
      return reply(
        admin
          ? { slug: id, collection, initialPassword: a.revision === 0 }
          : {
              ...summary(a),
              links: a.links || {},
              story: a.story || "",
              invites: a.invites || 0,
              activated: a.activated || 0,
              merchant:
                collection && a.approved
                  ? merchantInfo(await store.getWithMetadata("merchant", json))
                  : null,
              invoice: a.invoice,
              receipts: a.receipts || [],
              b: a.b,
              l: a.l,
              billing: collection && canBill(env, a),
              subscriptionUrl:
                a.subscription?.status === "created"
                  ? a.subscription.url
                  : undefined,
            },
      );
    if (op === "password") {
      await limit(store, ip, "password", 5);
      strong(x.next);
      demand(
        str(x.current, 128) &&
          x.current !== x.next &&
          (await matches(x.current, a.secret)),
        "Check your current password and choose a different one.",
      );
      a.secret = await hash(x.next);
      a.sessions = [];
      a.revision++;
      await write(store, a, current.etag);
      cookie("", 0);
      return reply();
    }
    if (!admin) {
      const save = () => write(store, a, current.etag);
      if (["invoice", "payment-reference", "void-invoice"].includes(op)) {
        await limit(store, ip, "invoice", 12);
        return reply(await membership({ op, a, x, store, save }));
      }
      if (op === "request-review") {
        if (x.kind === "delete") await limit(store, ip, "deletion", 5);
        demand(x.slug === id && x.revision === a.revision, fail, 409);
        demand(["publish", "plan", "delete", "withdraw"].includes(x.kind));
        if (x.kind === "withdraw") {
          demand(a.request, "No request pending.", 409);
          delete a.request;
        } else {
          demand(!a.request, "Review already requested.", 409);
          if (x.kind === "publish")
            demand(
              !a.approved &&
                a.b.phone &&
                a.b.products.some((p) => p.available) &&
                publishable(a.plan, a.b),
              "Check the phone and available items first.",
            );
          if (x.kind === "plan")
            demand(
              workspacePlans.includes(x.plan) && x.plan !== a.plan,
              "Choose a different plan.",
            );
          if (x.kind === "delete")
            demand(
              !a.published &&
                str(x.password, 128) &&
                (await matches(x.password, a.secret)),
              "Unpublish first and confirm your current password.",
              403,
            );
          a.request = {
            kind: x.kind,
            at: today(),
            ...(x.kind === "plan" ? { plan: x.plan } : {}),
          };
        }
        a.revision++;
        await save();
        return reply({ ...summary(a), request: a.request ?? null });
      }
      if (op === "moderate") {
        demand(str(x.ticket, 36) && typeof x.show === "boolean");
        const feedback = a.links?.[x.ticket]?.feedback;
        demand(feedback?.consent, "Sharing permission missing");
        feedback.show = x.show;
        await save();
        return reply({ links: a.links });
      }
      if (op === "story") {
        demand(x.revision === a.revision, fail, 409);
        demand(
          str(x.text, 260) &&
            (!x.text || (visible(a) && x.consent === true && x.text.trim())),
          "Publish your bakery and approve sharing first.",
        );
        a.story = x.text.trim();
        a.revision++;
        await save();
        return reply({ revision: a.revision, story: a.story });
      }
      if (op === "save") {
        updateAccount(a, x);
        demand(
          Buffer.byteLength(JSON.stringify(a)) <= maxSize - 8192,
          "Workspace nearly full. Export a backup, then reduce photos or archive older records.",
          413,
        );
        await save();
        return reply({ ...summary(a), links: a.links || {}, l: a.l });
      }
      if (op === "publish") {
        demand(
          x.slug === id &&
            x.revision === a.revision &&
            typeof x.publish === "boolean",
          fail,
          409,
        );
        if (x.publish) {
          demand(
            publishable(a.plan, a.b),
            "Free menus support eight available items. Mark extra items unavailable.",
          );
          demand(
            a.request?.kind !== "delete",
            "Withdraw the deletion request before publishing.",
          );
          demand(a.approved, "Publishing requires approval from IcingDesk.");
          demand(
            !a.expiry || a.expiry >= today(),
            "Your plan has expired. Arrange renewal before publishing.",
          );
          demand(
            a.b.products.some((p) => p.available) && a.b.phone,
            "Add an available item and a WhatsApp number in Store first.",
          );
        }
        const firstPublish = x.publish && a.via && !a.activationCounted;
        if (firstPublish) a.activationCounted = true;
        a.published = x.publish;
        a.revision++;
        await save();
        // Analytics are best effort. A counter conflict cannot undo a publication.
        if (firstPublish) {
          try {
            for (let i = 0; i < 3; i++) {
              const ref = await read(a.via);
              if (!ref?.data) break;
              ref.data.activated = (ref.data.activated || 0) + 1;
              try {
                await write(store, ref.data, ref.etag);
                break;
              } catch (e) {
                if (e.status !== 409) break;
              }
            }
          } catch {}
        }
        return reply(summary(a));
      }
      if (op === "subscribe" || op === "cancel-subscription") {
        demand(
          op !== "subscribe" || !invoiceOpen(a),
          "Finish the open UPI request first.",
          409,
        );
        await limit(store, ip, "subscriptions", 4);
        demand(
          a.revision === x.revision && id === x.slug && x.accept === true,
          fail,
          409,
        );
        return reply(await billing({ op, a, env, fetcher, store, save }));
      }
      throw new Problem("Admin access required.", 403);
    }
    if (op === "merchant" && !collection)
      return reply({ enabled: false, paused: true });
    if (op === "merchant")
      return reply(
        (await store.get("merchant", json)) || { enabled: false, version: 0 },
      );
    if (op === "merchant-save") {
      await limit(store, ip, "merchant", 5);
      return reply(await configure(store, a, x));
    }
    if (op === "feature") {
      demand(validId(x.slug) && typeof x.show === "boolean");
      a.featured ??= {};
      if (x.show) {
        const shop = (await read(x.slug))?.data;
        demand(
          visible(shop) && shop.story && shop.story === x.text,
          "Review the current submission first.",
        );
        demand(
          a.featured[x.slug] || Object.keys(a.featured).length < 4,
          "Remove a feature first. Four places available.",
        );
        a.featured[x.slug] = digest(shop.story);
      } else delete a.featured[x.slug];
      await write(store, a, current.etag);
      return reply();
    }
    if (op === "clients") {
      const list = (await store.list()).blobs.filter(
        ({ key }) => key.startsWith("shops/") && validId(key.slice(6)),
      );
      const accounts = [];
      for (let i = 0; i < list.length; i += 5) {
        const rows = await Promise.all(
          list.slice(i, i + 5).map((r) => store.get(r.key, json)),
        );
        for (const item of rows)
          if (item)
            accounts.push({
              ...summary(item),
              story: item.story || "",
              featured: !!a.featured?.[item.slug],
              via: item.via,
              invoice: item.invoice,
              b: { name: item.b.name, city: item.b.city },
            });
      }
      return reply(
        accounts.sort(
          (a, b) =>
            Number(!!b.request) - Number(!!a.request) ||
            Number(a.approved) - Number(b.approved) ||
            a.slug.localeCompare(b.slug),
        ),
      );
    }
    demand(validId(x.slug), "Check the bakery ID.");
    if (op === "create") {
      await write(store, await newAccount(x, base, true));
      return reply();
    }
    const target = await read(x.slug);
    demand(target, "Unknown bakery.", 404);
    const client = target.data;
    if (op === "client")
      return reply({
        ...summary(client),
        b: client.b,
        invoice: client.invoice,
        receipts: client.receipts || [],
      });
    demand(x.revision === client.revision, fail, 409);
    if (op === "review-payment")
      return reply(
        await membership({
          op,
          a: client,
          x,
          store,
          save: () => write(store, client, target.etag),
        }),
      );
    if (op === "manage") {
      demand(
        !invoiceOpen(client) ||
          (client.plan === x.plan &&
            client.expiry === x.expiry &&
            client.payments.length === x.payments?.length),
        "Resolve the open UPI payment before changing billing.",
        409,
      );
      if (!collection)
        demand(
          x.payments?.length === client.payments.length,
          "Membership payments are disabled.",
          403,
        );
      updateAccount(client, x, true);
      if (
        (client.request?.kind === "publish" && client.approved) ||
        (client.request?.kind === "plan" && client.request.plan === client.plan)
      )
        delete client.request;
    } else if (op === "reset") {
      strong(x.password);
      client.secret = await hash(x.password);
      client.sessions = [];
      delete client.recovery;
      client.revision++;
    } else throw new Problem("Unknown action.", 404);
    await write(store, client, target.etag);
    return reply();
  } catch (error) {
    headers.delete("Set-Cookie");
    if (error instanceof Problem)
      return reply({ error: error.message }, error.status);
    console.error(
      "IcingDesk workspace request failed",
      error?.name,
      error?.status || "",
    );
    return reply(
      { error: "Could not finish that request. Please retry." },
      503,
    );
  }
}
