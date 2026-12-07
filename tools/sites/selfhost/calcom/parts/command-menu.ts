/**
 * Cal.com's command menu (⌘K anywhere in the app): a search field over grouped results, the
 * host's upcoming bookings first, then pages, settings and actions.
 *
 *   cd tools/sites && bun run selfhost/calcom/parts/command-menu.ts
 *
 * Needs the local instance (../up.sh). enter-runs runs the highlighted row, which only navigates.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { activeInfo, pause, ring } from "./common.ts";

const HEAD = '[data-kesai-src="apps/web/modules/shell/Kbar.tsx:339"]';
const ROOT = `div:has(> ${HEAD})`;
const INPUT = `${HEAD} input`;
const OPTION = `${ROOT} [role="option"]`;
const ANCHOR = '[data-testid="new-event-type"]';

const ready = async (page: Page) => {
  await page.locator(ANCHOR).waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 500);
};
const open = async (page: Page) => {
  await ready(page);
  await page.locator(ANCHOR).focus();
  await page.evaluate(() => document.activeElement?.setAttribute("data-kesai-opener", ""));
  await page.keyboard.press("ControlOrMeta+k");
  await page.locator(INPUT).waitFor({ state: "visible", timeout: 10_000 });
  await pause(page, 600);
};
const highlighted = (page: Page) =>
  page.evaluate((sel) => {
    const o = [...document.querySelectorAll(sel)].find(
      (x) => x.getAttribute("aria-selected") === "true",
    );
    return (o?.textContent ?? "").trim().slice(0, 60);
  }, OPTION);

const spec: PartSpec = {
  site: "calcom",
  screen: "event-types",
  part: "command-menu",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/event-types",
  ready: ANCHOR,
  open: async (page) => {
    await page.keyboard.press("ControlOrMeta+k");
    await page.locator(INPUT).waitFor({ state: "visible" });
    await pause(page, 700);
    await page.mouse.move(2, 2);
  },
  pad: 16,
  selector: () => ROOT,
  axeSelector: ROOT,
  states: [
    {
      state: "default",
      variants: ["light", "dark"],
      note: "⌘K on Event types: the search field over Upcoming (the host's next bookings), first row highlighted",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the fourth booking (Ines Calloway): the highlight follows the pointer",
      drive: async (page) => {
        // Group headings are options too, so pick the row by its text, not its index.
        await page.locator(OPTION).filter({ hasText: "Ines Calloway" }).first().hover();
        await pause(page, 300);
      },
    },
    {
      state: "selected",
      variants: ["light", "dark"],
      note: "Arrow Down three times: the highlight on the fourth booking (Ines Calloway)",
      drive: async (page) => {
        for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowDown");
      },
    },
    {
      state: "filled",
      variants: ["light", "dark"],
      note: 'Typed "avail": the rows narrow to availability pages and actions',
      drive: async (page) => {
        await page.locator(INPUT).fill("avail");
        await pause(page, 500);
      },
    },
  ],
  notApplicable: {
    open: "the menu is the part: default is its open state",
    loading: "not applicable: the rows are built in the browser",
    empty: "not captured",
    error: "not applicable",
    focus: "focus stays in the search field; the highlight is the selected state",
    disabled: "not applicable",
  },
  keyboard: [
    {
      id: "open-focuses-input",
      check: "⌘K opens the menu and focus lands in the search field",
      run: async (page) => {
        await open(page);
        const inInput = await page.evaluate((s) => !!document.activeElement?.matches(s), INPUT);
        return {
          pass: inInput,
          note: `focus on ${(await activeInfo(page)).tag}`,
          observed: { inInput },
        };
      },
    },
    {
      id: "arrow-down-moves",
      check: "Arrow Down moves the highlight to the next row",
      run: async (page) => {
        await open(page);
        const from = await highlighted(page);
        await page.keyboard.press("ArrowDown");
        await pause(page);
        const to = await highlighted(page);
        return { pass: !!to && to !== from, note: `"${from}" → "${to}"`, observed: { from, to } };
      },
    },
    {
      id: "arrow-up-moves",
      check: "Arrow Up moves it back",
      run: async (page) => {
        await open(page);
        const first = await highlighted(page);
        await page.keyboard.press("ArrowDown");
        await pause(page);
        await page.keyboard.press("ArrowUp");
        await pause(page);
        const back = await highlighted(page);
        return {
          pass: !!first && back === first,
          note: `"${back}", not "${first}"`,
          observed: { first, back },
        };
      },
    },
    {
      id: "highlight-announced",
      check:
        "The highlighted row is exposed to a screen reader (aria-activedescendant on the search field)",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("ArrowDown");
        await pause(page);
        const o = await page.evaluate(
          ({ input, option }) => {
            const i = document.querySelector(input);
            const h = [...document.querySelectorAll(option)].find(
              (x) => x.getAttribute("aria-selected") === "true",
            );
            return { ad: i?.getAttribute("aria-activedescendant") ?? null, id: h?.id ?? null };
          },
          { input: INPUT, option: OPTION },
        );
        return {
          pass: !!o.ad && o.ad === o.id,
          note: "aria-activedescendant does not point at the highlighted row",
          observed: o,
        };
      },
    },
    {
      id: "enter-runs",
      check: "Enter runs the highlighted row",
      run: async (page) => {
        await open(page);
        const url = page.url();
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Enter");
        await pause(page, 2500);
        return {
          pass: page.url() !== url,
          note: "Enter left the page as it was",
          observed: { url: page.url() },
        };
      },
    },
    {
      id: "escape-closes",
      check: "Escape closes the menu",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("Escape");
        await pause(page, 600);
        const still = await page
          .locator(INPUT)
          .isVisible()
          .catch(() => false);
        return { pass: !still, note: "Escape left it open", observed: { still } };
      },
    },
    {
      id: "escape-restores-focus",
      check: "After Escape, focus returns to where it was before ⌘K",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("Escape");
        await pause(page, 600);
        const back = await page.evaluate(
          () => !!document.activeElement?.hasAttribute("data-kesai-opener"),
        );
        const now = await activeInfo(page);
        return {
          pass: back,
          note: `focus went to ${now.tag === "body" ? "the page body" : `${now.tag} "${now.name}"`}, not the New button that had it`,
          observed: now,
        };
      },
    },
    {
      id: "dialog-named",
      check: "The menu has an accessible name",
      run: async (page) => {
        await open(page);
        const o = await page.evaluate((root) => {
          const r = document.querySelector(root);
          const dlg = r?.closest('[role="dialog"]') ?? r?.querySelector('[role="dialog"]');
          const lb = r?.querySelector('[role="listbox"]');
          const input = r?.querySelector("input");
          return {
            dialog: dlg
              ? (dlg.getAttribute("aria-label") ?? dlg.getAttribute("aria-labelledby"))
              : null,
            listbox: lb?.getAttribute("aria-label") ?? null,
            input: input?.getAttribute("aria-label") ?? null,
            placeholder: input?.getAttribute("placeholder") ?? null,
          };
        }, ROOT);
        return {
          pass: !!o.dialog,
          note: "no dialog role or name around the menu: only the search field's placeholder describes it",
          observed: o,
        };
      },
    },
    {
      id: "focus-visible",
      check: "The search field shows where focus is",
      run: async (page) => {
        await open(page);
        const r = await ring(page);
        return {
          pass: r,
          note: "the search field's outline is removed (focus-visible:outline-none) and nothing replaces it; only the caret shows focus",
          observed: { ring: r },
        };
      },
    },
  ],
  source: {
    path: "apps/web/modules/shell/Kbar.tsx",
    component: "KBarContent",
    line: /^const KBarContent = \(/,
    tagged: HEAD,
  },
  anatomy: [
    { element: "panel", selector: ROOT, trigger: "open" },
    { element: "search", selector: INPUT },
    { element: "group-heading", selector: `${ROOT} [data-kesai-src$="Kbar.tsx:414"]` },
    { element: "row", selector: `${ROOT} [data-kesai-src$="Kbar.tsx:425"]`, trigger: "highlight" },
    { element: "footer", selector: `${ROOT} [data-kesai-src$="Kbar.tsx:347"]` },
  ],
  flow: {
    name: "open-move-escape",
    frameSelector: ROOT,
    framePad: 16,
    steps: [
      {
        key: "⌘K",
        note: "Open from the New button",
        run: async (page) => {
          await page.locator(ANCHOR).focus();
          await page.keyboard.press("ControlOrMeta+k");
        },
        settleMs: 800,
      },
      { key: "ArrowDown", note: "Next booking" },
      { key: "ArrowDown", note: "And the next" },
      { key: "a", note: 'Type "a": the rows filter' },
      { key: "Escape", note: "Close: focus falls to the page", settleMs: 600 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
