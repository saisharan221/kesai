/**
 * Umami's pageviews chart (overview: the Visitors and Views bar chart in its panel, with the
 * legend and the Notes button), taken all the way.
 *
 *   cd tools/sites && bun run selfhost/umami/parts/pageviews-chart.ts
 *
 * Needs the local instance (../up.sh). See src/partrun.ts for what is written. The window is
 * pinned with Umami's own `date=range:` parameter to the 25 hours from 08:00 UTC on 6 December
 * 2026 (what "Last 24 hours" showed when the seed was fresh), so the bars do not drift with the
 * clock. The bars are the seed's fictional visits to docs.tidepool.example. Nothing is written:
 * Notes is never opened and no bar is clicked.
 */
import type { Page } from "playwright";
import { activeInfo, type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { WEBSITE } from "../session.ts";

const RANGE = "?date=range:1796544000000:1796633999999";
const CANVAS = 'canvas[data-kesai-src="src/components/charts/Chart.tsx:229"]';
const PANEL = `[data-kesai-src="src/components/common/Panel.tsx:52"]:has(${CANVAS})`;
const LEGEND_ITEM = `${PANEL} [data-kesai-src="src/components/metrics/Legend.tsx:23"]`;
const NOTES = `${PANEL} [data-kesai-src="src/components/input/DialogButton.tsx:84"]`;
const TOOLTIP = '[role="tooltip"]';

const show = async (page: Page) => {
  await page.locator(LEGEND_ITEM).first().waitFor({ state: "visible", timeout: 15_000 });
  await page.locator(PANEL).scrollIntoViewIfNeeded();
  // Chart.js animates the bars in (DEFAULT_ANIMATION_DURATION): let them land.
  await page.waitForTimeout(1500);
};

/** Pointer over the 10 AM bar's Views part (the third bucket, above its Visitors). */
const hoverTenAm = async (page: Page) => {
  const c = await page.locator(CANVAS).boundingBox();
  if (!c) throw new Error("no chart canvas");
  await page.mouse.move(c.x + 135, c.y + 70);
  await page.mouse.move(c.x + 140, c.y + 60, { steps: 4 });
  await page
    .locator(TOOLTIP)
    .first()
    .waitFor({ timeout: 5_000 })
    .catch(() => {});
  await page.waitForTimeout(400);
};

/** The panel's text as a screen reader walks it (aria-hidden and the tooltip left out). */
const spokenText = (page: Page) =>
  page.locator(PANEL).evaluate((panel) => {
    const out: string[] = [];
    const walk = (n: Node) => {
      if (n.nodeType === Node.TEXT_NODE) {
        const t = n.textContent?.trim();
        if (t) out.push(t);
        return;
      }
      if (!(n instanceof Element) || n.getAttribute("aria-hidden") === "true") return;
      const l = n.getAttribute("aria-label");
      if (l) out.push(l);
      for (const k of n.childNodes) walk(k);
    };
    walk(panel);
    return out.join(" ");
  });

const spec: PartSpec = {
  site: "umami",
  screen: "overview",
  part: "pageviews-chart",
  lock: LOCK,
  checkout: CHECKOUT,
  viewport: { width: 1440, height: 1700 },
  route: `/websites/${WEBSITE}${RANGE}`,
  ready: CANVAS,
  open: show,
  pad: 8,
  selector: () => PANEL,
  axeSelector: PANEL,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Visitors bars over Views bars by hour from 8:00 AM on 6 December, the busiest 10 AM (5 visitors, 12 views)",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the 10 AM bar's Views (third bucket): both bars darken and a tooltip reads 10:00 AM - Dec 6, 2026, 12 Views",
      drive: hoverTenAm,
    },
  ],
  notApplicable: {
    focus: "not captured: the bars cannot take focus; only Notes can",
    selected:
      "not applicable: a click on a bar navigates to that hour (drill down), it is not selected",
    open: "not captured: Notes opens a separate dialog (AnnotationsModal), another part",
    filled: "not applicable: there is no input",
    empty:
      "not captured: the seed has visits in this window; an empty window draws the axes with no bars",
    loading: "not captured: the bars arrive with the page",
    error: "not captured: it would need a failing server",
    disabled: "not applicable: nothing in the chart is ever disabled",
  },
  keyboard: [
    {
      id: "chart-named",
      check: "The chart is exposed as one named image",
      run: async (page) => {
        await show(page);
        const info = await page.locator(CANVAS).evaluate((c) => ({
          role: c.getAttribute("role"),
          label: c.getAttribute("aria-label") ?? c.getAttribute("aria-labelledby"),
          fallback: c.textContent?.trim() ?? "",
        }));
        const pass = info.role === "img" && !!info.label;
        return {
          pass,
          note: "the canvas has no role, no name and no fallback content: a screen reader skips the chart",
          observed: info,
        };
      },
    },
    {
      id: "chart-data-reachable",
      check: "Each hour's visitors and views can be read without a pointer",
      run: async (page) => {
        await show(page);
        const text = await spokenText(page);
        const pass = /10:00\s?AM/.test(text) && /\b12\b/.test(text);
        return {
          pass,
          note: `the numbers exist only on the canvas and in a pointer tooltip; the panel reads "${text}"`,
          observed: { text },
        };
      },
    },
    {
      id: "legend-toggle-reachable",
      check: "Tab reaches each legend item that shows or hides a series",
      run: async (page) => {
        await show(page);
        const stops = await page
          .locator(LEGEND_ITEM)
          .evaluateAll((els) =>
            els.map((e) => ({ tab: (e as HTMLElement).tabIndex, role: e.getAttribute("role") })),
          );
        const pass = stops.length === 2 && stops.every((s) => s.tab >= 0);
        return {
          pass,
          note: "the legend items are divs with a click handler: a click hides a series, the keyboard cannot",
          observed: stops,
        };
      },
    },
    {
      id: "legend-toggle-state",
      check: "Each legend toggle says whether its series is shown",
      run: async (page) => {
        await show(page);
        const info = await page.locator(LEGEND_ITEM).evaluateAll((els) =>
          els.map((e) => {
            const t = e.closest("button, [role='button'], [role='switch'], [role='checkbox']");
            return {
              pressed: t?.getAttribute("aria-pressed") ?? null,
              checked: t?.getAttribute("aria-checked") ?? null,
            };
          }),
        );
        const pass =
          info.length === 2 && info.every((i) => i.pressed !== null || i.checked !== null);
        return {
          pass,
          note: "a hidden series only greys its legend text: no aria-pressed or checked state",
          observed: info,
        };
      },
    },
    {
      id: "bar-hover-tooltip",
      check: "Pointer over a bar shows its hour and count",
      run: async (page) => {
        await show(page);
        await hoverTenAm(page);
        const tip = await page
          .locator(TOOLTIP)
          .first()
          .textContent()
          .catch(() => null);
        return {
          pass: /10:00 AM/.test(tip ?? "") && /12 Views/.test(tip ?? ""),
          note: `tooltip "${tip}"`,
          observed: { tip },
        };
      },
    },
    {
      id: "notes-named",
      check: "Tab reaches Notes, named by its text",
      run: async (page) => {
        await show(page);
        await page.locator(NOTES).focus();
        const a = await activeInfo(page);
        return {
          pass: a.tag === "button" && /notes/i.test(a.name),
          note: `focus on ${a.tag} "${a.name}"`,
          observed: a,
        };
      },
    },
  ],
  source: {
    // PageviewsChart sets the two series; Chart draws the canvas, legend and Notes slot.
    path: "src/components/charts/Chart.tsx",
    component: "Chart",
    line: /^export function Chart\(/,
    tagged: CANVAS,
  },
  anatomy: [
    { element: "panel", selector: PANEL },
    { element: "chart", selector: CANVAS },
    { element: "legend-item", selector: LEGEND_ITEM },
    { element: "notes", selector: NOTES },
    { element: "tooltip", selector: TOOLTIP },
  ],
  flow: {
    name: "tab-past-the-chart",
    frameSelector: PANEL,
    framePad: 16,
    steps: [
      {
        key: "Tab",
        note: "Focus the date range select, the last control before the chart",
        run: async (page) => {
          await show(page);
          await page.locator('button[role="combobox"]').last().focus();
        },
        settleMs: 400,
      },
      { key: "Tab", note: "Straight past the chart and its legend to Notes" },
      { key: "Tab", note: "On to the Pages panel: the chart was never read" },
    ],
  },
};

if (import.meta.main) await runPart(spec);
