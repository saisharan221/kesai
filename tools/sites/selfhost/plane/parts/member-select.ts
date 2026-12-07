/**
 * Plane's member select: the assignee pill on ORB-17 (an avatar) opens a searchable list of the
 * workspace members with avatars. It is a multi-pick: picking a member toggles their check and
 * the list stays open.
 *
 *   cd tools/sites && bun run selfhost/plane/parts/member-select.ts
 */
import { runPart } from "../../../src/partrun.ts";
import { pause, restoreRow } from "./common.ts";
import { selectPart } from "./select-part.ts";

const spec = selectPart({
  part: "member-select",
  name: "Assignees",
  popupLabel: "Search members...",
  search: true,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "The assignee pill on ORB-17 clicked: six members, priya checked",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the fourth row (jun): it takes the highlight tint",
      drive: async (page) => {
        await page
          .locator('[role="dialog"][aria-label="Search members..."] [role="option"]')
          .nth(3)
          .hover();
        await pause(page, 300);
      },
    },
    {
      state: "filled",
      variants: ["light"],
      note: 'Typed "ma": the list narrows to the matching members',
      drive: async (page) => {
        await page.keyboard.type("ma");
        await pause(page, 600);
      },
    },
  ],
  notApplicable: {
    open: "the list is the part: default is its open state",
    focus:
      "not captured: the arrow keys move a highlight with focus left in the search field (the same tint as hover)",
    selected:
      "not captured: picking toggles the checkbox and the list stays open (see the label select)",
    loading: "not applicable: the members are already in the store",
    empty: 'not captured: a name that matches nothing shows "No results found"',
    error: "not applicable",
    disabled: "not applicable",
  },
  source: {
    path: "packages/blocks/src/property-select/member-select.tsx",
    component: "MemberSelect",
    line: /^export (const|function) MemberSelect\b/,
    tagLine: 284,
  },
  flowNote: "Enter on the assignee pill opens the list, focus in the search field",
});

if (import.meta.main) {
  await runPart(spec);
  await restoreRow();
}
