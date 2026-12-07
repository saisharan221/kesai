/**
 * Twenty's view-bar filter menu (Companies → Filter): a searchable list of the object's fields,
 * grouped into visible and hidden, with "Search any field" and "Advanced filter" at the foot.
 *
 *   cd tools/sites && bun run selfhost/twenty/parts/filter-menu.ts
 *
 * Needs the local instance (../up.sh). See src/partrun.ts for what is written. Choosing a field
 * only opens its value step in this browser; nothing is saved.
 */
import type { Page } from "playwright";
import { activeInfo, type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";

const TRIGGER_WRAP = '[aria-controls^="view-bar-main-filter-dropdown-id-"]';
const TRIGGER = `${TRIGGER_WRAP} button`;
const MENU = '[id^="view-bar-main-filter-dropdown-id-"]:not([id$="-options"])';
const SEARCH = `${MENU} input[placeholder="Search fields"]`;
const ITEM = `${MENU} [data-kesai-component="SelectableListItem"] > button`;
const HIGHLIGHTED = `${ITEM}[data-highlighted]`;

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

const menuOpen = (page: Page) =>
  page
    .locator(SEARCH)
    .isVisible()
    .catch(() => false);
const highlighted = (page: Page) =>
  page
    .locator(HIGHLIGHTED)
    .first()
    .innerText()
    .then((t) => t.trim().split("\n")[0] ?? "")
    .catch(() => "");
const items = (page: Page) =>
  page.locator(ITEM).evaluateAll((els) => els.map((e) => (e.textContent ?? "").trim()));

const spec: PartSpec = {
  site: "twenty",
  screen: "companies",
  part: "filter-menu",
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
      note: "Opened with a click: search field focused, the first field highlighted",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the third field",
      drive: async (page) => {
        await page.locator(ITEM).nth(2).hover();
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Arrow Down twice: the highlight on the third field",
      drive: async (page) => {
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("ArrowDown");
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
      // Dark is left out: the highlighted "Search any field" row fills most of the shrunken menu,
      // so the background cross-check reads the highlight, not the menu.
      variants: ["light"],
      note: '"zzz" typed: no field matches, only the footer actions remain',
      drive: async (page) => {
        await page.locator(SEARCH).fill("zzz");
      },
    },
  ],
  notApplicable: {
    open: "the menu is the part: default is its open state",
    selected: "not applicable: choosing a field replaces the list with that field's value step",
    loading: "not captured: the fields are in memory before the menu opens",
    error: "not applicable: filtering happens in the browser",
    disabled: "not applicable: the Filter button is never disabled",
  },
  keyboard: [
    {
      id: "open-with-keyboard",
      check: "Enter on the focused Filter button opens the menu",
      run: async (page) => {
        const opened = await openWithKeyboard(page)
          .then(() => true)
          .catch(() => false);
        return { pass: opened, note: "the menu did not open", observed: { opened } };
      },
    },
    {
      id: "open-moves-focus",
      check: "Opening moves focus to the search field",
      run: async (page) => {
        await openWithKeyboard(page);
        const now = await activeInfo(page);
        const inSearch = await page.locator(SEARCH).evaluate((el) => el === document.activeElement);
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
          note: `only a placeholder ("${o.placeholder}"), which disappears as soon as you type`,
          observed: o,
        };
      },
    },
    {
      id: "type-filters",
      check: "Typing in the search narrows the list",
      run: async (page) => {
        await open(page);
        await page.keyboard.type("dom");
        await page.waitForTimeout(400);
        const shown = await items(page);
        const fields = shown.filter((t) => !/^(Search any field|Advanced filter)/.test(t));
        return {
          pass: fields.length === 1 && fields[0] === "Domain Name",
          note: `after "dom" the list shows ${JSON.stringify(shown)}`,
          observed: { shown },
        };
      },
    },
    {
      id: "arrow-down-moves",
      check: "Arrow Down moves the highlight to the next field",
      run: async (page) => {
        await openWithKeyboard(page);
        const from = await highlighted(page);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(200);
        const to = await highlighted(page);
        return {
          pass: !!from && !!to && from !== to,
          note: `highlight "${from}" → "${to}"`,
          observed: { from, to },
        };
      },
    },
    {
      id: "arrow-up-moves",
      check: "Arrow Up moves the highlight back",
      run: async (page) => {
        await openWithKeyboard(page);
        const first = await highlighted(page);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(200);
        await page.keyboard.press("ArrowUp");
        await page.waitForTimeout(200);
        const back = await highlighted(page);
        return {
          pass: !!first && back === first,
          note: `after Down then Up the highlight is on "${back}", not "${first}"`,
          observed: { first, back },
        };
      },
    },
    {
      id: "highlight-announced",
      check:
        "The highlighted field is exposed to assistive tech (focus, aria-activedescendant or a selected option)",
      run: async (page) => {
        await openWithKeyboard(page);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(200);
        const o = await page.evaluate(
          ({ search, hl }) => {
            const i = document.querySelector(search);
            const h = document.querySelector(hl);
            return {
              activeDescendant: i?.getAttribute("aria-activedescendant") ?? null,
              highlightedId: h?.id || null,
              role: h?.getAttribute("role") ?? null,
              ariaSelected: h?.getAttribute("aria-selected") ?? null,
              focusOnHighlighted: !!h && document.activeElement === h,
            };
          },
          { search: SEARCH, hl: HIGHLIGHTED },
        );
        const pass =
          o.focusOnHighlighted ||
          (!!o.activeDescendant && o.activeDescendant === o.highlightedId) ||
          (o.ariaSelected === "true" && o.role === "option");
        return {
          pass,
          note: "focus stays in the search field and the highlight is only data-highlighted: a screen reader hears nothing as it moves",
          observed: o,
        };
      },
    },
    {
      id: "enter-runs",
      check: "Enter on the highlighted field chooses it (the value step opens)",
      run: async (page) => {
        await openWithKeyboard(page);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(200);
        const target = await highlighted(page);
        await page.keyboard.press("Enter");
        await page.waitForTimeout(800);
        const listGone = !(await page
          .locator(SEARCH)
          .isVisible()
          .catch(() => false));
        const text = await page
          .locator('[id^="view-bar-main-filter-dropdown-id-"]:not([id$="-options"])')
          .innerText()
          .catch(() => "");
        return {
          pass: listGone && text.includes(target),
          note: `Enter on "${target}" left ${listGone ? "a step without it" : "the field list showing"}`,
          observed: { target, text: text.slice(0, 120) },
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
        const stillOpen = await menuOpen(page);
        return { pass: !stillOpen, note: "the menu stayed open", observed: { stillOpen } };
      },
    },
    {
      id: "escape-restores-focus",
      check: "Escape returns focus to the Filter button",
      run: async (page) => {
        await openWithKeyboard(page);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(600);
        const onTrigger = await page
          .locator(TRIGGER)
          .evaluate((el) => el === document.activeElement);
        const after = await activeInfo(page);
        return {
          pass: onTrigger,
          note: `focus went to ${after.tag === "body" ? "the document body" : `${after.tag} "${after.name}"`}`,
          observed: { after },
        };
      },
    },
  ],
  source: {
    path: "packages/twenty-front/src/modules/views/components/ViewBarFilterDropdownFieldSelectMenu.tsx",
    component: "ViewBarFilterDropdownFieldSelectMenu",
    line: /^export const ViewBarFilterDropdownFieldSelectMenu = /,
    tagged: "#scroll-wrapper-view-bar-dropdown-filter-field-select-menu",
  },
  anatomy: [
    { element: "menu", selector: MENU, trigger: "open" },
    { element: "trigger", selector: TRIGGER, trigger: "hover" },
    { element: "search-input", selector: SEARCH },
    { element: "item", selector: `${ITEM}:not([data-highlighted])`, trigger: "highlight" },
    { element: "item-highlighted", selector: HIGHLIGHTED },
    { element: "item-icon", selector: `${ITEM} svg` },
  ],
  flow: {
    name: "open-arrow-enter-escape",
    frameSelector: MENU,
    framePad: 24,
    steps: [
      {
        key: "Enter",
        note: "Open from the focused Filter button",
        run: async (page) => {
          await page.locator(TRIGGER).focus();
          await page.keyboard.press("Enter");
        },
        settleMs: 700,
      },
      { key: "ArrowDown", note: "Next field (silent: focus stays in the search)" },
      { key: "ArrowDown", note: "And the next" },
      { key: "ArrowUp", note: "Back one" },
      { key: "Escape", note: "Close; focus drops to the page", settleMs: 600 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
