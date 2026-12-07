/**
 * Plane's state select: the state pill on a work item row (ORB-17, Backlog) opens a searchable
 * list of the project's states, each with its group's icon, the current one checked.
 *
 *   cd tools/sites && bun run selfhost/plane/parts/state-select.ts
 *
 * Needs the local instance (../up.sh). Every check runs on a fresh page; the one that picks a
 * state (enter-runs) changes ORB-17's state, so the spec puts it back afterwards.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { pause, pill, popupChecks, prepare, READY, ROUTE, restoreRow } from "./common.ts";

const TRIGGER = pill("State");
const POPUP = '[role="dialog"][aria-label="Search states..."]';
const INPUT = `${POPUP} input[role="combobox"]`;
const OPTION = `${POPUP} [role="option"]`;
const HIGHLIGHTED = '[role="option"][data-highlighted]';

const open = async (page: Page, variant?: Parameters<typeof prepare>[1]) => {
  await prepare(page, variant);
  await page.locator(TRIGGER).click();
  await page.locator(POPUP).waitFor({ state: "visible" });
  await pause(page, 600);
  await page.mouse.move(2, 2);
};

const spec: PartSpec = {
  site: "plane",
  screen: "work-items",
  part: "state-select",
  lock: LOCK,
  checkout: CHECKOUT,
  route: ROUTE,
  ready: READY,
  open,
  pad: 12,
  selector: () => POPUP,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "The State pill on ORB-17 clicked: six states with their group icons, Backlog checked",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the fourth row (In Review): it takes the highlight tint",
      drive: async (page) => {
        await page
          .locator('[role="dialog"][aria-label="Search states..."] [role="option"]')
          .nth(3)
          .hover();
        await pause(page, 300);
      },
    },
    {
      state: "filled",
      variants: ["light"],
      note: 'Typed "in": only In Progress and In Review are left',
      drive: async (page) => {
        await page.keyboard.type("in");
        await pause(page, 600);
      },
    },
  ],
  notApplicable: {
    open: "the list is the part: default is its open state",
    focus:
      "not captured: the arrow keys move a highlight with focus left in the search field (the same tint as hover)",
    loading: "not applicable: the project's states are already in the store",
    empty: 'not captured: typing a name that matches nothing shows "No results found"',
    error: "not applicable",
    selected: "picking a state closes the list and changes the pill, a different element",
    disabled: "not applicable",
  },
  keyboard: popupChecks({
    focusTrigger: async (page) => {
      await prepare(page);
      await page.locator(TRIGGER).focus();
    },
    trigger: TRIGGER,
    popup: POPUP,
    item: OPTION,
    highlighted: HIGHLIGHTED,
    input: INPUT,
  }),
  source: {
    path: "packages/blocks/src/property-select/state-select.tsx",
    component: "StateSelect",
    line: /^export (const|function) StateSelect\b/,
    // The popup is the shared Select block; StateSelect itself renders the pill that opens it.
    tagged: `${TRIGGER} [data-kesai-src="packages/blocks/src/property-select/state-select.tsx:130"]`,
  },
  anatomy: [
    { element: "popover", selector: POPUP, trigger: "open" },
    { element: "search", selector: INPUT, trigger: "focus" },
    { element: "list", selector: `${POPUP} [role="listbox"]` },
    { element: "option", selector: OPTION, trigger: "hover" },
    { element: "option-icon", selector: `${OPTION} svg >> nth=0` },
    {
      element: "option-selected",
      selector: `${POPUP} [role="option"][aria-selected="true"]`,
      trigger: "select",
    },
  ],
  flow: {
    name: "open-arrow-escape",
    frameSelector: POPUP,
    framePad: 24,
    steps: [
      {
        key: "Enter",
        note: "Enter on the State pill opens the list, focus in the search field",
        run: async (page) => {
          await page.locator(TRIGGER).focus();
          await page.keyboard.press("Enter");
        },
        settleMs: 700,
      },
      { key: "ArrowDown", note: "First state highlighted" },
      { key: "ArrowDown", note: "Next state" },
      { key: "Escape", note: "Close; focus back on the pill", settleMs: 600 },
    ],
  },
};

if (import.meta.main) {
  await runPart(spec);
  await restoreRow();
}
