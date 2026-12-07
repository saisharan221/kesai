// Workspace settings → Members.
import { runPart } from "../../../src/partrun.ts";
import { part } from "./common.ts";

const TABLE = "table";
const spec = part({
  part: "members-table",
  route: "/settings/members",
  ready: "table tbody tr",
  selector: TABLE,
  pad: 8,
  adapter: { item: "table tbody tr" },
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Five made-up members with status and role",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the third row",
      drive: async (p) => {
        await p.locator("table tbody tr").nth(2).hover();
      },
    },
  ],
  checks: ["rows-are-a-table", "buttons-named", "focus-visible"],
  file: "features/workspace/components/members/components/workspace-members-table.tsx",
  component: "WorkspaceMembersTable",
  line: /^export default function WorkspaceMembersTable/,
});
if (import.meta.main) await runPart(spec);
export default spec;
