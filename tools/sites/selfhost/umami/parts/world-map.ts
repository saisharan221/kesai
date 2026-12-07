/**
 * Umami's world map card (overview, beside Traffic: countries shaded by their share of visitors,
 * a tooltip on hover), taken all the way.
 *
 *   cd tools/sites && bun run selfhost/umami/parts/world-map.ts
 *
 * Needs the local instance (../up.sh). See src/partrun.ts for what is written. The shading is the
 * seed's fictional visitors to docs.tidepool.example over the last 24 hours.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { WEBSITE } from "../session.ts";

const MAP = '[data-kesai-component="WorldMap"]';
const CARD = `[data-kesai-src="src/components/common/Panel.tsx:52"]:has(> ${MAP})`;
const SVG = `${MAP} svg.rsm-svg`;
const COUNTRY = `${MAP} path.rsm-geography`;
/** Germany: the 41st feature in public/datamaps.world.json (index 40), the paths' order. */
const GERMANY = 40;
const TOOLTIP = '[role="tooltip"]';

const show = async (page: Page) => {
  await page.locator(COUNTRY).first().waitFor({ state: "attached", timeout: 15_000 });
  await page.locator(CARD).scrollIntoViewIfNeeded();
  await page.waitForTimeout(1200);
};

/** Is the focused element inside the map, and how many stops does Tab make there? */
const tabStops = (page: Page) =>
  page
    .locator(CARD)
    .evaluate(
      (card) =>
        [...card.querySelectorAll<HTMLElement | SVGElement>("*")].filter((n) => n.tabIndex >= 0)
          .length,
    );

const spec: PartSpec = {
  site: "umami",
  screen: "overview",
  part: "world-map",
  lock: LOCK,
  checkout: CHECKOUT,
  viewport: { width: 1440, height: 1700 },
  route: `/websites/${WEBSITE}`,
  ready: COUNTRY,
  open: show,
  pad: 8,
  selector: () => CARD,
  axeSelector: CARD,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Countries with visitors shaded blue by their share (France, India and the United Kingdom darkest)",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over Germany (country path 41): it fills with the primary blue and a tooltip reads Germany: 5 visitors",
      drive: async (page) => {
        await page.locator(COUNTRY).nth(GERMANY).hover();
        const box = await page.locator(COUNTRY).nth(GERMANY).boundingBox();
        if (box) await page.mouse.move(box.x + box.width / 2 + 1, box.y + box.height / 2);
        await page
          .locator(TOOLTIP)
          .first()
          .waitFor({ timeout: 5_000 })
          .catch(() => {});
        await page.waitForTimeout(300);
      },
    },
  ],
  notApplicable: {
    focus:
      "not captured: a focused country shows no ring (outline: none), so it looks like default",
    selected: "not applicable: countries are not selectable",
    open: "not applicable: the map is always shown",
    filled: "not applicable: there is no input",
    empty:
      "not captured: the seed has visitors from ten countries; with none every country is the base fill",
    loading: "not applicable: the map draws at once and fills in when the country metrics arrive",
    error: "not captured: it would need a failing server",
    disabled: "not applicable: nothing in the map is ever disabled",
  },
  keyboard: [
    {
      id: "map-tab-stops",
      check: "Tab passes the map in at most one stop, not one per country",
      run: async (page) => {
        await show(page);
        const stops = await tabStops(page);
        return {
          pass: stops <= 1,
          note: `every country path has tabindex 0: ${stops} unnamed stops before the Traffic panel`,
          observed: { stops },
        };
      },
    },
    {
      id: "map-named",
      check: "The map is exposed as one named image",
      run: async (page) => {
        await show(page);
        const info = await page.locator(SVG).evaluate((s) => ({
          role: s.getAttribute("role"),
          label: s.getAttribute("aria-label") ?? s.getAttribute("aria-labelledby"),
          title: s.querySelector("title")?.textContent ?? null,
        }));
        const pass =
          (info.role === "img" || info.role === "figure") && !!(info.label || info.title);
        return {
          pass,
          note: "the svg has no role and no name: a screen reader walks 177 unnamed paths",
          observed: info,
        };
      },
    },
    {
      id: "country-data-reachable",
      check: "Each shaded country's visitors can be read without a pointer",
      run: async (page) => {
        await show(page);
        const text = await page.locator(CARD).evaluate((card) => {
          const parts: string[] = [];
          const walk = (n: Node) => {
            if (n.nodeType === Node.TEXT_NODE) {
              const t = n.textContent?.trim();
              if (t) parts.push(t);
              return;
            }
            if (!(n instanceof Element) || n.getAttribute("aria-hidden") === "true") return;
            const l = n.getAttribute("aria-label");
            if (l) parts.push(l);
            for (const k of n.childNodes) walk(k);
          };
          walk(card);
          return parts.join(" ");
        });
        const pass = /France/.test(text) && /\b8\b/.test(text);
        return {
          pass,
          note: "the numbers exist only in a tooltip that follows the mouse: the card has no text at all",
          observed: { text: text.slice(0, 300) },
        };
      },
    },
    {
      id: "country-hover-tooltip",
      check: "Pointer over a country shows its name and visitors",
      run: async (page) => {
        await show(page);
        await page.locator(COUNTRY).nth(GERMANY).hover();
        await page.mouse.move(1, 1, { steps: 1 });
        await page.locator(COUNTRY).nth(GERMANY).hover();
        await page.waitForTimeout(400);
        const tip = await page
          .locator(TOOLTIP)
          .first()
          .textContent()
          .catch(() => null);
        return {
          pass: /Germany/.test(tip ?? "") && /5/.test(tip ?? ""),
          note: `tooltip "${tip}"`,
          observed: { tip },
        };
      },
    },
  ],
  source: {
    path: "src/components/metrics/WorldMap.tsx",
    component: "WorldMap",
    line: /^export function WorldMap\(/,
    tagged: MAP,
  },
  anatomy: [
    { element: "card", selector: CARD },
    { element: "map", selector: SVG },
    { element: "country", selector: COUNTRY, trigger: "hover" },
    { element: "tooltip", selector: TOOLTIP },
  ],
  flow: {
    name: "tab-into-the-map",
    frameSelector: CARD,
    framePad: 16,
    steps: [
      {
        key: "Tab",
        note: "Focus the first country (Afghanistan): no ring, no name",
        run: async (page) => {
          await show(page);
          await page.locator(COUNTRY).first().focus();
        },
        settleMs: 400,
      },
      { key: "Tab", note: "Angola: another unnamed stop" },
      { key: "Tab", note: "Albania: 175 more before Traffic" },
    ],
  },
};

if (import.meta.main) await runPart(spec);
