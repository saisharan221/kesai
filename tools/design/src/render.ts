// Render a page in Chromium at each viewport × theme and run Kesai's audit script on it.
// This is what an agent does in its own browser; here it powers the CLI, calibration and benchmark.
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { AUDIT_SCRIPT } from "../../../apps/mcp/src/design/audit.ts";
import { runProbe } from "./probe.ts";

export const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 820, height: 1180 },
  phone: { width: 390, height: 844 },
} as const;
/** The breakpoint sweep: wide desktop, laptop, tablet portrait, phone. */
export const SWEEP: ViewportName[] = ["1440x900", "1024x768", "768x1024", "390x844"];
/** A preset name, or any `<width>x<height>` (e.g. `768x1024`). */
export type ViewportName = keyof typeof VIEWPORTS | `${number}x${number}`;

function viewportSize(name: ViewportName): { width: number; height: number } {
  if (name in VIEWPORTS) return VIEWPORTS[name as keyof typeof VIEWPORTS];
  const m = /^(\d+)x(\d+)$/.exec(name);
  if (!m) throw new Error(`Unknown viewport ${name}: use desktop, tablet, phone or WIDTHxHEIGHT`);
  return { width: Number(m[1]), height: Number(m[2]) };
}
export type Theme = "light" | "dark";

export interface Capture {
  viewport: ViewportName;
  theme: Theme;
  /** Rendered with prefers-reduced-motion: reduce. */
  reducedMotion?: boolean;
  audit: string;
  /** Console errors and uncaught exceptions seen while loading this viewport. */
  console: string[];
  screenshot?: string;
}

export function toUrl(target: string): string {
  return /^https?:\/\//.test(target) ? target : pathToFileURL(resolve(target)).toString();
}

export async function capture(
  target: string,
  opts: {
    viewports?: ViewportName[];
    themes?: Theme[];
    screenshotDir?: string;
    name?: string;
    /** For sites that choose their theme from storage rather than `prefers-color-scheme`: the
     *  localStorage key set to the theme name ("light" / "dark") before the page loads. */
    themeKey?: string;
    /** Full-page screenshots (default: the viewport only). */
    fullPage?: boolean;
    /** Run the screenshot probe (states, Tab order, focal point, blowout) on each capture. */
    probe?: boolean;
    /** Add one capture at the first viewport and theme with prefers-reduced-motion: reduce. */
    reducedMotion?: boolean;
  } = {},
): Promise<Capture[]> {
  const viewports = opts.viewports ?? ["desktop", "tablet", "phone"];
  const themes = opts.themes ?? ["light"];
  const browser = await chromium.launch();
  const out: Capture[] = [];
  try {
    const runs: { viewport: ViewportName; theme: Theme; reducedMotion: boolean }[] = [];
    for (const viewport of viewports)
      for (const theme of themes) runs.push({ viewport, theme, reducedMotion: false });
    const first = runs[0];
    if (opts.reducedMotion && first) runs.push({ ...first, reducedMotion: true });
    for (const { viewport, theme, reducedMotion } of runs) {
      const page = await browser.newPage({
        viewport: viewportSize(viewport),
        colorScheme: theme,
        reducedMotion: reducedMotion ? "reduce" : "no-preference",
      });
      if (opts.themeKey)
        await page.addInitScript(
          ([key, value]) => {
            try {
              localStorage.setItem(key, value);
            } catch {}
          },
          [opts.themeKey, theme] as const,
        );
      const errors: string[] = [];
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      page.on("pageerror", (e) => errors.push(String(e)));
      await page.goto(toUrl(target), { waitUntil: "networkidle" });
      let audit = (await page.evaluate(AUDIT_SCRIPT)) as string;
      let screenshot: string | undefined;
      if (opts.screenshotDir) {
        screenshot = resolve(
          opts.screenshotDir,
          `${opts.name ?? "page"}.${viewport}.${theme}${reducedMotion ? ".reduced" : ""}.png`,
        );
        await page.screenshot({ path: screenshot, fullPage: opts.fullPage ?? false });
      }
      if (opts.probe || reducedMotion) {
        const probe = await runProbe(page, browser, { reducedMotion });
        audit = JSON.stringify({ ...JSON.parse(audit), probe });
      }
      out.push({ viewport, theme, reducedMotion, audit, console: errors, screenshot });
      await page.close();
    }
  } finally {
    await browser.close();
  }
  return out;
}
