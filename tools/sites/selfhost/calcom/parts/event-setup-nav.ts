/**
 * Cal.com's event type section nav (Event types → Intro call): a column of links, each a title
 * with a one-line summary under it (Basics · 15 mins, Availability · Working hours, …), the
 * current one on a grey fill with a chevron.
 *
 *   cd tools/sites && bun run selfhost/calcom/parts/event-setup-nav.ts
 *
 * Needs the local instance (../up.sh). Following a link only changes the section shown.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { activeInfo, pause, ring, tabUntil } from "./common.ts";

const ROOT = 'nav[data-kesai-src="packages/ui/components/navigation/tabs/VerticalTabs.tsx:32"]';
const LINK = `${ROOT} > a[data-testid^="vertical-tab-"]`;

const ready = async (page: Page) => {
  await page.locator(LINK).first().waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 500);
};

/** The links in order, with their names and current marks. */
const links = (page: Page) =>
  page.locator(LINK).evaluateAll((els) =>
    els.map((el) => ({
      name: (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " "),
      current: el.getAttribute("aria-current"),
      focused: document.activeElement === el,
    })),
  );

const spec: PartSpec = {
  site: "calcom",
  screen: "event-setup",
  part: "event-setup-nav",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/event-types/9101?tabName=setup",
  ready: LINK,
  open: async (page) => {
    await ready(page);
    await page.mouse.move(2, 2);
  },
  pad: 8,
  selector: () => ROOT,
  states: [
    {
      state: "default",
      variants: ["light", "dark"],
      note: "Intro call on Basics: Basics on a grey fill with a chevron; seven more sections below",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over Limits: a lighter grey fill",
      drive: async (page) => {
        await page.locator(`${ROOT} [data-testid="vertical-tab-event_limit_tab_title"]`).hover();
        await pause(page, 300);
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Tab from the page start onto Basics: a ring around the link",
      drive: async (page) => {
        await page.locator("body").focus();
        await tabUntil(page, LINK, 60);
        await pause(page, 200);
      },
    },
    {
      state: "selected",
      variants: ["light", "dark"],
      note: "Availability clicked: the grey fill and chevron move to it",
      drive: async (page) => {
        await page.locator(`${ROOT} [data-testid="vertical-tab-availability"]`).click();
        await page.waitForTimeout(1500);
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    open: "not applicable: the nav is always on the page",
    loading: "not captured: the summaries arrive with the page",
    empty: "not applicable: the sections are fixed",
    error: "not applicable: nothing is entered here",
    filled: "not applicable: no text field",
    disabled: "not applicable: no section is disabled for the host's own event type",
  },
  // Phone: the column is replaced by a row of horizontal tabs, a different element.
  keyboard: [
    {
      id: "nav-named",
      check: "The links sit in a navigation landmark with a name that says what it navigates",
      run: async (page) => {
        await ready(page);
        const name = (await page.locator(ROOT).getAttribute("aria-label")) ?? "";
        const pass = !!name && !/^(tabs|navigation|nav|menu)$/i.test(name.trim());
        return {
          pass,
          note: `the <nav> is named "${name}", which says nothing about what it navigates (the page has a second nav also named "Tabs")`,
          observed: { name },
        };
      },
    },
    {
      id: "current-page-exposed",
      check: "The current section's link carries aria-current",
      run: async (page) => {
        await ready(page);
        const l = await links(page);
        const current = l.filter((x) => x.current && x.current !== "false");
        return {
          pass: current.length === 1,
          note: `${current.length} links marked current`,
          observed: { current: current.map((c) => c.name) },
        };
      },
    },
    {
      id: "links-named",
      check: "Every link has an accessible name",
      run: async (page) => {
        await ready(page);
        const l = await links(page);
        const nameless = l.filter((x) => !x.name).length;
        return {
          pass: l.length > 0 && nameless === 0,
          note: `${nameless} of ${l.length} links unnamed`,
          observed: { names: l.map((x) => x.name) },
        };
      },
    },
    {
      id: "links-tab-order",
      check: "Tab visits every link once, top to bottom",
      run: async (page) => {
        await ready(page);
        await page.locator("body").focus();
        await tabUntil(page, LINK, 60);
        const n = (await links(page)).length;
        const order: number[] = [(await links(page)).findIndex((x) => x.focused)];
        for (let i = 1; i < n; i++) {
          await page.keyboard.press("Tab");
          await pause(page, 60);
          order.push((await links(page)).findIndex((x) => x.focused));
        }
        const now = await activeInfo(page);
        return {
          pass: order.every((v, i) => v === i),
          note: `Tab visited ${order.join(", ")} (ended on ${now.tag} "${now.name}")`,
          observed: { order },
        };
      },
    },
    {
      id: "link-focus-visible",
      check: "The focused link shows a visible focus ring",
      run: async (page) => {
        await ready(page);
        await page.locator("body").focus();
        await tabUntil(page, LINK, 60);
        const on = await ring(page);
        return {
          pass: on,
          note: "no outline or shadow on the focused link",
          observed: { ring: on },
        };
      },
    },
  ],
  source: {
    // The nav's elements come from Cal.com's VerticalTabs in packages/ui, which is MIT; the event
    // type layout (AGPL) places it and gives it its sections, so that is the anchor, tied to the
    // wrapper it renders around the nav.
    path: "apps/web/modules/event-types/components/EventTypeLayout.tsx",
    component: "EventTypeSingleLayout",
    line: /^function EventTypeSingleLayout\(/,
    tagged: 'div[data-kesai-src="apps/web/modules/event-types/components/EventTypeLayout.tsx:299"]',
  },

  anatomy: [
    { element: "nav", selector: ROOT },
    { element: "link-current", selector: `${LINK}[aria-current="page"]` },
    { element: "link", selector: `${LINK}:not([aria-current])`, trigger: "hover" },
    { element: "icon", selector: `${LINK} [data-testid="icon-component"]` },
    { element: "title", selector: `${ROOT} [data-kesai-src$="VerticalTabItem.tsx:87"]` },
    { element: "summary", selector: `${ROOT} [data-kesai-src$="VerticalTabItem.tsx:93"]` },
    { element: "chevron", selector: `${ROOT} [data-testid="chevron-right"]` },
  ],
  flow: {
    name: "tab-through",
    frameSelector: ROOT,
    framePad: 16,
    steps: [
      {
        key: "Tab",
        note: "Tab to Basics",
        run: async (page) => {
          await page.locator("body").focus();
          await tabUntil(page, LINK, 60);
        },
      },
      { key: "Tab", note: "Availability" },
      { key: "Tab", note: "Limits" },
      { key: "Enter", note: "Open Limits", settleMs: 1500 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
