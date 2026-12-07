/**
 * Cal.com's bookings status switch (Bookings → Upcoming, Unconfirmed, Recurring, Past, Canceled):
 * a segmented row of five options; picking one shows that list.
 *
 *   cd tools/sites && bun run selfhost/calcom/parts/bookings-tabs.ts
 *
 * Needs the local instance (../up.sh). Picking a tab only changes the list shown.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { activeInfo, focusedName, pause, ring, tabUntil } from "./common.ts";

const ROOT = '[role="group"]:has(> [data-testid="upcoming"][role="radio"])';
const TAB = `${ROOT} > [role="radio"]`;
const ON = `${TAB}[aria-checked="true"]`;

const ready = async (page: Page) => {
  await page.locator(ON).waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 500);
};

/** The tab with focus, by its text, or null when focus is elsewhere. */
const focusedTab = (page: Page) =>
  page.evaluate((root) => {
    const el = document.activeElement;
    return el && document.querySelector(root)?.contains(el) ? (el.textContent ?? "").trim() : null;
  }, ROOT);

const activeTab = (page: Page) =>
  page
    .locator(ON)
    .first()
    .textContent()
    .then((t) => (t ?? "").trim());

const spec: PartSpec = {
  site: "calcom",
  screen: "bookings",
  part: "bookings-tabs",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/bookings/upcoming",
  ready: ON,
  open: async (page) => {
    await ready(page);
    await page.mouse.move(2, 2);
  },
  pad: 8,
  selector: () => ROOT,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Upcoming picked: a white raised segment in a grey track",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over Past: its label darkens",
      drive: async (page) => {
        await page.locator(`${ROOT} [data-testid="past"]`).hover();
        await pause(page, 300);
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Tab from the page start onto Upcoming: a ring around the segment",
      drive: async (page) => {
        await page.locator("body").focus();
        await tabUntil(page, TAB, 40);
      },
    },
    {
      state: "selected",
      variants: ["light", "dark", "phone"],
      note: "Unconfirmed clicked: the raised segment moves to it and the list shows the two unconfirmed bookings",
      drive: async (page) => {
        await page.locator(`${ROOT} [data-testid="unconfirmed"]`).click();
        await page.waitForTimeout(1200);
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    open: "not applicable: the switch is always on the page",
    loading: "not captured: the list below loads, not the switch",
    empty: "not applicable: the five options are fixed",
    error: "not applicable: nothing is entered here",
    filled: "not applicable: no text field",
    disabled: "not applicable: no option is ever disabled",
  },
  keyboard: [
    {
      id: "tab-reaches-active-tool",
      check: "Tab reaches the picked option first",
      run: async (page) => {
        await ready(page);
        await page.locator(`${ROOT} [data-testid="past"]`).click();
        await page.waitForTimeout(1000);
        await page.locator("body").focus();
        await page.mouse.move(2, 2);
        await tabUntil(page, TAB, 40);
        const focused = await focusedTab(page);
        const on = await activeTab(page);
        return {
          pass: focused === on,
          note: `Tab reached "${focused}" while "${on}" is picked`,
          observed: { focused, on },
        };
      },
    },
    {
      id: "one-tab-stop",
      check: "The options are one Tab stop",
      run: async (page) => {
        await ready(page);
        await page.locator("body").focus();
        await tabUntil(page, TAB, 40);
        const from = await focusedTab(page);
        await page.keyboard.press("Tab");
        await pause(page);
        const to = await focusedTab(page);
        const now = await activeInfo(page);
        return {
          pass: to === null,
          note: `Tab from "${from}" went to "${to}": each option is its own Tab stop`,
          observed: { from, to, now },
        };
      },
    },
    {
      id: "arrow-moves",
      check: "Arrow Right moves to the next option and picks it",
      run: async (page) => {
        await ready(page);
        await page.locator("body").focus();
        await tabUntil(page, TAB, 40);
        const from = await focusedTab(page);
        await page.keyboard.press("ArrowRight");
        await page.waitForTimeout(1200);
        const to = await focusedTab(page);
        const on = await activeTab(page);
        return {
          pass: !!to && to !== from && on === to,
          note: `Arrow Right moved focus from "${from}" to "${to}"; the picked option is "${on}"`,
          observed: { from, to, on, url: page.url() },
        };
      },
    },
    {
      id: "group-named",
      check: "The options sit in a named radio group",
      run: async (page) => {
        await ready(page);
        const o = await page.locator(ROOT).evaluate((g) => ({
          role: g.getAttribute("role"),
          label: g.getAttribute("aria-label") ?? "",
          labelledby: g.getAttribute("aria-labelledby") ?? "",
        }));
        const pass = (o.role === "radiogroup" || o.role === "group") && !!(o.label || o.labelledby);
        return {
          pass,
          note: `role "${o.role}" with ${o.label || o.labelledby ? "a name" : "no name"}: a screen reader hears "group" and nothing says what it switches`,
          observed: o,
        };
      },
    },
    {
      id: "tools-named",
      check: "Every option has an accessible name",
      run: async (page) => {
        await ready(page);
        const names: string[] = [];
        for (const id of ["upcoming", "unconfirmed", "recurring", "past", "cancelled"]) {
          await page.locator(`${ROOT} [data-testid="${id}"]`).focus();
          names.push(await focusedName(page));
        }
        return {
          pass: names.every(Boolean),
          note: `names: ${names.join(", ")}`,
          observed: { names },
        };
      },
    },
    {
      id: "focus-visible",
      check: "The focused option shows a visible focus ring",
      run: async (page) => {
        await ready(page);
        await page.locator("body").focus();
        await tabUntil(page, TAB, 40);
        const on = await ring(page);
        return { pass: on, note: "no ring on the focused option", observed: { ring: on } };
      },
    },
  ],
  source: {
    path: "apps/web/modules/bookings/components/BookingListContainer.tsx",
    component: "BookingListInner",
    line: /^\s+<ToggleGroup$/,
    tagged: '[data-kesai-src="apps/web/modules/bookings/components/BookingListContainer.tsx:166"]',
  },
  anatomy: [
    { element: "track", selector: ROOT },
    { element: "option", selector: `${TAB}[aria-checked="false"]`, trigger: "hover" },
    { element: "option-on", selector: ON },
  ],
  flow: {
    name: "tab-arrow",
    frameSelector: ROOT,
    framePad: 16,
    steps: [
      {
        key: "Tab",
        note: "Tab to Upcoming",
        run: async (page) => {
          await page.locator("body").focus();
          await tabUntil(page, TAB, 40);
        },
      },
      { key: "ArrowRight", note: "Arrow Right", settleMs: 1200 },
      { key: "ArrowRight", note: "And again", settleMs: 1200 },
      { key: "Tab", note: "Tab leaves the options" },
    ],
  },
};

if (import.meta.main) await runPart(spec);
