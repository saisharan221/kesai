/**
 * Formbricks' survey options menu (Surveys → a row's kebab button): edit, rename, preview,
 * duplicate, change status, copy to, copy link, export, delete and archive.
 *
 *   cd tools/sites && bun run selfhost/formbricks/parts/survey-actions.ts
 *
 * Needs the local instance (../up.sh). Nothing is changed: the only row a check runs is Edit,
 * which opens the editor.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { menuChecks, pause } from "./common.ts";
import { W } from "./ids.ts";

// The second row: Quarterly NPS.
const TRIGGER = 'table tbody tr:nth-child(2) button[aria-label="Open options"]';
const MENU = '[role="menu"]:has([data-testid="duplicate-survey"])';
const ITEM = '[role="menuitem"]';
const row = (inner: string) => `${MENU} ${ITEM}:has(${inner})`;

const ready = async (page: Page) => {
  await page.locator(TRIGGER).waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 400);
};

const spec: PartSpec = {
  site: "formbricks",
  screen: "surveys",
  part: "survey-actions",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `${W}/surveys`,
  ready: TRIGGER,
  open: async (page) => {
    await ready(page);
    await page.locator(TRIGGER).click();
    await page.locator(MENU).waitFor({ state: "visible" });
    await pause(page, 500);
    await page.mouse.move(2, 2);
    await pause(page, 200);
  },
  pad: 8,
  selector: () => MENU,
  states: [
    {
      state: "default",
      variants: ["light"],
      note: "Opened by pointer on Quarterly NPS: ten rows, no row highlighted",
    },
    {
      state: "hover",
      variants: ["light"],
      note: "Pointer over Duplicate: the row turns grey",
      drive: async (page) => {
        await page.locator(row('[data-testid="duplicate-survey"]')).hover();
        await pause(page, 300);
      },
    },
    {
      state: "focus",
      variants: ["light"],
      note: "Opened with Enter on the kebab button, then Arrow Down twice: Rename highlighted",
      drive: async (page) => {
        await page.keyboard.press("Escape");
        await pause(page, 400);
        await page.locator(TRIGGER).focus();
        await page.keyboard.press("Enter");
        await page.locator(MENU).waitFor({ state: "visible" });
        await pause(page, 300);
        await page.keyboard.press("ArrowDown");
        await pause(page, 300);
      },
    },
  ],
  notApplicable: {
    open: "Change status and Export open sub-menus beside the menu, outside its box: not captured",
    selected: "not applicable: menu rows run an action, nothing stays selected",
    filled: "not applicable",
    empty: "not applicable",
    disabled: "every row is enabled for the owner",
    loading: "not captured: no row was run",
    error: "not applicable",
  },
  keyboard: menuChecks({
    ready,
    focusTrigger: async (page) => {
      await page.locator(TRIGGER).focus();
    },
    menu: MENU,
    item: ITEM,
  }),
  source: {
    path: "apps/web/modules/survey/list/components/survey-dropdown-menu.tsx",
    component: "SurveyDropDownMenu",
    line: /^export const SurveyDropDownMenu = /,
    tagged: `${MENU} [data-kesai-src^="apps/web/modules/survey/list/components/survey-dropdown-menu.tsx"]`,
  },
  anatomy: [
    { element: "menu", selector: MENU, trigger: "open" },
    { element: "row", selector: row('a[href$="/edit"]') },
    { element: "row-hover", selector: row('[data-testid="duplicate-survey"]'), trigger: "hover" },
    { element: "row-icon", selector: `${row('a[href$="/edit"]')} svg` },
    { element: "submenu-row", selector: `${MENU} [data-testid="survey-status-submenu"]` },
    { element: "archive", selector: `${MENU} ${ITEM}:last-child` },
    { element: "trigger", selector: TRIGGER },
  ],
  flow: {
    name: "open-arrows-escape",
    frameSelector: MENU,
    framePad: 24,
    steps: [
      {
        key: "Enter",
        note: "Open from the kebab button",
        run: async (page) => {
          await page.locator(TRIGGER).focus();
          await page.keyboard.press("Enter");
        },
        settleMs: 900,
      },
      { key: "ArrowDown", note: "Next row" },
      { key: "ArrowDown", note: "And the next" },
      { key: "Escape", note: "Close", settleMs: 700 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
