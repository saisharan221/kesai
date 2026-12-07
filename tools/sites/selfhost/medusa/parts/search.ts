/**
 * The admin's search (⌘K): a Radix dialog holding a cmdk palette. With no query it lists every
 * "Jump to" destination with its G-then-key shortcut; typing searches the store's records.
 *
 *   cd tools/sites && bun run selfhost/medusa/parts/search.ts
 *
 * Needs the local instance (../up.sh). The checks are @kesai/verify's own, run through an adapter
 * of the admin's selectors, so the kit is judged by the same scripts.
 */
import type { Page } from "playwright";
import type { Adapter } from "../../../../verify/src/suite.ts";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { pause, suiteCheck } from "./common.ts";

const DIALOG = '[role="dialog"]:has([cmdk-input])';
const INPUT = "[cmdk-input]";
const TRIGGER = 'button[data-kesai-component="Searchbar"]';
const SRC = "packages/admin/dashboard/src/components/search/search.tsx";

const ADAPTER: Adapter = {
  part: DIALOG,
  trigger: TRIGGER,
  openKey: "ControlOrMeta+k",
  input: INPUT,
  item: "[cmdk-item]",
  highlighted: '[cmdk-item][data-selected="true"]',
  expand: '[aria-expanded="false"].kesai-none',
  ready: '[data-kesai-src*="order-list-table"]',
};

/** ⌘K with focus on the sidebar's Search button (a phone has no sidebar: ⌘K from the page). */
async function open(page: Page, variant: string) {
  if (variant !== "phone") await page.locator(TRIGGER).focus();
  await page.keyboard.press("ControlOrMeta+k");
  await page.locator(INPUT).waitFor({ state: "visible" });
  await pause(page, 700);
}

const spec: PartSpec = {
  site: "medusa",
  screen: "search",
  part: "search",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/orders",
  ready: ADAPTER.ready as string,
  open,
  pad: 16,
  selector: () => DIALOG,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Opened with ⌘K from the sidebar's Search button: every Jump to destination, the first highlighted",
    },
    {
      state: "selected",
      variants: ["light", "dark"],
      note: 'Arrow Down ×3 from the search field moves the highlight to "Customer Groups"',
      drive: async (page) => {
        for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowDown");
      },
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the fourth row, Customer Groups: the pointer moves the highlight",
      drive: async (page) => {
        await page.locator(`${DIALOG} [cmdk-item]`).nth(3).hover();
      },
    },
    {
      state: "filled",
      variants: ["light", "dark"],
      note: 'Typed "ashby": the matching product and its variants, from the store',
      drive: async (page) => {
        await page.locator(INPUT).fill("ashby");
        await page.locator(`${DIALOG} [cmdk-item]`).first().waitFor();
        await pause(page, 1200);
      },
    },
  ],
  notApplicable: {
    focus:
      "not applicable: rows are never tab stops; focus stays in the search field while arrows move the highlight",
    open: "not applicable: the groups don't collapse",
    loading: "not captured: results arrive from the local server before a skeleton paints",
    empty: "not captured: a query with no match shows a one-line message",
    error: "not applicable",
    disabled: "not applicable",
  },
  keyboard: [
    { id: "open-with-shortcut", check: "⌘K opens search from anywhere on the page" },
    { id: "open-focuses-input", check: "Opening puts focus in the search field" },
    { id: "arrow-down-moves", check: "Arrow Down moves the highlight to the next row" },
    { id: "arrow-up-moves", check: "Arrow Up moves it back" },
    {
      id: "highlight-announced",
      check: "The highlighted row is exposed to assistive technology",
    },
    { id: "enter-runs", check: "Enter opens the highlighted destination" },
    { id: "escape-closes", check: "Escape closes search" },
    { id: "escape-restores-focus", check: "After Escape, focus returns to the Search button" },
    { id: "tab-reaches-all", check: "Tab reaches every control in the dialog" },
    { id: "focus-visible", check: "Every Tab stop shows a focus indicator" },
  ].map((k) => ({ ...k, run: suiteCheck(k.id, ADAPTER) })),
  source: {
    path: SRC,
    component: "Search",
    line: /^export const Search = /,
    tagged: `${DIALOG} [data-kesai-src^="${SRC}"]`,
  },
  anatomy: [
    { element: "dialog", selector: DIALOG, trigger: "open" },
    { element: "area-menu", selector: `${DIALOG} button:has-text("All areas")` },
    { element: "search-field", selector: `${DIALOG} ${INPUT}` },
    { element: "group-heading", selector: `${DIALOG} [cmdk-group-heading] >> nth=0` },
    { element: "highlighted-row", selector: `${DIALOG} [cmdk-item][data-selected="true"]` },
    { element: "row", selector: `${DIALOG} [cmdk-item] >> nth=1`, trigger: "hover" },
    { element: "shortcut", selector: `${DIALOG} [cmdk-item] >> nth=1 >> kbd >> nth=0` },
    { element: "footer", selector: `${DIALOG} > div:last-child` },
  ],
  flow: {
    name: "open-arrows-escape",
    frameSelector: DIALOG,
    framePad: 24,
    steps: [
      {
        key: "⌘K",
        note: "⌘K from the Search button opens search, focus in the field",
        run: async (page) => {
          await page.locator(TRIGGER).focus();
          await page.keyboard.press("ControlOrMeta+k");
        },
        settleMs: 700,
      },
      { key: "ArrowDown", note: "The highlight moves to Categories" },
      { key: "ArrowDown", note: "Collections" },
      { key: "ArrowUp", note: "Back to Categories" },
      {
        key: "Escape",
        note: "Escape closes search; focus is back on the Search button",
        settleMs: 600,
      },
    ],
  },
};

if (import.meta.main) await runPart(spec);
