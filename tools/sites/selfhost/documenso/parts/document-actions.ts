/**
 * Documenso's document actions menu (documents table → a row's ⋯): Action, Edit, Rename,
 * Download, Duplicate, Save as Template, Move to Folder, Delete, then Share, Signing Links and
 * Share Signing Card.
 *
 *   cd tools/sites && bun run selfhost/documenso/parts/document-actions.ts
 *
 * Needs the local instance (../up.sh). enter-runs presses the first row (Action), which only
 * navigates to the draft's editor.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { TEAM } from "../session.ts";
import { menuChecks, pause } from "./common.ts";

const FILE = "apps/remix/app/components/tables/documents-table-action-dropdown.tsx";
const TRIGGER = "table tbody tr >> nth=0 >> button >> nth=-1";
const MENU = '[role="menu"]';
const ITEM = `${MENU} [role="menuitem"]`;

const ready = async (page: Page) => {
  await page.locator("table").first().waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 400);
};
const open = async (page: Page) => {
  await ready(page);
  await page.locator(TRIGGER).click();
  await page.locator(MENU).first().waitFor({ state: "visible" });
  await pause(page, 500);
  await page.mouse.move(2, 2);
};

const spec: PartSpec = {
  site: "documenso",
  screen: "documents",
  part: "document-actions",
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
      variants: ["light", "dark", "phone"],
      note: "The first row's ⋯ pressed (Venue hire agreement, a draft): nine actions in two groups",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over Duplicate",
      drive: async (page) => {
        await page.locator(ITEM).filter({ hasText: "Duplicate" }).first().hover();
        await pause(page, 300);
      },
    },
  ],
  notApplicable: {
    open: "the menu is the part: default is its open state",
    focus: "not captured separately: keyboard focus on a row looks like hover",
    selected: "not applicable: no row stays chosen",
    empty: "not applicable",
    loading: "not applicable",
    error: "not applicable",
    filled: "not applicable",
    disabled: "not captured: some actions turn off for documents in other states",
  },
  keyboard: menuChecks({
    ready,
    focusTrigger: async (page) => {
      await page.locator(TRIGGER).focus();
    },
    menu: MENU,
    item: '[role="menuitem"]',
  }),
  source: {
    path: FILE,
    component: "DocumentsTableActionDropdown",
    line: /^export const DocumentsTableActionDropdown = /,
    tagged: `${MENU} [data-kesai-src="${FILE}:161"]`,
  },
  anatomy: [
    { element: "menu", selector: MENU },
    { element: "label", selector: `${MENU} [data-kesai-src="${FILE}:161"]` },
    { element: "item", selector: `${ITEM} >> nth=1` },
    { element: "item-hover", selector: `${ITEM} >> nth=4`, trigger: "hover" },
    { element: "danger", selector: `${ITEM}:has-text("Delete")` },
    { element: "separator", selector: `${MENU} [role="separator"] >> nth=0` },
  ],
  flow: {
    name: "open-arrow-escape",
    frameSelector: MENU,
    framePad: 16,
    steps: [
      {
        key: "Enter",
        note: "Open from the row's ⋯ (an unnamed button)",
        run: async (page) => {
          await page.locator(TRIGGER).focus();
          await page.keyboard.press("Enter");
        },
        settleMs: 600,
      },
      { key: "ArrowDown", note: "Next action" },
      { key: "ArrowDown", note: "Next action" },
      { key: "Escape", note: "Close, focus back on ⋯", settleMs: 400 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
