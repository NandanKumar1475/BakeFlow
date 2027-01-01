import fs from "node:fs";
import lighthouse from "lighthouse";
import { chromium } from "playwright";
const urls = {
  netlify: "https://bakeflowindia.netlify.app/",
  cloudflare: "https://icingdesk.bakeflowindia.workers.dev/",
};
fs.mkdirSync("test-output", { recursive: true });
const runs = [];
for (let i = 0; i < 3; i++) {
  const pairs = Object.entries(urls);
  for (const [name, url] of i === 1 ? pairs.reverse() : pairs) {
    const port = 9257;
    const b = await chromium.launch({
      channel: "msedge",
      args: ["--remote-debugging-port=" + port],
    });
    try {
      const { lhr: r } = await lighthouse(url, {
        port,
        onlyCategories: [
          "performance",
          "accessibility",
          "best-practices",
          "seo",
        ],
      });
      if (r.runtimeError || r.finalDisplayedUrl !== url)
        throw Error(r.runtimeError?.code || "Unexpected redirect");
      const audit = (id) => Math.round(r.audits[id].numericValue * 1000) / 1000;
      const result = {
        name,
        at: r.fetchTime,
        version: r.lighthouseVersion,
        browser: b.version(),
        formFactor: r.configSettings.formFactor,
        scores: Object.fromEntries(
          Object.entries(r.categories).map(([key, v]) => [
            key,
            Math.round(v.score * 100),
          ]),
        ),
        lcp: audit("largest-contentful-paint"),
        fcp: audit("first-contentful-paint"),
        cls: audit("cumulative-layout-shift"),
        tbt: audit("total-blocking-time"),
        speed: audit("speed-index"),
        bytes: audit("total-byte-weight"),
        ttfb: audit("server-response-time"),
        issues: Object.fromEntries(
          ["accessibility", "seo", "best-practices"].map((k) => [
            k,
            r.categories[k].auditRefs
              .filter((x) => x.weight && r.audits[x.id].score === 0)
              .map((x) => x.id),
          ]),
        ),
        warnings: r.runWarnings,
      };
      console.log(
        name,
        i + 1,
        result.scores,
        result.lcp,
        result.fcp,
        result.cls,
        result.bytes,
        result.issues,
      );
      runs.push(result);
      fs.writeFileSync(
        "test-output/hosting-performance.json",
        JSON.stringify(runs, null, 2),
      );
    } finally {
      await b.close();
    }
  }
}
