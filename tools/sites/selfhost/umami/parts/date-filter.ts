/**
 * Umami's date filter (overview → the date range select, "Last 24 hours"), taken all the way.
 *
 *   cd tools/sites && bun run selfhost/umami/parts/date-filter.ts
 *
 * Needs the local instance (../up.sh). See src/partrun.ts for what is written. The list is the
 * same whatever the data: twelve presets, the seed having visits so All time shows. Choosing a
 * preset only changes the page's address; Custom range opens its own dialog (the date-range part).
 */
import type { Page } from "playwright";
import { activeInfo, type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { WEBSITE } from "../session.ts";

// WebsiteDateFilter gives DateFilter's wrapper min-w-[200px]; the website switcher and (after a
// longer range) the unit filter are the page's other selects.
const TRIGGER = '[class~="min-w-[200px]"] > button[data-slot="select-trigger"]';
const POPOVER = '[data-slot="select-content"]:not(:has(input[type="search"]))';
const LISTBOX = `${POPOVER} [role="listbox"]`;
const ITEM = '[data-kesai-src="src/components/input/DateFilter.tsx:138"]';
const SEPARATOR = '[data-kesai-src="src/components/input/DateFilter.tsx:137"]';

const openWithPointer = async (page: Page) => {
  await page.locator(TRIGGER).click();
  await page.locator(POPOVER).waitFor({ state: "visible" });
  await page.waitForTimeout(500);
};

const openWithKeyboard = async (page: Page) => {
  await page.locator(TRIGGER).focus();
  await page.keyboard.press("Enter");
  await page.locator(POPOVER).waitFor({ state: "visible", timeout: 3_000 });
  await page.waitForTimeout(500);
};

const popoverOpen = (page: Page) =>
  page
    .locator(POPOVER)
    .evaluate((el) => el.hasAttribute("data-open"))
    .catch(() => false);

const inPopover = (page: Page) =>
  page.evaluate((sel) => !!document.querySelector(sel)?.contains(document.activeElement), POPOVER);

/** An element's accessible name from aria-label, aria-labelledby or a <label>, else "". */
const nameOf = (page: Page, sel: string) =>
  page
    .locator(sel)
    .first()
    .evaluate((el) => {
      const by = (el.getAttribute("aria-labelledby") ?? "")
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
        .join(" ");
      const labels = (el as HTMLButtonElement).labels;
      const label = labels?.length ? [...labels].map((l) => l.textContent?.trim()).join(" ") : "";
      return (el.getAttribute("aria-label") || by || label || "").trim();
    });

const spec: PartSpec = {
  site: "umami",
  screen: "date-filter",
  part: "date-filter",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `/websites/${WEBSITE}`,
  ready: TRIGGER,
  open: openWithPointer,
  // Flush with the list's border: the overview's cards sit right beside it.
  pad: 0,
  selector: () => POPOVER,
  roleSelector: LISTBOX,
  axeSelector: POPOVER,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Opened with a click: twelve presets in five groups, Last 24 hours checked and highlighted",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the fourth preset (Last 7 days)",
      drive: async (page) => {
        await page.locator(`${POPOVER} ${ITEM}`).nth(3).hover();
      },
    },
  ],
  notApplicable: {
    open: "the list is the part: default is its open state",
    selected: "not listed separately: the current preset's check mark shows in default",
    focus: "not listed separately: opening puts focus on the current preset (default)",
    filled: "not applicable: the list has no search field",
    empty: "not applicable: the presets are fixed",
    loading: "not applicable: the presets are fixed, nothing loads",
    error: "not applicable: nothing is fetched",
    disabled: "not applicable: the select is never disabled",
  },
  keyboard: [
    {
      id: "open-with-keyboard",
      check: "Enter on the focused date select opens the list",
      run: async (page) => {
        const open = await openWithKeyboard(page)
          .then(() => true)
          .catch(() => false);
        return { pass: open, note: "the list did not open", observed: { open } };
      },
    },
    {
      id: "open-moves-focus",
      check: "Opening moves focus into the list",
      run: async (page) => {
        await openWithKeyboard(page);
        const now = await activeInfo(page);
        return {
          pass: await inPopover(page),
          note: `focus stayed outside the list, on ${now.tag} "${now.name}"`,
          observed: { focused: now },
        };
      },
    },
    {
      id: "trigger-named",
      check: "The select is named for what it picks, not only by its value",
      run: async (page) => {
        const name = await nameOf(page, TRIGGER);
        const role = await page.locator(TRIGGER).getAttribute("role");
        return {
          pass: /date|range|period/i.test(name),
          note: `the ${role} has no name: a combobox doesn't take one from its text, so a screen reader says "combobox, Last 24 hours" with nothing about dates (axe: button-name)`,
          observed: { role, name },
        };
      },
    },
    {
      id: "list-named",
      check: "The open list has an accessible name",
      run: async (page) => {
        await openWithKeyboard(page);
        const name = await nameOf(page, LISTBOX);
        return {
          pass: name.length > 0,
          note: "the listbox has no name or labelledby: it is announced as an unnamed list",
          observed: { name },
        };
      },
    },
    {
      id: "arrows-move",
      check: "Arrow Up and Down move between presets",
      run: async (page) => {
        await openWithKeyboard(page);
        const a = await activeInfo(page);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(150);
        const b = await activeInfo(page);
        await page.keyboard.press("ArrowUp");
        await page.waitForTimeout(150);
        const c = await activeInfo(page);
        return {
          pass: a.name !== b.name && c.name === a.name,
          note: `"${a.name}" → Arrow Down "${b.name}" → Arrow Up "${c.name}"`,
          observed: { a, b, c },
        };
      },
    },
    {
      id: "current-exposed",
      check: "The current preset is marked selected for assistive tech",
      run: async (page) => {
        await openWithKeyboard(page);
        const selected = await page
          .locator(`${POPOVER} ${ITEM}[aria-selected="true"]`)
          .evaluateAll((els) => els.map((e) => e.textContent?.trim()));
        return {
          pass: selected.length === 1 && selected[0] === "Last 24 hours",
          note: `aria-selected on ${JSON.stringify(selected)}`,
          observed: { selected },
        };
      },
    },
    {
      id: "escape-restores-focus",
      check: "Escape closes the list and returns focus to the select",
      run: async (page) => {
        await openWithKeyboard(page);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(400);
        const open = await popoverOpen(page);
        const onTrigger = await page
          .locator(TRIGGER)
          .evaluate((el) => el === document.activeElement);
        const after = await activeInfo(page);
        return {
          pass: !open && onTrigger,
          note: `list ${open ? "still open" : "closed"}, focus on ${after.tag} "${after.name}"`,
          observed: { open, onTrigger, after },
        };
      },
    },
    {
      id: "enter-chooses",
      check: "Enter on a preset switches to it",
      run: async (page) => {
        await openWithKeyboard(page);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(150);
        const target = await activeInfo(page);
        await page.keyboard.press("Enter");
        await page.waitForTimeout(1500);
        const date = new URL(page.url()).searchParams.get("date");
        const label = (await page.locator(TRIGGER).textContent())?.trim();
        return {
          pass: label === target.name && !!date,
          note: `chose "${target.name}", the select reads "${label}", date=${date}`,
          observed: { target: target.name, label, date },
        };
      },
    },
  ],
  source: {
    path: "src/components/input/DateFilter.tsx",
    component: "DateFilter",
    line: /^export function DateFilter\(/,
    tagged: `${POPOVER} ${ITEM}`,
  },
  anatomy: [
    { element: "popover", selector: POPOVER, trigger: "open" },
    { element: "trigger", selector: TRIGGER, trigger: "hover" },
    { element: "list", selector: LISTBOX },
    {
      element: "item",
      selector: `${POPOVER} ${ITEM}[aria-selected="false"]`,
      trigger: "highlight",
    },
    { element: "item-current", selector: `${POPOVER} ${ITEM}[aria-selected="true"]` },
    { element: "separator", selector: `${POPOVER} ${SEPARATOR}` },
    { element: "check", selector: `${POPOVER} ${ITEM}[aria-selected="true"] svg` },
  ],
  flow: {
    name: "open-arrow-escape",
    frameSelector: POPOVER,
    framePad: 24,
    steps: [
      {
        key: "Enter",
        note: "Open from the focused select: focus on Last 24 hours",
        run: async (page) => {
          await page.locator(TRIGGER).focus();
          await page.keyboard.press("Enter");
        },
        settleMs: 700,
      },
      { key: "ArrowDown", note: "Next preset, over the rule: This week" },
      { key: "ArrowDown", note: "Last 7 days" },
      { key: "t", note: "A letter jumps to a preset that starts with it: This week" },
      { key: "Escape", note: "Close, back on the select", settleMs: 600 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
