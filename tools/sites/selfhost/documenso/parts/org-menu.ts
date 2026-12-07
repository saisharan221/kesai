/**
 * Documenso's organisation menu (header → the team name): organisations on the left, the
 * current organisation's teams in the middle, and account links on the right.
 *
 *   cd tools/sites && bun run selfhost/documenso/parts/org-menu.ts
 *
 * Needs the local instance (../up.sh). enter-runs presses the first row, which only navigates.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { TEAM } from "../session.ts";
import { menuChecks, pause } from "./common.ts";

const FILE = "apps/remix/app/components/general/org-menu-switcher.tsx";
const TRIGGER = 'button:has-text("Harbourline Studio"):visible';
const MENU = '[role="menu"]';
const ITEM = `${MENU} [role="menuitem"]`;

const ready = async (page: Page) => {
  await page.locator("table").first().waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 400);
};
const open = async (page: Page) => {
  await ready(page);
  await page.locator(TRIGGER).first().click();
  await page.locator(MENU).first().waitFor({ state: "visible" });
  await pause(page, 500);
  await page.mouse.move(2, 2);
};

const spec: PartSpec = {
  site: "documenso",
  screen: "documents",
  part: "org-menu",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `${TEAM}/documents`,
  ready: "table",
  open,
  pad: 8,
  selector: () => MENU,
  states: [
    {
      state: "default",
      variants: ["light", "dark"],
      note: "The team name pressed: Harbourline Studio's organisation, its team, and account links. No phone capture: the header hides it",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the third row",
      drive: async (page) => {
        await page.locator(ITEM).nth(2).hover();
        await pause(page, 300);
      },
    },
  ],
  notApplicable: {
    open: "the menu is the part: default is its open state",
    focus: "not captured separately: keyboard focus on a row looks like hover",
    selected: "not captured: the current organisation and team are marked in default",
    empty: "not applicable",
    loading: "not applicable",
    error: "not applicable",
    filled: "not applicable",
    disabled: "not applicable",
  },
  keyboard: menuChecks({
    ready,
    focusTrigger: async (page) => {
      await page.locator(TRIGGER).first().focus();
    },
    menu: MENU,
    item: '[role="menuitem"]',
  }),
  source: {
    path: FILE,
    component: "OrgMenuSwitcher",
    line: /^export const OrgMenuSwitcher = /,
    tagged: `${MENU} [data-kesai-src="${FILE}:148"]`,
  },
  anatomy: [
    { element: "menu", selector: MENU },
    { element: "column", selector: `${MENU} [data-kesai-src="${FILE}:148"]` },
    { element: "item", selector: `${ITEM} >> nth=0` },
    { element: "item-hover", selector: `${ITEM} >> nth=2`, trigger: "hover" },
  ],
  flow: {
    name: "open-arrow-escape",
    frameSelector: MENU,
    framePad: 16,
    steps: [
      {
        key: "Enter",
        note: "Open from the team name",
        run: async (page) => {
          await page.locator(TRIGGER).first().focus();
          await page.keyboard.press("Enter");
        },
        settleMs: 600,
      },
      { key: "ArrowDown", note: "Next row" },
      { key: "ArrowDown", note: "Next row" },
      { key: "Escape", note: "Close", settleMs: 400 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
