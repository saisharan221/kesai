// A page row's menu in the tree.
import type { Page } from "playwright";
import { runPart } from "../../../src/partrun.ts";
import { arrowsAfter, pagePath, part, pause } from "./common.ts";

const TRIGGER = 'button[aria-label="Page menu for Maintenance log"]';
const MENU = ".mantine-Menu-dropdown";
const open = async (page: Page) => {
  await page.locator('[role=treeitem][aria-label="Maintenance log"]').hover();
  await page.locator(TRIGGER).click();
  await page.locator(MENU).waitFor();
  await pause(page);
};

const spec = part({
  part: "page-tree-menu",
  route: await pagePath("Harbour handbook"),
  ready: '[role=treeitem][aria-label="Maintenance log"]',
  selector: MENU,
  pad: 12,
  open,
  adapter: {
    trigger: TRIGGER,
    item: `${MENU} [role=menuitem]`,
    highlighted: `${MENU} [role=menuitem]:focus`,
  },
  states: [
    { state: "default", variants: ["light", "dark"], note: "A row's menu button pressed" },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the second row",
      drive: async (p) => {
        await p.locator(`${MENU} [role=menuitem]`).nth(1).hover();
      },
    },
  ],
  checks: ["open-moves-focus", "arrow-down-moves", "escape-closes"],
  file: "features/page/tree/components/space-tree-node-menu.tsx",
  component: "NodeMenu",
  line: /^export function NodeMenu\(/,
  tagged: '[data-kesai-src*="space-tree-node-menu.tsx"]',
});
arrowsAfter(
  spec,
  async (p) => {
    await open(p);
    await p.keyboard.press("ArrowDown");
    await pause(p, 200);
  },
  `${MENU} [role=menuitem]:focus`,
);
if (import.meta.main) await runPart(spec);
export default spec;
