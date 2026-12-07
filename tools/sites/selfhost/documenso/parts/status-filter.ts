/**
 * Documenso's status filter (documents page → Status): a dashed filter button that opens a list
 * of statuses, each with a tick and a count. Picking one filters the table (and the URL).
 *
 *   cd tools/sites && bun run selfhost/documenso/parts/status-filter.ts
 *
 * Needs the local instance (../up.sh). Nothing is saved: a pick only changes the URL.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { TEAM } from "../session.ts";
import { menuChecks, pause } from "./common.ts";

const FILE = "apps/remix/app/components/general/filter-pill.tsx";
const TRIGGER = 'button:has-text("Status")';
/** The open list (a popover holding a command list); CSS only. */
const POP = '[role="dialog"]:has([cmdk-list])';
const ITEM = `${POP} [cmdk-item]`;

const ready = async (page: Page) => {
  await page.locator("table").first().waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 400);
};
const open = async (page: Page) => {
  await ready(page);
  await page.locator(TRIGGER).first().click();
  await page.locator(POP).first().waitFor({ state: "visible" });
  await pause(page, 500);
  await page.mouse.move(2, 2);
};

const spec: PartSpec = {
  site: "documenso",
  screen: "documents",
  part: "status-filter",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `${TEAM}/documents`,
  ready: "table",
  open,
  pad: 8,
  selector: () => POP,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Status pressed: Inbox, Pending, Completed, Canceled, Draft, Rejected and Expired, each with its count",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over Completed. The arrows can't move this highlight: focus lands on the popover, not the list",
      drive: async (page) => {
        await page.locator(ITEM).filter({ hasText: "Completed" }).first().hover();
        await pause(page, 300);
      },
    },
  ],
  notApplicable: {
    open: "the list is the part: default is its open state",
    selected: "not applicable: a pick closes the list and filters the table",
    focus: "not captured: focus lands on the popover itself, which shows no ring",
    empty: "not applicable: the statuses are fixed",
    loading: "not captured: the counts arrive with the page",
    error: "not applicable",
    filled: "not applicable: no search field",
    disabled: "not applicable",
  },
  keyboard: menuChecks({
    ready,
    focusTrigger: async (page) => {
      await page.locator(TRIGGER).first().focus();
    },
    menu: POP,
    item: "[cmdk-item]",
  }),
  source: {
    path: FILE,
    component: "FilterPill",
    line: /^export const FilterPill = /,
    tagged: `${POP} [data-kesai-src="${FILE}:167"]`,
  },
  anatomy: [
    { element: "list", selector: POP },
    { element: "row", selector: `${ITEM} >> nth=0` },
    { element: "row-hover", selector: `${ITEM} >> nth=2`, trigger: "hover" },
    { element: "count", selector: `${POP} [data-kesai-src="${FILE}:167"] >> nth=0` },
  ],
  flow: {
    name: "open-arrow-enter",
    frameSelector: POP,
    framePad: 16,
    steps: [
      {
        key: "Enter",
        note: "Open from the Status button",
        run: async (page) => {
          await page.locator(TRIGGER).first().focus();
          await page.keyboard.press("Enter");
        },
        settleMs: 600,
      },
      { key: "ArrowDown", note: "Next status" },
      { key: "ArrowDown", note: "Next status" },
      { key: "Escape", note: "Close", settleMs: 400 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
