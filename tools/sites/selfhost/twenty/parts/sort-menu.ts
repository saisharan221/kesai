/**
 * Twenty's view-bar sort menu (Companies → Sort): a direction select (Ascending / Descending),
 * a field search, and the object's fields grouped into visible and hidden.
 *
 *   cd tools/sites && bun run selfhost/twenty/parts/sort-menu.ts
 *
 * Needs the local instance (../up.sh). See src/partrun.ts for what is written. Choosing a field
 * adds an unsaved sort to the view in this browser only (the view bar shows Reset / Update view);
 * nothing is saved, and a reload drops it.
 */
import type { Page } from "playwright";
import { activeInfo, type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";

export const TRIGGER = '[data-kesai-el="StyledRightSection"] > button[aria-haspopup="dialog"]';
export const MENU = '[role="dialog"][data-dropdown-content]:has(input[aria-label="Search fields"])';
const SEARCH = `${MENU} input[aria-label="Search fields"]`;
const ITEM = `${MENU} [data-dropdown-option-item]`;
const FOCUSED = `${ITEM}:focus`;
const DIRECTION = `${MENU} [role="button"][aria-haspopup="dialog"]`;

const open = async (page: Page) => {
  await page.locator(TRIGGER).click();
  await page.locator(SEARCH).waitFor({ state: "visible" });
  await page.waitForTimeout(400);
};

const openWithKeyboard = async (page: Page) => {
  await page.locator(TRIGGER).focus();
  await page.keyboard.press("Enter");
  await page.locator(SEARCH).waitFor({ state: "visible", timeout: 3_000 });
  await page.waitForTimeout(400);
};

/** The focused row's label: the menu's highlight is real focus on the row. */
const focusedRow = (page: Page) =>
  page.evaluate((item) => {
    const el = document.activeElement?.closest(item);
    return (el?.textContent ?? "").trim();
  }, ITEM);
const visibleRows = (page: Page) =>
  page.locator(ITEM).evaluateAll((els) => els.map((e) => (e.textContent ?? "").trim()));
const onTrigger = (page: Page) =>
  page.locator(TRIGGER).evaluate((el) => el === document.activeElement);

export const spec: PartSpec = {
  site: "twenty",
  screen: "companies",
  part: "sort-menu",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/objects/companies",
  ready: TRIGGER,
  open,
  pad: 16,
  selector: () => MENU,
  axeSelector: MENU,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Opened with a click: focus in the search field, no row highlighted",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the third field (Created by)",
      drive: async (page) => {
        await page.locator(ITEM).nth(2).hover();
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Arrow Down twice: focus on the second field (Domain Name)",
      drive: async (page) => {
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("ArrowDown");
      },
    },
    {
      state: "open",
      variants: ["light", "dark"],
      note: "The direction select (Ascending) opened: Ascending and Descending listed over the menu",
      drive: async (page) => {
        await page.locator(DIRECTION).click();
        await page.waitForTimeout(400);
      },
    },
    {
      state: "filled",
      variants: ["light", "dark"],
      note: '"dom" typed in the search: the list narrows to Domain Name',
      drive: async (page) => {
        await page.locator(SEARCH).fill("dom");
      },
    },
    {
      state: "empty",
      variants: ["light", "dark"],
      note: '"zzz" typed: no field matches; only the header and the direction select remain',
      drive: async (page) => {
        await page.locator(SEARCH).fill("zzz");
      },
    },
  ],
  notApplicable: {
    selected:
      "not applicable: choosing a field closes the menu and adds a sort chip to the view bar, outside the part",
    loading: "not captured: the fields are in memory before the menu opens",
    error: "not applicable: filtering happens in the browser",
    disabled: "not applicable: the Sort button is never disabled",
  },
  keyboard: [
    {
      id: "open-focuses-input",
      check: "Enter on the focused Sort button opens the menu with focus in the search field",
      run: async (page) => {
        const opened = await openWithKeyboard(page)
          .then(() => true)
          .catch(() => false);
        const inSearch =
          opened && (await page.locator(SEARCH).evaluate((el) => el === document.activeElement));
        const now = await activeInfo(page);
        return {
          pass: inSearch,
          note: opened ? `focus went to ${now.tag} "${now.name}"` : "the menu did not open",
          observed: { opened, focused: now },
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
          placeholder: el.getAttribute("placeholder"),
        }));
        return { pass: !!o.ariaLabel, note: "only a placeholder", observed: o };
      },
    },
    {
      id: "type-filters",
      check: "Typing in the search narrows the list",
      run: async (page) => {
        await openWithKeyboard(page);
        await page.keyboard.type("dom");
        await page.waitForTimeout(400);
        const shown = await visibleRows(page);
        return {
          pass: shown.length === 1 && shown[0] === "Domain Name",
          note: `after "dom" the list shows ${JSON.stringify(shown)}`,
          observed: { shown },
        };
      },
    },
    {
      id: "arrows-browse",
      check:
        "Arrow Down from the search reaches the first field, Down again the next, and Up comes back",
      run: async (page) => {
        await openWithKeyboard(page);
        const seen: string[] = [await focusedRow(page)];
        for (const key of ["ArrowDown", "ArrowDown", "ArrowUp"]) {
          await page.keyboard.press(key);
          await page.waitForTimeout(200);
          seen.push(await focusedRow(page));
        }
        const [, first, next, back] = seen;
        return {
          pass: !!first && !!next && next !== first && back === first,
          note: `focus went ${JSON.stringify(seen)}`,
          observed: { seen },
        };
      },
    },
    {
      id: "highlight-announced",
      check: "The highlighted field is exposed to assistive tech (it has focus)",
      run: async (page) => {
        await openWithKeyboard(page);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(200);
        const row = await focusedRow(page);
        return {
          pass: !!row,
          note: "no row took focus",
          observed: { focused: await activeInfo(page) },
        };
      },
    },
    {
      id: "enter-runs",
      check: "Enter on a focused field adds the sort (a chip appears in the view bar)",
      run: async (page) => {
        await openWithKeyboard(page);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(200);
        const target = await focusedRow(page);
        await page.keyboard.press("Enter");
        await page.waitForTimeout(1000);
        const closed = !(await page
          .locator(SEARCH)
          .isVisible()
          .catch(() => false));
        const reset = await page.getByText("Reset", { exact: true }).count();
        return {
          pass: !!target && reset > 0,
          note: `Enter on "${target}" added no sort`,
          observed: { target, closed, chip: reset > 0 },
        };
      },
    },
    {
      id: "empty-announced",
      check: "When nothing matches, a live region says so",
      run: async (page) => {
        await openWithKeyboard(page);
        await page.keyboard.type("zzzzqx");
        await page.waitForTimeout(500);
        const o = await page.locator(MENU).evaluate((root) => ({
          text: (root.textContent ?? "").replace(/\s+/g, " ").trim(),
          live: [
            ...root.querySelectorAll(
              '[role="status"], [role="alert"], [aria-live]:not([aria-live="off"])',
            ),
          ].map((l) => (l.textContent ?? "").trim()),
        }));
        const pass = o.live.some((t) => /no (results|match)/i.test(t));
        return {
          pass,
          note: "the list just empties: no message, and nothing announced",
          observed: o,
        };
      },
    },
    {
      id: "escape-closes",
      check: "Escape closes the menu",
      run: async (page) => {
        await openWithKeyboard(page);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(600);
        const stillOpen = await page
          .locator(SEARCH)
          .isVisible()
          .catch(() => false);
        return { pass: !stillOpen, note: "the menu stayed open", observed: { stillOpen } };
      },
    },
    {
      id: "escape-restores-focus",
      check: "Escape returns focus to the Sort button",
      run: async (page) => {
        await openWithKeyboard(page);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(200);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(600);
        const after = await activeInfo(page);
        return {
          pass: await onTrigger(page),
          note: `focus went to ${after.tag === "body" ? "the document body" : `${after.tag} "${after.name}"`}`,
          observed: { after },
        };
      },
    },
  ],
  source: {
    path: "packages/twenty-front/src/modules/object-record/object-sort-dropdown/components/ObjectSortDropdownButton.tsx",
    component: "ObjectSortDropdownButton",
    line: /^export const ObjectSortDropdownButton = /,
    tagged: `${MENU} [data-kesai-component="DropdownMenuInnerSelect"]`,
  },
  anatomy: [
    { element: "menu", selector: MENU, trigger: "open" },
    { element: "trigger", selector: TRIGGER, trigger: "hover" },
    { element: "direction", selector: DIRECTION },
    { element: "search-input", selector: SEARCH },
    { element: "item", selector: `${ITEM}:not(:focus)` },
    { element: "item-focused", selector: FOCUSED, trigger: "highlight" },
    { element: "item-icon", selector: `${ITEM} svg` },
  ],
  flow: {
    name: "open-arrow-enter-escape",
    frameSelector: MENU,
    framePad: 24,
    steps: [
      {
        key: "Enter",
        note: "Open from the focused Sort button: focus in the search",
        run: async (page) => {
          await page.locator(TRIGGER).focus();
          await page.keyboard.press("Enter");
        },
        settleMs: 700,
      },
      { key: "ArrowDown", note: "Focus moves onto the first field (Name)" },
      { key: "ArrowDown", note: "And the next (Domain Name)" },
      { key: "ArrowUp", note: "Back one" },
      { key: "Escape", note: "Close; focus back on Sort", settleMs: 600 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
