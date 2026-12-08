/**
 * Check every kit's part page swaps poster for live demo without a jump. Per kit, desktop and
 * phone, light and dark: the preview box on the poster vs. after ready (and since first paint), the layout shift,
 * whether the live rect drifted from the poster's, and how many pixels change in the swap.
 *
 *   bun run proof/check-seamless.ts --web http://localhost:3000 --kits http://localhost:3421 \
 *     [--only umami,calcom/booker] [--out <dir>] [--video]
 *
 * `--video` also records each page (for a handful of `--only` kits).
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";
import { loadKits } from "../src/manifest.ts";

const flag = (name: string, fallback: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? (process.argv[i + 1] ?? fallback) : fallback;
};
const web = flag("web", "http://localhost:3000");
const kitsOrigin = flag("kits", "http://localhost:3421");
const only = flag("only", "").split(",").filter(Boolean);
const out = path.resolve(flag("out", "seamless"));
const video = process.argv.includes("--video");
fs.mkdirSync(out, { recursive: true });

const MODES = {
  desktop: { width: 1440, height: 900 },
  phone: { width: 390, height: 844 },
} as const;

/** Share of pixels that differ noticeably between two same-size screenshots. */
async function changed(a: Buffer, b: Buffer): Promise<number> {
  const raw = (buf: Buffer) => sharp(buf).removeAlpha().raw().toBuffer();
  const [x, y] = await Promise.all([raw(a), raw(b)]);
  if (x.length !== y.length) return 1;
  let n = 0;
  for (let i = 0; i < x.length; i += 3) {
    if ([0, 1, 2].some((k) => Math.abs((x[i + k] ?? 0) - (y[i + k] ?? 0)) > 40)) n++;
  }
  return n / (x.length / 3);
}

const kits = loadKits()
  .map((k) => `${k.manifest.site}/${k.manifest.part}`)
  .filter((id) => !only.length || only.includes(id) || only.includes(id.split("/")[0] ?? ""));
const jobs = kits.flatMap((id) =>
  (["desktop", "phone"] as const).flatMap((mode) =>
    (["light", "dark"] as const).map((theme) => ({ id, mode, theme })),
  ),
);

const browser = await chromium.launch();
const results: Record<string, unknown>[] = [];
await Promise.all(
  Array.from({ length: video ? 1 : 4 }, async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const { id, mode, theme } = job;
      const name = `${id.replace("/", "-")}-${mode}-${theme}`;
      const context = await browser.newContext({
        viewport: MODES[mode],
        colorScheme: theme,
        ...(video ? { recordVideo: { dir: out, size: MODES[mode] } } : {}),
      });
      try {
        await context.addInitScript(`
          if (window === window.top) {
            localStorage.setItem("cc:theme", "${theme}");
            window.__cls = 0;
            new PerformanceObserver((l) => {
              for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
            }).observe({ type: "layout-shift", buffered: true });
            const rect = (el) => { const r = el.getBoundingClientRect(); return [r.x + scrollX, r.y + scrollY, r.width, r.height].map((n) => Math.round(n * 10) / 10); };
            window.__rect = rect;
            new MutationObserver((_, o) => {
              const el = document.querySelector("[data-kit-box]");
              if (el) { o.disconnect(); requestAnimationFrame(() => (window.__first = rect(el))); }
            }).observe(document, { childList: true, subtree: true });
          }`);
        const page = await context.newPage();
        // The demo is held back until the poster has been measured and photographed.
        let release = () => {};
        const held = new Promise<void>((r) => {
          release = r;
        });
        await page.route(`${kitsOrigin}/demo/?*`, async (route) => {
          if (route.request().resourceType() === "document") await held;
          await route.continue();
        });
        await page.goto(`${web}/sites/${id}`, { waitUntil: "domcontentloaded" });
        const box = page.locator("[data-kit-box]");
        await box.waitFor();
        await page.waitForFunction("window.__first && document.querySelector('iframe')");
        await page.evaluate(
          `Promise.all([document.fonts.ready, ...[document.querySelector("[data-kit-box] [role=img]")].map((el) => new Promise((done) => { const img = new Image(); img.onload = img.onerror = done; img.src = getComputedStyle(el).backgroundImage.slice(5, -2); }))])`,
        );
        await page.waitForTimeout(video ? 900 : 150);
        const poster = await box.screenshot();
        const before = (await page.evaluate(
          `({ rect: window.__rect(document.querySelector("[data-kit-box]")), cls: window.__cls })`,
        )) as { rect: number[]; cls: number };
        release();
        await page.locator("[data-kit-box][data-kit-ready]").waitFor({ timeout: 20_000 });
        await page.waitForTimeout(1500);
        const state = (await page.evaluate(
          `({ first: window.__first, after: window.__rect(document.querySelector("[data-kit-box]")), cls: window.__cls, drift: "kitDrift" in document.querySelector("[data-kit-box]").dataset, pageTheme: document.documentElement.dataset.theme || "dark" })`,
        )) as { first: number[]; after: number[]; cls: number; drift: boolean; pageTheme: string };
        const live = await box.screenshot();
        const diff = await changed(poster, live);
        if (video || diff > 0.03) {
          fs.writeFileSync(path.join(out, `${name}-poster.png`), poster);
          fs.writeFileSync(path.join(out, `${name}-live.png`), live);
        }
        const delta = (a: number[]) =>
          Math.max(...a.map((v, i) => Math.abs(v - (state.after[i] ?? 0))));
        // The swap itself, and separately anything before it (first paint, web fonts).
        const moved = delta(before.rect);
        const swapCls = state.cls - before.cls;
        const loadMoved = delta(state.first);
        results.push({
          id,
          mode,
          theme,
          moved,
          swapCls,
          loadMoved,
          diff: Number(diff.toFixed(4)),
          ...state,
        });
        const recording = page.video();
        await context.close();
        if (recording) await recording.saveAs(path.join(out, `${name}.webm`));
        if (recording) await recording.delete();
      } catch (error) {
        results.push({ id, mode, theme, error: String(error).split("\n")[0] });
        await context.close();
      }
    }
  }),
);
await browser.close();

fs.writeFileSync(path.join(out, "results.json"), `${JSON.stringify(results, null, 1)}\n`);
const ok = results.filter((r) => !r.error) as {
  moved: number;
  cls: number;
  swapCls: number;
}[];
const summary = {
  runs: results.length,
  errors: results.filter((r) => r.error),
  maxBoxMovePx: Math.max(0, ...ok.map((r) => r.moved)),
  moved: results.filter((r) => Number(r.moved) > 0.5).length,
  maxSwapCls: Math.max(0, ...ok.map((r) => r.swapCls)),
  maxPageCls: Math.max(0, ...ok.map((r) => r.cls)),
  movedBeforeSwap: results
    .filter((r) => Number(r.loadMoved) > 0.5)
    .map((r) => `${r.id} ${r.mode} ${r.theme} ${r.loadMoved}px`),
  drifted: results.filter((r) => r.drift).map((r) => `${r.id} ${r.mode} ${r.theme}`),
  pixelsChangedOver3pc: results
    .filter((r) => Number(r.diff) > 0.03)
    .map((r) => `${r.id} ${r.mode} ${r.theme} ${r.diff}`),
};
console.log(JSON.stringify(summary, null, 2));
if (summary.errors.length || summary.moved) process.exit(1);
