import fs from "node:fs";
import { build } from "esbuild";
import sharp from "sharp";
fs.mkdirSync("dist", { recursive: true });
const photo = async (i) =>
  "data:image/webp;base64," +
  (
    await sharp("media/" + i + ".webp")
      .resize(i === 5 ? 880 : 540)
      .webp({ quality: 81 })
      .toBuffer()
  ).toString("base64");
const sample = {
  name: "Butter & Bloom",
  city: "Bengaluru",
  title: "A little joy in every slice.",
  description:
    "Handcrafted cakes and small-batch treats, baked to order in Bengaluru.",
  cover: await photo(5),
  logo: "",
  theme: "Rose",
  phone: "",
  link: "",
  heart: 100,
  eggFee: 0,
  recipe: "Both",
  fulfilment: "Both",
  pickup: "",
  allowExport: true,
  allowStock: true,
  design: 150,
  blocked: "",
  fee: 80,
  hours: 24,
  slots: "10:00,13:00,16:00,18:00",
  closed: "",
  flavours: "Original,Vanilla,Chocolate",
  weights: "0.5,1,1.5,2",
  offer: "",
  custom: true,
  products: await Promise.all(
    [
      "Belgian Chocolate",
      "Strawberry Dream",
      "Birthday Confetti",
      "Red Velvet",
      "Cocoa Fudge",
      "Vanilla Clouds",
      "Berry Cream",
      "Lemon Sunshine",
    ].map(async (name, i) => ({
      name,
      price: [650, 750, 800, 690, 350, 480, 280, 390][i],
      category: [
        "Chocolate",
        "Fruit",
        "Celebration",
        "Celebration",
        "Brownies",
        "Cupcakes",
        "Desserts",
        "Cupcakes",
      ][i],
      unit: i < 4 ? "500 g" : i === 6 ? "pair" : "box of 4",
      available: true,
      pic: await photo([0, 2, 3, 6, 9, 12, 7, 8][i]),
      extra: "",
      cake: i < 4,
    })),
  ),
};
fs.writeFileSync("dist/sample.json", JSON.stringify(sample));
await build({
  entryPoints: ["src/app.tsx"],
  bundle: true,
  minify: true,
  outfile: "dist/app.js",
  loader: { ".woff2": "dataurl" },
  legalComments: "none",
});
let licenses = [
  "react",
  "react-dom",
  "scheduler",
  "lucide-react",
  "qrcode",
  "@fontsource/fraunces",
  "@fontsource/dm-sans",
  "dijkstrajs",
  "fflate",
]
  .map((n) => {
    const p = "node_modules/" + n + "/";
    return (
      n +
      "\n" +
      fs.readFileSync(
        p + fs.readdirSync(p).find((f) => /^license/i.test(f)),
        "utf8",
      )
    );
  })
  .join("\n");
fs.writeFileSync("docs/NOTICE.txt", licenses);
fs.writeFileSync(
  "dist/index.html",
  '<!doctype html><html lang="en"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><meta name="description" content="Explore handmade cakes, customise your order and review a WhatsApp enquiry."><title>IcingDesk</title><script type="text/plain" id="licenses">' +
    licenses.replaceAll("<", "&lt;") +
    '</script><style id="theme">' +
    fs.readFileSync("dist/app.css") +
    '</style><body><div id="root">Opening bakery…</div><script id="seed"></script><script id="bundle">' +
    fs
      .readFileSync("dist/app.js", "utf8")
      .replace(/<\/script/gi, "<\\/script") +
    "</script></body></html>",
);
