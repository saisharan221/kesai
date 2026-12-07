/**
 * Twenty's navigation drawer (the left sidebar on Companies): the workspace switcher with Search
 * and Collapse buttons, the Home / AI / Settings tabs, and the Workspace list of objects with two
 * collapsible groups.
 *
 *   cd tools/sites && bun run selfhost/twenty/parts/navigation-drawer.ts
 *
 * Needs the local instance (../up.sh). See src/partrun.ts for what is written. The keyboard checks
 * are the verify suite's own (tools/verify/src/nav.ts), run with the original's adapter, so the
 * capture and a kit's run answer the same question. Opening a group or the workspace menu changes
 * nothing on the instance.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { originalAdapter, suiteCheck } from "./suite-check.ts";

const A = originalAdapter("twenty/navigation-drawer");
const DRAWER = A.part;
const ITEM = `${DRAWER} ${A.item}`;

const show = async (page: Page) => {
  await page.locator(ITEM).first().waitFor({ state: "visible", timeout: 20_000 });
  await page.waitForTimeout(800);
};

const suite = (id: string) => suiteCheck(A, id);

const spec: PartSpec = {
  site: "twenty",
  screen: "companies",
  part: "navigation-drawer",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/objects/companies",
  ready: ITEM,
  open: show,
  pad: 0,
  selector: () => DRAWER,
  axeSelector: DRAWER,
  states: [
    {
      state: "default",
      variants: ["light", "dark"],
      note: "Workspace list with Companies as the current page, both groups collapsed",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the People link",
      drive: async (page) => {
        await page.locator(ITEM).filter({ hasText: "People" }).first().hover();
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Tab from the page start until keyboard focus reaches the first link (Companies)",
      drive: async (page) => {
        await page.mouse.move(2, 2);
        for (let i = 0; i < 12; i++) {
          await page.keyboard.press("Tab");
          const on = await page.evaluate((s) => !!document.activeElement?.closest(s), ITEM);
          if (on) break;
        }
      },
    },
    {
      state: "open",
      variants: ["light", "dark"],
      note: "The Automations group clicked open (its child links shown)",
      drive: async (page) => {
        await page.locator(`${DRAWER} ${A.expand}`).first().click();
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    selected:
      "shown in default: the current page (Companies) is the selected row; another page is another route",
    filled: "not applicable: the drawer has no field",
    empty: "not applicable: the Workspace list always holds the standard objects",
    loading: "not captured: the list renders with the app shell, in under a frame here",
    error: "not captured: it would need a failing server",
    disabled: "not applicable: nothing in the drawer is disabled",
  },
  keyboard: [
    {
      id: "nav-landmark",
      check: "The drawer is a named navigation landmark",
      run: suite("nav-landmark"),
    },
    {
      id: "current-page-marked",
      check: "Exactly one link, the current page's, carries aria-current",
      run: suite("current-page-marked"),
    },
    {
      id: "nav-links-reachable",
      check: "Tab from the page start reaches every link and group in the drawer",
      run: suite("nav-links-reachable"),
    },
    {
      id: "enter-follows-link",
      check: "Enter on a focused link goes to its page",
      run: suite("enter-follows-link"),
    },
    {
      id: "group-expands",
      check: "Enter on a collapsed group opens it and shows its links; Enter again closes it",
      run: suite("group-expands"),
    },
    {
      id: "switcher-opens",
      check:
        "Enter on the workspace switcher opens its menu; Escape closes it and leaves focus on the switcher",
      run: suite("switcher-opens"),
    },
    {
      id: "controls-named",
      check: "Every control in the drawer (links, icon buttons, resize handle) has a name",
      run: suite("controls-named"),
    },
    {
      id: "focus-visible",
      check: "Every Tab stop in the drawer shows a visible focus indicator",
      run: suite("focus-visible"),
    },
  ],
  source: {
    path: "packages/twenty-front/src/modules/ui/navigation/navigation-drawer/components/NavigationDrawer.tsx",
    component: "NavigationDrawer",
    line: /^export const NavigationDrawer = /,
    tagged: `${DRAWER} [data-kesai-src*="NavigationDrawer.tsx:"]`,
  },
  anatomy: [
    { element: "drawer", selector: DRAWER },
    {
      element: "workspace-switcher",
      selector: `${DRAWER} ${A.switcher}`,
      trigger: "hover",
    },
    {
      element: "header-button",
      selector: `${DRAWER} button[aria-label="Search"], ${DRAWER} button[aria-label="Collapse sidebar"]`,
      trigger: "hover",
    },
    {
      element: "tab",
      selector: `${DRAWER} [role="group"][aria-label="Navigation modes"] button`,
      trigger: "hover",
    },
    {
      element: "section-title",
      selector: `${DRAWER} [data-kesai-src*="NavigationDrawerSectionTitle.tsx"]`,
    },
    { element: "link", selector: ITEM, trigger: "hover" },
    { element: "resize-handle", selector: `${DRAWER} [role="separator"]` },
  ],
  flow: {
    name: "tab-through-drawer",
    frameSelector: DRAWER,
    framePad: 0,
    steps: [
      {
        key: "Tab",
        note: "From the page start: the workspace switcher",
        run: async (page) => {
          await page.mouse.move(2, 2);
        },
        settleMs: 400,
      },
      { key: "Tab", note: "Search" },
      { key: "Tab", note: "Collapse sidebar" },
      { key: "Tab", note: "The resize handle or the Home tab" },
      { key: "Tab", note: "The next tab" },
    ],
  },
};

if (import.meta.main) await runPart(spec);
