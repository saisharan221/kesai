// The space's page tree, with the handbook and its radio procedure unfolded.
import type { Page } from "playwright";
import { runPart } from "../../../src/partrun.ts";
import { pagePath, part, pause, SRC } from "./common.ts";

const TREE = '[role="tree"]';
const expand = async (page: Page) => {
  if ((page.viewportSize()?.width ?? 1440) < 600) {
    await page
      .getByRole("button", { name: /sidebar/i })
      .first()
      .click();
    await pause(page);
  }
  for (const name of ["Harbour handbook", "Radio procedure"]) {
    const row = page.locator(`${TREE} [role=treeitem][aria-label="${name}"]`);
    if ((await row.getAttribute("aria-expanded")) === "false")
      await row.getByRole("button", { name: "Expand" }).click();
    await pause(page, 600);
  }
  await page.mouse.move(900, 600);
};

const spec = part({
  part: "page-tree",
  route: await pagePath("Opening checklist"),
  ready: `${TREE} [role=treeitem]`,
  selector: TREE,
  pad: 8,
  open: expand,
  adapter: { item: `${TREE} [role=treeitem]` },
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Harbour handbook and Radio procedure unfolded; Opening checklist is the current page",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the fourth row: its menu and add buttons show",
      drive: async (p) => {
        await p.locator(`${TREE} [role=treeitem]`).nth(3).hover();
      },
    },
  ],
  checks: ["tree-arrows", "tree-expands", "focus-visible"],
  file: "features/page/tree/components/doc-tree.tsx",
  component: "DocTree",
  line: /^function DocTreeInner</,
  tagged: SRC("features/page/tree/components/doc-tree.tsx"),
});
if (import.meta.main) await runPart(spec);
export default spec;
