import { DayPlan, Week, FollowUps, FollowUpField } from "./Pilot";
import { FirstMenu } from "./Workshop";
import { ui } from "./locale";
import {
  chatFields,
  Workshop,
  Tracking,
  PassTools,
  barLabel,
} from "./Workshop";
import { ThemeButton } from "./Theme";
import {
  Studio,
  JobFields,
  Gallery,
  Margin,
  Loyalty,
  Approval,
  jobFor,
} from "./Studio";
import { applyStock, snapshot, orderCost } from "./production.mjs";
import { publicSite } from "./Cloud";
import { Business } from "./Marketing";
import { requestLabel } from "./Cloud";
import { MerchantSetup, PaymentHistory } from "./Billing";
import {
  AccessPanel,
  cloud,
  endpoint,
  Onboarding,
  PaymentRequest,
  Plan,
} from "./Cloud";
import "./cloud.css";
import {
  shipping,
  available,
  makeReference,
  serviceError,
  conflict,
  booked,
} from "./fulfilment.mjs";
import {
  Planner,
  ServiceStrip,
  Pin,
  ZoneEditor,
  PasteEnquiry,
  WorkQueue,
} from "./Service";
import { Quote } from "./Quote";
import { draft } from "./draft";
import { locale, changeLocale, Languages } from "./locale";
import { translate } from "./language";
import { packageSite } from "./site";
import { Month, Responses, Trends, Costing, metrics } from "./Management";
import { CakePreview } from "./CakePreview";
import { list, check, cakePrice, plans, statuses } from "./rules.mjs";
import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ShoppingBag,
  Share2,
  Search,
  ArrowRight,
  CakeSlice,
  MapPin,
  X,
  Plus,
  Clock3,
  Heart,
  ChevronRight,
  Store,
  Settings,
  Trash2,
  Minus,
  Flower2,
  SlidersHorizontal,
} from "lucide-react";
import QR from "qrcode";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/fraunces/latin-500.css";
import "@fontsource/fraunces/latin-500-italic.css";
import "./style.css";
import "./service.css";
const win = window as any,
  alternate = win.bakeWorker
    ? "https://bakeflowindia.netlify.app"
    : "https://icingdesk.bakeflowindia.workers.dev",
  standalone = !!win.shop,
  path = location.pathname.replace(/\/+$/, "") || "/",
  $ = document.querySelector.bind(document);
const money = (x: number) =>
  "₹" + x.toLocaleString("en-IN", { maximumFractionDigits: 2 });
function save(name: string, s: BlobPart) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([s], { type: "application/octet-stream" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function exportPage(b: any, pwa = false) {
  const doc = document.implementation.createHTMLDocument("");
  const d = doc.documentElement;
  d.lang = "en";
  doc.head.prepend(document.querySelector("meta[charset]")!.cloneNode(true));
  for (const el of document.querySelectorAll(
    "meta[name=viewport],script#licenses,style#theme",
  ))
    doc.head.append(el.cloneNode(true));
  doc.body.innerHTML = '<div id="root"></div><script id="seed"></script>';
  if (cloud) {
    const [code, style, notice] = await Promise.all(
      ["/main.js", "/style.css", "/NOTICE.txt"].map(async (url) => {
        const response = await fetch(url);
        if (!response.ok) throw Error(ui("Export assets unavailable."));
        return response.text();
      }),
    );
    const sheet = doc.createElement("style");
    sheet.id = "theme";
    sheet.textContent = style;
    doc.head.append(sheet);
    const licenses = doc.createElement("script");
    licenses.type = "text/plain";
    licenses.id = "licenses";
    licenses.textContent = notice.replace(/<\/script/gi, "<\\/script");
    doc.head.append(licenses);
    const script = doc.createElement("script");
    script.id = "bundle";
    script.textContent = code.replace(/<\/script/gi, "<\\/script");
    doc.body.append(script);
  } else doc.body.append(document.querySelector("#bundle")!.cloneNode(true));
  b = { ...b, products: b.products.filter((x: any) => x.available) };
  d.querySelector("#root")!.innerHTML = "Opening bakery…";
  d.querySelector("#seed")!.textContent =
    "window.shop=" + JSON.stringify(b).replaceAll("<", "\\u003c");
  d.querySelector("title")!.textContent = b.name + " | " + b.city;
  d.querySelectorAll(
    'meta[property],meta[name=description],script[type="application/ld+json"]',
  ).forEach((el) => el.remove());
  for (let [k, v] of Object.entries({
    description: b.description,
    "og:title": b.name,
    "og:description": b.description,
    "og:url": b.link,
  })) {
    let m = document.createElement("meta");
    m.setAttribute(k === "description" ? "name" : "property", k);
    m.content = String(v);
    d.querySelector("head")!.append(m);
  }
  let s = document.createElement("script");
  s.type = "application/ld+json";
  s.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Bakery",
    name: b.name,
    areaServed: b.city,
    url: b.link,
  }).replaceAll("<", "\\u003c");
  d.querySelector("head")!.append(s);
  if (pwa)
    return save(
      "storefront.zip",
      new Uint8Array(await packageSite(b, doc)).buffer,
    );
  save("index.html", "<!doctype html>" + d.outerHTML);
}
const LangContext = React.createContext(translate(false));
function Modal({ title, close, children }: any) {
  const t = React.useContext(LangContext);
  let ref = React.useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-label={title}>
      <div className="row">
        <h2>{title}</h2>
        <button aria-label={t("Close")} onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function Field({ label, v, set, options, translate, ...p }: any) {
  const t = React.useContext(LangContext);
  let props = {
    ...p,
    "aria-label": t(label),
    value: v,
    onChange: (e: any) => set(e.target.value),
  };
  return (
    <label>
      {t(label)}
      {options ? (
        <select {...props}>
          {options.map((o: any) => (
            <option key={o} value={o}>
              {translate ? translate(o) : t(o)}
            </option>
          ))}
        </select>
      ) : (
        <input maxLength={120} {...props} />
      )}
    </label>
  );
}
function Share({ b }: any) {
  const t = React.useContext(LangContext);
  let [url, set] = state(
      b.link || (location.protocol === "file:" ? "" : location.href),
    ),
    [qr, q] = state("");
  useEffect(() => {
    if (/^https?:\/\//.test(url)) QR.toDataURL(url, { width: 480 }).then(q);
    else q("");
  }, [url]);
  return (
    <>
      {cloud ? (
        <div className="menuPass">
          <label>
            {ui("Storefront URL")}
            <input readOnly value={url} onFocus={(e) => e.target.select()} />
          </label>
          <small>IcingDesk</small>
          <h3>{b.name}</h3>
          <a href={url}>{ui("Visit store")} ↗</a>
        </div>
      ) : (
        <Field label={ui("Storefront URL")} v={url} set={set} />
      )}
      {qr && (
        <>
          <img width="220" src={qr} alt={ui("Menu QR")} />
          {cloud && (
            <button
              onClick={async () => {
                const canvas = document.createElement("canvas");
                canvas.width = 720;
                canvas.height = 880;
                const ctx = canvas.getContext("2d")!;
                ctx.fillStyle = "#fffaf6";
                ctx.fillRect(0, 0, 720, 880);
                ctx.textAlign = "center";
                ctx.fillStyle = "#962f4e";
                ctx.font = "bold 36px Georgia";
                ctx.fillText("IcingDesk", 360, 78);
                ctx.fillStyle = "#39232b";
                ctx.font = "bold 48px Georgia";
                ctx.fillText(b.name, 360, 155, 650);
                const image = new Image();
                image.src = qr;
                await image.decode();
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(image, 120, 206, 480, 480);
                ctx.font = "bold 30px Arial";
                ctx.fillText(ui("Scan to view the menu"), 360, 755, 660);
                ctx.font = "22px Arial";
                ctx.fillText(new URL(url).pathname, 360, 810, 660);
                const a = document.createElement("a");
                a.download = "IcingDesk-menu.png";
                a.href = canvas.toDataURL();
                a.click();
              }}
            >
              {ui("Download branded QR card")}
            </button>
          )}
          <p>
            <a href={qr} download="menu.png">
              {t("Download QR code")}
            </a>
          </p>
          <a
            href={
              "https://wa.me/?text=" +
              encodeURIComponent(cloud ? b.name + " · IcingDesk\n" + url : url)
            }
          >
            {t("Share on WhatsApp")}
          </a>
        </>
      )}
      <p>{t("Use your public URL before printing.")}</p>
    </>
  );
}
const india = (t = Date.now()) =>
  new Date(t + 19800000).toISOString().slice(0, 16);
function Shop({ b: initial, publicDemo = false }: any) {
  const [b, replaceShop] = state(initial),
    [busy, checking] = state(false),
    [warning, warn] = state("");
  const connected = !standalone && path.startsWith("/s/");
  const [modal, M] = state(""),
    [cat, C] = state("All"),
    [search, S] = state(""),
    [sort, R] = state("Featured"),
    [p, P] = state<any>({}),
    [cart, A] = state<any[]>([]),
    [o, O] = state<any>({}),
    [f, F] = state<any>({
      mode: b.fulfilment === "Delivery" ? "Delivery" : "Pickup",
    }),
    [alt, H] = state(false);
  const hi = locale === "hi",
    Lang = (on: boolean) => changeLocale(on ? "hi" : "en", false);
  let [copied, Copy] = state(false);
  let products = b.products.filter((x: any) => x.available),
    cats = ["All", ...new Set<string>(products.map((x: any) => x.category))];
  const startWeight = list(b.weights)[0];
  const startingPrice = (x: any) =>
    x.cake
      ? cakePrice(b, x, {
          Kg: startWeight,
          Shape: "Round",
          Design: "Classic",
          Recipe: b.recipe === "With egg" ? "With egg" : "Eggless",
        })
      : x.price;
  let shown = products.filter(
    (x: any) =>
      (cat === "All" || cat === x.category) &&
      (x.name + " " + x.category + " " + translate(hi)(x.category))
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  if (sort !== "Featured")
    shown.sort(
      (x: any, y: any) =>
        (startingPrice(x) - startingPrice(y)) *
        (sort === "Lowest price" ? 1 : -1),
    );
  function open(x: any, custom = false, second = false) {
    P(x);
    H(second);
    O(
      x.cake
        ? {
            Flavour: list(b.flavours)[0],
            Kg: list(b.weights)[0],
            Recipe: b.recipe === "With egg" ? "With egg" : "Eggless",
            Shape: "Round",
            Design: custom ? "Birthday" : "Classic",
            Message: "",
          }
        : {},
    );
    M("Personalise");
  }
  const [lost, reorderLost] = state(false);
  useEffect(() => {
    if (!connected) return;
    const show = () => {
      const name = new URLSearchParams(location.hash.slice(1)).get("reorder");
      if (!name) return;
      const current = products.find((v: any) => v.name === name);
      reorderLost(!current);
      if (current) open(current);
    };
    show();
    window.addEventListener("hashchange", show);
    return () => window.removeEventListener("hashchange", show);
  }, []);
  let price = cakePrice(b, p, o);
  const zone = shipping(b, f.pin);
  const canDeliver = f.mode !== "Delivery" || !!zone;
  const [ref, setRef] = state(makeReference);
  let fee = f.mode === "Delivery" ? (zone?.fee ?? 0) : 0,
    total = cart.reduce((a, x) => a + x.price * x.qty, fee);
  const close = () => M(""),
    count = cart.reduce((a, x) => a + x.qty, 0),
    min = india(Date.now() + b.hours * 3600000),
    slots = available(b, f.date, min);
  const t = translate(hi);
  const details = (x: any) =>
    x.options
      ? Object.entries(x.options)
          .map(
            ([k, v]) =>
              t(k) + ": " + (v ? (k === "Message" ? v : t(String(v))) : "—"),
          )
          .join(", ")
      : x.unit;

  let msg = [
    hi
      ? "नमस्ते " + b.name + "! कृपया उपलब्धता बताएं।"
      : locale === "mr"
        ? "नमस्कार " + b.name + "! कृपया उपलब्धता कळवा."
        : "Hello " + b.name + "! Please check availability for:",
    ref,
    ...cart.map(
      (x) =>
        x.qty +
        " × " +
        x.name +
        " — " +
        money(x.price * x.qty) +
        "\n" +
        details(x),
    ),
    t(f.mode) + " • " + f.date + " " + f.time + " IST",
    fee || f.mode === "Delivery"
      ? t("Address") +
        ": " +
        f.address +
        (b.zones?.length ? " · " + zone?.area + " " + f.pin : "") +
        " (" +
        t("Delivery") +
        " " +
        money(fee) +
        ")"
      : b.pickup || b.city,
    t("Name") + ": " + f.name,
    t("Notes") + ": " + (f.notes || "—"),
    t("Estimate") + ": " + money(total),
    hi
      ? "कृपया कीमत और समय की पुष्टि करें।"
      : locale === "mr"
        ? "कृपया अंतिम किंमत आणि वेळ निश्चित करा."
        : "Please confirm the final price and slot.",
  ].join("\n");
  let field = (key: string, label: string, options?: string[], props = {}) => (
    <Field
      label={label}
      v={f[key] || ""}
      set={(v: string) =>
        F({ ...f, [key]: v, ...(key === "date" ? { time: "" } : {}) })
      }
      options={options}
      required
      {...props}
    />
  );
  let cakes = products.filter((x: any) => x.cake);
  let custom = cakes[0];
  return (
    <LangContext.Provider value={t}>
      <div lang={locale} className="shop" data-theme={b.theme}>
        {b.readOnly && (
          <p className="offline" role="status">
            {ui(
              "Backup menu · Prices and availability may have changed. Please check again before ordering.",
            )}
          </p>
        )}
        {standalone && !navigator.onLine && (
          <p className="offline">
            {ui(
              "Offline menu · Reconnect before sending. Prices and slots may have changed.",
            )}
          </p>
        )}
        {publicDemo && (
          <div className="demoBar">
            <a href="/">{ui("← IcingDesk")}</a>
            <span>{ui("Demo only · Use sample details")}</span>
            <a href="/#request">{ui("Get your own website →")}</a>
          </div>
        )}
        <header className="wrap row">
          <strong>
            {b.logo ? (
              <img src={b.logo} width="42" alt="" />
            ) : (
              <CakeSlice size={34} />
            )}{" "}
            {b.name}
          </strong>
          <nav>
            <a href="#menu">{t("Menu")}</a>
            {b.custom && custom && (
              <button onClick={() => open(custom, true)}>
                {t("Custom cake")}
              </button>
            )}
            <button onClick={() => M("About us")}>{t("About us")}</button>
          </nav>
          <div className="flex">
            {(publicDemo || connected || standalone || path === "/") && (
              <ThemeButton compact hi={hi} />
            )}
            <Languages />
            <button
              aria-label={t("Share menu")}
              onClick={() => M("Share menu")}
            >
              <Share2 size={20} />
            </button>
            <button
              aria-label={t("Your bag") + " · " + count}
              className="primary"
              onClick={() => M("Your bag")}
            >
              <ShoppingBag size={18} /> <span>{t("Bag")} · </span>
              {count}
            </button>
          </div>
        </header>
        <main className="wrap">
          <section className="hero">
            <img src={b.cover} alt={ui("Bakery showcase")} />
            <article>
              <small>
                <MapPin size={15} />
                {b.city} · {t("Made to order")}
              </small>
              <h1>
                {b.title.split(" ").slice(0, -2).join(" ")}{" "}
                <em>{b.title.split(" ").slice(-2).join(" ")}</em>
              </h1>
              <p>{b.description}</p>
              <div className="flex">
                <a className="primary" href="#menu">
                  {t("Explore menu")} <ArrowRight size={18} />
                </a>
                {custom && b.custom && (
                  <button onClick={() => open(custom, true)}>
                    {t("Build a cake")} <ChevronRight size={16} />
                  </button>
                )}
              </div>
            </article>
          </section>
          <ServiceStrip
            b={b}
            f={f}
            min={min}
            hi={hi}
            open={() => M("Plan your order")}
          />
          {b.offer && <p className="season">{b.offer}</p>}
          {lost && (
            <p role="status">
              {ui("That product is unavailable. Choose from the current menu.")}
            </p>
          )}
          <Gallery {...{ products, open, hi }} />
          {!!b.reviews?.length && (
            <details className="designBook">
              <summary>
                {hi ? "ग्राहक समीक्षा" : ui("Customer reviews")} ·{" "}
                {b.reviews.length}
              </summary>
              {b.reviews.map((r: any, i: number) => (
                <blockquote key={i}>
                  {r.stars}/5 · {r.text}
                </blockquote>
              ))}
            </details>
          )}
          <section id="menu">
            <div className="row">
              <h2>{t("Our menu")}</h2>
              <div className="flex">
                <label className="search">
                  <Search size={19} />
                  <input
                    aria-label={t("Search menu")}
                    placeholder={t("Search treats…")}
                    value={search}
                    onChange={(e) => S(e.target.value)}
                  />
                </label>
                <label className="sort">
                  <SlidersHorizontal size={19} />
                  <select
                    aria-label={t("Sort by")}
                    value={sort}
                    onChange={(e) => R(e.target.value)}
                  >
                    {["Featured", "Lowest price", "Highest price"].map((x) => (
                      <option key={x} value={x}>
                        {t(x)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
            <div className="filters">
              {cats.map((x) => (
                <button key={x} aria-pressed={cat === x} onClick={() => C(x)}>
                  {t(x)}
                </button>
              ))}
            </div>
            <div className="grid">
              {shown.map((x: any, i: number) => (
                <button key={i} className="product" onClick={() => open(x)}>
                  <img loading={i > 3 ? "lazy" : "eager"} src={x.pic} alt="" />
                  {b.bestSeller === x.name && (
                    <small className="best">
                      {hi ? "सबसे लोकप्रिय" : ui("Bestseller")}
                    </small>
                  )}
                  <b>{x.name}</b>
                  <span>
                    {money(startingPrice(x))} ·{" "}
                    {x.cake
                      ? Number(list(b.weights)[0]) < 1
                        ? Number(list(b.weights)[0]) * 1000 + " g"
                        : list(b.weights)[0] + ui(" kg")
                      : x.unit}
                  </span>
                  <Plus size={19} />
                </button>
              ))}
            </div>
            {!shown.length && (
              <p>{t("No treats here yet. Try another category or search.")}</p>
            )}
          </section>
          <footer>
            <button onClick={() => M("About us")}>
              {t("About")} {b.name}
            </button>
            {!standalone && path === "/" && (
              <>
                <a href="/edit">{ui("Store editor")}</a>
                <a href="/business">IcingDesk</a>
                <a href="/owner">{ui("Sign in")}</a>
              </>
            )}
          </footer>
        </main>
        {!!count && !modal && (
          <button className="primary floatingBag" onClick={() => M("Your bag")}>
            <ShoppingBag size={18} />
            {t("Your bag")} · {count} <b>{money(total - fee)}</b>
            <ArrowRight size={17} />
          </button>
        )}
        {modal && (
          <Modal
            key={modal}
            title={hi && modal === "Plan your order" ? "समय चुनें" : t(modal)}
            close={close}
          >
            {modal === "Plan your order" && (
              <Planner b={b} f={f} min={min} hi={hi} update={F} close={close} />
            )}
            {modal === "About us" && (
              <>
                <p>{b.description}</p>
                <p>
                  {b.city} · {b.hours} {t("hours’ notice")} · {b.slots} IST
                </p>
                <p>
                  {b.fulfilment !== "Pickup" &&
                    t("Delivery") +
                      " " +
                      (b.zones?.length
                        ? b.zones
                            .map((z: any) => z.area + " " + money(z.fee))
                            .join(" · ")
                        : money(b.fee)) +
                      ". "}
                  {b.fulfilment !== "Delivery" &&
                    t("Pickup") + " · " + (b.pickup || b.city) + ". "}
                  {t("Check allergens with the baker before ordering.")}
                </p>
              </>
            )}
            {modal === "Share menu" && <Share b={b} />}
            {modal === "Personalise" && (
              <>
                <button
                  className="gallery"
                  disabled={!p.extra}
                  onClick={() => H(!alt)}
                >
                  <img src={alt ? p.extra : p.pic} alt={p.name} />
                  {p.extra && (
                    <span className="switch">{t("Switch photo")}</span>
                  )}
                </button>
                <h3>{p.name}</h3>
                {p.cake && cakes.length > 1 && (
                  <Field
                    label={ui("Cake base")}
                    options={cakes.map((x: any) => x.name)}
                    v={p.name}
                    set={(name: string) => {
                      P(cakes.find((x: any) => x.name === name));
                      H(false);
                    }}
                  />
                )}
                {p.cake && (
                  <>
                    <div className="two">
                      {Object.entries({
                        Flavour: list(b.flavours),
                        Kg: list(b.weights),
                        Recipe:
                          b.recipe && b.recipe !== "Both"
                            ? [b.recipe]
                            : ["Eggless", "With egg"],
                        Shape: ["Round", "Square", "Heart"],
                        Design: ["Classic", "Birthday", "Floral"],
                      }).map(([k, options]) => (
                        <Field
                          key={k}
                          label={k}
                          options={options}
                          v={o[k]}
                          set={(v: string) => O({ ...o, [k]: v })}
                        />
                      ))}
                    </div>
                    <Field
                      label={ui("Cake message")}
                      maxLength={36}
                      v={o.Message}
                      set={(v: string) => O({ ...o, Message: v })}
                    />
                    <CakePreview options={o} name={p.name} t={t} />
                    <p>
                      {t("Heart")} +{money(b.heart)} · {t("Birthday or floral")}{" "}
                      +{money(b.design)}
                      {b.eggFee > 0 && b.recipe !== "With egg"
                        ? " · " + t("Eggless") + " +" + money(b.eggFee)
                        : ""}
                    </p>
                  </>
                )}
                <button
                  className="primary"
                  onClick={() => {
                    if (!cart.length) setRef(makeReference());
                    A([
                      ...cart,
                      {
                        name: p.name,
                        price,
                        qty: 1,
                        options: p.cake ? o : null,
                        unit: p.unit,
                      },
                    ]);
                    M("Your bag");
                  }}
                >
                  {t("Add to bag")} · {money(price)}
                </button>
              </>
            )}
            {modal === "Your bag" && (
              <>
                {!count && <p>{t("Your bag is empty.")}</p>}
                {cart.map((x, i) => (
                  <section key={i}>
                    <h3>
                      {x.name} · {money(x.qty * x.price)}
                    </h3>
                    <p>{details(x)}</p>
                    <div className="flex">
                      {[-1, 1].map((n) => (
                        <button
                          key={n}
                          aria-label={t(n < 0 ? "Remove one" : "Add one")}
                          onClick={() =>
                            A(
                              cart
                                .map((y, j) =>
                                  i === j ? { ...y, qty: y.qty + n } : y,
                                )
                                .filter((y) => y.qty),
                            )
                          }
                        >
                          {n < 0 ? <Minus /> : <Plus />}
                        </button>
                      ))}{" "}
                      {t("Qty")} {x.qty}
                    </div>
                  </section>
                ))}
                {count > 0 && cart.some((x) => x.options) && (
                  <div className="suggestions">
                    {products
                      .filter(
                        (z: any) =>
                          !z.cake &&
                          z.available &&
                          z.pairing !== "Never" &&
                          !cart.some((x) => x.name === z.name),
                      )
                      .sort(
                        (a: any, b: any) =>
                          Number(b.pairing === "Featured") -
                            Number(a.pairing === "Featured") ||
                          a.price - b.price,
                      )
                      .slice(0, 2)
                      .map((z: any, i: number) => (
                        <button
                          key={z.name}
                          type="button"
                          onClick={() =>
                            A([
                              ...cart,
                              {
                                name: z.name,
                                price: z.price,
                                qty: 1,
                                options: null,
                                unit: z.unit,
                              },
                            ])
                          }
                        >
                          {hi ? "जोड़ें" : ui("Pair with")} {z.name} · +
                          {money(z.price)}
                        </button>
                      ))}
                  </div>
                )}
                <button onClick={close}>{t("Continue shopping")}</button>
                {!!count && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (b.readOnly) {
                        warn(
                          "Live availability is temporarily unavailable. Refresh later to continue.",
                        );
                        return;
                      }
                      if (!canDeliver || busy) return;
                      warn("");
                      if (connected) {
                        checking(true);
                        try {
                          const result = await fetch(
                            cloud
                              ? endpoint("slots", path.slice(3))
                              : "/slots/" + path.slice(3),
                            { signal: AbortSignal.timeout(8000) },
                          );
                          if (!result.ok) throw Error();
                          const fresh = await result.json();
                          if (fresh.menuVersion !== b.menuVersion) {
                            warn(
                              hi
                                ? "मेन्यू बदल गया है। पेज फिर खोलें।"
                                : "Menu updated. Reload the page to review the new prices.",
                            );
                            return;
                          }
                          const next = { ...b, full: fresh.full };
                          replaceShop(next);
                          if (
                            !available(
                              next,
                              f.date,
                              india(Date.now() + b.hours * 3600000),
                            ).includes(f.time)
                          ) {
                            F({ ...f, time: "" });
                            warn(
                              hi
                                ? "समय उपलब्ध नहीं है। दूसरा समय चुनें।"
                                : "That slot is no longer available. Choose a different time.",
                            );
                            return;
                          }
                        } catch {
                          warn(
                            hi
                              ? "कनेक्शन जाँचें और फिर कोशिश करें।"
                              : "Could not check availability. Check your connection and retry.",
                          );
                          return;
                        } finally {
                          checking(false);
                        }
                      }
                      if (
                        slots.includes(f.time) &&
                        f.date + "T" + f.time >=
                          india(Date.now() + b.hours * 3600000)
                      )
                        M("Review enquiry");
                      else {
                        F({ ...f, time: "" });
                        alert(ui("That slot has passed. Choose a later time."));
                      }
                    }}
                  >
                    {field("name", "Your name", undefined, {
                      pattern: ".*\\S.*",
                    })}
                    {field(
                      "mode",
                      "Fulfilment",
                      b.fulfilment && b.fulfilment !== "Both"
                        ? [b.fulfilment]
                        : ["Pickup", "Delivery"],
                    )}
                    {f.mode === "Delivery" && !!b.zones?.length && (
                      <Pin b={b} f={f} update={F} hi={hi} />
                    )}
                    {f.mode === "Delivery" &&
                      field("address", "Delivery address", undefined, {
                        pattern: ".*\\S.*",
                      })}
                    {f.mode === "Pickup" && (
                      <p>
                        {t("Pickup")} · {b.pickup || b.city}
                      </p>
                    )}{" "}
                    {field("date", "Preferred date", undefined, {
                      type: "date",
                      min: min.slice(0, 10),
                    })}
                    <p>
                      {b.hours} {t("hours’ notice required.")}{" "}
                      {f.date && !slots.length
                        ? t("No slots available. Choose another date.")
                        : ""}
                    </p>
                    {field("time", "Time (IST)", ["", ...slots])}
                    {field("notes", "Special instructions", undefined, {
                      required: false,
                    })}
                    <div className="checkoutTotals">
                      <div>
                        <span>
                          {hi ? "उत्पाद" : ui("Items")} ({count})
                        </span>
                        {money(total - fee)}
                      </div>
                      <div>
                        <span>{t(f.mode)}</span>
                        {canDeliver ? money(fee) : "—"}
                      </div>
                      <div>
                        <b>{t("Estimate")}</b>
                        <b>{canDeliver ? money(total) : "—"}</b>
                      </div>
                    </div>
                    {warning && (
                      <p role="alert" className="warn">
                        {warning}
                      </p>
                    )}
                    <button className="primary" disabled={!canDeliver || busy}>
                      {busy
                        ? hi
                          ? "जाँच रहे हैं…"
                          : ui("Checking availability…")
                        : t("Review enquiry")}{" "}
                      <ArrowRight size={17} />
                    </button>
                  </form>
                )}
              </>
            )}
            {modal === "Review enquiry" && (
              <>
                <button onClick={() => Lang(!hi)}>
                  {hi ? "English" : "हिंदी में अनुरोध"}
                </button>
                <pre>{msg}</pre>
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(msg);
                      Copy(true);
                      setTimeout(() => Copy(false), 2000);
                    } catch {
                      alert(
                        hi
                          ? "कृपया संदेश चुनकर कॉपी करें।"
                          : ui("Select and copy the message above."),
                      );
                    }
                  }}
                >
                  {t(copied ? "Copied" : "Copy message")}
                </button>
                <p>
                  {t(
                    "Only an estimate. Opening WhatsApp shares these details with WhatsApp. Press Send there to ask the baker. No order or payment is confirmed.",
                  )}
                </p>
                <button onClick={() => M("Your bag")}>
                  {t("Edit details")}
                </button>
                {b.phone && !publicDemo ? (
                  <a
                    className="primary"
                    href={
                      "https://wa.me/91" +
                      b.phone +
                      "?text=" +
                      encodeURIComponent(msg)
                    }
                  >
                    {t("Open WhatsApp")}
                  </a>
                ) : (
                  <p>{t("Demo only · WhatsApp number not configured.")}</p>
                )}
              </>
            )}
          </Modal>
        )}
      </div>
    </LangContext.Provider>
  );
}
// Canvas can add an ICC profile even to a freshly encoded sRGB image.
// Keep the single frame and alpha channel, never upload profile or EXIF data.
function menuPhoto(canvas: HTMLCanvasElement) {
  const prefix = "data:image/webp;base64,";
  const url = canvas.toDataURL("image/webp", 0.8);
  if (!url.startsWith(prefix)) throw Error(ui("Unsupported WebP encoder"));
  const raw = atob(url.slice(prefix.length));
  const uint = (i: number) =>
    raw.charCodeAt(i) +
    raw.charCodeAt(i + 1) * 256 +
    raw.charCodeAt(i + 2) * 65536 +
    raw.charCodeAt(i + 3) * 16777216;
  let chunks = "";
  for (let i = 12; i < raw.length;) {
    const n = uint(i + 4),
      end = i + 8 + n + (n % 2),
      tag = raw.slice(i, i + 4);
    if (!n || end > raw.length) throw Error(ui("Invalid photo"));
    if (tag === "VP8X") {
      chunks +=
        raw.slice(i, i + 8) +
        String.fromCharCode(raw.charCodeAt(i + 8) & 16) +
        raw.slice(i + 9, end);
    } else if (["VP8 ", "VP8L", "ALPH"].includes(tag))
      chunks += raw.slice(i, end);
    i = end;
  }
  const len = chunks.length + 4;
  return (
    prefix +
    btoa(
      "RIFF" +
        String.fromCharCode(
          len & 255,
          (len >>> 8) & 255,
          (len >>> 16) & 255,
          len >>> 24,
        ) +
        "WEBP" +
        chunks,
    )
  );
}
function Photo({ label, set }: any) {
  return (
    <label>
      {label}
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={async (e) => {
          let f = e.target.files?.[0];
          if (!f) return;
          try {
            if (
              f.size > 8000000 ||
              !["image/png", "image/jpeg", "image/webp"].includes(f.type)
            )
              throw Error();
            let im = await createImageBitmap(f),
              c = document.createElement("canvas"),
              r = Math.min(1, 960 / Math.max(im.width, im.height));
            c.width = im.width * r;
            c.height = im.height * r;
            c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height);
            im.close();
            set(menuPhoto(c));
          } catch {
            alert(
              ui(
                "Choose a valid PNG, JPEG or WebP under 8 MB. If your browser cannot encode WebP, try Chrome or Edge.",
              ),
            );
          }
        }}
      />
    </label>
  );
}
function Editor({ initial, onSave, permissions }: any) {
  let [b, B] = state({
      recipe: "Both",
      eggFee: 0,
      dailyLimit: 0,
      slotLimit: 0,
      zones: [],
      fulfilment: "Both",
      pickup: "",
      allowStock: true,
      allowExport: true,
      ...initial,
    }),
    [preview, V] = state(false),
    [notice, N] = state("");
  useEffect(() => {
    if (permissions)
      B((prev: any) => ({
        ...prev,
        custom: permissions.custom,
        allowExport: permissions.allowExport ?? true,
        allowStock: permissions.allowStock ?? true,
      }));
  }, [permissions]);
  function field(k: string, label: string, opt?: string[], x = b, update = B) {
    let num = typeof x[k] === "number";
    return (
      <Field
        label={label}
        type={num ? "number" : "text"}
        min={k === "price" ? 1 : 0}
        maxLength={["closed", "blocked"].includes(k) ? 1500 : 120}
        required={
          !["link", "phone", "closed", "offer", "blocked", "pickup"].includes(k)
        }
        pattern={
          (
            {
              phone: "[6-9][0-9]{9}",
              link: "https://.+",
              weights: "[0-9., ]+",
              slots: "[0-9:, ]+",
            } as any
          )[k]
        }
        options={opt}
        v={x[k]}
        set={(v: string) => {
          N("");
          update({ ...x, [k]: num ? Number(v) : v });
        }}
      />
    );
  }
  if (preview)
    return (
      <>
        <button className="primary" onClick={() => V(false)}>
          {ui("Back to editor")}
        </button>
        <Shop b={b} publicDemo={path === "/demo"} />
      </>
    );
  return (
    <form
      onInvalid={(e) => {
        const row = (e.target as HTMLElement).closest("details");
        if (row) row.open = true;
      }}
      onChange={() => N("")}
      onSubmit={async (e) => {
        e.preventDefault();
        if (serviceError(b)) return alert(serviceError(b));
        if (!check(b))
          return alert(
            ui(
              "Check required names, web address, product categories, weights and times. Use unique comma-separated options, 24-hour slots and valid dates.",
            ),
          );
        if (
          new Set(b.products.map((x: any) => x.name.toLowerCase().trim()))
            .size !== b.products.length
        )
          return alert(ui("Give each product a unique name."));
        try {
          let action = (e.nativeEvent as SubmitEvent).submitter?.id;
          if (action === "preview") V(true);
          else if (action === "export" || action === "pwa") {
            await exportPage(b, action === "pwa");
            N("Export ready");
          } else {
            await onSave(b);
            N("Saved");
          }
        } catch (err) {
          alert(String(err));
        }
      }}
    >
      <h2>{ui("Store editor")}</h2>
      {cloud && (
        <p className="reviewBox">
          {ui(
            "Choose your own cover and product photos. Check each price, flavour, fee and pickup time before publishing. Changing a saved WhatsApp number pauses the public menu for a new review.",
          )}
        </p>
      )}
      <div className="brand-strip" data-theme={b.theme}>
        <img src={b.cover} alt={ui("Current cover")} />
        <div>
          <small>{b.city}</small>
          <h3>{b.name}</h3>
          <span>
            {b.products.filter((x: any) => x.available).length}{" "}
            {ui("visible items ·")} {b.theme}
          </span>
        </div>
      </div>
      <details>
        <summary>{ui("Back up or restore a menu")}</summary>
        <p>
          {ui(
            "The file contains your public menu and contact information. Restoring replaces unsaved edits. Save to apply.",
          )}
        </p>
        {(b.allowExport !== false || path === "/admin") && (
          <button
            type="button"
            onClick={() => save("bakery.json", JSON.stringify(b))}
          >
            {ui("Download menu data")}
          </button>
        )}
        <label>
          {ui("Restore from JSON")}
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                if (f.size > 12000000) throw Error();
                const data = JSON.parse(await f.text());
                if (!check(data) || serviceError(data)) throw Error();
                if (confirm(ui("Replace unsaved edits with this menu?"))) {
                  B({
                    ...data,
                    custom: b.custom,
                    allowExport: b.allowExport,
                    allowStock: b.allowStock,
                  });
                  N("Restored · save to apply");
                }
              } catch {
                alert(ui("Choose a valid IcingDesk menu under 12 MB."));
              }
            }}
          />
        </label>
      </details>
      {onSave.local && (
        <Field
          label={ui("Demo preset · replaces unsaved changes")}
          v=""
          options={["", "Butter & Bloom", "Pista Bakehouse", "Cocoa Lane"]}
          set={async (name: string) => {
            if (!name) return;
            let base = await fetch("/sample.json").then((r) => r.json());
            B(
              name === "Butter & Bloom"
                ? base
                : {
                    ...base,
                    name,
                    theme: name === "Cocoa Lane" ? "Cocoa" : "Pistachio",
                    cover: base.products[name === "Cocoa Lane" ? 0 : 5].pic,
                    title:
                      name === "Cocoa Lane"
                        ? "Chocolate worth sharing."
                        : "Small batches, big smiles.",
                  },
            );
          }}
        />
      )}
      <p>
        {onSave.local
          ? ui("Drafts stay in this browser. Export after each change.")
          : ui("Save to update your live store.")}{" "}
        {ui(
          "Prices in rupees. Your menu fields are public. Leave the phone blank to disable enquiries.",
        )}
      </p>
      <section className="panel">
        <h3>{ui("Bakery profile")}</h3>
        <div className="two">
          {field("name", "Bakery")}
          {field("city", "City")}
          {field("theme", "Palette", ["Rose", "Pistachio", "Cocoa"])}
          {field("phone", "WhatsApp · 10 digits")}
          {field("title", "Headline")}
          {field("description", "About")}
          {field("link", "Published URL (https)")}
          {field("offer", "Announcement")}
          <Photo label={ui("Logo")} set={(logo: string) => B({ ...b, logo })} />
          <Photo
            label={ui("Cover")}
            set={(cover: string) => B({ ...b, cover })}
          />
        </div>
      </section>
      <section className="panel">
        <h3>{ui("Collection and delivery")}</h3>
        <div className="two">
          {field("fulfilment", "Order methods", ["Both", "Pickup", "Delivery"])}
          {field("pickup", "Public pickup location")}

          {field("blocked", "Blocked slots · YYYY-MM-DD HH:MM, …")}
          {field("fee", "Delivery fee")}
          {field("hours", "Notice in hours")}
          {field("slots", "Hours IST · HH:MM,HH:MM")}
          {field("closed", "Holidays · YYYY-MM-DD, …")}
        </div>
        {b.fulfilment !== "Pickup" && (
          <ZoneEditor
            zones={b.zones || []}
            set={(zones) => B({ ...b, zones })}
          />
        )}
        <h4>{ui("Booking limits")}</h4>
        <div className="two">
          {field("dailyLimit", "Orders per day")}
          {field("slotLimit", "Orders per time slot")}
        </div>
        <p>
          {ui(
            "Zero means unlimited. Confirmed orders and later stages count. Live stores hide full dates and times. Independent exports only use your manual closures.",
          )}
        </p>
      </section>
      <section className="panel">
        <h3>{ui("Cake options")}</h3>
        <div className="two">
          {field("recipe", "Recipes", ["Both", "Eggless", "With egg"])}
          {field("eggFee", "Eggless surcharge")}
          {field("heart", "Heart surcharge")}
          {field("design", "Special design surcharge")}
          {field("flavours", "Flavours · comma separated")}
          {field("weights", "Weights in kg · comma separated")}
        </div>
      </section>
      <h2>{ui("Products")}</h2>
      {!onSave.local && (
        <label>
          <input
            type="checkbox"
            checked={!!b.highlight}
            onChange={() => B({ ...b, highlight: !b.highlight })}
          />
          {ui(
            "Show a bestseller on my live store when one product leads with at least three delivered orders. Static copies omit this label.",
          )}
        </label>
      )}
      <p>
        {ui(
          "Cakes use a 500 g base. Prices scale with weight. Add-ons apply once per cake.",
        )}
      </p>
      {b.products.map((x: any, i: number) => {
        let update = (y: any) =>
          B({
            ...b,
            products: b.products.map((z: any, j: number) => (i === j ? y : z)),
          });
        return (
          <details
            className="panel entry"
            key={i}
            ref={(el) => {
              if (el && !x.name) el.open = true;
            }}
          >
            <summary>
              <img width="62" height="58" src={x.pic} alt={ui("Product")} />
              <div>
                <b>{x.name || ui("New product")}</b>
                <p>
                  {x.category} · {money(x.price)} ·{" "}
                  {x.available ? ui("Visible") : ui("Hidden")}
                </p>
              </div>
              <ChevronRight size={18} />
            </summary>
            <div className="row">
              <b>{ui("Product details")}</b>
              <button
                type="button"
                onClick={() => {
                  if (confirm(ui("Remove this product?")))
                    B({
                      ...b,
                      products: b.products.filter(
                        (_: any, j: number) => j !== i,
                      ),
                    });
                }}
              >
                {ui("Delete")}
              </button>
            </div>
            <div className="two">
              {field("name", "Name", undefined, x, update)}
              {field("category", "Category", undefined, x, update)}
              {field("price", "Price", undefined, x, update)}
              {!x.cake && (
                <Field
                  label={ui("Cake add-on")}
                  v={x.pairing || "Auto"}
                  options={["Auto", "Featured", "Never"]}
                  set={(pairing: string) => update({ ...x, pairing })}
                />
              )}
              {!x.cake && field("unit", "Selling unit", undefined, x, update)}
              {["pic", "extra"].map((k, j) => (
                <Photo
                  key={k}
                  label={j ? ui("Second angle") : ui("Product image")}
                  set={(s: string) => update({ ...x, [k]: s })}
                />
              ))}
            </div>
            {["cake", "available"].map((k) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={x[k]}
                  onChange={() =>
                    update({
                      ...x,
                      [k]: !x[k],
                      ...(k === "cake"
                        ? { unit: x.cake ? "each" : "500 g" }
                        : {}),
                    })
                  }
                />
                {k === "cake"
                  ? ui("Customisable cake")
                  : ui("Available on menu")}
              </label>
            ))}
          </details>
        );
      })}
      <button
        type="button"
        onClick={() =>
          B({
            ...b,
            products: [
              ...b.products,
              {
                name: "",
                pic: b.cover,
                extra: "",
                price: cloud ? 0 : 500,
                available: true,
                cake: true,
                category: "Cakes",
                unit: "500 g",
              },
            ],
          })
        }
      >
        {ui("+ Add product")}
      </button>
      <div className="tools">
        <button className="primary">{ui("Save")}</button>
        <button id="preview">{ui("Preview")}</button>
        {b.allowExport !== false && (
          <>
            <button id="export">{ui("Export HTML")}</button>
            <button id="pwa">{ui("Site ZIP")}</button>
          </>
        )}
        <output>{ui(notice)}</output>
      </div>
    </form>
  );
}
function Practice() {
  const b = win.shop,
    date = india().slice(0, 10),
    cake = b.products[0];
  const recipe = {
    name: cake.name,
    sale: "1200",
    work: "420",
    items: [{ name: "Flour", pack: "1000", used: "300", price: "80" }],
  };
  const [a, U] = state<any>(() => ({
    b,
    slug: "practice",
    sandbox: true,
    live: false,
    l: {
      recipes: [recipe],
      expenses: [],
      stock: [
        {
          name: "Flour",
          detail: "g",
          amount: 500,
          paid: 100,
          date,
          status: "Enquiry",
        },
      ],
      orders: ["Confirmed", "Delivered", "Enquiry"].map((status, i) => ({
        name: ["Asha", "Kabir", "Mira"][i],
        detail: ui("Sample celebration cake"),
        product: cake.name,
        date,
        time: ["16:00", "10:00", "18:00"][i],
        amount: 1200,
        paid: [500, 1200, 0][i],
        status,
        job: { ...jobFor(recipe), minutes: 60 },
      })),
    },
  }));
  return (
    <main className="office desk">
      <div className="row">
        <a href="/">{ui("← IcingDesk")}</a>
        <ThemeButton />
        <button onClick={() => location.reload()}>{ui("Reset demo")}</button>
      </div>
      <p className="hint">
        {ui(
          "Practice dashboard · Changes stay in memory until refresh. Use sample details only.",
        )}{" "}
        <a href="/register">{ui("Create your workspace ↗")}</a>
      </p>
      <Owner a={a} U={U} />
    </main>
  );
}
function previewShop() {
  const q = new URLSearchParams(location.hash.slice(1)),
    theme = q.get("palette");
  return {
    ...win.shop,
    name: q.get("brand")?.slice(0, 60) || win.shop.name,
    theme: ["Rose", "Pistachio", "Cocoa"].includes(theme || "")
      ? theme
      : win.shop.theme,
  };
}
async function app() {
  if (cloud && path === "/owner" && location.hash.startsWith("#track="))
    return <Tracking api={api} />;
  if (cloud && path === "/demo" && location.hash === "#practice")
    return <Practice />;
  if (win.bakeFlowDemo)
    return path === "/demo" ? (
      <Shop b={previewShop()} publicDemo />
    ) : (
      <Business sample={win.shop} api={api} publicDemo />
    );
  if (cloud && ["/register", "/recover"].includes(path))
    return <Onboarding api={api} recover={path === "/recover"} />;
  if (!standalone && ["/owner", "/admin"].includes(path)) {
    document.title =
      path === "/admin" ? "IcingDesk · Platform" : "IcingDesk · Owner";
    return <Account />;
  }
  if (!standalone && path.startsWith("/s/")) {
    const r = await fetch(
      cloud ? endpoint("shop", path.slice(3)) : "/shop/" + path.slice(3),
      { signal: AbortSignal.timeout(12000) },
    ).catch(() => null);
    if (
      !r ||
      r.status >= 500 ||
      (cloud &&
        r.ok &&
        !r.headers.get("content-type")?.includes("application/json"))
    ) {
      // Public reads only. Do not transfer query strings, cookies or a customer's draft.
      if (
        cloud &&
        /^\/s\/[a-z][a-z0-9-]{2,39}$/.test(path) &&
        !new URLSearchParams(location.search).has("fallback")
      ) {
        location.replace(alternate + path + "?fallback=1");
        return <main className="desk">{ui("Trying the backup menu…")}</main>;
      }
      return (
        <main className="desk">
          <ThemeButton compact />
          <h2>{ui("Menu temporarily unavailable")}</h2>
          <p>{ui("Please try again in a few minutes.")}</p>
          <button onClick={() => location.reload()}>{ui("Retry")}</button>
        </main>
      );
    }
    if (!r.ok)
      return (
        <main className="desk">
          <ThemeButton compact />
          <h2>{ui("Store unavailable")}</h2>
          <p>{ui("This menu is private or temporarily closed.")}</p>
          <a href="/">{ui("Visit IcingDesk")}</a>
        </main>
      );
    let b = await r.json();
    if (cloud) b.link = publicSite + path;
    document.title = b.name;
    return <Shop b={b} />;
  }
  let sample = standalone
    ? win.shop
    : await fetch(path === "/edit" ? "/sample.json" : "/demo.json").then((r) =>
        r.json(),
      );
  document.title = sample.name + " | " + sample.city;
  if (!standalone && path === "/business")
    document.title = "IcingDesk | Simple cake enquiries for independent bakers";
  if (standalone || path === "/") return <Shop b={sample} />;
  if (path === "/business") return <Business sample={sample} send={api} />;
  if (path === "/edit")
    return (
      <main className="desk">
        <div className="row">
          <a href="/">{ui("← Storefront")}</a>
          <ThemeButton compact />
        </div>
        <Editor
          initial={
            (await draft().catch(() => null)) ||
            JSON.parse(localStorage.draft || "null") ||
            sample
          }
          onSave={Object.assign((b: any) => draft(b), { local: true })}
        />
      </main>
    );
  return <Shop b={sample} />;
}
app()
  .then((x) => {
    const root = createRoot($("#root")!);
    function paint() {
      root.render(React.cloneElement(x));
    }
    window.addEventListener("icing-language", paint);
    paint();
  })
  .catch(() => ($("#root")!.textContent = "Unable to open. Please reload."));

class WorkspaceUnavailable extends Error {}
async function api(path: string, x: any = {}) {
  const unavailable = () => {
    throw new WorkspaceUnavailable(
      path === "session" || path === "login" || path === "me"
        ? "Could not reach the workspace. Refresh or try the other site."
        : "Connection interrupted. Check the saved result before trying again.",
    );
  };
  let r = await fetch(cloud ? endpoint(path) : "/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(x),
    signal:
      cloud && path === "session" ? AbortSignal.timeout(14000) : undefined,
  }).catch(unavailable);
  if (r.status >= 500) return unavailable();
  const data = await r.json().catch(unavailable);
  if (!r.ok) throw Error(ui(data.error));
  return data;
}
function csv(name: string, data: any[]) {
  const columns = [...new Set(data.flatMap((x) => Object.keys(x)))];
  const labels: Record<string, string> = {
    period: "Report month",
    deliveredSales: "Delivered sales",
    expenses: "Expenses",
    balanceDue: "Balance due",
    estimatedProfit: "Profit estimate",
    name: "Name",
    date: "Date",
    time: "Time (IST)",
    amount: "Amount",
    paid: "· Paid",
    phone: "Phone",
    detail: "Details",
    product: "Product",
    status: "Status",
    unit: "Unit",
    source: "Order enquiry",
    ref: "Order",
  };
  let rows = [
    columns.map((k) => (locale === "en" ? k : ui(labels[k] || k))),
    ...data.map((row) =>
      columns.map((k) => (k === "status" ? ui(row[k] ?? "") : (row[k] ?? ""))),
    ),
  ];
  save(
    name + ".csv",
    "\ufeff" +
      rows
        .map((row) =>
          row
            .map(
              (v) =>
                '"' +
                String(v)
                  .replace(/^([\s]*[=+@-])/, "'$1")
                  .replaceAll('"', '""') +
                '"',
            )
            .join(","),
        )
        .join("\r\n"),
  );
}
function Password({ done, close }: any) {
  let [err, E] = state("");
  return (
    <Modal title={ui("Change password")} close={close}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api(
              "password",
              Object.fromEntries(new FormData(e.currentTarget)),
            );
            done();
          } catch (e) {
            E(String(e));
          }
        }}
      >
        <label>
          {ui("Current password")}
          <input
            type="password"
            name="current"
            autoComplete="current-password"
            required
          />
        </label>
        <label>
          {ui("New password")}
          <input
            type="password"
            name="next"
            minLength={12}
            maxLength={128}
            autoComplete="new-password"
            required
          />
        </label>
        <p>
          {ui(
            "Use at least 12 characters. Saving signs you out on all devices.",
          )}
        </p>
        <p role="alert">{ui(err)}</p>
        <button className="primary">{ui("Change and sign out")}</button>
      </form>
    </Modal>
  );
}
function Account() {
  let [password, show] = state(false);
  const [offline, setOffline] = state(false);
  const [busy, setBusy] = state(false);
  let [a, U] = state<any>(),
    [err, E] = state("");
  useEffect(() => {
    api("session")
      .then(U)
      .catch((e) => {
        if (cloud) {
          setOffline(e instanceof WorkspaceUnavailable);
          E(
            "Could not reach the workspace. Refresh the page before signing in.",
          );
        }
        U(null);
      });
  }, []);
  const workspaceClass = "desk office";
  if (a === undefined)
    return <main className={workspaceClass}>{ui("Opening workspace…")}</main>;
  return (
    <main className={workspaceClass}>
      <div className="row">
        <a href={cloud ? "/" : "/business"}>
          <img alt="IcingDesk" width="165" src="/logo.svg" />
        </a>
        {(!a || path === "/admin") && <Languages />}
        <ThemeButton />
        {a && <button onClick={() => show(true)}>{ui("Password")}</button>}
        {password && (
          <Password
            close={() => show(false)}
            done={() => {
              U(null);
              show(false);
            }}
          />
        )}
        {a && (
          <button
            onClick={async () => {
              try {
                await api("logout");
                E("");
                U(null);
              } catch {
                E(
                  "Sign-out could not be confirmed. Please try again before leaving this device.",
                );
              }
            }}
          >
            {ui("Sign out")}
          </button>
        )}
      </div>
      {a && err && <p role="alert">{ui(err)}</p>}
      {cloud && a?.initialPassword && (
        <section className="panel" role="status">
          <h3>{ui("Secure your platform account")}</h3>
          <p>
            {ui(
              "You’re using the initial admin password. Choose a private password before accepting payments or onboarding bakeries.",
            )}
          </p>
          <button onClick={() => show(true)}>
            {ui("Change initial password")}
          </button>
        </section>
      )}
      {!a ? (
        <form
          className="panel login"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            setBusy(true);
            setOffline(false);
            try {
              await api(
                "login",
                Object.fromEntries(new FormData(e.currentTarget)),
              );
              U(await api("me"));
              E("");
            } catch (e) {
              setOffline(e instanceof WorkspaceUnavailable);
              E(String(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          <h2>
            {path === "/admin" ? ui("Platform") : ui("Bakery")} {ui("sign in")}
          </h2>
          <label>
            {ui("Account ID")}
            <input
              name="slug"
              autoComplete="username"
              autoCapitalize="none"
              required
            />
          </label>
          <label>
            {ui("Password")}
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
            />
          </label>
          <p role="alert">{ui(err)}</p>
          <button className="primary" disabled={busy}>
            {busy ? ui("Signing in…") : ui("Sign in")}
          </button>
          {cloud && offline && (
            <p>
              <a href={alternate + path} rel="noreferrer">
                {ui("Open the")} {win.bakeWorker ? "Netlify" : "Cloudflare"}{" "}
                {ui("workspace ↗")}
              </a>
            </p>
          )}
          {cloud && path !== "/admin" && (
            <div className="authLinks">
              <a href="/register">{ui("Create a bakery")}</a>
              <a href="/recover">{ui("Recover access")}</a>
            </div>
          )}
        </form>
      ) : a.slug === "admin" ? (
        <Admin collection={a.collection} />
      ) : (
        <Owner a={a} U={U} />
      )}
    </main>
  );
}
function Owner({ a, U }: any) {
  const chatDraft = React.useRef<any>(null);
  const lang = locale;
  const tr = (k: string) => barLabel(lang, k);
  const [period, setPeriod] = state("");
  const shopLink = (cloud ? publicSite : "") + "/s/" + a.slug;
  const [shareMenu, setSharing] = state(false),
    [pay, setPay] = state<any>();
  const [pasting, paste] = state(false),
    [stage, stageSet] = state("All");
  function openQueue(filter: string) {
    T("Orders");
    Q("");
    Y("");
    stageSet(filter === "Paste" ? "All" : filter);
    selectCustomer("");
    if (filter === "Paste") paste(true);
  }
  let { b, l } = a,
    [tab, T] = state("Overview"),
    [draft, J] = state<any>(),
    [filter, Q] = state(""),
    [day, Y] = state(""),
    [print, Z] = state<any>(),
    [quote, showQuote] = state<any>(),
    [customer, selectCustomer] = state("");
  async function write(b: any, l: any) {
    if (a.sandbox) {
      U({ ...a, b, l });
      return;
    }
    let result = await api(
      "save",
      cloud ? { slug: a.slug, revision: a.revision, b, l } : { ...a, b, l },
    );
    U({ ...a, b, l, ...result });
  }
  let key =
      tab === "Expenses"
        ? "expenses"
        : tab === "Ingredients"
          ? "stock"
          : "orders",
    orders = key === "orders",
    stock = key === "stock",
    rows: any[] = l[key],
    sum = (arr: any[], k = "amount") => arr.reduce((s, x) => s + x[k], 0),
    inPeriod = (x: any) => !period || x.date.startsWith(period),
    live = l.orders.filter((x: any) => x.status !== "Cancelled" && inPeriod(x)),
    revenue = sum(live.filter((x: any) => x.status === "Delivered")),
    expenses = sum(l.expenses.filter(inPeriod)),
    due = sum(
      live
        .filter((x: any) => !statuses.slice(0, 2).includes(x.status))
        .map((x: any) => ({ amount: Math.max(0, x.amount - x.paid) })),
    ),
    low = l.stock.filter((x: any) => x.amount <= x.paid);
  function edit(k: string, label: string, props: any = {}) {
    return (
      <Field
        label={label}
        required
        v={draft[k] ?? ""}
        set={(v: string) =>
          J({
            ...draft,
            ...(orders && ["phone", "name", "date", "status"].includes(k)
              ? { followUp: undefined }
              : {}),
            [k]: props.type === "number" ? Number(v) : v,
          })
        }
        {...props}
      />
    );
  }
  async function commit(next: any[], fromChat = false) {
    try {
      await write(b, { ...l, [key]: next });
      if (fromChat) chatDraft.current = null;
      J(null);
    } catch (e) {
      alert(String(e));
    }
  }
  const identity = (x: any) => x.phone || x.name.trim().toLowerCase();
  let view = rows
    .map((x, i) => ({ ...x, i }))
    .filter(
      (x) =>
        (stage === "All" ||
          (stage === "Upcoming"
            ? booked(x) && x.status !== "Delivered"
            : stage === "Awaiting reply"
              ? statuses.slice(0, 2).includes(x.status)
              : stage === "Balance due"
                ? booked(x) && x.amount > x.paid
                : x.status === stage)) &&
        (!filter ||
          (x.name + " " + (x.phone || "") + " " + (x.ref || ""))
            .toLowerCase()
            .includes(filter.toLowerCase())) &&
        (!customer || identity(x) === customer) &&
        (!day || x.date === day),
    )
    .sort((x, y) =>
      (x.date + (x.time || "")).localeCompare(y.date + (y.time || "")),
    );
  const customers = [...new Set(view.map(identity))];
  const [page, setPage] = state(0);
  useEffect(() => setPage(0), [tab, day, filter, stage, customer]);
  const count =
    tab === "Customers" && !customer ? customers.length : view.length;
  const size = 20,
    pages = Math.ceil(count / size),
    current = Math.max(0, Math.min(page, pages - 1)),
    start = current * size;
  const pager = pages > 1 && (
    <nav className="resultPages" aria-label={ui("Record pages")}>
      <button disabled={!current} onClick={() => setPage(current - 1)}>
        {ui("Previous")}
      </button>
      <span aria-live="polite">
        {start + 1}–{Math.min(start + size, count)} {ui("of")} {count}
      </span>
      <button
        disabled={current >= pages - 1}
        onClick={() => setPage(current + 1)}
      >
        {ui("Next")}
      </button>
    </nav>
  );
  const products = Array.from(
    new Set<string>([
      ...b.products.map((x: any) => x.name),
      ...(draft?.product ? [draft.product] : []),
    ]),
  );
  const accessPanel = cloud && !a.sandbox && (
    <AccessPanel
      tr={tr}
      a={a}
      api={api}
      update={U}
      edit={() => T("Store")}
      share={() => setSharing(true)}
    />
  );
  return (
    <>
      <div className="row">
        <h2>{b.name}</h2>
        <Languages dashboard demo={a.sandbox} />
        {(!cloud || a.live) && <a href={shopLink}>{tr("Visit store")} ↗</a>}
      </div>
      <div
        className="tabs workspaceTabs"
        role="group"
        aria-label={ui("Workspace sections")}
      >
        {[
          "Overview",
          "Studio",
          "Orders",
          "Calendar",
          "Customers",
          "Expenses",
          ...(b.allowStock === false ? [] : ["Ingredients"]),
          "Store",
          ...(cloud && !a.sandbox ? ["Plan"] : []),
        ].map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => {
              T(t);
              stageSet("All");
              selectCustomer("");
              Q("");
              Y("");
            }}
          >
            {tr(t)}
          </button>
        ))}
      </div>
      {tab === "Studio" ? (
        <Studio
          a={a}
          link={shopLink}
          save={(ledger: any) => write(b, ledger)}
          edit={(x: any) => {
            openQueue("All");
            J(x);
          }}
          create={(choice: any, extra: number) => {
            openQueue("All");
            J({
              i: -1,
              name: "",
              detail: choice.name,
              product: choice.name,
              date: india().slice(0, 10),
              phone: "",
              time: "",
              amount: choice.price,
              paid: 0,
              status: "Enquiry",
              job: jobFor(
                l.recipes.find((r: any) => r.name === choice.name),
                extra,
              ),
            });
          }}
        />
      ) : tab === "Plan" ? (
        <>
          <Plan a={a} api={api} update={U} />
          <section className="panel launch">
            <h3>{ui("Private workspace backup")}</h3>
            <p>
              {ui(
                "Includes your menu, customer records, recipes, expenses and stock. Keep this file on an encrypted device. It contains no passwords or payment credentials. Restoring a backup revokes tracking links and removes associated feedback.",
              )}
            </p>
            <div className="tabs">
              <button
                onClick={() =>
                  save(
                    a.slug + "-" + india().slice(0, 10) + ".json",
                    JSON.stringify({
                      format: "bakeflow-workspace-1",
                      slug: a.slug,
                      b,
                      l: {
                        ...l,
                        orders: l.orders.map(({ ticket, ...row }: any) => row),
                      },
                    }),
                  )
                }
              >
                {ui("Download backup")}
              </button>
              <label>
                {ui("Restore backup")}
                <input
                  type="file"
                  accept=".json"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    try {
                      if (file.size > 3850000)
                        throw Error(ui("File too large."));
                      const d = JSON.parse(await file.text());
                      if (
                        d.slug !== a.slug ||
                        d.format !== "bakeflow-workspace-1" ||
                        !check(d.b) ||
                        !d.l
                      )
                        throw Error(ui("Choose a backup for this bakery."));
                      if (
                        confirm(
                          ui(
                            "Replace this bakery’s menu and records with the backup? Download the current backup first. Live menu changes take effect immediately.",
                          ),
                        )
                      ) {
                        await write(d.b, {
                          ...d.l,
                          orders: d.l.orders.map(
                            ({ ticket, ...order }: any) => order,
                          ),
                        });
                        location.reload();
                      }
                    } catch (e) {
                      alert(String(e));
                    }
                  }}
                />
              </label>
            </div>
          </section>
        </>
      ) : tab === "Store" ? (
        <Editor initial={b} onSave={(b: any) => write(b, l)} />
      ) : tab === "Overview" ? (
        <>
          {cloud && !a.sandbox && !a.b.products.length && !a.live && (
            <FirstMenu a={a} Photo={Photo} write={write} lang={lang} />
          )}
          {!a.live && accessPanel}
          {cloud && (a.b.products.length > 0 || l.orders.length > 0) && (
            <DayPlan
              orders={l.orders}
              open={(day: string) => {
                openQueue(day ? "Upcoming" : "Balance due");
                Y(day);
              }}
            />
          )}
          <WorkQueue tr={tr} lang={lang} orders={l.orders} open={openQueue} />
          {cloud && (l.orders.length > 0 || l.expenses.length > 0) && (
            <>
              <Week l={l} />
              <FollowUps a={a} write={write} site={publicSite} />
            </>
          )}
          {a.live && accessPanel}
          {shareMenu && (
            <Modal title={ui("Share menu")} close={() => setSharing(false)}>
              <Share b={{ link: shopLink, name: b.name }} />
            </Modal>
          )}
          <button className="studioEntry" onClick={() => T("Studio")}>
            <span>
              <b>{tr("Open Studio")}</b>
              <br />
              {tr("Budget quotes · Kitchen plan · Repeat sales")}
            </span>
            <span>→</span>
          </button>
          {cloud && (
            <Workshop
              cache={chatDraft}
              Photo={Photo}
              lang={lang}
              a={a}
              api={api}
              update={U}
              site={publicSite}
              write={write}
              create={(x: any) => {
                openQueue("All");
                J({ ...x, i: -1, fromChat: true });
              }}
            />
          )}

          <div className="reportFilter">
            <label>
              {tr("Results by fulfilment month")}
              <input
                type="month"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
              />
            </label>
            {period && (
              <button onClick={() => setPeriod("")}>{ui("All dates")}</button>
            )}
            <button
              onClick={() =>
                csv("results-" + (period || "all"), [
                  {
                    period: period || "all",
                    deliveredSales: revenue,
                    expenses,
                    balanceDue: due,
                    estimatedProfit: revenue - expenses,
                  },
                ])
              }
            >
              {tr("Download summary")}
            </button>
          </div>
          <div className="stats">
            {Object.entries({
              "Delivered sales": revenue,
              "Balance due": due,
              Expenses: expenses,
              "Profit estimate": revenue - expenses,
            }).map(([k, v], i) => (
              <section className="panel" key={k}>
                <span className="flex">
                  {React.createElement(metrics[i], { size: 17 })}
                  {tr(k)}
                </span>
                <h2>{money(v)}</h2>
              </section>
            ))}
          </div>
          <p>
            {period || ui("All dates")}{" "}
            {ui(
              "· Profit subtracts recorded expenses. Balances exclude enquiries, pending and cancelled orders.",
            )}
          </p>
          <Trends orders={l.orders} />
          {b.allowStock !== false && (
            <>
              <h3>{tr("Stock reminders")}</h3>
              <p>
                {low.map((x: any) => x.name).join(", ") ||
                  ui("No recorded items below threshold.")}
              </p>
            </>
          )}
          <Costing
            recipes={l.recipes || []}
            saveBook={(recipes: any) => write(b, { ...l, recipes })}
          />
        </>
      ) : (
        <>
          <div className="tabs">
            <button
              className="primary"
              onClick={() =>
                J({
                  i: -1,
                  name: "",
                  detail: "",
                  date: day || india().slice(0, 10),
                  ...(orders ? { phone: "", time: "", product: "" } : {}),
                  amount: 0,
                  paid: 0,
                  status: "Enquiry",
                })
              }
            >
              +{" "}
              {tr(
                orders ? "Add order" : stock ? "Add ingredient" : "Add expense",
              )}
            </button>
            {tab === "Orders" && (
              <button onClick={() => paste(true)}>{tr("Paste enquiry")}</button>
            )}
            {!!view.length && (
              <button
                onClick={() =>
                  csv(
                    tab,
                    view.map(({ i, ...x }) =>
                      orders
                        ? {
                            ...x,
                            ticket: undefined,
                            job: x.job?.recipe || "",
                            occasion: x.occasion?.kind || "",
                            quote: x.quote?.code || "",
                            cost: orderCost(x) ?? "",
                            profit:
                              x.job &&
                              (x.job.recipe || x.job.extra) &&
                              x.status !== "Cancelled"
                                ? Number((x.amount - orderCost(x)!).toFixed(2))
                                : "",
                          }
                        : stock
                          ? {
                              ingredient: x.name,
                              unit: x.detail,
                              quantity: x.amount,
                              minimum: x.paid,
                              date: x.date,
                            }
                          : {
                              expense: x.name,
                              cost: x.amount,
                              date: x.date,
                              detail: x.detail,
                            },
                    ),
                  )
                }
              >
                {tr("Export CSV")}
              </button>
            )}
          </div>
          <div className="two">
            <Field
              label={tr(orders ? "Search by name or phone" : "Search by name")}
              v={filter}
              set={Q}
            />
            <Field type="date" label={tr("Filter date")} v={day} set={Y} />
          </div>
          {tab === "Orders" && (
            <Field
              label={tr("Filter orders")}
              v={stage}
              set={stageSet}
              translate={tr}
              options={[
                "All",
                "Upcoming",
                "Awaiting reply",
                "Balance due",
                ...statuses,
              ]}
            />
          )}
          {pasting && (
            <Modal
              title={ui("Import from WhatsApp")}
              close={() => paste(false)}
            >
              <PasteEnquiry
                chat={chatFields}
                orders={l.orders}
                products={b.products}
                open={(x: any) => {
                  paste(false);
                  J({ ...x, i: -1 });
                }}
              />
            </Modal>
          )}
          {tab === "Calendar" && (
            <Month orders={l.orders} value={day} onDay={Y} />
          )}
          {pager}
          {tab === "Customers" && (
            <>
              <p>
                {ui(
                  "Group by phone, or by name when no number is recorded. Check for shared names before erasing records.",
                )}
              </p>
              {customer && (
                <button onClick={() => selectCustomer("")}>
                  {ui("← All customers")}
                </button>
              )}
              {customers
                .slice(customer ? 0 : start, customer ? 1 : start + size)
                .map((id) => {
                  const history = rows.filter((x) => identity(x) === id);
                  const person = history[history.length - 1];
                  return (
                    <section className="panel" key={id}>
                      <div className="row">
                        <b>
                          {person.name} · {person.phone || ui("No phone")}
                        </b>
                        <span>
                          {history.length} {ui("orders ·")}{" "}
                          {money(
                            sum(
                              history.filter((x) => x.status === "Delivered"),
                            ),
                          )}{" "}
                          {ui("delivered")}
                        </span>
                      </div>
                      {person.phone && (
                        <Loyalty
                          rows={history}
                          step={l.loyalty || 5}
                          redeem={(target: any) =>
                            write(b, {
                              ...l,
                              orders: rows.map((r) =>
                                r === target ? { ...r, reward: true } : r,
                              ),
                            })
                          }
                        />
                      )}
                      <div className="tabs">
                        {!customer ? (
                          <button
                            onClick={() => {
                              Q("");
                              Y("");
                              selectCustomer(id);
                            }}
                          >
                            {ui("Order history")}
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              if (
                                confirm(
                                  ui("Erase all ") +
                                    history.length +
                                    ui(" orders for ") +
                                    person.name +
                                    ui("? Revenue totals will change."),
                                )
                              ) {
                                commit(rows.filter((x) => identity(x) !== id));
                                selectCustomer("");
                              }
                            }}
                          >
                            {ui("Erase customer and orders")}
                          </button>
                        )}
                      </div>
                    </section>
                  );
                })}
            </>
          )}
          {!view.length && (
            <p>
              {ui("No matching records. Add one above or clear your filters.")}
            </p>
          )}
          {(tab !== "Customers" || customer) &&
            view.slice(start, start + size).map((x, j) => (
              <React.Fragment key={x.i}>
                {tab === "Calendar" &&
                  (!j || x.date !== view[start + j - 1]?.date) && (
                    <h3>{x.date}</h3>
                  )}
                <section className="panel">
                  <div className="row">
                    <b>
                      {x.name} {x.phone}
                    </b>
                    {x.date} {x.time}
                  </div>
                  {orders && (
                    <div className="row metaRow">
                      <span className="statusTag">{tr(x.status)}</span>
                      <span>
                        {x.source === "WhatsApp"
                          ? ui("WhatsApp · ") + x.ref
                          : ui("Manual entry")}
                      </span>
                    </div>
                  )}
                  <p>
                    {x.product && <b>{x.product} · </b>}
                    {x.detail}
                  </p>
                  {stock
                    ? x.amount + ui(" left · minimum ") + x.paid
                    : money(x.amount)}{" "}
                  {orders &&
                    ui(" · Paid ") +
                      money(x.paid) +
                      (x.status !== "Cancelled"
                        ? ui(" · Due ") + money(x.amount - x.paid)
                        : "")}
                  {orders && x.privateNote && (
                    <details>
                      <summary>
                        {ui(
                          "Private delivery instructions (excluded from quote)",
                        )}
                      </summary>
                      <p>{x.privateNote}</p>
                    </details>
                  )}
                  {orders && <Margin order={x} recipes={l.recipes} />}
                  {orders &&
                    ["Enquiry", "Pending confirmation"].includes(x.status) && (
                      <Approval
                        key={x.i + "-" + (x.quote?.code || "new")}
                        o={x}
                        b={b}
                        save={(quote: any) =>
                          write(b, {
                            ...l,
                            orders: rows.map((r, n) =>
                              n === x.i ? { ...r, quote } : r,
                            ),
                          })
                        }
                      />
                    )}
                  {orders && cloud && a.live && (
                    <PassTools
                      key={x.i}
                      a={a}
                      o={x}
                      api={api}
                      update={U}
                      site={publicSite}
                      save={(ticket: any) =>
                        write(b, {
                          ...l,
                          orders: rows.map((o, j) =>
                            x.i === j ? { ...o, ticket } : o,
                          ),
                        })
                      }
                    />
                  )}
                  <div className="tabs">
                    <button onClick={() => J(x)}>{tr("Edit")}</button>
                    {orders &&
                      cloud &&
                      a.live &&
                      b.products.some(
                        (p: any) => p.name === x.product && p.available,
                      ) && (
                        <button
                          onClick={async () => {
                            const link =
                              shopLink +
                              "#reorder=" +
                              encodeURIComponent(x.product);
                            try {
                              await navigator.clipboard.writeText(link);
                              alert(
                                ui(
                                  "Reorder link copied. The customer selects options at current prices.",
                                ),
                              );
                            } catch {
                              prompt(ui("Copy this reorder link"), link);
                            }
                          }}
                        >
                          {ui("Copy reorder link")}
                        </button>
                      )}
                    {orders && (
                      <>
                        <button
                          onClick={() =>
                            J({
                              ...x,
                              ticket: undefined,
                              privateNote: undefined,
                              followUp: undefined,
                              quote: undefined,
                              reward: undefined,
                              occasion: undefined,
                              job: x.job
                                ? {
                                    ...x.job,
                                    drawn: false,
                                    track: false,
                                    ...(l.recipes?.find(
                                      (r: any) => r.name === x.job.recipe,
                                    )
                                      ? snapshot(
                                          l.recipes.find(
                                            (r: any) => r.name === x.job.recipe,
                                          ),
                                          x.job.batches,
                                        )
                                      : {}),
                                  }
                                : undefined,
                              source: undefined,
                              ref: undefined,
                              i: -1,
                              date: india().slice(0, 10),
                              status: "Enquiry",
                              paid: 0,
                            })
                          }
                        >
                          {ui("Repeat")}
                        </button>
                        {x.status !== "Cancelled" && (
                          <button onClick={() => showQuote(x)}>
                            {ui("View quote")}
                          </button>
                        )}
                        <button onClick={() => Z(x)}>
                          {ui("Print / reply")}
                        </button>
                        {booked(x) && x.status !== "Delivered" && x.time && (
                          <button
                            onClick={() => {
                              const when = new Date(
                                x.date + "T" + x.time + ":00+05:30",
                              );
                              const stamp = (d: Date) =>
                                d
                                  .toISOString()
                                  .replace(/[-:]/g, "")
                                  .split(".")[0] + "Z";
                              const ref = x.ref || "Order " + (x.i + 1);
                              save(
                                "icingdesk-" + x.date + ".ics",
                                [
                                  "BEGIN:VCALENDAR",
                                  "VERSION:2.0",
                                  "PRODID:-//IcingDesk//Pickup calendar//EN",
                                  "BEGIN:VEVENT",
                                  "UID:" +
                                    stamp(when) +
                                    "-" +
                                    x.i +
                                    "-" +
                                    a.slug +
                                    "@bakeflow",
                                  "DTSTAMP:" + stamp(new Date()),
                                  "DTSTART:" + stamp(when),
                                  "DURATION:PT30M",
                                  "SUMMARY:IcingDesk handover - " + ref,
                                  "BEGIN:VALARM",
                                  "TRIGGER:-PT2H",
                                  "ACTION:DISPLAY",
                                  "DESCRIPTION:Check order and outstanding balance",
                                  "END:VALARM",
                                  "END:VEVENT",
                                  "END:VCALENDAR",
                                  "",
                                ].join("\r\n"),
                              );
                            }}
                          >
                            {ui("Calendar reminder")}
                          </button>
                        )}
                        {x.status !== "Cancelled" && x.amount > x.paid && (
                          <button onClick={() => setPay(x)}>
                            {ui("Request UPI payment")}
                          </button>
                        )}
                      </>
                    )}
                    <button
                      onClick={() => {
                        if (confirm(ui("Delete record?")))
                          commit(rows.filter((_, i) => i !== x.i));
                      }}
                    >
                      {ui("Delete")}
                    </button>
                  </div>
                </section>
              </React.Fragment>
            ))}
          {draft && (
            <Modal title={ui("Record details")} close={() => J(null)}>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  let { i, fromChat, ...x } = draft;
                  if (
                    orders &&
                    i >= 0 &&
                    [
                      "product",
                      "phone",
                      "amount",
                      "date",
                      "time",
                      "detail",
                      "name",
                    ].some((k) => x[k] !== rows[i][k])
                  )
                    delete x.quote;
                  if (orders) {
                    let err = conflict(
                      b,
                      [...rows.filter((_, j) => j !== i), x],
                      rows,
                    );
                    if (err) return alert(err);
                  }
                  if (orders && x.job?.track && !x.job.drawn) {
                    try {
                      const result = applyStock(l.stock, x);
                      if (result.order !== x) {
                        write(b, {
                          ...l,
                          stock: result.stock,
                          orders:
                            i < 0
                              ? [...rows, result.order]
                              : rows.map((y, k) =>
                                  k === i ? result.order : y,
                                ),
                        })
                          .then(() => J(null))
                          .catch((e) => alert(String(e)));
                        return;
                      }
                    } catch (e) {
                      return alert(String(e));
                    }
                  }
                  commit(
                    i < 0
                      ? [...rows, x]
                      : rows.map((y, j) => (i === j ? x : y)),
                    fromChat,
                  );
                }}
              >
                {draft.source === "WhatsApp" && (
                  <p className="hint">
                    {ui("Imported from WhatsApp ·")} {draft.ref}
                    <br />
                    {ui(
                      "The customer can edit this text. Verify availability, price and payment before confirming.",
                    )}
                  </p>
                )}
                {edit(
                  "name",
                  orders ? "Customer name" : stock ? "Ingredient" : "Expense",
                )}
                {orders && (
                  <>
                    {edit("phone", "WhatsApp phone (optional)", {
                      required: false,
                      pattern: "[6-9][0-9]{9}",
                      maxLength: 10,
                      inputMode: "numeric",
                    })}
                    {edit("product", "Main product", {
                      options: ["", ...products],
                      required: false,
                    })}
                    {edit("time", "Time (IST)", {
                      type: "time",
                      required: false,
                    })}
                  </>
                )}
                {orders ? (
                  <>
                    <label>
                      {ui("Details")}
                      <textarea
                        maxLength={1500}
                        rows={5}
                        value={draft.detail}
                        onChange={(e) =>
                          J({ ...draft, detail: e.target.value })
                        }
                      />
                    </label>
                    <small>
                      {ui(
                        "Details appear on customer quotes and replies. Move private text below.",
                      )}
                    </small>
                    <label>
                      {ui(
                        "Private delivery instructions (excluded from quote)",
                      )}
                      <textarea
                        rows={2}
                        maxLength={400}
                        value={draft.privateNote || ""}
                        onChange={(e) =>
                          J({
                            ...draft,
                            privateNote: e.target.value || undefined,
                          })
                        }
                      />
                    </label>
                  </>
                ) : (
                  edit("detail", stock ? "Unit" : "Details", {
                    maxLength: 1500,
                    required: false,
                  })
                )}
                {edit("date", "Date", { type: "date" })}
                {edit("amount", stock ? "Quantity" : "Amount", {
                  type: "number",
                  step: 0.01,
                  min: 0,
                })}
                {(stock || orders) &&
                  edit("paid", stock ? "Alert at" : "Advance / paid", {
                    type: "number",
                    step: 0.01,
                    min: 0,
                    ...(orders ? { max: draft.amount } : {}),
                  })}
                {orders &&
                  edit("status", tr("Status"), {
                    translate: tr,
                    options: statuses,
                  })}
                {orders && (
                  <>
                    <FollowUpField draft={draft} set={J} />
                    <JobFields
                      o={draft}
                      set={J}
                      l={l}
                      stock={b.allowStock !== false}
                    />
                  </>
                )}
                <p>
                  {ui(
                    "Use customer details only with permission. Avoid sensitive payment information.",
                  )}
                </p>
                <button className="primary">{ui("Save record")}</button>
              </form>
            </Modal>
          )}
          {quote && (
            <Modal title={ui("Customer copy")} close={() => showQuote(null)}>
              <Quote b={b} order={quote} close={() => showQuote(null)} />
            </Modal>
          )}
          {pay && (
            <Modal title={ui("Request UPI payment")} close={() => setPay(null)}>
              <PaymentRequest order={pay} bakery={b.name} />
            </Modal>
          )}
          {print && (
            <Modal title={b.name} close={() => Z(null)}>
              <Responses order={print} bakery={b.name} />
            </Modal>
          )}
        </>
      )}
    </>
  );
}

function Admin({ collection }: any) {
  let [requests, W] = state<any[]>([]);
  let [all, A] = state<any[]>([]),
    [c, C] = state<any>(),
    [amount, I] = state(""),
    [err, E] = state("");
  async function reload() {
    A(await api("clients"));
    if (!cloud) W(await api("requests"));
  }
  useEffect(() => {
    reload().catch((e) => E(String(e)));
  }, []);
  async function act(action: string, x: any) {
    try {
      await api(action, x);
      await reload();
      C(null);
      I("");
      E("");
    } catch (e) {
      E(String(e));
      alert(String(e));
    }
  }
  return (
    <>
      {requests.length > 0 && (
        <>
          <h2>{ui("Demo requests")}</h2>
          {requests.map((x) => (
            <div className="panel row" key={x.id}>
              {x.bakery} · {x.contact} · {x.plan}
              <button
                onClick={async () => W(await api("requests", { id: x.id }))}
              >
                {ui("Remove")}
              </button>
            </div>
          ))}
        </>
      )}
      <h2>{ui("Client accounts")}</h2>
      {cloud &&
        !c &&
        (collection ? (
          <MerchantSetup api={api} all={all} reload={reload} />
        ) : (
          <p className="reviewBox">
            {ui("Membership payments are disabled.")}{" "}
            {all.filter((x) => x.request).length}{" "}
            {ui("open requests · Review these first.")}
          </p>
        ))}
      <p>
        {all.length} {ui("stores ·")} {all.filter((x) => x.active).length}{" "}
        {ui("active ·")}
        {cloud
          ? all.filter((x) => !x.approved).length +
            ui(" awaiting approval · ") +
            all.filter((x) => x.live).length +
            ui(" published. Expiry pauses public access.")
          : ui("Expiry is a reminder. Suspend manually.")}
      </p>
      {!c ? (
        <>
          <form
            className="panel"
            onSubmit={(e) => {
              e.preventDefault();
              let form = e.currentTarget;
              act("create", Object.fromEntries(new FormData(form))).then(() =>
                form.reset(),
              );
            }}
          >
            <h3>{ui("New bakery")}</h3>
            <div className="two">
              <label>
                {ui("Business name")}
                <input name="name" required />
              </label>
              <label>
                {ui("Store ID")}
                <input name="slug" required />
              </label>
              <label>
                {ui("Owner password")}
                <input
                  name="password"
                  type="password"
                  minLength={12}
                  required
                  autoComplete="new-password"
                />
              </label>
              <label>
                {ui("Theme")}
                <select name="theme">
                  <option value="Rose">{ui("Rose")}</option>
                  <option value="Pistachio">{ui("Pistachio")}</option>
                  <option value="Cocoa">{ui("Cocoa")}</option>
                </select>
              </label>
            </div>
            <button className="primary">{ui("Create account")}</button>
          </form>
          <p role="alert">{ui(err)}</p>
          {[...all]
            .sort((x, y) =>
              (x.request?.at || "9999").localeCompare(y.request?.at || "9999"),
            )
            .map((x) => (
              <section className="panel" key={x.slug}>
                <div className="row">
                  <h3>{x.b.name}</h3>
                  {x.request && (
                    <b>
                      {requestLabel(x.request)} {ui("requested ·")}{" "}
                      {x.request.at}{" "}
                      {x.request.kind === "publish" && (
                        <span>
                          {" "}
                          ·{" "}
                          {Math.max(
                            0,
                            (Date.parse(india().slice(0, 10)) -
                              Date.parse(x.request.at)) /
                              86400000,
                          )}{" "}
                          {ui("days")}
                        </span>
                      )}
                    </b>
                  )}
                  <button
                    onClick={async () => {
                      try {
                        C(cloud ? await api("client", { slug: x.slug }) : x);
                      } catch (e) {
                        E(String(e));
                      }
                    }}
                  >
                    {ui("Manage")} {x.slug}
                  </button>
                </div>
                {cloud && x.via && <p>Invited by @{x.via}</p>}
                {cloud && (x.story || x.featured) && (
                  <section className="workPanel">
                    <p>{x.story || ui("Story withdrawn")}</p>
                    <button
                      onClick={() =>
                        act("feature", {
                          slug: x.slug,
                          text: x.story,
                          show: !x.featured,
                        })
                      }
                    >
                      {x.featured
                        ? ui("Remove from homepage")
                        : ui("Approve homepage story")}
                    </button>
                  </section>
                )}
                {cloud && (
                  <small>
                    {!x.approved
                      ? ui("Review required")
                      : x.live
                        ? ui("Published")
                        : ui("Private")}
                  </small>
                )}
                {!!x.active && (!cloud || x.live) && (
                  <a href={(cloud ? publicSite : "") + "/s/" + x.slug}>
                    {publicSite}/s/{x.slug}
                  </a>
                )}
                <p>
                  {x.active ? ui("Active") : ui("Suspended")} · {x.plan} ·{" "}
                  {x.expiry
                    ? (x.expiry < india().slice(0, 10)
                        ? ui("Expired ")
                        : ui("Expires ")) + x.expiry
                    : ui("No expiry")}{" "}
                  · {x.orders} {ui("records")}
                </p>
              </section>
            ))}
        </>
      ) : (
        <>
          <button
            onClick={() => {
              C(null);
              I("");
            }}
          >
            {ui("← Accounts")}
          </button>
          <h2>{c.slug}</h2>
          {c.request && (
            <p className="reviewBox">
              {requestLabel(c.request)} {ui("requested ·")} {c.request.at}.{" "}
              {c.request.kind === "delete"
                ? ui(
                    "Verify ownership privately before processing. Suspending access does not erase data.",
                  )
                : ui(
                    "Confirm the details with the bakery before saving changes.",
                  )}
            </p>
          )}
          <section className="panel">
            {cloud && <PaymentHistory receipts={c.receipts} />}
            <label>
              <input
                type="checkbox"
                checked={!!c.active}
                onChange={() => C({ ...c, active: !c.active })}
              />
              {ui("Active access")}
            </label>
            {cloud && (
              <>
                <label>
                  <input
                    type="checkbox"
                    checked={c.approved}
                    onChange={() => C({ ...c, approved: !c.approved })}
                  />
                  {ui("Approve publishing")}
                </label>
                <p>
                  {ui(
                    "Confirm the business and its WhatsApp number before approval. Only the owner can publish. Removing approval hides the menu.",
                  )}
                </p>
              </>
            )}
            <label>
              <input
                type="checkbox"
                checked={c.b.custom}
                onChange={() => C({ ...c, b: { ...c.b, custom: !c.b.custom } })}
              />
              {ui("Show custom cake shortcut")}
            </label>
            {["allowStock", "allowExport"].map((k) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={c.b[k] !== false}
                  onChange={() =>
                    C({ ...c, b: { ...c.b, [k]: c.b[k] === false } })
                  }
                />
                {k === "allowExport"
                  ? ui("Show owner export tools")
                  : ui("Enable ingredient tracking")}
              </label>
            ))}
            <Field
              label={ui("Plan")}
              v={c.plan}
              options={cloud ? ["Free", ...plans] : plans}
              set={(plan: string) => C({ ...c, plan })}
            />
            <Field
              label={ui("Expiry")}
              type="date"
              v={c.expiry}
              set={(expiry: string) => C({ ...c, expiry })}
            />
            {c.payments.map((x: any, i: number) => (
              <p key={i}>
                {x.date} · {money(x.amount)}
              </p>
            ))}
            {(!cloud || collection) && (
              <Field
                label={ui("New subscription payment (₹)")}
                type="number"
                min="1"
                v={amount}
                set={I}
              />
            )}
            <p>
              {ui(
                "Save account updates access and plan settings. To include menu edits, use Save at the end of the editor.",
              )}
            </p>
            <div className="tabs">
              <button
                className="primary"
                onClick={() =>
                  act("manage", {
                    ...c,
                    payments: amount
                      ? [
                          ...c.payments,
                          {
                            date: india().slice(0, 10),
                            amount: Number(amount),
                          },
                        ]
                      : c.payments,
                  })
                }
              >
                {ui("Save account")}
              </button>
              <button
                onClick={() => save(c.slug + ".json", JSON.stringify(c.b))}
              >
                {ui("Export configuration")}
              </button>
              <button
                onClick={() => {
                  let password = prompt(
                    ui("Temporary password (12+ characters)"),
                  );
                  if (password)
                    act("reset", {
                      slug: c.slug,
                      revision: c.revision,
                      password,
                    });
                }}
              >
                {ui("Reset access")}
              </button>
            </div>
          </section>
          <Editor
            key={c.slug}
            permissions={c.b}
            initial={c.b}
            onSave={async (b: any) => {
              await api("manage", {
                ...c,
                b,
                payments: amount
                  ? [
                      ...c.payments,
                      { amount: Number(amount), date: india().slice(0, 10) },
                    ]
                  : c.payments,
              });
              I("");
              await reload();
              C(null);
            }}
          />
        </>
      )}
    </>
  );
}
