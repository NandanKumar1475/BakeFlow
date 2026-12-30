import { strToU8, zipSync } from "fflate";
async function raster(src: string, w: number, h: number, format: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const r = Math.max(w / img.width, h / img.height);
  ctx.fillStyle = "#fffcf8";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(
    img,
    (w - img.width * r) / 2,
    (h - img.height * r) / 2,
    img.width * r,
    img.height * r,
  );
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(Error("Image conversion failed"))),
      format,
      0.86,
    ),
  );
  return new Uint8Array(await blob.arrayBuffer());
}
export async function packageSite(b: any, doc: Document) {
  const colour = (
    { Rose: "#98324a", Pistachio: "#305d47", Cocoa: "#754327" } as Record<
      string,
      string
    >
  )[b.theme];
  const icons = [192, 512].map((size) => ({
    src: "icon-" + size + ".png",
    sizes: size + "x" + size,
    type: "image/png",
  }));
  const manifest = {
    name: b.name,
    short_name: b.name.slice(0, 20),
    description: b.description,
    start_url: "./",
    scope: "./",
    display: "standalone",
    theme_color: colour,
    background_color: "#fffcf8",
    icons,
  };
  const worker = `const cacheKey='menu-'+self.registration.scope+'-${Date.now()}'
 const home=self.registration.scope
 self.addEventListener('install',event=>event.waitUntil(caches.open(cacheKey).then(c=>c.addAll(['./','icon-192.png','icon-512.png','menu.webmanifest'])).then(()=>self.skipWaiting())))
 self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('menu-'+home+'-')&&k!==cacheKey).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
 self.addEventListener('fetch',event=>{
  const r=event.request
  if(r.method!=='GET'||!['','index.html','icon-192.png','icon-512.png','menu.webmanifest'].some(k=>r.url===home+k))return
  event.respondWith(fetch(r).catch(()=>caches.open(cacheKey).then(c=>c.match(r.url===home+'index.html'?home:r.url))))
 })`;
  const meta = doc.createElement("meta");
  meta.name = "theme-color";
  meta.content = colour;
  doc.head.append(meta);
  for (const [rel, href] of [
    ["manifest", "menu.webmanifest"],
    ["icon", "icon-192.png"],
    ["apple-touch-icon", "icon-192.png"],
  ]) {
    let link = doc.createElement("link");
    link.rel = rel;
    link.setAttribute("href", href);
    doc.head.append(link);
  }
  doc.querySelector("#seed")!.textContent +=
    ';if(location.protocol!=="file:"&&"serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});';
  const files: Record<string, Uint8Array> = {
    "menu.webmanifest": strToU8(JSON.stringify(manifest)),
    "sw.js": strToU8(worker),
    "share.jpg": await raster(b.cover, 1200, 630, "image/jpeg"),
    "icon-192.png": await raster(b.logo || b.cover, 192, 192, "image/png"),
    "icon-512.png": await raster(b.logo || b.cover, 512, 512, "image/png"),
    _headers: strToU8(
      "/*\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n/sw.js\n  Cache-Control: no-cache\n",
    ),
  };
  if (b.link) {
    const url = new URL(b.link);
    const card = doc.createElement("meta");
    card.setAttribute("property", "og:image");
    card.content = new URL("share.jpg", url).href;
    doc.head.append(card);
    files["sitemap.xml"] = strToU8(
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' +
        url.href.replaceAll("&", "&amp;") +
        "</loc></url></urlset>",
    );
  }
  files["index.html"] = strToU8(
    "<!doctype html>" + doc.documentElement.outerHTML,
  );
  return zipSync(files, { level: 5 });
}
