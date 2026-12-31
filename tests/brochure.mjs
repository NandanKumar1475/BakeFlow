import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage();
  await p.goto(pathToFileURL("docs/brochure.html").href);
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({
    format: "A4",
    printBackground: true,
    preferCSSPageSize: true,
    path: "docs/IcingDesk-brochure.pdf",
  });
} finally {
  await browser.close();
}
