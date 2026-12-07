/**
 * Plane's kanban board: the work items layout switched to Board, one column per state with a
 * header (icon, name, count, collapse, add), cards with the same property pills as the list, and
 * "New work item" at the foot of each column. Cards drag between columns with the pointer.
 *
 *   cd tools/sites && bun run selfhost/plane/parts/kanban-board.ts
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { layout, pause, prepare, READY, ROUTE, restoreRow, standingChecks } from "./common.ts";

const BOARD =
  '[data-kesai-src="apps/web/components/issues/issue-layouts/kanban/base-kanban-root.tsx:225"]';
const CARD = `${BOARD} a[href="/fernhill/browse/ORB-17/"]`;

const open = async (page: Page, variant?: Parameters<typeof prepare>[1]) => {
  await prepare(page, variant);
  await layout(page, "Board");
  await page.locator(CARD).first().waitFor({ state: "visible" });
  await pause(page, 1200);
  await page.mouse.move(2, 2);
};

const spec: PartSpec = {
  site: "plane",
  screen: "board",
  part: "kanban-board",
  lock: LOCK,
  checkout: CHECKOUT,
  route: ROUTE,
  ready: READY,
  open,
  pad: 0,
  selector: () => BOARD,
  states: [
    {
      state: "default",
      variants: ["light", "dark"],
      note: "Board layout: Backlog, Todo, In Progress and In Review columns with their cards",
    },
    {
      state: "hover",
      variants: ["light"],
      note: "Pointer over the ORB-17 card: the card's border darkens and its actions show",
      drive: async (page) => {
        await page.locator(CARD).first().hover();
        await pause(page, 400);
      },
    },
    {
      state: "focus",
      variants: ["light"],
      note: "Tab onto the ORB-17 card: a focus ring around it",
      drive: async (page) => {
        await page.locator(`${BOARD} button[aria-label="Add"]`).first().focus();
        await page.keyboard.press("Tab");
        await pause(page, 300);
      },
    },
  ],
  notApplicable: {
    open: "not applicable: the board stands on the page",
    loading: "not captured: the work items are already in the store",
    empty: "not captured: every column in the seed has cards",
    error: "not applicable",
    filled: "not applicable",
    selected: "not applicable",
    disabled: "not applicable",
  },
  keyboard: standingChecks({
    setup: async (page) => {
      await open(page);
    },
    root: BOARD,
    start: `${BOARD} button[aria-label="Collapse group"]`,
    limit: 40,
  }),
  source: {
    path: "apps/web/components/issues/issue-layouts/kanban/base-kanban-root.tsx",
    component: "BaseKanBanRoot",
    line: /^export (const|function) BaseKanBanRoot\b/,
    tagged: BOARD,
  },
  anatomy: [
    { element: "board", selector: BOARD, trigger: "open" },
    {
      element: "column-header",
      selector: `${BOARD} button[aria-label="Collapse group"] >> xpath=../..`,
    },
    { element: "card", selector: CARD, trigger: "hover" },
    { element: "card-id", selector: `${CARD} >> text=ORB-17` },
    { element: "pill", selector: `${CARD} button[aria-label^="State"]`, trigger: "hover" },
  ],
  flow: {
    name: "tab-through-card",
    frameSelector: BOARD,
    framePad: 0,
    steps: [
      {
        key: "Tab",
        note: "From the column's add button, Tab reaches the first card",
        run: async (page) => {
          await layout(page, "Board");
          await page.locator(`${BOARD} button[aria-label="Add"]`).first().focus();
          await page.keyboard.press("Tab");
        },
        settleMs: 500,
      },
      { key: "Tab", note: "Then the card's own actions" },
      { key: "Tab", note: "Then each property pill on the card" },
    ],
  },
};

if (import.meta.main) {
  await runPart(spec);
  await restoreRow();
}
