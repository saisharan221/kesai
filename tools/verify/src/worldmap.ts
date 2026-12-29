/**
 * A world map's behaviour checks (Umami's map card: countries shaded by visitors, a tooltip on
 * hover), beside the suite like `tabs.ts`. Loading it adds them to the suite's `CHECKS`.
 * `generate.ts` inlines it after `suite.ts` in the portable spec of a part that has one of them,
 * so it imports only from the suite and Playwright's `Page` type, and its top-level names differ
 * from the suite's and the other modules'.
 *
 * Kit hooks: `data-kesai-part` on the card, `data-kesai-item` on every country path, in the order
 * of Umami's map file (public/datamaps.world.json), and a `[role="tooltip"]` while the pointer is
 * over a country.
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check } from "./suite.ts";

/** Germany, the 41st country in Umami's map file: a probe for the hover tooltip. */
const WM_PROBE = 40;

/** The map is on the page from the start: wait for its countries. */
async function wmArrive(page: Page, a: Adapter): Promise<void> {
  if (a.ready) await page.locator(a.ready).first().waitFor({ state: "attached", timeout: 30_000 });
  await page
    .locator(`${a.part} :is(${a.item})`)
    .first()
    .waitFor({ state: "attached", timeout: 30_000 });
  await page.locator(a.part).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
}

/** Point at the n-th country, then nudge the pointer so a pointer-following tooltip places. */
export async function wmPoint(page: Page, a: Adapter, n: number): Promise<void> {
  const country = page.locator(`${a.part} :is(${a.item})`).nth(n);
  await country.hover();
  const box = await country.boundingBox();
  if (box) await page.mouse.move(box.x + box.width / 2 + 1, box.y + box.height / 2);
  await page
    .locator('[role="tooltip"]')
    .first()
    .waitFor({ timeout: 3_000 })
    .catch(() => {});
  await page.waitForTimeout(300);
}

export const WORLDMAP_CHECKS: Record<string, Check> = {
  async "map-tab-stops"(page, a) {
    await wmArrive(page, a);
    const stops = await page.evaluate(
      (part) =>
        [...(document.querySelector(part)?.querySelectorAll<HTMLElement | SVGElement>("*") ?? [])]
          .filter((n) => n.tabIndex >= 0)
          .filter((n) => (n as HTMLElement).getClientRects().length > 0).length,
      a.part,
    );
    const pass = stops <= 1;
    return pass
      ? { pass, observed: { stops } }
      : { pass, note: `${stops} tab stops inside the map: one per country`, observed: { stops } };
  },

  async "map-named"(page, a) {
    await wmArrive(page, a);
    const info = await page.evaluate((part) => {
      const svg = [...(document.querySelector(part)?.querySelectorAll("svg") ?? [])].find((s) =>
        s.querySelector("path"),
      );
      const by = (svg?.getAttribute("aria-labelledby") ?? "")
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent ?? "")
        .join(" ");
      return {
        role: svg?.getAttribute("role") ?? null,
        name: (svg?.getAttribute("aria-label") || by || "").trim(),
      };
    }, a.part);
    const pass = (info.role === "img" || info.role === "figure") && info.name.length > 0;
    return pass
      ? { pass, observed: info }
      : { pass, note: "The map has no image role or no name", observed: info };
  },

  async "country-data-reachable"(page, a) {
    await wmArrive(page, a);
    const text = await page.evaluate((part) => {
      const out: string[] = [];
      const walk = (n: Node) => {
        if (n.nodeType === Node.TEXT_NODE) {
          const t = n.textContent?.trim();
          if (t) out.push(t);
          return;
        }
        if (!(n instanceof Element) || n.getAttribute("aria-hidden") === "true") return;
        if (n.getAttribute("role") === "tooltip") return;
        for (const k of n.childNodes) walk(k);
      };
      const root = document.querySelector(part);
      if (root) walk(root);
      return out.join(" ");
    }, a.part);
    // A country name with a count after it: "France 8".
    const said = /\b[A-Z][a-z]+(?: [A-Z][a-z]+)* \d[\d.,]*[kmb]?\b/.test(text);
    // A table given `sr-only` itself keeps its full width, and a phone's page scrolls sideways.
    const width = await page
      .locator(`${a.part} table`)
      .evaluateAll((all) =>
        Math.max(0, ...all.map((t) => (t.closest(".sr-only") ?? t).getBoundingClientRect().width)),
      );
    const observed = { text: text.slice(0, 200), width };
    const pass = said && width <= 1;
    if (pass) return { pass, observed };
    return {
      pass,
      note: said
        ? `The hidden table is ${Math.round(width)}px wide, so a phone's page scrolls sideways`
        : "No country's visitors are in the map's text: only a pointer tooltip shows them",
      observed,
    };
  },

  async "country-hover-tooltip"(page, a) {
    await wmArrive(page, a);
    await wmPoint(page, a, WM_PROBE);
    const tip = await page
      .locator('[role="tooltip"]')
      .first()
      .textContent()
      .catch(() => null);
    const pass = /^[^:]+: \d[\d.,]*[kmb]? visitors$/.test((tip ?? "").trim());
    return pass
      ? { pass, observed: { tip } }
      : { pass, note: `Pointer over a country showed "${tip ?? "nothing"}"`, observed: { tip } };
  },
};

/**
 * Put a world map in a state its note names, or undefined when the note isn't about one.
 * Default: "Countries with visitors shaded …" (waits for the map). Hover: "Pointer over Germany
 * (country path 41)".
 */
export async function worldMapState(
  page: Page,
  a: Adapter,
  state: { state: string; note?: string },
): Promise<string | null | undefined> {
  const note = state.note ?? "";
  if (state.state === "default" && /\bcountries\b/i.test(note)) {
    // The countries load after the page: wait for them before the shot.
    await wmArrive(page, a);
    return null;
  }
  const nth = /\(country path (\d+)\)/.exec(note)?.[1];
  if (state.state !== "hover" || !nth) return undefined;
  await wmPoint(page, a, Number(nth) - 1);
  return null;
}

Object.assign(CHECKS, WORLDMAP_CHECKS);
