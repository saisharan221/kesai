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
    { state: "default", variants: ["light", "dark", "phone"], note: "The labels pill on ORB-17 clicked: seven labels, Offline and Performance checked" },
    {
      state: "focus",
      variants: ["light"],
      note: "Arrow Down twice from the search field: the highlight is on the second label",
      drive: async (page) => {
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("ArrowDown");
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
    {
      state: "empty",
      variants: ["light"],
      note: 'Typed "Tablet": no label matches, so the list offers to create it',
      drive: async (page) => {
        await page.keyboard.type("Tablet");
        await pause(page, 700);
      },
    },
  ],
  notApplicable: {
    open: "the list is the part: default is its open state",
    hover: "not captured: a pointer over a row gives the same tint as the keyboard highlight (focus)",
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
