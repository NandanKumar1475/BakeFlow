import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const axe = fs.readFileSync(
  createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
  "utf8",
);
export async function themes(page, name) {
  const size = page.viewportSize();
  const button = page.locator(".themeSwitch, .themeText").first();
  const modal = await page.locator("dialog[open]").count();
  const toggle = () =>
    modal
      ? page.evaluate(() => document.body.classList.toggle("night"))
      : button.click();
  if (!modal) await button.waitFor();
  const initial = await page.evaluate(() =>
    document.body.classList.contains("night"),
  );
  const full = process.env.UI_AUDIT === "1";
  for (const dark of [initial, !initial]) {
    if (dark !== initial) await toggle();
    const label = name + "-" + (dark ? "dark" : "light");
    assert.equal(
      await page.evaluate(() => document.body.classList.contains("night")),
      dark,
    );
    for (const width of full ? [320, 390, 480, 768, 1024, 1536] : [320, 1440]) {
      await page.setViewportSize({ width, height: 860 });
      const overflow = await page.evaluate(async () => {
        await document.fonts.ready;
        return Math.max(
          document.documentElement.scrollWidth - innerWidth,
          ...Array.from(
            document.querySelectorAll("dialog[open]"),
            (d) => d.scrollWidth - d.clientWidth,
          ),
        );
      });
      assert(
        overflow <= 1,
        label + " overflow at " + width + " by " + overflow,
      );
      if (full && [390, 1536].includes(width)) {
        await page.screenshot({
          path: "test-output/ui-" + label + "-" + width + ".png",
          fullPage: true,
          animations: "disabled",
        });
        if (!(await page.evaluate(() => !!window.axe)))
          await page.evaluate(axe);
        const issues = await page.evaluate(async () =>
          (
            await window.axe.run(document, {
              runOnly: [
                "color-contrast",
                "button-name",
                "label",
                "link-name",
                "image-alt",
                "select-name",
                "target-size",
              ],
            })
          ).violations.flatMap((v) =>
            v.nodes.map((n) => [
              v.id,
              n.target.join(" "),
              n.failureSummary.slice(0, 155),
            ]),
          ),
        );
        if (issues.length)
          fs.appendFileSync(
            "test-output/ui-issues.jsonl",
            JSON.stringify({ label, width, issues }) + "\n",
          );
      }
    }
  }
  await toggle();
  await page.setViewportSize(size);
}
