import lighthouse from "lighthouse";
import { chromium } from "playwright";
import fs from "node:fs";
import { spawn } from "node:child_process";
fs.mkdirSync("test-output", { recursive: true });
const server = spawn(process.execPath, ["server.mjs"], {
  env: {
    ...process.env,
    PORT: "4329",
    BAKE_DATA: fs.mkdtempSync("test-output/perf-"),
  },
});
await new Promise((r) => server.stdout.once("data", r));
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--remote-debugging-port=9235"],
});
try {
  const { lhr } = await lighthouse("http://127.0.0.1:4329/", {
    port: 9235,
    onlyCategories: ["performance", "accessibility", "seo", "best-practices"],
  });
  let data = {
    version: lhr.lighthouseVersion,
    mobile: lhr.configSettings.formFactor,
    scores: Object.fromEntries(
      Object.entries(lhr.categories).map(([k, v]) => [k, v.score * 100]),
    ),
    lcp: lhr.audits["largest-contentful-paint"].displayValue,
    cls: lhr.audits["cumulative-layout-shift"].displayValue,
  };
  fs.writeFileSync("docs/measured.json", JSON.stringify(data, null, 2));
  console.log(data);
} finally {
  await browser.close();
  server.kill();
}
