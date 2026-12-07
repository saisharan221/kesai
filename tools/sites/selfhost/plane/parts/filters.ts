/**
 * Plane's filter picker: the filter button in the work items header opens a searchable list of
 * the properties a filter can be added on (state, priority, assignees, labels, dates and more).
 *
 *   cd tools/sites && bun run selfhost/plane/parts/filters.ts
 */
import { runPart } from "../../../src/partrun.ts";
import { pause } from "./common.ts";
import { popupPart } from "./popup-part.ts";

const TRIGGER = 'button[aria-label="Filters"]';
const POPUP = '[role="dialog"][aria-label="Filters"]';

const spec = popupPart({
  part: "filters",
  trigger: TRIGGER,
  popup: POPUP,
  item: `${POPUP} [role="option"]`,
  highlighted: '[role="option"][data-highlighted]',
  input: `${POPUP} input[role="combobox"]`,
  // Enter on a property opens its value list (a second step), so nothing is applied yet.
  skip: ["enter-runs"],
  states: [
    {
      state: "default",
      variants: ["light", "dark"],
      note: "The filter button clicked (hidden at phone width): the filterable properties",
    },
    {
      state: "focus",
      variants: ["light"],
      note: "Arrow Down twice from the search field",
      drive: async (page) => {
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("ArrowDown");
        await pause(page, 300);
      },
    },
    {
      state: "filled",
      variants: ["light"],
      note: 'Typed "da": the date properties are left',
      drive: async (page) => {
        await page.keyboard.type("da");
        await pause(page, 500);
      },
    },
  ],
  notApplicable: {
    open: "the list is the part: default is its open state",
    hover: "not captured: a pointer over a row gives the same tint as the keyboard highlight",
    loading: "not applicable",
    empty: "not captured",
    error: "not applicable",
    selected: "picking a property opens its value list, a different element",
    disabled: "not applicable",
  },
  source: {
    path: "apps/web/components/rich-filters/add-filters/dropdown.tsx",
    component: "AddFilterDropdown",
    line: /^export const AddFilterDropdown\b/,
    tagged: '[data-kesai-src="apps/web/components/rich-filters/add-filters/dropdown.tsx:127"]',
  },
  anatomy: [
    { element: "popover", selector: POPUP, trigger: "open" },
    { element: "search", selector: `${POPUP} input[role="combobox"]`, trigger: "focus" },
    { element: "option", selector: `${POPUP} [role="option"] >> nth=0`, trigger: "hover" },
  ],
  flowNote: "Enter on the filter button opens the list, focus in the search field",
});

if (import.meta.main) await runPart(spec);
