/**
 * Twenty's kanban board (Opportunities → By Stage): a column per stage with its tag and total,
 * cards with the opportunity's fields, and a New row under each column.
 *
 *   cd tools/sites && bun run selfhost/twenty/parts/kanban-board.ts
 *
 * Needs the local instance (../up.sh). See src/partrun.ts for what is written. The keyboard checks
 * are the verify suite's own (tools/verify/src/board.ts), run with the original's adapter. Moving
 * a card by keyboard is always cancelled with Escape, and selecting a card only marks it in this
 * browser: nothing on the instance changes.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { originalAdapter, suiteCheck } from "./suite-check.ts";

const A = originalAdapter("twenty/kanban-board");
const BOARD = A.part;
const CARD = `${BOARD} ${A.item}`;

const show = async (page: Page) => {
  await page.locator(CARD).first().waitFor({ state: "visible", timeout: 20_000 });
  await page.waitForTimeout(800);
};

const suite = (id: string) => suiteCheck(A, id);

const spec: PartSpec = {
  site: "twenty",
  screen: "opportunities",
  part: "kanban-board",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/objects/opportunities",
  ready: CARD,
  open: show,
  pad: 0,
  selector: () => BOARD,
  axeSelector: BOARD,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Five stage columns, fourteen cards, nothing selected",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the Quartzline card (second in Screening)",
      drive: async (page) => {
        await page.locator(CARD).filter({ hasText: "Quartzline" }).first().hover();
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Keyboard focus on the first card (Lumen Harbor partner portal)",
      drive: async (page) => {
        await page.mouse.move(2, 2);
        await page.keyboard.press("Shift");
        await page.locator(CARD).first().focus();
      },
    },
    {
      state: "selected",
      variants: ["light", "dark"],
      note: "The first card's checkbox checked",
      drive: async (page) => {
        const card = page.locator(CARD).first();
        await card.hover();
        await page.waitForTimeout(300);
        await card.locator('[role="checkbox"]').first().click();
        await page.mouse.move(2, 2);
      },
    },
    {
      state: "open",
      variants: ["light", "dark"],
      note: "The New column's menu, opened from its stage tag",
      drive: async (page) => {
        await page.locator(`${BOARD} ${A.expand}`).first().click();
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    filled: "not applicable: the board has no field of its own; cards are edited in their cells",
    empty:
      "not captured: every stage holds cards in the seed; an empty column shows only its New row",
    loading: "not captured: the cards load in under a frame here",
    error: "not captured: it would need a failing server",
    disabled: "not applicable: nothing on the board is disabled",
  },
  keyboard: [
    {
      id: "columns-named",
      check: "Each column is a group named after its stage",
      run: suite("columns-named"),
    },
    {
      id: "cards-reachable",
      check: "Tab from the first column's header reaches every card",
      run: suite("cards-reachable"),
    },
    {
      id: "card-named",
      check: "Each card's accessible name is its record's name",
      run: suite("card-named"),
    },
    {
      id: "card-checkbox-named",
      check: "A card's selection checkbox is named after its record",
      run: suite("card-checkbox-named"),
    },
    {
      id: "card-moves-by-keyboard",
      check:
        "Space picks a focused card up, Arrow Right moves it to the next column, Escape puts it back",
      run: suite("card-moves-by-keyboard"),
    },
    {
      id: "move-announced-by-name",
      check: "Moving a card by keyboard is announced with the card's and column's names",
      run: suite("move-announced-by-name"),
    },
    {
      id: "column-menu-opens",
      check:
        "Enter on a column's stage tag opens its menu with focus inside; Escape closes it and returns focus",
      run: suite("column-menu-opens"),
    },
    {
      id: "card-title-opens",
      check: "Enter on a card's title link opens the record",
      run: suite("card-title-opens"),
    },
    {
      id: "focus-visible",
      check: "Every Tab stop on the board shows a visible focus indicator",
      run: suite("focus-visible"),
    },
  ],
  source: {
    path: "packages/twenty-front/src/modules/object-record/record-board/components/RecordBoard.tsx",
    component: "RecordBoard",
    line: /^export const RecordBoard = /,
    tagged: BOARD,
  },
  anatomy: [
    { element: "board", selector: BOARD },
    {
      element: "column-header",
      selector: `${BOARD} [data-kesai-src*="RecordBoardColumnHeader.tsx"][data-kesai-src$=":214"]`,
    },
    { element: "stage-tag", selector: `${BOARD} ${A.expand}`, trigger: "hover" },
    { element: "column", selector: `${BOARD} ${A.column}` },
    { element: "card", selector: CARD, trigger: "hover" },
    { element: "card-title", selector: `${CARD} a[href]`, trigger: "hover" },
    { element: "card-checkbox", selector: `${CARD} [role="checkbox"]`, trigger: "hover" },
    {
      element: "card-field",
      selector: `${CARD} [data-kesai-src$="RecordInlineCellContainer.tsx:92"]`,
      trigger: "hover",
    },
  ],
  flow: {
    name: "move-card-by-keyboard",
    frameSelector: BOARD,
    framePad: 0,
    steps: [
      {
        key: "Space",
        note: "Focus the first card, then Space picks it up",
        run: async (page) => {
          await page.locator(CARD).first().focus();
        },
        settleMs: 500,
      },
      { key: "ArrowRight", note: "Over the Screening column", settleMs: 600 },
      { key: "ArrowRight", note: "Over the Meeting column", settleMs: 600 },
      { key: "Escape", note: "Cancelled: the card goes back to New", settleMs: 800 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
