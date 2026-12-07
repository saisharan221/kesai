/**
 * Plane's display menu: the "Display" button in the work items header opens a menu of the
 * properties shown on each row as toggle chips, plus grouping, ordering and sub-item options.
 *
 *   cd tools/sites && bun run selfhost/plane/parts/display-menu.ts
 */
import { runPart } from "../../../src/partrun.ts";
import { pause } from "./common.ts";
import { popupPart } from "./popup-part.ts";

const TRIGGER =
  '[data-kesai-src="apps/web/components/issues/issue-layouts/filters/header/helpers/dropdown.tsx:121"]';
const MENU = '[role="menu"]:has([role="menuitemcheckbox"])';

const spec = popupPart({
  part: "display-menu",
  trigger: TRIGGER,
  popup: MENU,
  item: `${MENU} [role="menuitemcheckbox"], ${MENU} [role="menuitem"]`,
  states: [
    {
      state: "default",
      variants: ["light", "dark"],
      note: "Display opened (the button is hidden at phone width): the property chips, then grouping and ordering",
    },
    {
      state: "focus",
      variants: ["light"],
      note: "Arrow Down twice: focus moves along the property chips",
      drive: async (page) => {
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("ArrowDown");
        await pause(page, 300);
      },
    },
  ],
  notApplicable: {
    open: "the menu is the part: default is its open state",
    hover: "not captured: a pointer over a chip gives the same tint as focus",
    filled: "not applicable: no search field",
    loading: "not applicable",
    empty: "not applicable",
    error: "not applicable",
    selected: "not captured separately: the chips show which properties are on",
    disabled: "not applicable",
  },
  source: {
    path: "apps/web/components/issues/issue-layouts/filters/header/helpers/dropdown.tsx",
    component: "FiltersDropdown",
    line: /^export (const|function) FiltersDropdown\b/,
    tagged: TRIGGER,
  },
  anatomy: [
    { element: "menu", selector: MENU, trigger: "open" },
    { element: "chip", selector: `${MENU} [role="menuitemcheckbox"] >> nth=0`, trigger: "focus" },
    {
      element: "chip-off",
      selector: `${MENU} [role="menuitemcheckbox"][aria-checked="false"] >> nth=0`,
    },
  ],
  flowNote: "Enter on Display opens the menu, focus on the first chip",
});

if (import.meta.main) await runPart(spec);
