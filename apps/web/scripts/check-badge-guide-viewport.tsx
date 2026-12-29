import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { BadgeSelectionGuide } from "../src/components/BadgeSelectionGuide.tsx";

// Reuse the repository's existing browser dependency without changing the lockfile.
const verifyRequire = createRequire(new URL("../../../tools/verify/package.json", import.meta.url));
const { chromium } = verifyRequire("playwright");
const output = "artifacts/badge-guide";
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
const results = [];
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 1000 } });
    // Live previews and analytics may keep requests open after the page is ready.
    // Wait for the content and fonts we measure, not global network silence.
    const response = await page.goto("https://kesai.dev/components/badge", {
      waitUntil: "domcontentloaded",
      timeout: 60_000,
    });
    if (!response?.ok()) throw new Error(`Badge page returned HTTP ${response?.status()}`);
    // The live page has its own guide since December 2026. That one is hidden, so "before" is still
    // the page without a guide and "after" is the page with this branch's.
    await page.addStyleTag({
      content: `html { scroll-behavior: auto !important; }
        #badge-selection-guide:not([data-branch]) { display: none !important; }`,
    });
    // Production HTML plus the exact server-rendered guide. This is a content-injection
    // layout check, not a claim that a preview deployment or the full app was tested.
    const about = page.locator("section").filter({
      has: page.getByRole("heading", {
        name: "About badge components",
        exact: true,
      }),
    });
    await about.waitFor({ state: "visible" });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });
    });
    if ((await about.count()) !== 1) throw new Error("Expected one existing badge About section");
    const hero = page.getByRole("heading", { level: 1, name: "Badge", exact: true });
    const cta = page
      .locator('a[href="/compare/badge"]')
      .filter({ hasText: /^Compare/ })
      .first();
    await hero.waitFor({ state: "visible" });
    await cta.waitFor({ state: "visible" });
    const before = { hero: await hero.boundingBox(), cta: await cta.boundingBox() };
    await page.screenshot({ path: `${output}/${width}-before-top.png` });
    await about.screenshot({ path: `${output}/${width}-before-about.png` });
    await about.evaluate(
      (element: HTMLElement, html: string) => {
        element.insertAdjacentHTML("beforeend", html);
        element.lastElementChild?.setAttribute("data-branch", "");
      },
      renderToStaticMarkup(<BadgeSelectionGuide />),
    );
    await page.evaluate(() => window.scrollTo(0, 0));
    const after = { hero: await hero.boundingBox(), cta: await cta.boundingBox() };
    if (!before.hero || !before.cta || JSON.stringify(before) !== JSON.stringify(after)) {
      throw new Error(`Hero wrapping or CTA position changed at ${width}px`);
    }
    const overflow = await page
      .locator("#badge-selection-guide[data-branch]")
      .evaluate((element: HTMLElement) => element.scrollWidth > element.clientWidth);
    if (overflow) throw new Error(`Guide overflows at ${width}px`);
    await page.screenshot({ path: `${output}/${width}-after-top.png` });
    await about.screenshot({ path: `${output}/${width}-after-about.png` });
    results.push({ width, before, after, guideOverflow: overflow });
    await page.close();
  }
  await writeFile(
    `${output}/layout-results.json`,
    JSON.stringify(
      {
        method:
          "Live production CSS and DOM (its own guide hidden) with exact SSR guide injected below existing About copy",
        limitation: "Not an application preview or post-deployment verification",
        checkedAt: new Date().toISOString(),
        results,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
