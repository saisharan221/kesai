/**
 * Twenty's relation picker in a record table cell (People → a person's Company): a search field
 * over the companies, "No Company" first, the current one checked, and "Add New" at the foot.
 *
 *   cd tools/sites && bun run selfhost/twenty/parts/relation-picker.ts
 *
 * Needs the local instance (../up.sh). See src/partrun.ts for what is written. Choosing a company
 * would save it, so every page here aborts GraphQL mutations: the cell may change in this browser,
 * but nothing reaches the instance.
 *
 * How a person opens it from the keyboard: soft focus on the Company cell, then Enter. A click on
 * the cell lands on the company chip, which opens the company instead, so the capture clicks the
 * empty Phones cell beside it (that opens the phone editor), presses Escape, then Arrow Left.
 */
import type { Page } from "playwright";
import { activeInfo, type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";

const LAYER =
  '[data-kesai-component="RecordTableCellEditMode"][data-kesai-el="StyledOverlayPortalLayer"]';
export const MENU = `${LAYER} [data-kesai-component="LegacyDropdownContent"]`;
const SEARCH = `${MENU} input[placeholder="Search"]`;
const OPTION = `${MENU} button[role="option"]`;
/** The row's label (its first text line is otherwise the avatar's letter). */
const LABEL = `${OPTION} > span:nth-child(2)`;
const HIGHLIGHTED = `${OPTION}[data-highlighted]`;
/** The soft-focus frame on the Company cell: what Enter opens the picker from. */
export const CELL = '[data-kesai-src*="RecordTableCellFocusedPortalContent"]';
/** The empty Phones cell on the first row (People table at 1440×900). */
export const PHONES_CELL = { x: 995, y: 137 };

/** Abort every GraphQL mutation on this page: choosing a company must not save it. */
async function blockWrites(page: Page) {
  await page.route("**/graphql", (route) =>
    /"query"\s*:\s*"\s*mutation\b/.test(route.request().postData() ?? "")
      ? route.abort("blockedbyclient")
      : route.continue(),
  );
}

/** Soft focus on the first row's Company cell. */
async function focusCompanyCell(page: Page) {
  await blockWrites(page);
  await page.mouse.click(PHONES_CELL.x, PHONES_CELL.y);
  await page.waitForTimeout(500);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(250);
  await page.keyboard.press("ArrowLeft");
  await page.locator(CELL).waitFor({ state: "visible", timeout: 5_000 });
  await page.waitForTimeout(250);
}

/** The companies are fetched when it opens: wait past the skeleton rows. */
const loaded = (page: Page) =>
  page.waitForFunction((sel) => document.querySelectorAll(sel).length > 6, OPTION, {
    timeout: 15_000,
  });

const open = async (page: Page) => {
  await focusCompanyCell(page);
  await page.keyboard.press("Enter");
  await page.locator(SEARCH).waitFor({ state: "visible", timeout: 5_000 });
  await loaded(page);
  // Park the pointer on empty page below the table, off the Phones cell it clicked.
  await page.mouse.move(1100, 1180);
  await page.waitForTimeout(400);
};

const highlighted = (page: Page) =>
  page
    .locator(`${HIGHLIGHTED} > span:nth-child(2)`)
    .first()
    .textContent({ timeout: 500 })
    .then((t) => (t ?? "").trim())
    .catch(() => "");
const labels = (page: Page) =>
  page.locator(LABEL).evaluateAll((els) => els.map((e) => (e.textContent ?? "").trim()));

export const spec: PartSpec = {
  site: "twenty",
  screen: "people",
  part: "relation-picker",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/objects/people",
  ready: "text=Nadia Brannstrom",
  open,
  pad: 16,
  selector: () => MENU,
  axeSelector: MENU,
  states: [
    {
      state: "default",
      variants: ["light", "dark"],
      note: "Opened with Enter on Nadia Brannstrom's Company cell: search focused, Lumen Harbor Bank checked, no row highlighted",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the fourth row (Halcyon Freight)",
      drive: async (page) => {
        await page.locator(OPTION).nth(3).hover();
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Arrow Down twice: the highlight on the second row (Lumen Harbor Bank, the checked one)",
      drive: async (page) => {
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("ArrowDown");
      },
    },
    {
      state: "filled",
      variants: ["light", "dark"],
      note: '"cop" typed in the search: No Company and Copperleaf Foods remain',
      drive: async (page) => {
        await page.locator(SEARCH).fill("cop");
        await page.waitForTimeout(800);
      },
    },
    {
      state: "empty",
      variants: ["light", "dark"],
      note: '"zzz" typed: No Company, then a grey "No records found" line, then Add New',
      drive: async (page) => {
        await page.locator(SEARCH).fill("zzz");
        await page.waitForTimeout(800);
      },
    },
  ],
  notApplicable: {
    open: "the picker is the part: default is its open state",
    selected:
      "shown in default: the current company is checked; choosing another one saves the record",
    loading:
      "not captured: the skeleton rows show for a moment while the companies load; the states wait past them",
    error: "not captured: needs a failed request",
    disabled: "not applicable: a read-only field opens no picker",
  },
  keyboard: [
    {
      id: "open-focuses-input",
      check: "Enter on the soft-focused Company cell opens the picker with focus in the search",
      run: async (page) => {
        await open(page);
        const inSearch = await page.locator(SEARCH).evaluate((el) => el === document.activeElement);
        const now = await activeInfo(page);
        return {
          pass: inSearch,
          note: `focus went to ${now.tag} "${now.name}"`,
          observed: { focused: now },
        };
      },
    },
    {
      id: "search-labelled",
      check: "The search field has an accessible name of its own (not only a placeholder)",
      run: async (page) => {
        await open(page);
        const o = await page.locator(SEARCH).evaluate((el) => ({
          ariaLabel: el.getAttribute("aria-label"),
          labelledby: el.getAttribute("aria-labelledby"),
          label: (el as HTMLInputElement).labels?.length ?? 0,
          placeholder: el.getAttribute("placeholder"),
        }));
        return {
          pass: !!(o.ariaLabel || o.labelledby || o.label),
          note: `only a placeholder ("${o.placeholder}"), which goes as soon as you type`,
          observed: o,
        };
      },
    },
    {
      id: "type-filters",
      check: "Typing in the search narrows the companies",
      run: async (page) => {
        await open(page);
        await page.keyboard.type("cop");
        await page.waitForTimeout(1200);
        const shown = await labels(page);
        return {
          pass: shown.includes("Copperleaf Foods") && shown.length <= 2,
          note: `after "cop" the list shows ${JSON.stringify(shown)}`,
          observed: { shown },
        };
      },
    },
    {
      id: "arrows-browse",
      check: "Arrow Down highlights a row, Down again the next, and Up comes back",
      run: async (page) => {
        await open(page);
        const seen: string[] = [await highlighted(page)];
        for (const key of ["ArrowDown", "ArrowDown", "ArrowUp"]) {
          await page.keyboard.press(key);
          await page.waitForTimeout(200);
          seen.push(await highlighted(page));
        }
        const [, first, next, back] = seen;
        return {
          pass: !!first && !!next && next !== first && back === first,
          note: `the highlight went ${JSON.stringify(seen)}`,
          observed: { seen },
        };
      },
    },
    {
      id: "current-marked",
      check: "The current company's row is exposed as selected",
      run: async (page) => {
        await open(page);
        const o = await page
          .locator(`${OPTION}[aria-selected="true"]`)
          .evaluateAll((els) => els.map((e) => (e.textContent ?? "").trim()));
        return {
          pass: o.length === 1 && o[0]?.endsWith("Lumen Harbor Bank") === true,
          note: `selected options: ${JSON.stringify(o)}`,
          observed: { selected: o },
        };
      },
    },
    {
      id: "highlight-announced",
      check:
        "The highlighted row is exposed to assistive tech (focus, aria-activedescendant or a selected option)",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(200);
        const o = await page.evaluate(
          ({ search, hl }) => {
            const i = document.querySelector(search);
            const h = document.querySelector(hl);
            return {
              activeDescendant: i?.getAttribute("aria-activedescendant") ?? null,
              highlightedId: h?.id || null,
              ariaSelected: h?.getAttribute("aria-selected") ?? null,
              focusOnHighlighted: !!h && document.activeElement === h,
            };
          },
          { search: SEARCH, hl: HIGHLIGHTED },
        );
        const pass =
          o.focusOnHighlighted ||
          (!!o.activeDescendant && o.activeDescendant === o.highlightedId) ||
          o.ariaSelected === "true";
        return {
          pass,
          note: "focus stays in the search and the highlight is only data-highlighted; aria-selected marks the saved company, not the highlight",
          observed: o,
        };
      },
    },
    {
      id: "enter-runs",
      check:
        "Enter on a highlighted company chooses it (the picker closes and the record is saved)",
      run: async (page) => {
        await open(page);
        const saves: string[] = [];
        page.on("request", (r) => {
          const body = r.postData() ?? "";
          if (r.url().includes("/graphql") && /"query"\s*:\s*"\s*mutation\b/.test(body))
            saves.push((JSON.parse(body) as { operationName?: string }).operationName ?? "?");
        });
        for (const _ of [0, 1, 2]) await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(200);
        const target = await highlighted(page);
        await page.keyboard.press("Enter");
        await page.waitForTimeout(1000);
        const closed = !(await page
          .locator(SEARCH)
          .isVisible()
          .catch(() => false));
        return {
          pass: closed && !!target && saves.length > 0,
          note: `Enter on "${target}": picker ${closed ? "closed" : "still open"}, ${saves.length ? `save sent (${saves.join(", ")}) and blocked` : "no save sent"}`,
          observed: { target, closed, saves },
        };
      },
    },
    {
      id: "empty-announced",
      check: "When nothing matches, a live region says so",
      run: async (page) => {
        await open(page);
        await page.keyboard.type("zzzzqx");
        await page.waitForTimeout(1200);
        const o = await page.locator(MENU).evaluate((root) => ({
          text: (root.textContent ?? "").replace(/\s+/g, " ").trim(),
          live: [
            ...root.querySelectorAll(
              '[role="status"], [role="alert"], [aria-live]:not([aria-live="off"])',
            ),
          ].map((l) => (l.textContent ?? "").trim()),
        }));
        return {
          pass: o.live.some((t) => /no (results|match)/i.test(t)),
          note: '"No records found" appears in the list, but not in a live region, so nothing is announced',
          observed: o,
        };
      },
    },
    {
      id: "escape-closes",
      check: "Escape closes the picker",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(600);
        const stillOpen = await page
          .locator(SEARCH)
          .isVisible()
          .catch(() => false);
        return { pass: !stillOpen, note: "the picker stayed open", observed: { stillOpen } };
      },
    },
    {
      id: "escape-restores-focus",
      check: "Escape returns keyboard focus to the cell it opened from",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(600);
        const after = await activeInfo(page);
        const onCell = await page.evaluate((cell) => {
          const a = document.activeElement;
          return !!a && a !== document.body && !!(a.matches(cell) || a.closest(cell));
        }, CELL);
        return {
          pass: onCell,
          note: `the cell keeps its soft-focus frame, but DOM focus went to ${after.tag === "body" ? "the document body" : `${after.tag} "${after.name}"`}`,
          observed: { after },
        };
      },
    },
  ],
  source: {
    path: "packages/twenty-front/src/modules/object-record/record-picker/single-record-picker/components/SingleRecordPickerMenuItemsWithSearch.tsx",
    component: "SingleRecordPickerMenuItemsWithSearch",
    line: /^export const SingleRecordPickerMenuItemsWithSearch = /,
    tagged: `${MENU} [data-kesai-component="DropdownMenuSearchInput"][data-kesai-el="StyledDropdownMenuSearchInputContainer"]`,
  },
  anatomy: [
    { element: "menu", selector: MENU, trigger: "open" },
    { element: "search-input", selector: SEARCH },
    { element: "item", selector: `${OPTION}:not([data-highlighted]):not([aria-selected="true"])` },
    { element: "item-selected", selector: `${OPTION}[aria-selected="true"]` },
    { element: "item-avatar", selector: `${OPTION} > span:first-child` },
  ],
  flow: {
    name: "open-arrow-escape",
    frameSelector: MENU,
    framePad: 24,
    steps: [
      {
        key: "Enter",
        note: "Open from the soft-focused Company cell: focus in the search",
        run: async (page) => {
          await focusCompanyCell(page);
          await page.keyboard.press("Enter");
          await loaded(page);
        },
        settleMs: 900,
      },
      { key: "ArrowDown", note: "Highlight No Company (silent: focus stays in the search)" },
      { key: "ArrowDown", note: "Highlight Lumen Harbor Bank, the checked one" },
      { key: "ArrowUp", note: "Back one" },
      {
        key: "Escape",
        note: "Close; the cell keeps its frame, focus drops to the page",
        settleMs: 600,
      },
    ],
  },
};

if (import.meta.main) await runPart(spec);
