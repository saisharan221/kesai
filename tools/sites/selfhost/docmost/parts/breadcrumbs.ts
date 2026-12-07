// The breadcrumbs of a page three levels down.
import { runPart } from "../../../src/partrun.ts";
import { pagePath, part, SRC } from "./common.ts";

const FILE = "features/page/components/breadcrumbs/breadcrumb.tsx";
const NAV = `nav${SRC(FILE)}`;
const spec = part({
  part: "breadcrumbs",
  route: await pagePath("Distress calls"),
  ready: ".ProseMirror h2",
  selector: NAV,
  pad: 12,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Harbour handbook › Radio procedure › Distress calls",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the first crumb",
      drive: async (p) => {
        await p.locator(`${NAV} a`).first().hover();
      },
    },
  ],
  checks: ["focus-visible", "current-page-exposed"],
  file: FILE,
  component: "Breadcrumb",
  line: /^export default function Breadcrumb/,
});
if (import.meta.main) await runPart(spec);
export default spec;
