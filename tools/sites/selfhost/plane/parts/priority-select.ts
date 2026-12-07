/**
 * Plane's priority select: the priority pill on ORB-17 (Medium) opens a short list of the five
 * priorities with their bar icons, no search field.
 *
 *   cd tools/sites && bun run selfhost/plane/parts/priority-select.ts
 */
import { runPart } from "../../../src/partrun.ts";
import { pause, restoreRow } from "./common.ts";
import { selectPart } from "./select-part.ts";

const spec = selectPart({
  part: "priority-select",
  name: "Priority",
  popupLabel: "Priority",
  search: false,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "The Priority pill on ORB-17 clicked: Urgent to None, Medium checked",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the second row (High): it takes the highlight tint; the arrow keys do not move it",
      drive: async (page) => {
        await page.locator('[role="dialog"][aria-label="Priority"] [role="option"]').nth(1).hover();
        await pause(page, 300);
      },
    },
  ],
  notApplicable: {
    open: "the list is the part: default is its open state",
    focus:
      "not captured: the arrow keys do not move a highlight in this list (focus stays on the popup)",
    filled: "not applicable: the list has no search field",
    loading: "not applicable: the priorities are fixed",
    empty: "not applicable: the priorities are fixed",
    error: "not applicable",
    selected: "picking a priority closes the list and changes the pill, a different element",
    disabled: "not applicable",
  },
  source: {
    path: "packages/blocks/src/property-select/priority-select.tsx",
    component: "PrioritySelect",
    line: /^export (const|function) PrioritySelect\b/,
    tagLine: 94,
  },
  flowNote: "Enter on the Priority pill opens the list",
});

// The list ignores the arrow keys: say so in the recording rather than claim a highlight.
const steps = spec.flow?.steps ?? [];
if (steps[1]) steps[1].note = "Arrow Down: no row is highlighted, focus stays on the popup";
if (steps[2]) steps[2].note = "Arrow Down again: still nothing";

if (import.meta.main) {
  await runPart(spec);
  await restoreRow();
}
