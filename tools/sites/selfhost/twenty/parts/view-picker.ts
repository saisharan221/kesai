/**
 * Twenty's view picker (Companies, top left of the view bar): the "All Companies · 12" button and
 * its menu of the object's views, with "Add view" at the foot.
 *
 *   cd tools/sites && bun run selfhost/twenty/parts/view-picker.ts
 *
 * Needs the local instance (../up.sh). See src/partrun.ts for what is written. The menu opens only
 * by pointer; no check chooses a view, so nothing is switched or saved.
 */
import type { Page } from "playwright";
import { activeInfo, type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";

const TRIGGER = '[aria-controls^="view-picker-"][aria-controls$="-options"]';
const MENU = 'div[id^="view-picker-"]:not([id$="-options"])';
const ITEM = `${MENU} button:not([aria-label="More options"])`;
const HIGHLIGHTED = `${ITEM}[data-highlighted]`;

const open = async (page: Page) => {
  await page.locator(TRIGGER).click();
  await page.locator(MENU).waitFor({ state: "visible" });
  await page.waitForTimeout(400);
};

const menuOpen = (page: Page) =>
  page
    .locator(MENU)
    .isVisible()
    .catch(() => false);
const highlighted = (page: Page) =>
  page
    .locator(HIGHLIGHTED)
    .first()
    .innerText()
    .then((t) => t.trim().split("\n")[0] ?? "")
    .catch(() => "");
const onTrigger = (page: Page) =>
  page.evaluate((sel) => {
    const a = document.activeElement;
    return !!a && a !== document.body && !!(a.matches(sel) || a.closest(sel));
  }, TRIGGER);

export const spec: PartSpec = {
  site: "twenty",
  screen: "companies",
  part: "view-picker",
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
      note: "Opened with a click: the current view, All Companies, tinted as highlighted",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the second row (Key accounts): its tint and its More options button",
      drive: async (page) => {
        await page.locator(ITEM).nth(1).hover();
      },
    },
  ],
  notApplicable: {
    open: "the menu is the part: default is its open state",
    focus:
      "not reachable: the rows take no keyboard focus (Tab leaves the menu for Filter) and the arrow keys do nothing",
    selected:
      "shown in default: the current view's row is the highlighted one; choosing another view switches the page",
    filled: "not applicable: the menu has no search field",
    empty: "not applicable: an object always has at least one view",
    loading: "not captured: the views are in memory before the menu opens",
    error: "not applicable: nothing is fetched when it opens",
    disabled: "not applicable: the picker is never disabled",
  },
  keyboard: [
    {
      id: "trigger-tabbable",
      check: "Tab from the page start reaches the view picker button",
      run: async (page) => {
        await page.mouse.click(2, 2);
        const passed: string[] = [];
        for (let i = 0; i < 40; i++) {
          await page.keyboard.press("Tab");
          await page.waitForTimeout(60);
          if (await onTrigger(page)) return { pass: true, observed: { presses: i + 1 } };
          passed.push((await activeInfo(page)).name);
        }
        return {
          pass: false,
          note: "Tab skips the button (it is a div with role=button and no tabindex): the menu opens only by pointer",
          observed: { passed: passed.slice(0, 12) },
        };
      },
    },
    {
      id: "open-moves-focus",
      check: "Opening moves focus into the menu",
      run: async (page) => {
        await open(page);
        const now = await activeInfo(page);
        const inMenu = await page.evaluate((sel) => !!document.activeElement?.closest(sel), MENU);
        return {
          pass: inMenu,
          note: `focus stayed on ${now.tag === "body" ? "the document body" : `${now.tag} "${now.name}"`}`,
          observed: { focused: now },
        };
      },
    },
    {
      id: "arrow-down-moves",
      check: "Arrow Down moves the highlight to the next view",
      run: async (page) => {
        await open(page);
        const from = await highlighted(page);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(250);
        const to = await highlighted(page);
        return {
          pass: !!from && !!to && from !== to,
          note: `the highlight stayed on "${from}"`,
          observed: { from, to },
        };
      },
    },
    {
      id: "arrow-up-moves",
      check: "Arrow Up moves the highlight back",
      run: async (page) => {
        await open(page);
        const first = await highlighted(page);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(200);
        await page.keyboard.press("ArrowUp");
        await page.waitForTimeout(200);
        const back = await highlighted(page);
        const down = first;
        // Up only counts if Down moved first: a highlight that never moves is no pass.
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(200);
        const moved = (await highlighted(page)) !== down;
        return {
          pass: moved && back === first,
          note: `the highlight never left "${first}"`,
          observed: { first, back, moved },
        };
      },
    },
    {
      id: "current-marked",
      check:
        "The current view's row is exposed as selected (aria-selected, aria-checked or aria-current)",
      run: async (page) => {
        await open(page);
        const o = await page.evaluate((hl) => {
          const h = document.querySelector(hl);
          const host = h?.closest('[role="option"], [role="menuitemradio"], [aria-current]') ?? h;
          return {
            row: h?.textContent?.trim() ?? null,
            role: host?.getAttribute("role") ?? null,
            ariaSelected: host?.getAttribute("aria-selected") ?? null,
            ariaCurrent: host?.getAttribute("aria-current") ?? null,
          };
        }, HIGHLIGHTED);
        const pass =
          (o.role === "option" && o.ariaSelected === "true") ||
          (!!o.ariaCurrent && o.ariaCurrent !== "false");
        return {
          pass,
          note: `"${o.row}" is a plain button inside a draggable role=button wrapper; only its tint says it is current`,
          observed: o,
        };
      },
    },
    {
      id: "highlight-announced",
      check: "The highlighted view is exposed to assistive tech (focus or a selected option)",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(200);
        const o = await page.evaluate((hl) => {
          const h = document.querySelector(hl);
          return {
            role: h?.getAttribute("role") ?? null,
            ariaSelected: h?.getAttribute("aria-selected") ?? null,
            focusOnHighlighted: !!h && document.activeElement === h,
          };
        }, HIGHLIGHTED);
        return {
          pass: o.focusOnHighlighted || (o.role === "option" && o.ariaSelected === "true"),
          note: "focus stays on the page body and the highlight is only data-highlighted",
          observed: o,
        };
      },
    },
    {
      id: "enter-runs",
      check: "Enter on a highlighted view switches to it",
      run: async (page) => {
        await open(page);
        const url = page.url();
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(200);
        const target = await highlighted(page);
        await page.keyboard.press("Enter");
        await page.waitForTimeout(1000);
        const trigger = (
          await page
            .locator(TRIGGER)
            .innerText()
            .catch(() => "")
        ).trim();
        const switched = page.url() !== url || (!!target && !trigger.startsWith("All Companies"));
        return {
          pass: switched,
          note: `Enter did nothing: the highlight was on "${target}" and the view is still "${trigger.split("\n")[0]}"`,
          observed: { target, trigger, url: page.url() },
        };
      },
    },
    {
      id: "escape-closes",
      check: "Escape closes the menu",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(600);
        const stillOpen = await menuOpen(page);
        return { pass: !stillOpen, note: "the menu stayed open", observed: { stillOpen } };
      },
    },
    {
      id: "escape-restores-focus",
      check: "Escape returns focus to the view picker button",
      run: async (page) => {
        await open(page);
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
    path: "packages/twenty-front/src/modules/views/view-picker/components/ViewPickerListContent.tsx",
    component: "ViewPickerListContent",
    line: /^export const ViewPickerListContent = /,
    tagged: `${MENU} [data-kesai-component="LegacyDropdownContent"]`,
  },
  anatomy: [
    { element: "menu", selector: MENU, trigger: "open" },
    { element: "trigger", selector: TRIGGER, trigger: "hover" },
    { element: "item", selector: `${ITEM}:not([data-highlighted])` },
    { element: "item-highlighted", selector: HIGHLIGHTED },
    { element: "item-icon", selector: `${ITEM} svg` },
    { element: "item-options", selector: `${MENU} button[aria-label="More options"]` },
  ],
  flow: {
    name: "click-arrow-tab-escape",
    frameSelector: MENU,
    framePad: 24,
    steps: [
      {
        key: "Click",
        note: "Open with a click (the button takes no keyboard focus)",
        run: async (page) => {
          await page.locator(TRIGGER).click();
        },
        settleMs: 700,
      },
      { key: "ArrowDown", note: "Nothing moves: the menu has no keyboard navigation" },
      { key: "Tab", note: "Focus goes to the page's next control (Filter), outside the menu" },
      {
        key: "Escape",
        note: "Close; focus is left where Tab put it, not returned to the button",
        settleMs: 600,
      },
    ],
  },
};

if (import.meta.main) await runPart(spec);
