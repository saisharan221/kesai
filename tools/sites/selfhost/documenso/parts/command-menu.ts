/**
 * Documenso's command menu (⌘K, or the Search field in the header): a search field, scope chips
 * (All, Settings) and the team's documents and pages as rows.
 *
 *   cd tools/sites && bun run selfhost/documenso/parts/command-menu.ts
 *
 * Needs the local instance (../up.sh). enter-runs runs the highlighted row, which only navigates.
 */
import type { Page } from "playwright";
import { activeInfo, type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { TEAM } from "../session.ts";
import { pause } from "./common.ts";

const FILE = "apps/remix/app/components/general/app-command-menu.tsx";
const ROOT = '[role="dialog"]:has([cmdk-input])';
const INPUT = `${ROOT} [cmdk-input]`;
const OPTION = `${ROOT} [cmdk-item]`;
/**
 * Where focus sits before ⌘K: the header's Search button (⌘K does nothing while focus is in a
 * text field, such as the page's own document search).
 */
const ANCHOR = 'header button:has-text("Search"):visible';

const ready = async (page: Page) => {
  await page.locator("table").first().waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 500);
};
const open = async (page: Page) => {
  await ready(page);
  await page.locator(ANCHOR).first().focus();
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
  site: "documenso",
  screen: "documents",
  part: "command-menu",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `${TEAM}/documents`,
  ready: "table",
  open: async (page) => {
    await ready(page);
    await page.keyboard.press("ControlOrMeta+k");
    await page.locator(INPUT).waitFor({ state: "visible" });
    await pause(page, 700);
    await page.mouse.move(2, 2);
  },
  pad: 16,
  selector: () => ROOT,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "⌘K on the documents page: the search field, All and Settings chips, then the team's rows",
    },
    {
      state: "filled",
      variants: ["light", "dark"],
      note: 'Typed "lease": the rows narrow to the studio lease renewal',
      drive: async (page) => {
        await page.locator(INPUT).fill("lease");
        await pause(page, 700);
      },
    },
  ],
  notApplicable: {
    open: "the menu is the part: default is its open state",
    hover: "not captured: the highlight follows the pointer like the arrows",
    focus: "focus stays in the search field; the highlight moves",
    selected: "not captured separately: the first row is highlighted in default",
    loading: "not captured: results arrive as you type",
    empty: "not captured",
    error: "not applicable",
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
      id: "dialog-named",
      check: "The dialog has an accessible name",
      run: async (page) => {
        await open(page);
        const name = await page
          .locator(ROOT)
          .first()
          .evaluate((d) => {
            const by = (d.getAttribute("aria-labelledby") ?? "")
              .split(/\s+/)
              .map((id) => document.getElementById(id)?.textContent ?? "")
              .join(" ")
              .trim();
            return by || d.getAttribute("aria-label") || "";
          });
        return { pass: !!name, note: `named "${name}"`, observed: { name } };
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
        return { pass: back, note: `focus went to ${now.tag} "${now.name}"`, observed: now };
      },
    },
  ],
  source: {
    path: FILE,
    component: "AppCommandMenu",
    line: /^export const AppCommandMenu = /,
    tagged: `${ROOT} [data-kesai-src="${FILE}:449"]`,
  },
  anatomy: [
    { element: "dialog", selector: ROOT },
    { element: "input", selector: INPUT },
    { element: "chip", selector: `${ROOT} [data-kesai-src="${FILE}:457"] >> nth=0` },
    { element: "row", selector: `${OPTION} >> nth=1` },
    { element: "row-highlighted", selector: `${OPTION}[aria-selected="true"] >> nth=0` },
  ],
  flow: {
    name: "open-arrow-escape",
    frameSelector: ROOT,
    framePad: 16,
    steps: [
      {
        key: "⌘K",
        note: "Open from the page",
        run: async (page) => {
          await page.locator(ANCHOR).first().focus();
          await page.keyboard.press("ControlOrMeta+k");
        },
        settleMs: 700,
      },
      { key: "ArrowDown", note: "Next row" },
      { key: "ArrowDown", note: "Next row" },
      { key: "Escape", note: "Close", settleMs: 500 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
