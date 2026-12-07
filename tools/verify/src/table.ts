/**
 * A data table's behaviour checks (Twenty's record table, Umami's pages panel), beside the suite
 * like `toolbar.ts`. Loading it adds them to the suite's `CHECKS`. `generate.ts` inlines it after
 * `suite.ts` in the portable spec of a part that has one of them, so it imports only from the
 * suite and Playwright's `Page` type, and its top-level names differ from the suite's and the
 * other modules'.
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check } from "./suite.ts";

/**
 * A table is on the page from the start: nothing opens it.
 *
 * Kit hooks: `data-kesai-part` on the table's root, `data-kesai-item` on every body cell and the
 * focused cell matched by the adapter's `highlighted` (`data-highlighted` in a kit), or holding
 * DOM focus. Checkboxes are native inputs or `role="checkbox"`; the select-all one is named
 * "Select all…". Links are `a[href]`.
 */
const tbPause = (page: Page, ms: number) => page.waitForTimeout(ms);

/** Wait for the page, then for the table's first cell. */
async function tbArrive(page: Page, a: Adapter): Promise<void> {
  if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
  await page.locator(a.part).first().waitFor({ state: "visible", timeout: 30_000 });
  await page
    .locator(`${a.part} ${a.item}`)
    .first()
    .waitFor({ state: "visible", timeout: 15_000 })
    .catch(() => {});
  await tbPause(page, 400);
}

const TB_CHECKBOX = 'input[type="checkbox"], [role="checkbox"]';

interface TbBox {
  index: number;
  name: string;
  checked: boolean;
  selectAll: boolean;
}

/** Every checkbox in the table, in DOM order: its accessible name, whether checked or select-all. */
const tbCheckboxes = (page: Page, a: Adapter): Promise<TbBox[]> =>
  page.evaluate(
    ({ part, sel }) => {
      const root = document.querySelector(part);
      if (!root) return [];
      const nameOf = (el: Element) => {
        const by = el.getAttribute("aria-labelledby");
        const fromIds = (by ?? "")
          .split(/\s+/)
          .filter(Boolean)
          .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
          .join(" ")
          .trim();
        const labels = (el as HTMLInputElement).labels;
        const fromLabel = labels?.length
          ? [...labels].map((l) => l.textContent?.trim()).join(" ")
          : "";
        return (
          fromIds ||
          el.getAttribute("aria-label") ||
          fromLabel ||
          el.getAttribute("title") ||
          ""
        ).trim();
      };
      return [...root.querySelectorAll(sel)]
        .filter(
          (el) =>
            (el as HTMLElement).getClientRects().length > 0 && !el.closest('[aria-hidden="true"]'),
        )
        .map((el, index) => {
          // Tagged, so a check can find this box again by its index here.
          el.setAttribute("data-kesai-verify-cb", String(index));
          const name = nameOf(el);
          const checked =
            el.getAttribute("aria-checked") === "true" ||
            (el as HTMLInputElement).checked === true ||
            el.hasAttribute("data-checked");
          return { index, name, checked, selectAll: /^select all/i.test(name) };
        });
    },
    { part: a.part, sel: TB_CHECKBOX },
  );

/** The focused cell's top-left: the adapter's highlighted cell, else a cell holding DOM focus. */
const tbFocusedCell = (page: Page, a: Adapter) =>
  page.evaluate(
    ({ part, item, hl }) => {
      const h =
        document.querySelector<HTMLElement>(`${part} :is(${hl})`) ??
        document.querySelector<HTMLElement>(hl);
      const el =
        h ??
        (document.activeElement?.closest(`${part} :is(${item})`) as HTMLElement | null) ??
        null;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        x: Math.round(r.x),
        y: Math.round(r.y),
        text: (el.textContent ?? "").trim().slice(0, 30),
      };
    },
    { part: a.part, item: a.item, hl: a.highlighted },
  );

/**
 * Put keyboard focus on a cell the way a person does. The adapter's `focusCell` when it has one
 * (Twenty: click a cell's editor, Escape, Arrow Left), else the table root's
 * `data-kesai-focus-cell` (the same, as JSON, so a kit can reproduce a captured state). Otherwise
 * click a cell in the second row, third column, and press Escape in case it opened an editor.
 */
export async function tbFocusCell(page: Page, a: Adapter): Promise<void> {
  const declared = await page
    .locator(a.part)
    .first()
    .getAttribute("data-kesai-focus-cell")
    .catch(() => null);
  const recipe: Adapter["focusCell"] =
    a.focusCell ?? (declared ? (JSON.parse(declared) as Adapter["focusCell"]) : undefined);
  if (recipe) {
    await page.locator(a.part).first().locator(recipe.click).first().click();
  } else {
    const target = await page.evaluate(
      ({ part, item }) => {
        const cells = [...document.querySelectorAll<HTMLElement>(`${part} :is(${item})`)].filter(
          (c) => c.getClientRects().length > 0,
        );
        const rows = [...new Set(cells.map((c) => Math.round(c.getBoundingClientRect().y)))].sort(
          (x, y) => x - y,
        );
        const row = rows[1] ?? rows[0];
        const inRow = cells
          .filter((c) => Math.round(c.getBoundingClientRect().y) === row)
          .sort((x, y) => x.getBoundingClientRect().x - y.getBoundingClientRect().x);
        const c = inRow[2] ?? inRow[inRow.length - 1];
        if (!c) return null;
        const r = c.getBoundingClientRect();
        return { x: r.x + r.width - 8, y: r.y + r.height / 2 };
      },
      { part: a.part, item: a.item },
    );
    if (!target) throw new Error("The table has no cells");
    await page.mouse.click(target.x, target.y);
  }
  await page.mouse.move(2, 2);
  await tbPause(page, 300);
  for (const key of recipe?.keys ?? ["Escape"]) {
    await page.keyboard.press(key);
    await tbPause(page, 250);
  }
}

export const TABLE_CHECKS: Record<string, Check> = {
  async "rows-are-a-table"(page, a) {
    await tbArrive(page, a);
    const o = await page.evaluate((part) => {
      const root = document.querySelector(part);
      if (!root) return { roles: [] as string[], headers: 0 };
      const roles = new Set<string>();
      for (const n of [root, ...root.querySelectorAll("*")]) {
        const role = n.getAttribute("role");
        if (role) roles.add(role);
        const tag = n.tagName.toLowerCase();
        if (["table", "tr", "td", "th"].includes(tag)) roles.add(tag);
      }
      const headers = root.querySelectorAll('th, [role="columnheader"]').length;
      return { roles: [...roles], headers };
    }, a.part);
    const table = o.roles.some((r) => ["table", "grid", "treegrid"].includes(r));
    const rows = o.roles.some((r) => ["row", "tr"].includes(r)) || o.roles.includes("table");
    const pass = table && rows && o.headers > 0;
    return pass
      ? { pass, observed: o }
      : {
          pass,
          note: !table
            ? "No table, grid or treegrid role: the rows are plain elements, so a screen reader gets no rows, columns or headers"
            : "A table role but no rows or column headers",
          observed: o,
        };
  },

  async "select-all"(page, a) {
    await tbArrive(page, a);
    const before = await tbCheckboxes(page, a);
    const all = before.find((b) => b.selectAll);
    if (!all) {
      return {
        pass: false,
        note: 'No checkbox named "Select all…" in the table',
        observed: before.length,
      };
    }
    await page.locator(`${a.part} [data-kesai-verify-cb="${all.index}"]`).click();
    await tbPause(page, 400);
    const rows = (await tbCheckboxes(page, a)).filter((b) => !b.selectAll);
    const checked = rows.filter((b) => b.checked).length;
    const pass = rows.length > 0 && checked === rows.length;
    return pass
      ? { pass, observed: { rows: rows.length } }
      : {
          pass,
          note: `${checked} of ${rows.length} rows checked after Select all`,
          observed: { checked, rows: rows.length },
        };
  },

  async "row-checkbox-named"(page, a) {
    await tbArrive(page, a);
    const rows = (await tbCheckboxes(page, a)).filter((b) => !b.selectAll);
    const unnamed = rows.filter((b) => !b.name);
    const distinct = new Set(rows.map((b) => b.name)).size;
    const pass = rows.length > 0 && unnamed.length === 0 && distinct === rows.length;
    const observed = rows.slice(0, 3).map((r) => r.name);
    if (pass) return { pass, observed };
    return {
      pass,
      note: !rows.length
        ? "The table has no row checkboxes"
        : unnamed.length
          ? `${unnamed.length} of ${rows.length} row checkboxes have no accessible name`
          : `The ${rows.length} row checkboxes share ${distinct === 1 ? `one name ("${rows[0]?.name}")` : `${distinct} names`}: none says which record it selects`,
      observed,
    };
  },

  async "checkbox-space"(page, a) {
    await tbArrive(page, a);
    const rows = (await tbCheckboxes(page, a)).filter((b) => !b.selectAll);
    const first = rows[0];
    if (!first) return { pass: false, note: "The table has no row checkboxes" };
    const box = page.locator(`${a.part} [data-kesai-verify-cb="${first.index}"]`);
    await box.focus();
    const focused = await box.evaluate((el) => el === document.activeElement);
    await page.keyboard.press("Space");
    await tbPause(page, 300);
    const after = (await tbCheckboxes(page, a)).find((b) => b.index === first.index);
    const pass = focused && !!after?.checked && !first.checked;
    return pass
      ? { pass, observed: { name: first.name } }
      : {
          pass,
          note: focused
            ? "Space on the focused row checkbox did not check it"
            : "The row checkbox can't take focus",
          observed: { focused, checked: after?.checked },
        };
  },

  async "cell-arrows"(page, a) {
    await tbArrive(page, a);
    await tbFocusCell(page, a);
    const start = await tbFocusedCell(page, a);
    await page.keyboard.press("ArrowLeft");
    await tbPause(page, 300);
    const left = await tbFocusedCell(page, a);
    await page.keyboard.press("ArrowDown");
    await tbPause(page, 300);
    const down = await tbFocusedCell(page, a);
    const pass = !!start && !!left && !!down && left.x < start.x && down.y > left.y;
    const observed = { start, left, down };
    return pass
      ? { pass, observed }
      : {
          pass,
          note: !start
            ? "No cell had keyboard focus after clicking one"
            : `Focused cell at ${start.x},${start.y}; Arrow Left → ${left ? `${left.x},${left.y}` : "none"}; Arrow Down → ${down ? `${down.x},${down.y}` : "none"}`,
          observed,
        };
  },

  async "row-links-reachable"(page, a) {
    await tbArrive(page, a);
    const links = await page.locator(`${a.part} a[href]`).count();
    if (!links) return { pass: false, note: "The table has no links" };
    // From the first control in the table, Tab until focus leaves it.
    const first = page
      .locator(`${a.part} :is(a[href], button, input, [tabindex]:not([tabindex="-1"]))`)
      .first();
    await first.focus();
    const reached = new Set<string>();
    for (let i = 0; i < links * 4 + 40; i++) {
      const at = await page.evaluate((part) => {
        const el = document.activeElement as HTMLElement | null;
        if (!el?.closest(part)) return { inside: false, link: null };
        if (el.tagName !== "A" || !el.hasAttribute("href")) return { inside: true, link: null };
        if (!el.dataset.kesaiVerifyId)
          el.dataset.kesaiVerifyId = Math.random().toString(36).slice(2);
        return { inside: true, link: el.dataset.kesaiVerifyId };
      }, a.part);
      if (!at.inside && i > 0) break;
      if (at.link) reached.add(at.link);
      await page.keyboard.press("Tab");
      await tbPause(page, 60);
    }
    const pass = reached.size >= links;
    return pass
      ? { pass, observed: { links } }
      : {
          pass,
          note: `Tab reached ${reached.size} of ${links} links in the table`,
          observed: { reached: reached.size, links },
        };
  },
};

Object.assign(CHECKS, TABLE_CHECKS);
