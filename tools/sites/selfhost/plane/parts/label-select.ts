/**
 * Plane's label select: the labels pill on ORB-17 ("2 labels") opens a searchable multi-pick list
 * of the project's labels with their colour dots. A query that matches nothing offers to create
 * the label.
 *
 *   cd tools/sites && bun run selfhost/plane/parts/label-select.ts
 */
import { runPart } from "../../../src/partrun.ts";
import { pause, restoreRow } from "./common.ts";
import { selectPart } from "./select-part.ts";

const spec = selectPart({
  part: "label-select",
  name: "Labels",
  popupLabel: "Search labels...",
  search: true,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "The labels pill on ORB-17 clicked: seven labels, Offline and Performance checked",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the fourth row (Feature): it takes the highlight tint",
      drive: async (page) => {
        await page
          .locator('[role="dialog"][aria-label="Search labels..."] [role="option"]')
          .nth(3)
          .hover();
        await pause(page, 300);
      },
    },
    {
      state: "filled",
      variants: ["light", "dark"],
      note: 'Typed "f": Performance, Offline and Feature are left',
      drive: async (page) => {
        await page.keyboard.type("f");
        await pause(page, 600);
      },
    },
  ],
  notApplicable: {
    open: "the list is the part: default is its open state",
    focus:
      "not captured: the arrow keys move a highlight with focus left in the search field (the same tint as hover)",
    empty: "not captured: a name that matches no label offers 'Add \"<name>\" to labels'",
    loading: "not applicable: the labels are already in the store",
    error: "not applicable",
    selected: "not captured separately: the default state shows the two checked labels",
    disabled: "not applicable",
  },
  source: {
    path: "packages/blocks/src/property-select/label-select/label-select.tsx",
    component: "LabelSelect",
    line: /^export (const|function) LabelSelect\b/,
    tagLine: 166,
  },
  flowNote: "Enter on the labels pill opens the list, focus in the search field",
});

if (import.meta.main) {
  await runPart(spec);
  await restoreRow();
}
