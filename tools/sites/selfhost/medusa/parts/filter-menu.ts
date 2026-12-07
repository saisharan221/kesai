/**
 * The data table's "Add filter" menu (products list): a Radix Popover whose rows are
 * `div role="menuitem"` with only a click handler.
 *
 *   cd tools/sites && bun run selfhost/medusa/parts/filter-menu.ts
 *
 * Needs the local instance (../up.sh). The checks are @kesai/verify's own, run through an adapter
 * of the admin's selectors, so the kit is judged by the same scripts.
 */
import type { Page } from "playwright";
import type { Adapter } from "../../../../verify/src/suite.ts";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { pause, suiteCheck } from "./common.ts";

const MENU = '[data-name="filters_menu_content"]';
const TRIGGER = "#filters_menu_trigger";
const SRC =
  "packages/admin/dashboard/src/components/table/data-table/data-table-filter/data-table-filter.tsx";

const ADAPTER: Adapter = {
  part: MENU,
  trigger: TRIGGER,
  openKey: "Enter",
  input: "[data-kesai-none]",
  item: '[role="menuitem"]',
  highlighted: '[role="menuitem"]:is(:focus, [data-highlighted])',
  expand: "[data-kesai-none]",
  ready: TRIGGER,
};

/** Focus Add filter, Enter. */
async function open(page: Page) {
  await page.locator(TRIGGER).focus();
  await page.keyboard.press("Enter");
  await page.locator(MENU).waitFor({ state: "visible" });
  await pause(page, 500);
}

const spec: PartSpec = {
  site: "medusa",
  screen: "products",
  part: "filter-menu",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/products",
  ready: ADAPTER.ready as string,
  open,
  pad: 12,
  selector: () => MENU,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Add filter, from the keyboard: the fields that can be filtered on; focus sits on the menu itself",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the fourth row, Status",
      drive: async (page) => {
        await page.locator(`${MENU} [role="menuitem"]`).nth(3).hover();
      },
    },
  ],
  notApplicable: {
    selected:
      "not reachable: Arrow keys move nothing, the rows are neither focusable nor highlighted",
    focus: "not reachable: the rows aren't tab stops, and the menu has no other control",
    open: "not applicable",
    filled: "not applicable: no search field",
    loading: "not applicable",
    empty: "not captured: the menu disappears once every field has a filter",
    error: "not applicable",
    disabled: "not applicable",
  },
  keyboard: [
    { id: "open-moves-focus", check: "Opening moves focus into the menu" },
    { id: "open-focuses-first", check: "Opening puts focus on the first field" },
    { id: "arrow-down-moves", check: "Arrow Down moves to the next field" },
    { id: "arrow-up-moves", check: "Arrow Up moves back" },
    { id: "enter-runs", check: "Enter adds a filter for the focused field" },
    { id: "escape-closes", check: "Escape closes the menu" },
    { id: "escape-restores-focus", check: "After Escape, focus returns to Add filter" },
    // Not run: tab-reaches-all and focus-visible. In a menu the rows are reached with the arrow
    // keys (one tab stop, roving focus) and Tab leaves the menu, so a Tab walk over every row
    // would fail a correct menu. The arrow checks above cover reaching each row.
  ].map((k) => ({ ...k, run: suiteCheck(k.id, ADAPTER) })),
  source: {
    path: SRC,
    component: "DataTableFilter",
    line: /<RadixPopover\.Root modal open=\{open\}/,
    tagged: `${MENU} [data-kesai-src^="${SRC}"]`,
  },
  anatomy: [
    { element: "menu", selector: MENU, trigger: "open" },
    { element: "item", selector: `${MENU} [role="menuitem"] >> nth=0` },
    { element: "hovered-item", selector: `${MENU} [role="menuitem"] >> nth=3`, trigger: "hover" },
  ],
  flow: {
    name: "open-arrows-escape",
    frameSelector: MENU,
    framePad: 24,
    steps: [
      {
        key: "Enter",
        note: "Enter on Add filter opens the menu; focus goes to the menu box",
        run: async (page) => {
          await page.locator(TRIGGER).focus();
          await page.keyboard.press("Enter");
        },
        settleMs: 500,
      },
      { key: "ArrowDown", note: "Nothing moves: the rows can't take focus" },
      { key: "Tab", note: "Tab finds no row either" },
      { key: "Escape", note: "Escape closes it", settleMs: 500 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
