/**
 * Plane's row actions: the "More actions" button at the end of a work item row opens a menu
 * (edit, make a copy, open in new tab, copy link, archive, delete).
 *
 *   cd tools/sites && bun run selfhost/plane/parts/row-actions.ts
 */
import { runPart } from "../../../src/partrun.ts";
import { pause, ROW } from "./common.ts";
import { popupPart } from "./popup-part.ts";

const SLOT = `${ROW} [data-kesai-src="apps/web/components/issues/issue-layouts/list/block.tsx:310"]`;
const TRIGGER = `${SLOT} button[aria-label="More actions"]`;
const MENU = '[role="menu"]:has([role="menuitem"])';

const spec = popupPart({
  part: "row-actions",
  trigger: TRIGGER,
  popup: MENU,
  item: `${MENU} [role="menuitem"]`,
  before: async (page) => {
    await page.locator(ROW).first().hover();
    await pause(page, 200);
  },
  // Enter on "Make a copy" would open the create form with a copy; checked on Escape instead.
  skip: ["enter-runs"],
  states: [
    {
      state: "default",
      variants: ["light", "dark"],
      note: "More actions on ORB-17 (hidden at phone width): edit, copy, open, link, archive, delete",
    },
    {
      state: "focus",
      variants: ["light"],
      note: "Arrow Down twice: focus on the third item",
      drive: async (page) => {
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("ArrowDown");
        await pause(page, 300);
      },
    },
  ],
  notApplicable: {
    open: "the menu is the part: default is its open state",
    hover: "not captured: a pointer over an item gives the same tint as focus",
    filled: "not applicable",
    loading: "not applicable",
    empty: "not applicable",
    error: "not applicable",
    selected: "not applicable",
    disabled: "not applicable",
  },
  source: {
    path: "apps/web/components/issues/issue-layouts/list/block.tsx",
    component: "IssueBlock",
    line: /^export (const|function) IssueBlock\b/,
    tagged: SLOT,
  },
  anatomy: [
    { element: "menu", selector: MENU, trigger: "open" },
    { element: "item", selector: `${MENU} [role="menuitem"] >> nth=0`, trigger: "focus" },
  ],
  flowNote: "Enter on More actions opens the menu, focus on the first item",
});

if (import.meta.main) await runPart(spec);
