/**
 * The product's Variants section: Medusa UI's DataTable (TanStack Table) with filter and sort
 * menus, a search field, the section's ⋯ menu and Create in its header; sortable columns, a ⋯
 * menu per row, rows that open the variant on click, and pages of ten.
 *
 *   cd tools/sites && bun run selfhost/medusa/parts/variants-table.ts
 *
 * Needs the local instance (../up.sh). Ashby Tea Towel: 12 variants (Colour × Pack), two pages.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { pause, productId, ring, where } from "./common.ts";

const SRC =
  "packages/admin/dashboard/src/routes/products/product-detail/components/product-variant-section/product-variant-section.tsx";
const SECTION = `[data-kesai-src="${SRC}:160"]`;
const ROWS = `${SECTION} tbody tr`;
const UI = "packages/design-system/ui/src";

const firstTitle = (page: Page) =>
  page
    .locator(`${ROWS} >> nth=0 >> td >> nth=1`)
    .innerText()
    .then((t) => t.trim());

const spec: PartSpec = {
  site: "medusa",
  screen: "product",
  part: "variants-table",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `/products/${productId()}`,
  viewport: { width: 1440, height: 1600 },
  ready: ROWS,
  open: async (page) => {
    await page.locator(SECTION).scrollIntoViewIfNeeded();
  },
  pad: 4,
  selector: () => SECTION,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "The first ten of Ashby Tea Towel's twelve variants",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the fourth row: it takes the hover background",
      drive: async (page) => {
        await page.locator(ROWS).nth(3).hover();
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Keyboard focus on the Title column's sort control",
      drive: async (page) => {
        await page.locator(`${SECTION} th button`).first().focus();
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Tab");
        await page.mouse.move(2, 2);
      },
    },
    {
      state: "filled",
      variants: ["light", "dark"],
      note: 'Typed "moss" in Search: the Moss variants',
      drive: async (page) => {
        await page.locator(`${SECTION} input`).fill("moss");
        await pause(page, 1200);
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    selected: "not applicable: the variants table has no row selection (see command-bar)",
    open: "not captured: the filter and sort menus are separate popovers",
    loading: "not captured: the variants arrive before the skeleton paints",
    empty: "not captured: a search with no match shows the empty heading",
    error: "not applicable",
    disabled: "not applicable",
  },
  keyboard: [
    {
      id: "table-semantics",
      check: "The rows are a table with column headers",
      run: async (page) => {
        const o = await page.evaluate(
          (s) => ({
            tables: document.querySelectorAll(`${s} table`).length,
            headers: document.querySelectorAll(`${s} thead th`).length,
          }),
          SECTION,
        );
        return { pass: o.tables === 1 && o.headers > 0, note: "no table", observed: o };
      },
    },
    {
      id: "controls-named",
      check: "Every button has an accessible name",
      run: async (page) => {
        const unnamed = await page
          .locator(`${SECTION} button`)
          .evaluateAll((els) =>
            els
              .filter((el) => !(el.getAttribute("aria-label") || el.textContent?.trim()))
              .map((el) => (el.closest("thead, tbody") ? "row menu" : "header menu")),
          );
        return {
          pass: unnamed.length === 0,
          note: `${unnamed.length} icon buttons have no name (the filter, sort and ⋯ menus): a screen reader says only "button, menu"`,
          observed: { unnamed },
        };
      },
    },
    {
      id: "sort-with-keyboard",
      check: "Enter on a column header sorts by it",
      run: async (page) => {
        const before = await firstTitle(page);
        await page.locator(`${SECTION} th button`).first().focus();
        await page.keyboard.press("Enter");
        await pause(page, 900);
        let after = await firstTitle(page);
        if (after === before) {
          await page.keyboard.press("Enter");
          await pause(page, 900);
          after = await firstTitle(page);
        }
        return {
          pass: after !== before,
          note: `first row stayed "${before}"`,
          observed: { before, after },
        };
      },
    },
    {
      id: "sort-state-exposed",
      check: "The sorted column says so (aria-sort)",
      run: async (page) => {
        await page.locator(`${SECTION} th button`).first().focus();
        await page.keyboard.press("Enter");
        await pause(page, 900);
        const sorts = await page
          .locator(`${SECTION} th`)
          .evaluateAll((els) => els.map((el) => el.getAttribute("aria-sort")).filter(Boolean));
        return {
          pass: sorts.length > 0,
          note: "no header carries aria-sort: the sort shows only as an arrow icon",
          observed: { sorts },
        };
      },
    },
    {
      id: "rows-reachable",
      check: "Each row's variant can be opened from the keyboard",
      run: async (page) => {
        const o = await page
          .locator(ROWS)
          .first()
          .evaluate((tr) => ({
            rowFocusable: (tr as HTMLElement).tabIndex >= 0,
            links: tr.querySelectorAll("a[href]").length,
          }));
        return {
          pass: o.rowFocusable || o.links > 0,
          note: "a row opens its variant on click only: no link and no tab stop (its ⋯ menu is the keyboard's way in)",
          observed: o,
        };
      },
    },
    {
      id: "page-with-keyboard",
      check: "Next, from the keyboard, shows the next page",
      run: async (page) => {
        const before = await firstTitle(page);
        await page.locator(`${SECTION} button:has-text("Next")`).focus();
        await page.keyboard.press("Enter");
        await pause(page, 900);
        const after = await firstTitle(page);
        return {
          pass: after !== before,
          note: "the page didn't change",
          observed: { before, after },
        };
      },
    },
    {
      id: "focus-visible",
      check: "The header's controls show a focus indicator",
      run: async (page) => {
        await page.locator(`${SECTION} button`).first().focus();
        await page.keyboard.press("Shift+Tab");
        const seen: { at: string; ring: boolean }[] = [];
        for (let i = 0; i < 6; i++) {
          await page.keyboard.press("Tab");
          await pause(page, 150);
          seen.push({ at: await where(page), ring: await ring(page) });
        }
        const ringless = seen.filter((s) => !s.ring);
        return {
          pass: ringless.length === 0,
          note: `no ring on ${ringless.map((s) => s.at).join(", ")}`,
          observed: seen,
        };
      },
    },
  ],
  source: {
    path: `${UI}/blocks/data-table/data-table.tsx`,
    component: "DataTable",
    line: /^const DataTable = /,
    tagged: `${SECTION} [data-kesai-src^="${UI}/"]`,
  },
  anatomy: [
    { element: "section", selector: SECTION },
    { element: "heading", selector: `${SECTION} h2` },
    { element: "search", selector: `${SECTION} input`, trigger: "filled" },
    { element: "column-header", selector: `${SECTION} th button >> nth=0`, trigger: "focus" },
    { element: "row", selector: `${ROWS} >> nth=3`, trigger: "hover" },
    { element: "row-menu", selector: `${ROWS} >> nth=0 >> button` },
    { element: "pagination", selector: `${SECTION} button:has-text("Next")` },
  ],
  flow: {
    name: "sort-and-page",
    frameSelector: SECTION,
    framePad: 8,
    steps: [
      {
        key: "Tab",
        note: "Keyboard focus on the Title column's sort",
        run: async (page) => {
          await page.locator(`${SECTION} th button`).first().focus();
        },
        settleMs: 300,
      },
      { key: "Enter", note: "Sorted by title", settleMs: 900 },
      { key: "Enter", note: "Reversed", settleMs: 900 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
