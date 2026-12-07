/**
 * Cal.com's event type actions menu (Event types → a row's "…" button): Edit, Duplicate, Embed,
 * Delete.
 *
 *   cd tools/sites && bun run selfhost/calcom/parts/event-type-menu.ts
 *
 * Needs the local instance (../up.sh). No check runs Duplicate or Delete: enter-runs runs Edit,
 * which only navigates.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { menuChecks, pause } from "./common.ts";

const TRIGGER =
  '[data-testid="event-types"] > li:first-child [data-testid="event-type-options-9101"]';
const MENU = '[role="menu"]';
const ITEM = `${MENU} [role="menuitem"]`;

const ready = async (page: Page) => {
  await page.locator(TRIGGER).first().waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 400);
};

const spec: PartSpec = {
  site: "calcom",
  screen: "event-types",
  part: "event-type-menu",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/event-types",
  ready: TRIGGER,
  // Opened with the keyboard, as the verify suite opens a kit: the first row is highlighted.
  open: async (page) => {
    await page.mouse.move(2, 2);
    await page.locator(TRIGGER).first().focus();
    await page.keyboard.press("Enter");
    await page.locator(MENU).waitFor({ state: "visible" });
    await pause(page, 600);
  },
  pad: 12,
  selector: () => MENU,
  states: [
    {
      state: "default",
      variants: ["light", "dark"],
      note: "Enter on Intro call's … button: Edit, Duplicate, Embed, a rule, Delete in red; Edit highlighted",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over Duplicate: a grey row",
      drive: async (page) => {
        await page.locator(ITEM).nth(1).hover();
        await pause(page, 300);
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Arrow Down twice from the keyboard-opened menu: Embed highlighted",
      drive: async (page) => {
        await page.keyboard.press("ArrowDown");
        await pause(page, 200);
        await page.keyboard.press("ArrowDown");
        await pause(page, 300);
      },
    },
  ],
  notApplicable: {
    open: "the menu is the part: default is its open state",
    loading: "not applicable: the rows are static",
    empty: "not applicable: the rows are static",
    error: "not applicable",
    filled: "not applicable: no text field",
    selected: "not applicable: the rows run an action, nothing stays selected",
    disabled: "not captured: no row is disabled for the host's own event type",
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
    // Every element of the open menu is rendered by Cal.com's dropdown in packages/ui, which is
    // MIT; the menu itself (its items, their order and actions) is composed in the AGPL listing
    // view, so that is the anchor, tied to the row's button group around the trigger.
    path: "apps/web/modules/event-types/views/event-types-listing-view.tsx",
    component: "InfiniteEventTypeList",
    line: /^export const InfiniteEventTypeList = /,
    tagged:
      'div[data-kesai-src="apps/web/modules/event-types/views/event-types-listing-view.tsx:601"]',
  },

  anatomy: [
    { element: "menu", selector: MENU, trigger: "open" },
    { element: "item", selector: ITEM, trigger: "hover" },
    { element: "item-icon", selector: `${ITEM} svg` },
    { element: "separator", selector: `${MENU} [role="separator"]` },
    { element: "item-danger", selector: `${ITEM}:last-child` },
  ],
  flow: {
    name: "open-move-close",
    frameSelector: MENU,
    framePad: 24,
    steps: [
      {
        key: "Enter",
        note: "Open from the … button",
        run: async (page) => {
          await page.locator(TRIGGER).first().focus();
          await page.keyboard.press("Enter");
        },
        settleMs: 600,
      },
      { key: "ArrowDown", note: "Duplicate" },
      { key: "ArrowDown", note: "Embed" },
      { key: "ArrowDown", note: "Delete" },
      { key: "ArrowUp", note: "Back to Embed" },
      { key: "Escape", note: "Close: focus back on …", settleMs: 500 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
