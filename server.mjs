import { overload } from "./src/production.mjs";
import {
  check,
  ledger,
  plans,
  validDay,
  str,
  cash,
  only,
} from "./src/rules.mjs";
import sharp from "sharp";
import { serviceError, conflict, fullDates } from "./src/fulfilment.mjs";
async function validPhotos(b, old) {
  const images = (x) =>
    [x.logo, x.cover, ...x.products.flatMap((p) => [p.pic, p.extra])].filter(
      Boolean,
    );
  const known = new Set(images(old));
  for (const img of new Set(images(b))) {
    if (known.has(img)) continue;
    let data = Buffer.from(img.split(",")[1], "base64");
    let pic = sharp(data, { limitInputPixels: 960 * 960, failOn: "warning" });
    let meta = await pic.metadata();
    if (
      meta.format !== "webp" ||
      meta.pages > 1 ||
      meta.width > 960 ||
      meta.height > 960 ||
      meta.exif ||
      meta.xmp
    )
      return false;
    await pic.stats();
  }
  return true;
}
import { gzipSync } from "node:zlib";
import fs from "node:fs";
import http from "node:http";
import { DatabaseSync } from "node:sqlite";
import {
  randomBytes,
  scryptSync,
  timingSafeEqual,
  createHash,
} from "node:crypto";
process.loadEnvFile && fs.existsSync(".env") && process.loadEnvFile();
const dir = process.env.BAKE_DATA || "data",
  port = Number(process.env.PORT || 4321),
  origin = process.env.PUBLIC_ORIGIN || "http://127.0.0.1:" + port;
fs.mkdirSync(dir, { recursive: true });
const db = new DatabaseSync(dir + "/bake.db");
db.exec(fs.readFileSync("db/001.sql", "utf8"));
const run = (q, ...a) => db.prepare(q).run(...a),
  one = (q, ...a) => db.prepare(q).get(...a),
  sample = fs.readFileSync("dist/sample.json", "utf8"),
  html = fs.readFileSync("dist/index.html"),
  rand = () => randomBytes(24).toString("hex"),
  digest = (s) => createHash("sha256").update(s).digest("hex"),
  hash = (p, salt = "v2_" + rand()) =>
    salt +
    ":" +
    scryptSync(
      p,
      salt,
      64,
      salt.startsWith("v2_")
        ? { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 }
        : {},
    ).toString("hex");
const assets = new Map(),
  demo = JSON.parse(sample);
for (let [i, x] of [demo, ...demo.products].entries()) {
  let k = i ? "pic" : "cover";
  let url = "/assets/" + i + ".webp";
  assets.set(url, Buffer.from(x[k].split(",")[1], "base64"));
  x[k] = url;
}
const compressed = gzipSync(html),
  hashDummy = hash(rand());
function create(slug, password, b) {
  run(
    "INSERT INTO accounts(slug,secret,profile) VALUES(?,?,?)",
    slug,
    hash(password),
    JSON.stringify(b),
  );
}
if (!one("SELECT slug FROM accounts WHERE slug='admin'")) {
  let a = rand().slice(0, 20),
    o = rand().slice(0, 20);
  fs.writeFileSync(
    dir + "/access.txt",
    "Private local logins. Remove file after storing securely.\nadmin " +
      a +
      "\nbloom " +
      o +
      "\n",
    { flag: "wx" },
  );
  create("admin", a, {});
  create("bloom", o, JSON.parse(sample));
}
const hits = new Map(),
  validSlug = (s) =>
    typeof s === "string" && /^[a-z][a-z0-9-]{2,39}$/.test(s) && s !== "admin";
function throttle(k, n) {
  let t = Date.now(),
    v = hits.get(k);
  if (!v || v.end < t) hits.set(k, (v = { end: t + 60000, count: 0 }));
  return ++v.count > n;
}
http
  .createServer(async (req, res) => {
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; img-src data: 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src data:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
    );
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    function send(x, status = 200, type = "application/json") {
      res.writeHead(status, { "Content-Type": type + "; charset=utf-8" });
      res.end(type === "application/json" ? JSON.stringify(x) : x);
    }
    const bad = (error = "Invalid data", n = 400) => send({ error }, n);
    try {
      const path = req.url.split("?")[0];
      if (req.method === "GET") {
        if (path === "/logo.svg")
          return send(fs.readFileSync("docs/logo.svg"), 200, "image/svg+xml");
        if (path === "/favicon.ico") return send("", 204, "text/plain");
        if (assets.has(path)) {
          res.writeHead(200, {
            "Content-Type": "image/webp",
            "Cache-Control": "public,max-age=86400",
          });
          return res.end(assets.get(path));
        }
        if (path === "/demo.json") return send(demo);
        if (path === "/sample.json") return send(JSON.parse(sample));
        if (path.startsWith("/shop/") || path.startsWith("/slots/")) {
          const timesOnly = path.startsWith("/slots/");
          let slug = path.slice(timesOnly ? 7 : 6),
            shop =
              validSlug(slug) &&
              one(
                "SELECT profile,ledger FROM accounts WHERE slug=? AND active=1",
                slug,
              );
          if (!shop) return bad("Store unavailable", 404);
          const b = JSON.parse(shop.profile);
          b.menuVersion = digest(shop.profile);
          if (timesOnly)
            return send({
              menuVersion: b.menuVersion,
              full: fullDates(b, JSON.parse(shop.ledger).orders),
            });
          b.products = b.products.filter((x) => x.available);
          if (b.highlight) {
            const ranking = db
              .prepare(
                "SELECT json_extract(value,'$.product') AS name,COUNT(*) AS orders FROM accounts,json_each(accounts.ledger,'$.orders') WHERE slug=? AND json_extract(value,'$.status')='Delivered' AND json_extract(value,'$.product') IS NOT NULL GROUP BY name HAVING COUNT(*)>=3 ORDER BY orders DESC",
              )
              .all(slug)
              .filter((r) => b.products.some((p) => p.name === r.name));
            if (ranking.length && ranking[0].orders !== ranking[1]?.orders)
              b.bestSeller = ranking[0].name;
          }
          b.full = fullDates(b, JSON.parse(shop.ledger).orders);
          return send(b);
        }
        if (path === "/sitemap.xml")
          return send(
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
              [
                "/business",
                ...db
                  .prepare(
                    "SELECT slug FROM accounts WHERE active=1 AND slug!='admin'",
                  )
                  .all()
                  .map((x) => "/s/" + x.slug),
              ]
                .map((p) => "<url><loc>" + origin + p + "</loc></url>")
                .join("") +
              "</urlset>",
            200,
            "application/xml",
          );
        if (
          req.headers["accept-encoding"]?.includes("gzip") &&
          ["/", "/business", "/owner", "/admin", "/edit"].includes(path)
        ) {
          res.setHeader("Content-Encoding", "gzip");
          return send(compressed, 200, "text/html");
        }
        return ["/", "/business", "/owner", "/admin", "/edit"].includes(path) ||
          path.startsWith("/s/")
          ? send(html, 200, "text/html")
          : bad("Not found", 404);
      }
      if (
        req.method !== "POST" ||
        req.headers.origin !== origin ||
        req.headers["content-type"] !== "application/json"
      )
        return bad("Origin rejected", 403);
      if (throttle(req.socket.remoteAddress, 180))
        return bad("Try again in a minute", 429);
      let chunks = [],
        size = 0;
      for await (let c of req) {
        size += c.length;
        if (size > 12000000) return bad("Use fewer or smaller images", 413);
        chunks.push(c);
      }
      const x = JSON.parse(Buffer.concat(chunks).toString()),
        token = digest(
          req.headers.cookie?.match(/(?:^|; )bf=([a-f0-9]+)/)?.[1] || "",
        ),
        now = Date.now();
      run("DELETE FROM sessions WHERE expires<=?", now);
      if (path === "/request") {
        if (throttle("request:" + req.socket.remoteAddress, 5))
          return bad("Please wait a minute", 429);
        if (
          !str(x.name) ||
          !str(x.contact) ||
          !plans.includes(x.plan) ||
          !x.name.trim() ||
          !x.contact.trim()
        )
          return bad();
        run(
          "INSERT INTO requests(bakery,contact,plan,created) VALUES(?,?,?,?)",
          x.name,
          x.contact,
          x.plan,
          now,
        );
        return send({});
      }
      if (path === "/login") {
        if (!str(x.slug) || !str(x.password)) return bad();
        if (throttle("login:" + req.socket.remoteAddress, 12))
          return bad("Try again in a minute", 429);
        let a = one(
          "SELECT secret FROM accounts WHERE active=1 AND slug=?",
          x.slug,
        );
        if (
          !str(x.password) ||
          !timingSafeEqual(
            Buffer.from(
              hash(
                x.password,
                a?.secret.split(":")[0] ?? hashDummy.split(":")[0],
              ),
            ),
            Buffer.from(a?.secret ?? hashDummy),
          )
        )
          return bad("Invalid login or inactive account", 401);
        if (!a) return bad("Invalid login or inactive account", 401);
        if (!a.secret.startsWith("v2_"))
          run(
            "UPDATE accounts SET secret=? WHERE slug=?",
            hash(x.password),
            x.slug,
          );
        run("DELETE FROM sessions WHERE token=?", token);
        let t = rand();
        run(
          "INSERT INTO sessions VALUES(?,?,?)",
          digest(t),
          x.slug,
          now + 28800000,
        );
        res.setHeader(
          "Set-Cookie",
          "bf=" +
            t +
            "; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800" +
            (origin.startsWith("https:") ? "; Secure" : ""),
        );
        return send({ slug: x.slug });
      }
      let a = one(
        "SELECT a.* FROM accounts a JOIN sessions s ON a.slug=s.slug WHERE s.token=? AND a.active=1",
        token,
      );
      if (!a && path === "/session") return send(null);
      if (!a) return bad("Please sign in", 401);
      if (path === "/password") {
        if (
          !str(x.current) ||
          !str(x.next) ||
          x.next.length < 12 ||
          x.current === x.next
        )
          return bad("Choose a different password of at least 12 characters");
        if (throttle("password:" + a.slug, 6))
          return bad("Try again in a minute", 429);
        if (
          !timingSafeEqual(
            Buffer.from(hash(x.current, a.secret.split(":")[0])),
            Buffer.from(a.secret),
          )
        )
          return bad("Check your current password");
        run("UPDATE accounts SET secret=? WHERE slug=?", hash(x.next), a.slug);
        run("DELETE FROM sessions WHERE slug=?", a.slug);
        return send({});
      }
      if (path === "/logout") {
        run("DELETE FROM sessions WHERE token=?", token);
        return send({});
      }
      if (path === "/me" || path === "/session")
        return send({
          slug: a.slug,
          revision: a.revision,
          b: JSON.parse(a.profile),
          l: JSON.parse(a.ledger),
        });
      if (a.slug !== "admin") {
        if (path !== "/save") return bad("Owner access only", 403);
        if (x.slug !== a.slug)
          return bad("Account changed. Reload and sign in again.", 409);
        const profile = JSON.parse(a.profile);
        if (!x.b || serviceError(x.b))
          return bad("Check delivery zones and booking limits.");
        if (!ledger(x.l) || !check(x.b) || !(await validPhotos(x.b, profile)))
          return bad("Check the profile, amounts, dates and images.");
        if (
          profile.allowStock === false &&
          JSON.stringify(x.l.stock) !==
            JSON.stringify(JSON.parse(a.ledger).stock)
        )
          return bad("Stock management is disabled", 403);
        const limitError =
          overload(x.l, JSON.parse(a.ledger).orders) ||
          conflict(x.b, x.l.orders, JSON.parse(a.ledger).orders);
        if (limitError) return bad(limitError, 409);
        const refs = x.l.orders.map((o) => o.ref).filter(Boolean);
        if (new Set(refs).size !== refs.length)
          return bad("This enquiry is already on file.");
        if (x.revision !== a.revision)
          return bad("Changed elsewhere. Reload before editing.", 409);
        for (const k of ["custom", "allowExport", "allowStock"])
          x.b[k] = profile[k] ?? true;
        const saved = run(
          "UPDATE accounts SET profile=?,ledger=?,revision=revision+1 WHERE slug=? AND revision=? AND active=1",
          JSON.stringify(x.b),
          JSON.stringify(x.l),
          a.slug,
          a.revision,
        );
        if (!saved.changes) return bad("Reload for the latest changes", 409);
        return send({ revision: a.revision + 1 });
      }
      if (path === "/requests") {
        run("DELETE FROM requests WHERE created<?", now - 2592000000);
        if (x.id) run("DELETE FROM requests WHERE id=?", x.id);
        return send(
          db.prepare("SELECT * FROM requests ORDER BY id DESC").all(),
        );
      }
      if (path === "/clients")
        return send(
          db
            .prepare(
              "SELECT slug,active,plan,expiry,payments,revision,profile,json_array_length(ledger,'$.orders') AS orders FROM accounts WHERE slug!='admin'",
            )
            .all()
            .map(({ profile, payments, ...v }) => ({
              ...v,
              b: JSON.parse(profile),
              payments: JSON.parse(payments),
            })),
        );
      if (!validSlug(x.slug))
        return bad(
          "Use 3–40 lowercase letters, digits or hyphens. Start with a letter.",
        );
      let client = one("SELECT revision FROM accounts WHERE slug=?", x.slug);
      if (path === "/create") {
        if (client) return bad("That ID already exists");
        if (
          !str(x.password) ||
          x.password.length < 12 ||
          !str(x.name) ||
          !x.name.trim()
        )
          return bad("Use a business name and at least 12 password characters");
        if (!["Rose", "Pistachio", "Cocoa"].includes(x.theme)) return bad();
        create(x.slug, x.password, {
          ...JSON.parse(sample),
          name: x.name,
          theme: x.theme,
          products: [],
        });
        return send({});
      }
      if (!client || client.revision !== x.revision)
        return bad("Reload to get the latest account changes", 409);
      if (path === "/manage") {
        if (
          !check(x.b) ||
          serviceError(x.b) ||
          !plans.includes(x.plan) ||
          (x.expiry !== "" && !validDay(x.expiry)) ||
          !Array.isArray(x.payments) ||
          !x.payments.every(
            (p) =>
              only(p, ["amount", "date"]) &&
              cash(p.amount) &&
              p.amount > 0 &&
              validDay(p.date),
          ) ||
          !(await validPhotos(
            x.b,
            JSON.parse(
              one("SELECT profile FROM accounts WHERE slug=?", x.slug).profile,
            ),
          ))
        )
          return bad();
        const updated = run(
          "UPDATE accounts SET active=?,profile=?,plan=?,expiry=?,payments=?,revision=revision+1 WHERE slug=? AND revision=?",
          x.active ? 1 : 0,
          JSON.stringify(x.b),
          x.plan,
          x.expiry,
          JSON.stringify(x.payments),
          x.slug,
          x.revision,
        );
        if (!updated.changes) return bad("Reload for latest changes", 409);
        if (!x.active) run("DELETE FROM sessions WHERE slug=?", x.slug);
        return send({});
      }
      if (path === "/reset" && str(x.password) && x.password.length >= 12) {
        run(
          "UPDATE accounts SET secret=? WHERE slug=?",
          hash(x.password),
          x.slug,
        );
        run("DELETE FROM sessions WHERE slug=?", x.slug);
        return send({});
      }

      return bad("Unknown action", 404);
    } catch {
      bad();
    }
  })
  .listen(port, "127.0.0.1", () => console.log(origin));
