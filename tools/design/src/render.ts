// Render a page in Chromium at each viewport × theme and run Kesai's audit script on it.
// This is what an agent does in its own browser; here it powers the CLI, calibration and benchmark.
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { type Browser, chromium, type Page } from "playwright";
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
  /** How the theme was switched (media query, storage key, attribute or class). */
  themeVia?: ThemeVia;
  audit: string;
  /** Console errors and uncaught exceptions seen while loading this viewport. */
  console: string[];
  screenshot?: string;
}

/** How the page is switched between themes. */
export type ThemeVia =
  | { kind: "media" }
  | { kind: "storage"; key: string }
  | { kind: "attribute"; name: string }
  | { kind: "class" };

export class ThemeSwitchError extends Error {}

/** What a theme changes on screen: the page's backgrounds and text colour. */
const THEME_SIG = `() => {
  const s = (el) => el ? getComputedStyle(el) : null;
  const h = s(document.documentElement), b = s(document.body);
  const main = s(document.querySelector("main, [role=main]"));
  return [h && h.backgroundColor, b && b.backgroundColor, b && b.color, main && main.backgroundColor, main && main.color].join("|");
}`;
const sig = (page: Page) => page.evaluate(`(${THEME_SIG})()`) as Promise<string>;

/** Apply a post-load theme switch (attribute or class) and let styles settle. */
async function applyAfterLoad(page: Page, via: ThemeVia, theme: Theme): Promise<void> {
  if (via.kind !== "attribute" && via.kind !== "class") return;
  await page.evaluate(
    ([kind, name, t]) => {
      const root = document.documentElement;
      if (kind === "attribute") root.setAttribute(name, t);
      else {
        root.classList.toggle("dark", t === "dark");
        root.classList.toggle("light", t === "light");
      }
    },
    [via.kind, via.kind === "attribute" ? via.name : "", theme] as const,
  );
  await page.waitForTimeout(150);
}

/**
 * Find how this page switches theme: the OS setting (prefers-color-scheme), a storage key its
 * scripts read, a `data-theme` attribute or a `.dark` class. Throws ThemeSwitchError when nothing
 * changes what's on screen, so a "both themes" audit never scores one theme twice.
 */
export async function detectTheme(browser: Browser, url: string): Promise<ThemeVia> {
  const load = async (theme: Theme, key?: string) => {
    const page = await browser.newPage({
      viewport: { width: 1024, height: 768 },
      colorScheme: theme,
    });
    if (key)
      await page.addInitScript(
        ([k, v]) => {
          try {
            localStorage.setItem(k, v);
          } catch {}
        },
        [key, theme] as const,
      );
    await page.goto(url, { waitUntil: "networkidle" });
    return page;
  };
  const light = await load("light");
  try {
    const base = await sig(light);
    const dark = await load("dark");
    const media = (await sig(dark)) !== base;
    await dark.close();
    if (media) return { kind: "media" };
    // Storage keys the page already wrote or its inline scripts read.
    const keys = (await light.evaluate(() => {
      const re = /theme|mode|color-?scheme|appearance/i;
      const out = new Set<string>();
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && re.test(k)) out.add(k);
        }
      } catch {}
      for (const sc of Array.from(document.scripts)) {
        if (sc.src) continue;
        for (const m of sc.textContent?.matchAll(
          /(?:localStorage|sessionStorage)\.getItem\(\s*["'`]([^"'`]+)["'`]/g,
        ) ?? [])
          if (m[1] && re.test(m[1])) out.add(m[1]);
      }
      return [...out];
    })) as string[];
    // Each mechanism is judged by light against dark, not against the default: a page that
    // defaults to dark looks the same as "dark" applied, and differs only when "light" is.
    for (const key of keys) {
      const sigs: string[] = [];
      for (const t of ["light", "dark"] as const) {
        const page = await load(t, key);
        sigs.push(await sig(page));
        await page.close();
      }
      if (sigs[0] !== sigs[1]) return { kind: "storage", key };
    }
    for (const via of [
      { kind: "attribute", name: "data-theme" },
      { kind: "class" },
    ] as ThemeVia[]) {
      await applyAfterLoad(light, via, "light");
      const l = await sig(light);
      await applyAfterLoad(light, via, "dark");
      const d = await sig(light);
      if (l !== d) return via;
    }
  } finally {
    await light.close();
  }
  throw new ThemeSwitchError(
    `theme switch had no effect on ${url}: prefers-color-scheme, storage keys (theme/mode/color-scheme), data-theme and .dark all render the same page. Pass --theme-key <key>, or audit one theme.`,
  );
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
    // Both themes asked for: find how this page switches, or stop before scoring one theme twice.
    const via: ThemeVia = opts.themeKey
      ? { kind: "storage", key: opts.themeKey }
      : themes.length > 1
        ? await detectTheme(browser, toUrl(target))
        : { kind: "media" };
    const sigs = new Map<string, Map<Theme, string>>();
    const runs: { viewport: ViewportName; theme: Theme; reducedMotion: boolean }[] = [];
    for (const viewport of viewports)
      for (const theme of themes) runs.push({ viewport, theme, reducedMotion: false });
    const first = runs[0];
    if (opts.reducedMotion && first) runs.push({ ...first, reducedMotion: true });
    for (const { viewport, theme, reducedMotion } of runs) {
      const size = viewportSize(viewport);
      const page = await browser.newPage({
        viewport: size,
        // Up to 768px the check asks for touch sizes, so it looks at a touch screen: a coarse pointer,
        // and with it what a page does for `pointer: coarse`.
        hasTouch: size.width <= 768,
        colorScheme: theme,
        reducedMotion: reducedMotion ? "reduce" : "no-preference",
      });
      if (via.kind === "storage")
        await page.addInitScript(
          ([key, value]) => {
            try {
              localStorage.setItem(key, value);
            } catch {}
          },
          [via.key, theme] as const,
        );
      const errors: string[] = [];
      page.on("console", (m) => {
        // A not-found page's own 404 document is the page working, not an error.
        if (m.type() !== "error") return;
        const doc = !!m.location().url && m.location().url === page.url();
        if (doc && /^Failed to load resource/.test(m.text())) return;
        errors.push(m.text());
      });
      page.on("pageerror", (e) => errors.push(String(e)));
      await page.goto(toUrl(target), { waitUntil: "networkidle" });
      await applyAfterLoad(page, via, theme);
      if (!reducedMotion) {
        const seen = sigs.get(viewport) ?? new Map<Theme, string>();
        seen.set(theme, await sig(page));
        sigs.set(viewport, seen);
        if (seen.size > 1 && new Set(seen.values()).size === 1)
          throw new ThemeSwitchError(
            `theme switch had no effect at ${viewport}: light and dark rendered the same backgrounds and text colour (via ${via.kind}${via.kind === "storage" ? ` ${via.key}` : ""}).`,
          );
      }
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
      out.push({
        viewport,
        theme,
        reducedMotion,
        themeVia: via,
        audit,
        console: errors,
        screenshot,
      });
      await page.close();
    }
  } finally {
    await browser.close();
  }
  return out;
}
