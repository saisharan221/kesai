/**
 * Edit prices: the admin's DataGrid, a spreadsheet of the product's variants (rows) by currency
 * and region (columns). Arrow keys move the active cell, Enter edits it, typing replaces it.
 *
 *   cd tools/sites && bun run selfhost/medusa/parts/price-grid.ts
 *
 * Needs the local instance (../up.sh). Ashby Tea Towel's twelve variants. Nothing is saved: edits
 * are cancelled or the page is dropped.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { pause, productId } from "./common.ts";

/** The modal on top (the product page renders its child route twice; see create-product.ts). */
const DIALOG = '[role="dialog"]:not(:has(~ [role="dialog"]))';
const GRID = `${DIALOG} [role="grid"]`;
const CELL = `${GRID} [role="gridcell"]`;
const SRC = "packages/admin/dashboard/src/components/data-grid/components/data-grid-root.tsx";

/** The active cell: the grid cell holding keyboard focus. */
const active = (page: Page) =>
  page.evaluate(() => {
    const cell = document.activeElement?.closest('[role="gridcell"]') as HTMLElement | null;
    return cell
      ? {
          row: Number(cell.dataset.rowIndex),
          col: Number(cell.dataset.columnIndex),
          text:
            (cell.querySelector("input") as HTMLInputElement | null)?.value ||
            cell.textContent?.trim() ||
            "",
        }
      : null;
  });

/** The grid loads with its first price cell active. */
async function open(page: Page) {
  await page.locator(CELL).first().waitFor();
  await pause(page, 800);
}

/** A cell's shown value: its input's value when it has one (prices are inputs), else its text. */
const cellText = (page: Page, row: number, col: number) =>
  page
    .locator(`${CELL}[data-row-index="${row}"][data-column-index="${col}"]`)
    .evaluate((el) =>
      ((el.querySelector("input") as HTMLInputElement | null)?.value || el.textContent || "")
        .replace(/\s+/g, " ")
        .trim(),
    );

const spec: PartSpec = {
  site: "medusa",
  screen: "product",
  part: "price-grid",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `/products/${productId()}/prices`,
  ready: CELL,
  open,
  pad: 0,
  selector: () => GRID,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Every variant's price in EUR, GBP and the Europe region; the first price cell active",
    },
    {
      state: "selected",
      variants: ["light", "dark"],
      note: "Arrow Down ×3: the active cell moves to Moss / Single",
      drive: async (page) => {
        for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowDown");
      },
    },
    {
      state: "filled",
      variants: ["light", "dark"],
      note: 'Enter, then typed "16.50": the cell in edit mode',
      drive: async (page) => {
        await page.keyboard.press("Enter");
        await pause(page, 200);
        await page.keyboard.press("ControlOrMeta+a");
        await page.keyboard.type("16.50");
      },
    },
  ],
  notApplicable: {
    hover: "not captured: cells don't change under the pointer",
    focus: "the default state is keyboard focus on the first price cell",
    open: "not applicable",
    loading: "not captured: the prices arrive before the grid paints",
    empty: "not applicable",
    error: "not captured: a price that isn't a number is refused on Save",
    disabled: "not applicable: the Title column is read-only, shown greyed",
  },
  keyboard: [
    {
      id: "grid-named",
      check: "The grid has an accessible name",
      run: async (page) => {
        await open(page);
        const o = await page.locator(GRID).evaluate((el) => ({
          label: el.getAttribute("aria-label"),
          labelledby: el.getAttribute("aria-labelledby"),
        }));
        return {
          pass: !!(o.label || o.labelledby),
          note: "role=grid with no aria-label or aria-labelledby: announced as an unnamed grid",
          observed: o,
        };
      },
    },
    {
      id: "arrows-move",
      check: "Arrow keys move the active cell",
      run: async (page) => {
        await open(page);
        const from = await active(page);
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("ArrowRight");
        await pause(page, 200);
        const to = await active(page);
        return {
          pass: !!from && !!to && to.row === from.row + 1 && to.col === from.col + 1,
          note: `active cell ${JSON.stringify(from)} → ${JSON.stringify(to)}`,
          observed: { from, to },
        };
      },
    },
    {
      id: "enter-edits",
      check: "Enter edits the active cell; typing changes it",
      run: async (page) => {
        await open(page);
        const a = await active(page);
        await page.keyboard.press("Enter");
        await pause(page, 200);
        const editing = await page.evaluate(() => document.activeElement?.tagName === "INPUT");
        await page.keyboard.press("ControlOrMeta+a");
        await page.keyboard.type("16.50");
        await page.keyboard.press("Enter");
        await pause(page, 300);
        const after = a ? await cellText(page, a.row, a.col) : "";
        return {
          pass: editing && after.includes("16.50"),
          note: `editing ${editing}; cell now "${after}"`,
          observed: { editing, after },
        };
      },
    },
    {
      id: "escape-cancels-edit",
      check: "Escape while editing restores the cell",
      run: async (page) => {
        await open(page);
        const a = await active(page);
        const before = a ? await cellText(page, a.row, a.col) : "";
        await page.keyboard.press("Enter");
        await page.keyboard.press("ControlOrMeta+a");
        await page.keyboard.type("99");
        await page.keyboard.press("Escape");
        await pause(page, 300);
        const after = a ? await cellText(page, a.row, a.col) : "";
        const stillOpen = await page.locator(GRID).isVisible();
        return {
          pass: stillOpen && after === before,
          note: `"${before}" → "${after}"${stillOpen ? "" : "; Escape closed the whole modal"}`,
          observed: { before, after, stillOpen },
        };
      },
    },
    {
      id: "indices-valid",
      check: "Row and column positions are exposed from 1",
      run: async (page) => {
        await open(page);
        const o = await page.locator(CELL).evaluateAll((els) => ({
          minRow: Math.min(...els.map((e) => Number(e.getAttribute("aria-rowindex")))),
          minCol: Math.min(...els.map((e) => Number(e.getAttribute("aria-colindex")))),
        }));
        return {
          pass: o.minRow >= 1 && o.minCol >= 1,
          note: `aria-rowindex starts at ${o.minRow} and aria-colindex at ${o.minCol}; both must start at 1, so a screen reader reports the wrong row`,
          observed: o,
        };
      },
    },
    {
      id: "active-cell-announced",
      check: "The active cell's value reaches assistive technology",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("ArrowDown");
        await pause(page, 200);
        const o = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement;
          const cell = el.closest('[role="gridcell"]');
          return {
            focusedIsCell: el === cell,
            focusedRole: el.getAttribute("role"),
            focusedLabel: el.getAttribute("aria-label"),
            activedescendant: el.getAttribute("aria-activedescendant"),
            cellText:
              (cell?.querySelector("input") as HTMLInputElement | null)?.value ||
              cell?.textContent?.trim() ||
              "",
          };
        });
        return {
          pass: o.focusedIsCell || !!o.focusedLabel || !!o.activedescendant,
          note: `focus sits on an unnamed div inside the cell (role ${o.focusedRole ?? "none"}), not the gridcell: "${o.cellText}" isn't announced as a cell`,
          observed: o,
        };
      },
    },
  ],
  source: {
    path: SRC,
    component: "DataGridRoot",
    line: /^export const DataGridRoot = /,
    tagged: `${GRID}, ${GRID} [data-kesai-src^="packages/admin/dashboard/src/components/data-grid/"]`,
  },
  anatomy: [
    { element: "grid", selector: GRID },
    { element: "column-header", selector: `${GRID} [role="columnheader"] >> nth=1` },
    { element: "row-header", selector: `${CELL} >> nth=0` },
    { element: "active-cell", selector: `${CELL} >> nth=1`, trigger: "selected" },
    { element: "edit-field", selector: `${CELL} input >> nth=0`, trigger: "filled" },
  ],
  flow: {
    name: "move-and-edit",
    frameSelector: GRID,
    framePad: 0,
    steps: [
      {
        key: "ArrowDown",
        note: "Oat / Pair",
        run: async (page) => {
          await open(page);
          await page.keyboard.press("ArrowDown");
        },
        settleMs: 300,
      },
      { key: "ArrowRight", note: "Its GBP price" },
      { key: "Enter", note: "Edit mode" },
      { key: "Escape", note: "Escape leaves the cell as it was", settleMs: 400 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
