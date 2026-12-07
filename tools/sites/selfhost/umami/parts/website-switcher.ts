/**
 * Umami's website switcher (top bar → the current website's name), taken all the way.
 *
 *   cd tools/sites && bun run selfhost/umami/parts/website-switcher.ts
 *
 * Needs the local instance (../up.sh). See src/partrun.ts for what is written. The seed has three
 * fictional websites; choosing one only navigates between them on this machine.
 */
import type { Page } from "playwright";
import { activeInfo, type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { WEBSITE } from "../session.ts";

const TRIGGER = 'button[role="combobox"]:has-text("Tidepool Docs")';
const ITEM = '[data-kesai-src="src/components/input/WebsiteSelect.tsx:110"]';
// The website list is the only select with a search field (the date filter has none).
const POPOVER = '[data-slot="select-content"]:has(input[type="search"])';
const SEARCH = `${POPOVER} input[type="search"]`;
const LISTBOX = `${POPOVER} [role="listbox"]`;

const openWithPointer = async (page: Page) => {
  await page.locator(TRIGGER).click();
  await page.locator(POPOVER).waitFor({ state: "visible" });
  await page.waitForTimeout(400);
};

const openWithKeyboard = async (page: Page) => {
  await page.locator(TRIGGER).focus();
  await page.keyboard.press("Enter");
  await page.locator(POPOVER).waitFor({ state: "visible", timeout: 3_000 });
  await page.waitForTimeout(400);
};

const popoverOpen = (page: Page) =>
  page
    .locator(POPOVER)
    .evaluate((el) => el.hasAttribute("data-open"))
    .catch(() => false);

const inPopover = (page: Page) =>
  page.evaluate((sel) => !!document.querySelector(sel)?.contains(document.activeElement), POPOVER);

const visibleItems = (page: Page) =>
  page.locator(`${POPOVER} ${ITEM}`).evaluateAll((els) => els.map((e) => e.textContent?.trim()));

/** The search refetches from the server: poll until the list settles on what we expect. */
const waitForItems = async (page: Page, ok: (items: (string | undefined)[]) => boolean) => {
  let items = await visibleItems(page);
  for (let i = 0; i < 20 && !ok(items); i++) {
    await page.waitForTimeout(250);
    items = await visibleItems(page);
  }
  return items;
};

const searchFocused = (page: Page) =>
  page.evaluate((sel) => document.activeElement === document.querySelector(sel), SEARCH);

const spec: PartSpec = {
  site: "umami",
  screen: "website-switcher",
  part: "website-switcher",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `/websites/${WEBSITE}`,
  ready: TRIGGER,
  open: openWithPointer,
  // A floating list with a shadow: keep its edge in the crop.
  pad: 16,
  selector: () => POPOVER,
  roleSelector: LISTBOX,
  axeSelector: POPOVER,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Opened with a click: search field focused, the current website checked",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the first website",
      drive: async (page) => {
        await page.locator(`${POPOVER} ${ITEM}`).first().hover();
      },
    },
    {
      state: "filled",
      variants: ["light", "dark"],
      note: '"fern" typed in the search: the list narrows to one website',
      drive: async (page) => {
        await page.locator(SEARCH).fill("fern");
        await waitForItems(page, (xs) => xs.length === 1);
      },
    },
    {
      state: "empty",
      variants: ["light", "dark"],
      note: '"zzz" typed: no website matches, so "No results found"',
      drive: async (page) => {
        await page.locator(SEARCH).fill("zzz");
        await waitForItems(page, (xs) => xs.length === 0);
      },
    },
  ],
  notApplicable: {
    open: "the list is the part: default is its open state",
    selected: "not listed separately: the current website's check mark shows in default",
    focus: "not listed separately: opening with a click focuses the search field (default)",
    loading: "not captured: the list loads in well under a frame on this machine",
    error: "not applicable: a failed search shows the empty state",
    disabled: "not applicable: the switcher is never disabled",
  },
  keyboard: [
    {
      id: "open-with-keyboard",
      check: "Enter on the focused switcher opens the list",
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
        const inside = await inPopover(page);
        return {
          pass: inside,
          note: `focus stayed outside the list, on ${now.tag} "${now.name}"`,
          observed: { focused: now },
        };
      },
    },
    {
      id: "open-focus-consistent",
      check: "Every open lands focus in the same place (the search field)",
      run: async (page) => {
        // A person opens it after the page has settled; the first open is the one that differs.
        await page.waitForTimeout(1500);
        const landed: string[] = [];
        for (const how of ["key", "click", "key", "click", "key", "click", "key", "click"]) {
          if (how === "key") await openWithKeyboard(page);
          else await openWithPointer(page);
          const a = await activeInfo(page);
          landed.push(`${how}: ${a.tag === "input" ? "search" : `option "${a.name}"`}`);
          await page.keyboard.press("Escape");
          await page.waitForTimeout(350);
          await page.mouse.move(2, 2);
        }
        const search = landed.filter((l) => l.endsWith("search")).length;
        return {
          pass: search === landed.length,
          note: `search focused on ${search} of ${landed.length} opens (first: ${landed[0]}). zen's search has autoFocus while Base UI focuses the selected item`,
          observed: {
            landed,
            why: "@umami/react-zen 0.255 Select renders SearchField with autoFocus: true inside Base UI's Select popup, which focuses the selected item on open",
          },
        };
      },
    },
    {
      id: "search-reachable",
      check: "From the list, Shift+Tab reaches the search field",
      run: async (page) => {
        // The first open on a settled page puts focus on the current website, in the list.
        await page.waitForTimeout(1500);
        await openWithKeyboard(page);
        // Usually already on the current website; if this open won the race for the search
        // field, put focus where the first open normally leaves it.
        const landed = await activeInfo(page);
        if (landed.tag === "input")
          await page.locator(`${POPOVER} ${ITEM}[aria-selected="true"]`).focus();
        const from = await activeInfo(page);
        await page.keyboard.press("Shift+Tab");
        await page.waitForTimeout(200);
        const to = await activeInfo(page);
        const reached = await searchFocused(page);
        return {
          pass: reached,
          note: `Shift+Tab from an option went to ${to.tag} "${to.name.slice(0, 20)}": once focus is in the list the search can't be reached, and typing jumps to a name instead`,
          observed: { landed, from, to, open: await popoverOpen(page) },
        };
      },
    },
    {
      id: "search-labelled",
      check: "The search field has an accessible name",
      run: async (page) => {
        await openWithPointer(page);
        const label = await page.locator(SEARCH).getAttribute("aria-label");
        return { pass: !!label, note: "the search field has no label", observed: { label } };
      },
    },
    {
      id: "type-filters",
      check: "Typing in the search narrows the list",
      run: async (page) => {
        await openWithPointer(page);
        await page.locator(SEARCH).click();
        const focused = await searchFocused(page);
        await page.keyboard.type("fern");
        const items = await waitForItems(page, (xs) => xs.length === 1);
        return {
          pass: items.length === 1 && items[0] === "Fernway Journal",
          note: `search focused ${focused}; after "fern" the list shows ${JSON.stringify(items)}`,
          observed: { focused, items },
        };
      },
    },
    {
      id: "arrows-move",
      check: "Arrow Up and Down move between websites",
      run: async (page) => {
        await openWithKeyboard(page);
        if (await searchFocused(page)) await page.keyboard.press("ArrowDown");
        const a = await activeInfo(page);
        await page.keyboard.press("ArrowUp");
        await page.waitForTimeout(150);
        const b = await activeInfo(page);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(150);
        const c = await activeInfo(page);
        return {
          pass: b.tag === "div" && c.tag === "div" && b.name !== c.name,
          note: `"${a.name}" → Arrow Up "${b.name}" → Arrow Down "${c.name}"`,
          observed: { a, b, c },
        };
      },
    },
    {
      id: "current-exposed",
      check: "The current website is marked selected for assistive tech",
      run: async (page) => {
        await openWithKeyboard(page);
        const selected = await page
          .locator(`${POPOVER} ${ITEM}[aria-selected="true"]`)
          .evaluateAll((els) => els.map((e) => e.textContent?.trim()));
        return {
          pass: selected.length === 1 && selected[0] === "Tidepool Docs",
          note: `aria-selected on ${JSON.stringify(selected)}`,
          observed: { selected },
        };
      },
    },
    {
      id: "empty-announced",
      check: '"No results found" is announced when a search matches nothing',
      run: async (page) => {
        await openWithPointer(page);
        await page.locator(SEARCH).fill("zzz");
        await waitForItems(page, (xs) => xs.length === 0);
        await page.waitForTimeout(300);
        const info = await page.locator(POPOVER).evaluate((el) => ({
          // biome-ignore lint/performance/useDomNodeTextContent: the rendered text, as a reader sees it
          text: (el as HTMLElement).innerText.trim(),
          live: [...el.querySelectorAll("[role=status],[role=alert],[aria-live]")].length,
          listbox: el.querySelector("[role=listbox]")?.getAttribute("aria-label") ?? null,
        }));
        return {
          pass: /No results/.test(info.text) && info.live > 0,
          note: /No results/.test(info.text)
            ? '"No results found" is shown but not in a live region, so a screen reader says nothing as the list empties'
            : "no empty message",
          observed: info,
        };
      },
    },
    {
      id: "escape-restores-focus",
      check: "Escape closes the list and returns focus to the switcher",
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
      check: "Enter on a website switches to it",
      run: async (page) => {
        await openWithKeyboard(page);
        if (await searchFocused(page)) await page.keyboard.press("ArrowDown");
        await page.keyboard.press("ArrowUp");
        await page.waitForTimeout(150);
        const target = await activeInfo(page);
        await page.keyboard.press("Enter");
        await page.waitForTimeout(1500);
        const url = new URL(page.url()).pathname;
        return {
          pass: url !== `/websites/${WEBSITE}` && url.startsWith("/websites/"),
          note: `chose "${target.name}", now on ${url}`,
          observed: { target: target.name, url },
        };
      },
    },
  ],
  source: {
    path: "src/components/input/WebsiteSelect.tsx",
    component: "WebsiteSelect",
    line: /^export function WebsiteSelect\(/,
    tagged: `${POPOVER} ${ITEM}`,
  },
  anatomy: [
    { element: "popover", selector: POPOVER, trigger: "open" },
    { element: "trigger", selector: TRIGGER, trigger: "hover" },
    { element: "search", selector: `${POPOVER} [role="search"]` },
    { element: "search-input", selector: SEARCH },
    { element: "list", selector: LISTBOX },
    {
      element: "item",
      selector: `${POPOVER} ${ITEM}[aria-selected="false"]`,
      trigger: "highlight",
    },
    { element: "item-current", selector: `${POPOVER} ${ITEM}[aria-selected="true"]` },
    { element: "check", selector: `${POPOVER} ${ITEM}[aria-selected="true"] svg` },
  ],
  flow: {
    name: "open-arrow-escape",
    frameSelector: POPOVER,
    framePad: 24,
    steps: [
      {
        key: "Enter",
        note: "Open from the focused switcher",
        run: async (page) => {
          await page.locator(TRIGGER).focus();
          await page.keyboard.press("Enter");
        },
        settleMs: 700,
      },
      { key: "ArrowUp", note: "Previous website" },
      { key: "ArrowUp", note: "And the first" },
      { key: "f", note: "A letter jumps to a match; it does not search" },
      { key: "Shift+Tab", note: "Out to the switcher, past the search field", settleMs: 500 },
      { key: "Escape", note: "Close", settleMs: 600 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
