/**
 * Umami's metrics bar (overview: Visitors, Visits, Views, Bounce rate, Visit duration), taken all
 * the way.
 *
 *   cd tools/sites && bun run selfhost/umami/parts/metrics-bar.ts
 *
 * Needs the local instance (../up.sh). See src/partrun.ts for what is written. The numbers are the
 * seed's fictional visits to docs.tidepool.example over the last 24 hours.
 */
import type { Page } from "playwright";
import { activeInfo, type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { WEBSITE } from "../session.ts";

const BAR = '[data-kesai-src="src/components/metrics/MetricsBar.tsx:21"]';
const CARD = `${BAR} [data-kesai-src="src/components/metrics/MetricCard.tsx:75"]`;
const LABEL = `${BAR} [data-kesai-src="src/components/metrics/MetricCard.tsx:98"]`;
const VALUE = `${BAR} [data-kesai-src="src/components/metrics/MetricCard.tsx:115"]`;
const CHANGE = `${BAR} [data-kesai-src="src/components/metrics/ChangeLabel.tsx:43"]`;
/** The bar's slot on the overview: the bar itself, or the LoadingPanel column while it loads. */
const SLOT =
  '[data-kesai-src="src/app/(main)/websites/[websiteId]/WebsitePage.tsx:20"] > :nth-child(2)';

const show = async (page: Page) => {
  await page.locator(CARD).first().waitFor({ state: "visible", timeout: 15_000 });
  await page.waitForTimeout(800);
};

/** What a screen reader gets for each card: its accessible text in DOM order. */
const cardText = (page: Page) =>
  page.locator(CARD).evaluateAll((cards) =>
    cards.map((c) => {
      const parts: string[] = [];
      const walk = (n: Node) => {
        if (n.nodeType === Node.TEXT_NODE) {
          const t = n.textContent?.trim();
          if (t) parts.push(t);
          return;
        }
        if (!(n instanceof Element)) return;
        if (n.getAttribute("aria-hidden") === "true") return;
        const label = n.getAttribute("aria-label");
        if (label) {
          parts.push(label);
          return;
        }
        for (const k of n.childNodes) walk(k);
      };
      walk(c);
      return parts.join(" ");
    }),
  );

const spec: PartSpec = {
  site: "umami",
  screen: "overview",
  part: "metrics-bar",
  lock: LOCK,
  checkout: CHECKOUT,
  viewport: { width: 1440, height: 1700 },
  route: `/websites/${WEBSITE}`,
  ready: CARD,
  open: show,
  pad: 8,
  // The bar, or while its stats load the LoadingPanel column that stands in its place.
  selector: () => SLOT,
  axeSelector: BAR,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Five metrics for the last 24 hours, each with its change on the 24 hours before",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the Views change: only a native title with the raw difference appears, which the screenshot does not show",
      drive: async (page) => {
        await page.locator(CHANGE).nth(2).hover();
      },
    },
    {
      state: "loading",
      variants: ["light", "dark"],
      note: "Stats request held back on load: the bar's slot shows three dots",
      drive: async (page) => {
        await page.route("**/api/websites/*/stats**", () => {
          // Held, never answered: the capture shows the loading slot.
        });
        await page.reload();
        await page
          .locator(`${SLOT} [class*="dot"], ${SLOT} svg`)
          .first()
          .waitFor({ timeout: 15_000 })
          .catch(() => {});
        await page.waitForTimeout(700);
      },
    },
  ],
  notApplicable: {
    focus: "not applicable: nothing in the bar takes focus (the cards are not buttons here)",
    selected: "not applicable: on the overview the cards are not selectable",
    open: "not applicable: the bar is always shown",
    filled: "not applicable: there is no input",
    empty: "not captured: the seed has visits in the range; a website with none shows zeros",
    error: "not captured: it would need a failing server",
    disabled: "not applicable: nothing in the bar is ever disabled",
  },
  keyboard: [
    {
      id: "metrics-grouped",
      check: "Each value is tied to its label (a term and its value, or a named group)",
      run: async (page) => {
        await show(page);
        const info = await page.locator(BAR).evaluate((bar) => ({
          dl: bar.querySelectorAll("dl, dt, dd").length,
          groups: [...bar.querySelectorAll('[role="group"], [role="listitem"], li')].map(
            (g) => g.getAttribute("aria-label") ?? g.getAttribute("aria-labelledby") ?? "",
          ),
          roles: [
            ...new Set([...bar.querySelectorAll("[role]")].map((n) => n.getAttribute("role"))),
          ],
        }));
        const pass = info.dl >= 10 || info.groups.filter(Boolean).length >= 5;
        return {
          pass,
          note: 'the cards are plain divs: a screen reader reads "Visitors 58 13%" as loose text, with nothing tying the number to its label',
          observed: info,
        };
      },
    },
    {
      id: "change-direction-named",
      check: "Each change says in words whether the metric went up or down",
      run: async (page) => {
        await show(page);
        const texts = await cardText(page);
        const pass = texts.every((t) => /\b(up|down|increase|decrease|no change)\b/i.test(t));
        return {
          pass,
          note: `direction is only the arrow's rotation and the pill's colour (svg aria-hidden); a screen reader hears "${texts[0]}"`,
          observed: { texts },
        };
      },
    },
    {
      id: "change-detail-reachable",
      check: "The change's raw difference is available without a pointer",
      run: async (page) => {
        await show(page);
        const info = await page
          .locator(CHANGE)
          .first()
          .evaluate((el) => ({
            title: el.getAttribute("title"),
            tabindex: el.getAttribute("tabindex"),
            text: el.textContent,
          }));
        const texts = await cardText(page);
        const raw = (info.title ?? "").replace(/^-/, "");
        const pass =
          !!raw && texts[0]?.includes(raw) === true && (texts[0] ?? "").split(raw).length > 2;
        return {
          pass,
          note: `the difference (${info.title}) is only a title on a div that never takes focus: a pointer-only tooltip`,
          observed: { ...info, texts },
        };
      },
    },
    {
      id: "no-dead-tab-stops",
      check: "Tab passes over the bar: nothing in it takes focus without doing something",
      run: async (page) => {
        await show(page);
        const stops = await page
          .locator(BAR)
          .evaluate(
            (bar) =>
              [...bar.querySelectorAll<HTMLElement>("*")].filter(
                (n) => n.tabIndex >= 0 && !n.matches("a[href], button, [role=button]"),
              ).length,
          );
        await page
          .locator(BAR)
          .evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
        const seen: string[] = [];
        for (let i = 0; i < 10; i++) {
          await page.keyboard.press("Tab");
          const inBar = await page.evaluate((b) => !!document.activeElement?.closest(b), BAR);
          if (inBar) seen.push((await activeInfo(page)).name);
        }
        const pass = stops === 0 && seen.length === 0;
        return {
          pass,
          note: `${stops} inert tab stops, focus landed in the bar on ${seen.join(", ")}`,
          observed: { stops, seen },
        };
      },
    },
    {
      id: "reduced-motion-static",
      check: "With reduced motion, the values show at once instead of counting up",
      run: async (page) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.reload();
        await page.locator(VALUE).first().waitFor({ timeout: 15_000 });
        const first = await page.locator(VALUE).first().textContent();
        await page.waitForTimeout(1500);
        const later = await page.locator(VALUE).first().textContent();
        const pass = first === later;
        return {
          pass,
          note: `first read "${first}", 1.5 s later "${later}"`,
          observed: { first, later },
        };
      },
    },
  ],
  source: {
    path: "src/components/metrics/MetricCard.tsx",
    component: "MetricCard",
    line: /^export const MetricCard = /,
    tagged: CARD,
  },
  anatomy: [
    { element: "bar", selector: BAR },
    { element: "card", selector: CARD },
    { element: "label", selector: LABEL },
    { element: "value", selector: VALUE },
    { element: "change", selector: CHANGE, trigger: "hover" },
  ],
  flow: {
    name: "tab-past-the-bar",
    frameSelector: '[data-kesai-src="src/app/(main)/websites/[websiteId]/WebsitePage.tsx:20"]',
    framePad: 8,
    steps: [
      {
        key: "Tab",
        note: "Focus the date range",
        run: async (page) => {
          await show(page);
          await page.locator('button[role="combobox"]').last().focus();
        },
        settleMs: 400,
      },
      { key: "Tab", note: "Past the bar: none of its numbers is a stop" },
      { key: "Tab", note: "Into the chart panel" },
    ],
  },
};

if (import.meta.main) await runPart(spec);
