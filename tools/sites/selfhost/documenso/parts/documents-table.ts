/**
 * Documenso's documents table (team documents page): a select column, created date, title link,
 * sender, a stack of recipient initials, status with an icon, a main action button and a row
 * menu, then the pager ("Showing 8 results", rows per page, page buttons).
 *
 *   cd tools/sites && bun run selfhost/documenso/parts/documents-table.ts
 *
 * Needs the local instance (../up.sh). Nothing is changed: no check presses an action.
 */
import type { Page } from "playwright";
import { activeInfo, type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { TEAM } from "../session.ts";
import { focusedName, pause, ring } from "./common.ts";

const FILE = "apps/remix/app/components/tables/documents-table.tsx";
const PART = `div[data-kesai-src="${FILE}:147"]`;
const TABLE = `${PART} table`;
const ROW = `${TABLE} tbody tr`;
const TITLE = `${ROW} a[href*="/documents/"]:not(:has-text("Edit"))`;
/** Row checkboxes are buttons with role=checkbox (the header one selects all). */
const ROW_CHECK = `${ROW} [role="checkbox"]`;
const HEAD_CHECK = `${TABLE} thead [role="checkbox"]`;

const ready = async (page: Page) => {
  await page.locator(TABLE).first().waitFor({ state: "visible", timeout: 30_000 });
  await page
    .locator(PART)
    .first()
    .evaluate((el) => el.scrollIntoView({ block: "start" }));
  await pause(page, 500);
};

/** The last button in a row: the ⋯ menu. */
const rowMenu = (page: Page, i = 0) => page.locator(ROW).nth(i).locator("button").last();

const spec: PartSpec = {
  site: "documenso",
  screen: "documents",
  part: "documents-table",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `${TEAM}/documents`,
  ready: TABLE,
  open: async (page) => {
    await ready(page);
    await page.mouse.move(2, 2);
  },
  pad: 4,
  selector: () => PART,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Eight seeded documents across draft, pending, rejected and completed, newest first",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the second row (Photography licence)",
      drive: async (page) => {
        await page.locator(ROW).nth(1).hover();
        await pause(page, 300);
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Keyboard focus on the first title link",
      drive: async (page) => {
        await page.keyboard.press("Shift");
        await page.locator(TITLE).first().focus();
        await pause(page, 200);
      },
    },
    {
      state: "selected",
      variants: ["light", "dark"],
      note: "The first two rows ticked with their checkboxes",
      drive: async (page) => {
        await page.locator(ROW_CHECK).nth(0).click();
        await page.locator(ROW_CHECK).nth(1).click();
        await pause(page, 300);
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    open: "the row menu is its own part (document-actions)",
    empty: "not captured: an empty filter swaps the table for a separate empty-state block",
    loading: "not captured: the list renders on the server",
    error: "not captured: needs a failing request",
    disabled: "not applicable",
    filled: "not applicable: nothing to type in the table",
  },
  keyboard: [
    {
      id: "tbl-headers",
      check: "The table has column headers, one per column, each with text or a named control",
      run: async (page) => {
        await ready(page);
        const heads = await page.locator(`${TABLE} thead th`).evaluateAll((hs) =>
          hs.map((h) => {
            const t = (h.textContent ?? "").trim();
            const c = h.querySelector("[aria-label], button, input");
            return t || c?.getAttribute("aria-label") || "";
          }),
        );
        const cells = await page.locator(`${ROW}`).first().locator("td").count();
        return {
          pass: heads.length === cells && heads.every((h) => !!h),
          note: `${heads.length} headers for ${cells} columns: ${JSON.stringify(heads)}`,
          observed: { heads, cells },
        };
      },
    },
    {
      id: "tbl-select-named",
      check: "The select-all and per-row checkboxes have accessible names",
      run: async (page) => {
        await ready(page);
        const names: string[] = [];
        for (const sel of [HEAD_CHECK, ROW_CHECK]) {
          const el = page.locator(sel).first();
          await el.focus();
          names.push(await focusedName(page));
        }
        return {
          pass: names.every((n) => !!n),
          note: `names ${JSON.stringify(names)}`,
          observed: { names },
        };
      },
    },
    {
      id: "tbl-select-space",
      check: "Space on a row checkbox ticks it, and the select-all box then reads mixed",
      run: async (page) => {
        await ready(page);
        const box = page.locator(ROW_CHECK).first();
        await box.focus();
        await page.keyboard.press("Space");
        await pause(page, 300);
        const row = await box.getAttribute("aria-checked");
        const all = await page.locator(HEAD_CHECK).first().getAttribute("aria-checked");
        return {
          pass: row === "true" && all === "mixed",
          note: `row aria-checked ${row}, select-all aria-checked ${all}`,
          observed: { row, all },
        };
      },
    },
    {
      id: "tbl-title-link",
      check: "Each title is a link Tab can reach, and Enter on it opens the document",
      run: async (page) => {
        await ready(page);
        const link = page.locator(TITLE).first();
        const href = await link.getAttribute("href");
        await link.focus();
        const name = await focusedName(page);
        const before = page.url();
        await page.keyboard.press("Enter");
        await page.waitForURL((u) => u.toString() !== before, { timeout: 10_000 }).catch(() => {});
        const moved = page.url() !== before;
        return {
          pass: !!href && !!name && moved,
          note: `link "${name}" → ${href}; Enter navigated ${moved}`,
          observed: { href, name, moved },
        };
      },
    },
    {
      id: "tbl-recipients-named",
      check: "The recipient avatars are named with the people's names, not only their initials",
      run: async (page) => {
        await ready(page);
        const btn = page.locator(`${ROW} td`).nth(4).locator("button").first();
        await btn.focus();
        const name = await focusedName(page);
        return {
          pass: /Jonah/.test(name),
          note: `the first row's avatar stack reads "${name}"`,
          observed: { name },
        };
      },
    },
    {
      id: "tbl-row-menu-named",
      check: "Each row's more-actions button has an accessible name",
      run: async (page) => {
        await ready(page);
        const n = await page.locator(ROW).count();
        const names: string[] = [];
        for (let i = 0; i < n; i++) {
          await rowMenu(page, i).focus();
          names.push(await focusedName(page));
        }
        const unnamed = names.filter((x) => !x).length;
        return {
          pass: unnamed === 0,
          note: `${unnamed} of ${n} row menu buttons have no name (an icon only ⋯)`,
          observed: { names },
        };
      },
    },
    {
      id: "tbl-row-menu-keyboard",
      check:
        "Enter on a row's ⋯ opens its menu with focus inside; Escape closes it and returns focus",
      run: async (page) => {
        await ready(page);
        const btn = rowMenu(page, 0);
        await btn.focus();
        await page.keyboard.press("Enter");
        const opened = await page
          .locator('[role="menu"]')
          .first()
          .waitFor({ state: "visible", timeout: 3000 })
          .then(() => true)
          .catch(() => false);
        await pause(page, 300);
        const inside = await page.evaluate(
          () => !!document.activeElement?.closest('[role="menu"]'),
        );
        await page.keyboard.press("Escape");
        await pause(page, 300);
        const back = await btn.evaluate((e) => e === document.activeElement);
        return {
          pass: opened && inside && back,
          note: `opened ${opened}, focus inside ${inside}, focus back ${back}`,
          observed: { opened, inside, back },
        };
      },
    },
    {
      id: "tbl-pager-named",
      check: "The pager's page buttons have names and the rows-per-page select is labelled",
      run: async (page) => {
        await ready(page);
        const names = await page
          .locator(`${PART} button:below(${TABLE})`)
          .evaluateAll((bs) =>
            bs.map(
              (b) =>
                b.getAttribute("aria-label") ||
                (b.querySelector(".sr-only")?.textContent ?? "").trim() ||
                (b.textContent ?? "").trim(),
            ),
          )
          .catch(() => [] as string[]);
        return {
          pass: names.length > 0 && names.every((n) => !!n),
          note: `pager controls ${JSON.stringify(names)}`,
          observed: { names },
        };
      },
    },
    {
      id: "tbl-focus-visible",
      check: "Every Tab stop in the table shows a visible focus ring",
      run: async (page) => {
        await ready(page);
        await page.locator(HEAD_CHECK).first().focus();
        const missing: string[] = [];
        let stops = 0;
        for (let i = 0; i < 60; i++) {
          const inside = await page.evaluate(
            (s) => !!document.querySelector(s)?.contains(document.activeElement),
            PART,
          );
          if (!inside) break;
          stops++;
          if (!(await ring(page))) {
            const a = await activeInfo(page);
            missing.push(`${a.tag} "${a.name.slice(0, 24)}"`);
          }
          await page.keyboard.press("Tab");
          await pause(page, 50);
        }
        return {
          pass: missing.length === 0,
          note: `${missing.length} of ${stops} stops show no ring: ${missing.slice(0, 4).join(", ")}`,
          observed: { stops, missing },
        };
      },
    },
  ],
  source: {
    path: FILE,
    component: "DocumentsTable",
    line: /^export const DocumentsTable = /,
    tagged: PART,
  },
  anatomy: [
    { element: "table", selector: TABLE },
    { element: "header", selector: `${TABLE} thead th >> nth=1` },
    { element: "row", selector: `${ROW} >> nth=0`, trigger: "hover" },
    { element: "checkbox", selector: `${ROW_CHECK} >> nth=0` },
    { element: "date", selector: `${ROW} td >> nth=1` },
    { element: "title", selector: `${TITLE} >> nth=0`, trigger: "focus" },
    { element: "avatars", selector: `${ROW} td >> nth=4` },
    { element: "status", selector: `${ROW} td >> nth=5` },
    { element: "action", selector: `${ROW} td:nth-child(7) a >> nth=0`, trigger: "hover" },
    { element: "row-menu", selector: `${ROW} >> nth=0 >> button >> nth=-1` },
    { element: "pager", selector: `${PART} > div >> nth=-1` },
  ],
  flow: {
    name: "tab-through-row",
    frameSelector: PART,
    framePad: 8,
    steps: [
      {
        key: "Tab",
        note: "Select all",
        run: async (page) => {
          await page.locator(HEAD_CHECK).first().focus();
        },
      },
      { key: "Tab", note: "First row's checkbox" },
      { key: "Space", note: "Tick it", settleMs: 300 },
      { key: "Tab", note: "Title link" },
      { key: "Tab", note: "Recipients" },
      { key: "Tab", note: "Edit" },
      { key: "Tab", note: "More actions (no name)" },
    ],
  },
};

if (import.meta.main) await runPart(spec);
