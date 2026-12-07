/**
 * Umami's filter bar (overview, with filters applied: a chip per filter, Save segment and Clear
 * all), taken all the way.
 *
 *   cd tools/sites && bun run selfhost/umami/parts/filter-bar.ts
 *
 * Needs the local instance (../up.sh). See src/partrun.ts for what is written. The filters are the
 * seed's fictional path on docs.tidepool.example and a country, set in the URL as Umami does.
 */
import type { Page } from "playwright";
import { activeInfo, type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { WEBSITE } from "../session.ts";

const BAR = '[data-kesai-src="src/components/input/FilterBar.tsx:92"]';
const CHIPS = `${BAR} [data-kesai-src="src/components/input/FilterBar.tsx:100"]`;
const CHIP = `${BAR} [data-kesai-src="src/components/input/FilterBar.tsx:225"]`;
const REMOVE = `${CHIP} [data-kesai-src="src/components/input/FilterBar.tsx:253"]`;
const SAVE = `${BAR} [data-kesai-src="src/components/input/FilterBar.tsx:163"]`;
const CLEAR = `${BAR} [data-kesai-src="src/components/input/FilterBar.tsx:209"]`;
const FILTERS = "?path=eq.%2Fguides%2Fsync&country=eq.FR";

const show = async (page: Page) => {
  await page.locator(CHIP).first().waitFor({ state: "visible", timeout: 15_000 });
  await page.waitForTimeout(800);
};

const chipCount = (page: Page) => page.locator(CHIP).count();

/** Tab from the Filter button through the bar: what each stop is. */
const tabThrough = async (page: Page, presses = 6) => {
  await page.getByRole("button", { name: "Filter", exact: true }).focus();
  const seen: { name: string; inBar: boolean; tag: string }[] = [];
  for (let i = 0; i < presses; i++) {
    await page.keyboard.press("Tab");
    const a = await activeInfo(page);
    const inBar = await page.evaluate((b) => !!document.activeElement?.closest(b), BAR);
    seen.push({ name: a.name, tag: a.tag, inBar });
  }
  return seen;
};

const spec: PartSpec = {
  site: "umami",
  screen: "overview",
  part: "filter-bar",
  lock: LOCK,
  checkout: CHECKOUT,
  viewport: { width: 1440, height: 1700 },
  route: `/websites/${WEBSITE}${FILTERS}`,
  ready: CHIP,
  open: show,
  pad: 8,
  selector: () => BAR,
  axeSelector: BAR,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Two filters applied: Path is /guides/sync and Country is France, with Save segment and Clear all",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the Path chip's remove icon: only the cursor changes",
      drive: async (page) => {
        await page.locator(REMOVE).first().hover();
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Keyboard focus on Save segment: a ring around the bookmark button and its tooltip",
      drive: async (page) => {
        await page.mouse.move(2, 2);
        await page.locator(SAVE).focus();
        await page.waitForTimeout(500);
      },
    },
  ],
  notApplicable: {
    open: "not captured: Save segment opens a separate dialog (SegmentEditForm), another part",
    selected: "not applicable: chips are not selectable",
    filled: "not applicable: there is no input in the bar",
    empty: "not applicable: with no filters the bar is not rendered at all",
    loading: "not applicable: the chips come from the URL, nothing loads",
    error: "not applicable: nothing in the bar can fail",
    disabled: "not applicable: nothing in the bar is ever disabled",
  },
  keyboard: [
    {
      id: "filters-listed",
      check: "The applied filters are a list, so their count is announced",
      run: async (page) => {
        await show(page);
        const info = await page.locator(CHIPS).evaluate((el) => ({
          role: el.getAttribute("role") ?? el.tagName.toLowerCase(),
          items: [...el.children].map((c) => c.getAttribute("role") ?? c.tagName.toLowerCase()),
        }));
        const pass = ["list", "ul", "ol"].includes(info.role);
        return {
          pass,
          note: `the chips are divs in a div (${info.role}): nothing says there are ${info.items.length} filters`,
          observed: info,
        };
      },
    },
    {
      id: "filter-remove-reachable",
      check: "Tab reaches each chip's remove control",
      run: async (page) => {
        await show(page);
        const seen = await tabThrough(page);
        const inBar = seen.filter((s) => s.inBar).map((s) => s.name || s.tag);
        const removable = await page
          .locator(REMOVE)
          .evaluateAll((els) => els.filter((e) => (e as HTMLElement).tabIndex >= 0).length);
        return {
          pass: removable >= 2,
          note: `the remove icons are spans with a click handler and no tab stop; Tab in the bar went to ${inBar.join(", ")}`,
          observed: { seen, removable },
        };
      },
    },
    {
      id: "filter-remove-named",
      check: "Each remove control is named for the filter it removes",
      run: async (page) => {
        await show(page);
        const info = await page
          .locator(REMOVE)
          .first()
          .evaluate((el) => ({
            label: el.getAttribute("aria-label"),
            role: el.getAttribute("role"),
            title: el.getAttribute("title"),
          }));
        const pass = /remove/i.test(`${info.label ?? ""} ${info.title ?? ""}`);
        return {
          pass,
          note: "the remove icon has no role and no name (its svg is aria-hidden)",
          observed: info,
        };
      },
    },
    {
      id: "filter-remove-keyboard",
      check: "Enter on a chip's remove control removes that filter",
      run: async (page) => {
        await show(page);
        const before = await chipCount(page);
        await page.locator(REMOVE).first().focus();
        const focused = await page.evaluate(
          (r) => document.activeElement === document.querySelector(r),
          REMOVE,
        );
        await page.keyboard.press("Enter");
        await page.waitForTimeout(1200);
        const after = await chipCount(page);
        return {
          pass: focused && after === before - 1,
          note: `focus on the remove icon ${focused}; chips ${before} → ${after}`,
          observed: { focused, before, after, url: new URL(page.url()).search },
        };
      },
    },
    {
      id: "clear-all-named",
      check: "The clear-all button has an accessible name",
      run: async (page) => {
        await show(page);
        const info = await page.locator(CLEAR).evaluate((el) => ({
          label: el.getAttribute("aria-label"),
          labelledby: el.getAttribute("aria-labelledby"),
          describedby: el.getAttribute("aria-describedby"),
          text: el.textContent?.trim() ?? "",
        }));
        const pass = !!(info.label || info.labelledby || info.text);
        return {
          pass,
          note: 'an icon-only button: its "Clear all" is a tooltip, not its name',
          observed: info,
        };
      },
    },
    {
      id: "clear-all-activates",
      check: "Enter on clear all removes every filter",
      run: async (page) => {
        await show(page);
        await page.locator(CLEAR).focus();
        await page.keyboard.press("Enter");
        await page.waitForTimeout(1200);
        const after = await chipCount(page);
        return {
          pass: after === 0,
          note: `${after} chips left`,
          observed: { after, url: new URL(page.url()).search },
        };
      },
    },
    {
      id: "save-segment-opens",
      check: "Enter on Save segment opens the segment dialog",
      run: async (page) => {
        await show(page);
        await page.locator(SAVE).focus();
        await page.keyboard.press("Enter");
        await page.waitForTimeout(800);
        const dialog = await page.locator('[role="dialog"]').count();
        return {
          pass: dialog > 0,
          note: `${dialog} dialogs open`,
          observed: { dialog },
        };
      },
    },
  ],
  source: {
    path: "src/components/input/FilterBar.tsx",
    component: "FilterBar",
    line: /^export function FilterBar\(/,
    tagged: CHIP,
  },
  anatomy: [
    { element: "bar", selector: BAR },
    { element: "chip", selector: CHIP },
    {
      element: "chip-label",
      selector: `${CHIP} [data-kesai-src="src/components/input/FilterBar.tsx:241"]`,
    },
    {
      element: "chip-operator",
      selector: `${CHIP} [data-kesai-src="src/components/input/FilterBar.tsx:244"]`,
    },
    {
      element: "chip-value",
      selector: `${CHIP} [data-kesai-src="src/components/input/FilterBar.tsx:245"]`,
    },
    { element: "chip-remove", selector: REMOVE, trigger: "hover" },
    { element: "save-segment", selector: SAVE, trigger: "focus" },
    { element: "clear-all", selector: CLEAR, trigger: "focus" },
  ],
  flow: {
    name: "tab-through-filters",
    frameSelector: BAR,
    framePad: 16,
    steps: [
      {
        key: "Tab",
        note: "Focus the date range (it comes before the bar in Tab order)",
        run: async (page) => {
          await show(page);
          await page.locator('button[role="combobox"]').last().focus();
        },
        settleMs: 400,
      },
      { key: "Tab", note: "Save segment: both chips' remove icons were skipped" },
      { key: "Tab", note: "Clear all: read as a bare button, with no name" },
    ],
  },
};

if (import.meta.main) await runPart(spec);
