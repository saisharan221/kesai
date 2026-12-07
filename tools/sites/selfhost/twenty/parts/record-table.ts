/**
 * Twenty's record table (Companies → All Companies): checkbox column, typed cells with a chip
 * link for the record's name, an "Add New" row and a totals footer.
 *
 *   cd tools/sites && bun run selfhost/twenty/parts/record-table.ts
 *
 * Needs the local instance (../up.sh). See src/partrun.ts for what is written. Checking rows only
 * selects them in this browser; nothing is changed.
 */
import type { Page } from "playwright";
import { activeInfo, type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";

const TABLE = '[data-kesai-src$="RecordTableContent.tsx:146"]';
const CHECKBOX = `${TABLE} [role="checkbox"]`;
const SELECT_ALL = `${TABLE} [role="checkbox"][aria-label="Select all rows"]`;
const ROW_CHECKBOX = `${TABLE} [data-kesai-src*="RecordTableCellCheckbox"] [role="checkbox"]`;
const NAME_CHIP = `${TABLE} a[data-kesai-src*="LinkChip"]`;

const show = async (page: Page) => {
  await page.locator(NAME_CHIP).first().waitFor({ state: "visible", timeout: 20_000 });
  await page.waitForTimeout(800);
};

/** The cell with the soft-focus outline (drawn in a portal over the cell): its box. */
const focusedCell = (page: Page) =>
  page
    .locator('[data-kesai-src*="RecordTableCellFocusedPortalContent"]')
    .first()
    .boundingBox({ timeout: 1_000 })
    .then((r) => (r ? { x: Math.round(r.x), y: Math.round(r.y) } : null))
    .catch(() => null);

const checkedCount = (page: Page) =>
  page
    .locator(ROW_CHECKBOX)
    .evaluateAll(
      (els) =>
        els.filter(
          (e) => e.getAttribute("aria-checked") === "true" || e.hasAttribute("data-checked"),
        ).length,
    );

/**
 * Soft focus on a cell, the way a person gets there: click the second row's Address (its editor
 * opens), Escape out of it, then Arrow Left: the outline lands on that row's Linkedin cell.
 */
const focusCell = async (page: Page) => {
  await page.getByText("Aarhus", { exact: true }).click();
  await page.mouse.move(2, 880);
  await page.waitForTimeout(400);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  await page.keyboard.press("ArrowLeft");
  await page.waitForTimeout(400);
};

const spec: PartSpec = {
  site: "twenty",
  screen: "companies",
  part: "record-table",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/objects/companies",
  ready: NAME_CHIP,
  open: show,
  pad: 0,
  selector: () => TABLE,
  axeSelector: TABLE,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Twelve companies, nothing selected, footer counting all",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the third row",
      drive: async (page) => {
        await page.locator(NAME_CHIP).nth(2).hover();
      },
    },
    {
      state: "selected",
      variants: ["light", "dark"],
      note: "The first two rows checked",
      drive: async (page) => {
        await page.locator(ROW_CHECKBOX).nth(0).click();
        await page.locator(ROW_CHECKBOX).nth(1).click();
        await page.mouse.move(2, 880);
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Soft focus outline on the second row's Linkedin cell (Address clicked, Escape, Arrow Left)",
      drive: async (page) => {
        await focusCell(page);
      },
    },
  ],
  notApplicable: {
    open: "not applicable: the table is always shown",
    filled: "not applicable: cells are edited in their own inputs, not the table",
    empty:
      "not captured: the seed has twelve companies; an empty view shows a separate empty state",
    loading: "not captured: the rows load in well under a frame on this machine",
    error: "not captured: it would need a failing server",
    disabled: "not applicable: nothing in the table is disabled",
  },
  keyboard: [
    {
      id: "rows-are-a-table",
      check: "The rows expose table semantics (rows, cells, column headers)",
      run: async (page) => {
        await show(page);
        const roles = await page.locator(TABLE).evaluate((el) => {
          const found = new Set<string>();
          for (const n of el.querySelectorAll("[role]")) found.add(n.getAttribute("role") ?? "");
          for (const n of el.querySelectorAll("table, tr, td, th"))
            found.add(n.tagName.toLowerCase());
          return [...found];
        });
        const pass = roles.some((r) => ["table", "grid", "treegrid", "row", "tr"].includes(r));
        return {
          pass,
          note: "rows and cells are plain divs: a screen reader reads a stream of chips and text with no row, column or header",
          observed: { roles },
        };
      },
    },
    {
      id: "select-all",
      check: "The header checkbox selects every row",
      run: async (page) => {
        await show(page);
        await page.locator(SELECT_ALL).click();
        await page.waitForTimeout(400);
        const checked = await checkedCount(page);
        const rows = await page.locator(ROW_CHECKBOX).count();
        return {
          pass: rows > 0 && checked === rows,
          note: `${checked} of ${rows} rows checked`,
          observed: { checked, rows },
        };
      },
    },
    {
      id: "row-checkbox-named",
      check: "Each row's checkbox has an accessible name that says which record it selects",
      run: async (page) => {
        await show(page);
        const names = await page
          .locator(ROW_CHECKBOX)
          .evaluateAll((els) =>
            els.map((e) => e.getAttribute("aria-label") ?? e.getAttribute("aria-labelledby") ?? ""),
          );
        const distinct = new Set(names).size;
        return {
          pass: names.length > 0 && names.every(Boolean) && distinct === names.length,
          note: `all ${names.length} row checkboxes are named "${names[0]}": a screen reader can't tell which company each one selects`,
          observed: { names: names.slice(0, 3), distinct },
        };
      },
    },
    {
      id: "checkbox-space",
      check: "Space on a focused row checkbox toggles it",
      run: async (page) => {
        await show(page);
        const box = page.locator(ROW_CHECKBOX).first();
        await box.focus();
        const focused = await box.evaluate((e) => e === document.activeElement);
        await page.keyboard.press("Space");
        await page.waitForTimeout(300);
        const checked = await checkedCount(page);
        return {
          pass: focused && checked === 1,
          note: focused
            ? `Space left ${checked} rows checked`
            : "the row checkbox can't take focus",
          observed: { focused, checked, active: await activeInfo(page) },
        };
      },
    },
    {
      id: "cell-arrows",
      check: "With a cell focused, Arrow Left and Arrow Down move to the neighbouring cell",
      run: async (page) => {
        await show(page);
        await focusCell(page);
        const a = await focusedCell(page);
        await page.keyboard.press("ArrowLeft");
        await page.waitForTimeout(300);
        const b = await focusedCell(page);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(300);
        const c = await focusedCell(page);
        const pass = !!a && !!b && !!c && b.x < a.x && c.y > b.y;
        return {
          pass,
          note: `focused cell ${JSON.stringify(a)} → Left ${JSON.stringify(b)} → Down ${JSON.stringify(c)}`,
          observed: { a, b, c },
        };
      },
    },
    {
      id: "row-links-reachable",
      check: "Tab reaches each record's name link",
      run: async (page) => {
        await show(page);
        await page.locator(SELECT_ALL).focus();
        const reached = new Set<string>();
        for (let i = 0; i < 80; i++) {
          await page.keyboard.press("Tab");
          const a = await page.evaluate(() => {
            const el = document.activeElement as HTMLElement | null;
            return el?.tagName === "A" ? (el.textContent ?? "").trim() : null;
          });
          if (a) reached.add(a);
        }
        const links = await page.locator(NAME_CHIP).count();
        return {
          pass: reached.size >= links && links > 0,
          note: `Tab reached ${reached.size} of ${links} name links`,
          observed: { reached: [...reached].slice(0, 12), links },
        };
      },
    },
  ],
  source: {
    path: "packages/twenty-front/src/modules/object-record/record-table/components/RecordTableContent.tsx",
    component: "RecordTableContent",
    line: /^export const RecordTableContent = /,
    tagged: TABLE,
  },
  anatomy: [
    { element: "table", selector: TABLE },
    { element: "header-cell", selector: `${TABLE} [data-kesai-src*="RecordTableColumnHead.tsx"]` },
    { element: "checkbox", selector: CHECKBOX, trigger: "hover" },
    { element: "name-chip", selector: NAME_CHIP, trigger: "hover" },
    {
      element: "cell",
      selector: `${TABLE} [data-kesai-src*="RecordTableCellBaseContainer"]`,
      trigger: "hover",
    },
    { element: "footer", selector: `${TABLE} [data-kesai-src*="RecordTableAggregateFooter.tsx"]` },
  ],
  flow: {
    name: "tab-into-table",
    frameSelector: TABLE,
    framePad: 0,
    steps: [
      {
        key: "Tab",
        note: "From the view bar into the table: the select-all checkbox",
        run: async (page) => {
          await page.locator(SELECT_ALL).focus();
        },
        settleMs: 400,
      },
      { key: "Tab", note: "A column header" },
      { key: "Tab", note: "The next header" },
      { key: "Space", note: "Nothing to toggle on a header", settleMs: 400 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
