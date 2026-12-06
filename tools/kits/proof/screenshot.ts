/**
 * Screenshot every kit's demo page in light and dark from the proof app.
 *
 *   bun run proof/screenshot.ts <out-dir> [origin=http://localhost:3421]
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { loadKits } from "../src/manifest.ts";

const out = path.resolve(process.argv[2] ?? "proof-shots");
const origin = process.argv[3] ?? "http://localhost:3421";
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
try {
  for (const { manifest: m } of loadKits()) {
    for (const theme of ["light", "dark"] as const) {
      const page = await browser.newPage({
        viewport: { width: 1440, height: 900 },
        colorScheme: theme,
      });
      await page.goto(`${origin}/demo/?part=${m.site}/${m.part}&theme=${theme}`);
      await page.locator(`[data-kesai-part="${m.part}"]`).first().waitFor({ state: "visible" });
      await page.waitForTimeout(600); // let open animations finish
      const file = path.join(out, `${m.site}-${m.part}-${theme}.png`);
      await page.screenshot({ path: file });
      console.log(file);
      await page.close();
    }
  }
} finally {
  await browser.close();
}
