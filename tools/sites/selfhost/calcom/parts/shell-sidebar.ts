/**
 * Cal.com's app sidebar (every signed-in page): the user menu and search at the top, then the main
 * links (Event types, Bookings with its unconfirmed count, Availability, …), the current one on a
 * grey fill.
 *
 *   cd tools/sites && bun run selfhost/calcom/parts/shell-sidebar.ts
 *
 * Needs the local instance (../up.sh). Following a link only changes the page.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { activeInfo, pause, ring, tabUntil } from "./common.ts";

const ASIDE = 'aside[data-kesai-src="apps/web/modules/shell/SideBar.tsx:81"]';
const ROOT = `${ASIDE} nav[data-kesai-src="apps/web/modules/shell/navigation/Navigation.tsx:234"]`;
// The top-level items: links, and the buttons that expand Apps and Insights.
const LINK = `${ROOT} > :is(a, button)`;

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
  screen: "event-types",
  part: "shell-sidebar",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/event-types",
  ready: LINK,
  open: async (page) => {
    await ready(page);
    await page.mouse.move(2, 2);
  },
  pad: 8,
  selector: () => ASIDE,
  states: [
    {
      state: "default",
      variants: ["light", "dark"],
      note: "On Event types: its link on a grey fill; Bookings shows 2 unconfirmed",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over Availability: a grey fill",
      drive: async (page) => {
        await page.locator(`${ROOT} > a[aria-label="Availability"]`).hover();
        await pause(page, 300);
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Tab from the page start onto Event types: a ring around the link",
      drive: async (page) => {
        await page.locator("body").focus();
        await tabUntil(page, LINK, 60);
        await pause(page, 200);
      },
    },
    {
      state: "open",
      variants: ["light", "dark"],
      note: "Apps clicked: App store and Installed apps unfold under it",
      drive: async (page) => {
        await page.locator(`${ROOT} > button[aria-label="Apps"]`).click();
        await page.waitForTimeout(800);
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    loading: "not captured: the count badge arrives with the page",
    empty: "not applicable: the links are fixed",
    error: "not applicable: nothing is entered here",
    filled: "not applicable: no text field",
    selected: "following a link loads another page, where that link is the current one",
    disabled: "not applicable: no link is disabled",
  },
  // Phone: the column is replaced by a bottom bar, a different element.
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
          note: name
            ? `the <nav> is named "${name}", which says nothing about what it navigates`
            : 'the <nav> has no name, so it is announced as plain "navigation" beside the page\'s other navs',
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
      check: "Tab visits every top-level link once, top to bottom, and nothing hidden",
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
    path: "apps/web/modules/shell/navigation/Navigation.tsx",
    component: "Navigation",
    line: /^export const Navigation = \(/,
    tagged: ROOT,
  },
  anatomy: [
    { element: "sidebar", selector: ASIDE },
    { element: "user-menu", selector: `${ASIDE} [data-testid="user-dropdown-trigger-button"]` },
    { element: "search", selector: `${ASIDE} [data-kesai-src$="Kbar.tsx:379"]`, trigger: "hover" },
    { element: "nav", selector: ROOT },
    { element: "link-current", selector: `${ROOT} > a[aria-current="page"]` },
    { element: "link", selector: `${ROOT} > a:not([aria-current])`, trigger: "hover" },
    { element: "badge", selector: `${ROOT} > a[aria-label="Bookings"] a` },
    { element: "group-toggle", selector: `${ROOT} > button` },
  ],
  flow: {
    name: "tab-through",
    frameSelector: ROOT,
    framePad: 16,
    steps: [
      {
        key: "Tab",
        note: "Tab to Event types",
        run: async (page) => {
          await page.locator("body").focus();
          await tabUntil(page, LINK, 60);
        },
      },
      { key: "Tab", note: "Bookings" },
      { key: "Tab", note: "Its count badge, a second link inside the first" },
      { key: "Tab", note: "Availability" },
    ],
  },
};

if (import.meta.main) await runPart(spec);
