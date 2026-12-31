/**
 * A bar chart panel's behaviour checks (Umami's pageviews chart: Visitors and Views bars on a
 * canvas, a legend that hides a series, a Notes button, a tooltip on hover), beside the suite like
 * `tabs.ts`. Loading it adds them to the suite's `CHECKS`. `generate.ts` inlines it after
 * `suite.ts` in the portable spec of a part that has one of them, so it imports only from the suite
 * and Playwright's `Page` type, and its top-level names differ from the suite's and the other
 * modules'.
 *
 * Hooks: `data-kesai-part` on the panel, its `canvas`, `data-kesai-legend` on each legend item,
 * `data-kesai-notes` on Notes (Umami: their source tags), and a `[role="tooltip"]` while the
 * pointer is over a bar. The probe is the third bucket's Views bar, 140px in and 60px down the
 * canvas: 12 views, in the capture's window. Its hour is 10 AM in UTC, where the capture ran;
 * Umami draws in the browser's time zone, so the checks take any hour.
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check } from "./suite.ts";

const CP_LEGEND =
  ':is([data-kesai-legend], [data-kesai-src="src/components/metrics/Legend.tsx:23"])';
const CP_NOTES =
  ':is([data-kesai-notes], [data-kesai-src="src/components/input/DialogButton.tsx:84"])';
const CP_TIP = '[role="tooltip"]';
const CP_PROBE = { x: 140, y: 60 };

/** The chart is on the page from the start: wait for its legend, then for the bars to grow in. */
async function cpArrive(page: Page, a: Adapter): Promise<void> {
  if (a.ready) await page.locator(a.ready).first().waitFor({ state: "attached", timeout: 30_000 });
  await page
    .locator(`${a.part} ${CP_LEGEND}`)
    .first()
    .waitFor({ state: "visible", timeout: 30_000 });
  await page.locator(a.part).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
}

/** Move the pointer onto the probe bar, in steps as a hand would, and wait for the tooltip. */
async function cpPoint(page: Page, a: Adapter): Promise<void> {
  const c = await page.locator(`${a.part} canvas`).first().boundingBox();
  if (!c) return;
  await page.mouse.move(c.x + CP_PROBE.x - 5, c.y + CP_PROBE.y + 10);
  await page.mouse.move(c.x + CP_PROBE.x, c.y + CP_PROBE.y, { steps: 4 });
  await page
    .locator(CP_TIP)
    .first()
    .waitFor({ timeout: 5_000 })
    .catch(() => {});
  await page.waitForTimeout(400);
}

/** The panel's text as a screen reader walks it: names, text, no aria-hidden, no tooltip. */
const cpSpoken = (page: Page, a: Adapter) =>
  page.evaluate((part) => {
    const out: string[] = [];
    const walk = (n: Node) => {
      if (n.nodeType === Node.TEXT_NODE) {
        const t = n.textContent?.trim();
        if (t) out.push(t);
        return;
      }
      if (!(n instanceof Element) || n.getAttribute("aria-hidden") === "true") return;
      if (n.getAttribute("role") === "tooltip") return;
      const l = n.getAttribute("aria-label");
      if (l) out.push(l);
      for (const k of n.childNodes) walk(k);
    };
    const root = document.querySelector(part);
    if (root) walk(root);
    return out.join(" ");
  }, a.part);

export const CHARTPANEL_CHECKS: Record<string, Check> = {
  async "chart-named"(page, a) {
    await cpArrive(page, a);
    const info = await page
      .locator(`${a.part} canvas`)
      .first()
      .evaluate((c) => {
        const by = (c.getAttribute("aria-labelledby") ?? "")
          .split(/\s+/)
          .filter(Boolean)
          .map((id) => document.getElementById(id)?.textContent ?? "")
          .join(" ");
        return {
          role: c.getAttribute("role"),
          name: (c.getAttribute("aria-label") || by || "").trim(),
        };
      });
    const pass = info.role === "img" && info.name.length > 0;
    return pass
      ? { pass, observed: info }
      : { pass, note: "The chart's canvas has no image role or no name", observed: info };
  },

  async "chart-data-reachable"(page, a) {
    await cpArrive(page, a);
    const text = await cpSpoken(page, a);
    const said = /\b\d{1,2}:00\s?[AP]M\b/.test(text) && /\b12\b/.test(text);
    // A table given `sr-only` itself keeps its full width, and a phone's page scrolls sideways.
    const width = await page
      .locator(`${a.part} table`)
      .evaluateAll((all) =>
        Math.max(0, ...all.map((t) => (t.closest(".sr-only") ?? t).getBoundingClientRect().width)),
      );
    const observed = { text: text.slice(0, 240), width };
    const pass = said && width <= 1;
    if (pass) return { pass, observed };
    return {
      pass,
      note: said
        ? `The hidden table is ${Math.round(width)}px wide, so a phone's page scrolls sideways`
        : "No bar's numbers are in the panel's text: only the canvas and a pointer tooltip",
      observed,
    };
  },

  async "legend-toggle-reachable"(page, a) {
    await cpArrive(page, a);
    const stops = await page
      .locator(`${a.part} ${CP_LEGEND}`)
      .evaluateAll((els) =>
        els.map((e) => ({ tab: (e as HTMLElement).tabIndex, tag: e.tagName.toLowerCase() })),
      );
    const pass = stops.length === 2 && stops.every((s) => s.tab >= 0);
    return pass
      ? { pass, observed: stops }
      : { pass, note: "Tab does not reach the legend items that hide a series", observed: stops };
  },

  async "legend-toggle-state"(page, a) {
    await cpArrive(page, a);
    const info = await page.locator(`${a.part} ${CP_LEGEND}`).evaluateAll((els) =>
      els.map((e) => {
        const t = e.closest("button, [role='button'], [role='switch'], [role='checkbox']");
        return {
          pressed: t?.getAttribute("aria-pressed") ?? null,
          checked: t?.getAttribute("aria-checked") ?? null,
        };
      }),
    );
    const pass = info.length === 2 && info.every((i) => i.pressed !== null || i.checked !== null);
    return pass
      ? { pass, observed: info }
      : { pass, note: "The legend items don't say whether their series is shown", observed: info };
  },

  async "bar-hover-tooltip"(page, a) {
    await cpArrive(page, a);
    await cpPoint(page, a);
    const tip = await page
      .locator(CP_TIP)
      .first()
      .evaluate((el) => {
        // Text nodes joined by spaces: the title and the value are separate lines.
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        const parts: string[] = [];
        for (let n = walker.nextNode(); n; n = walker.nextNode()) parts.push(n.textContent ?? "");
        return parts.join(" ").replace(/\s+/g, " ").trim();
      })
      .catch(() => null);
    const pass = /\b\d{1,2}:00\s?[AP]M\b/.test(tip ?? "") && /\b12 Views\b/.test(tip ?? "");
    return pass
      ? { pass, observed: { tip } }
      : {
          pass,
          note: `Pointer over the third bar's Views showed "${tip ?? "nothing"}"`,
          observed: { tip },
        };
  },

  async "notes-named"(page, a) {
    await cpArrive(page, a);
    await page.locator(`${a.part} ${CP_NOTES}`).first().focus();
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      return {
        tag: el?.tagName.toLowerCase() ?? "body",
        name: (el?.getAttribute("aria-label") || el?.textContent || "").trim(),
      };
    });
    const pass = info.tag === "button" && /notes/i.test(info.name);
    return pass
      ? { pass, observed: info }
      : { pass, note: `Focus on ${info.tag} "${info.name}", not a Notes button`, observed: info };
  },
};

/**
 * Put a chart panel in a state its note names, or undefined when the note isn't about one.
 * Default: "Visitors bars over Views bars …" (waits for the bars). Hover: "Pointer over the 10 AM
 * bar's Views (third bucket) …".
 */
export async function chartPanelState(
  page: Page,
  a: Adapter,
  state: { state: string; note?: string },
): Promise<string | null | undefined> {
  const note = state.note ?? "";
  if (state.state === "default" && /\bVisitors bars over Views bars\b/.test(note)) {
    await cpArrive(page, a);
    return null;
  }
  if (state.state === "hover" && /\bbar's Views \(third bucket\)/.test(note)) {
    await cpArrive(page, a);
    await cpPoint(page, a);
    return null;
  }
  return undefined;
}

Object.assign(CHECKS, CHARTPANEL_CHECKS);
