// The page header's "…" menu.
import type { Page } from "playwright";
import { runPart } from "../../../src/partrun.ts";
import { arrowsAfter, pagePath, part, pause } from "./common.ts";

const MENU = ".mantine-Menu-dropdown";
const TRIGGER = 'button[aria-label="Page actions"]';
const open = async (page: Page) => {
  await page.locator(TRIGGER).click();
  await page.locator(MENU).waitFor();
  await pause(page);
};

const spec = part({
  part: "page-actions-menu",
  route: await pagePath("Harbour handbook"),
  ready: TRIGGER,
  selector: MENU,
  pad: 12,
  open,
  adapter: {
    trigger: TRIGGER,
    item: `${MENU} [role=menuitem]`,
    highlighted: `${MENU} [role=menuitem]:focus`,
  },
  states: [
    { state: "default", variants: ["light", "dark", "phone"], note: "Page actions pressed" },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the fourth row",
      drive: async (p) => {
        await p.locator(`${MENU} [role=menuitem]`).nth(3).hover();
      },
    },
  ],
  checks: [
    "open-moves-focus",
    "arrow-down-moves",
    "arrow-up-moves",
    "highlight-announced",
    "escape-closes",
    "escape-restores-focus",
  ],
  file: "features/page/components/header/page-header-menu.tsx",
  component: "PageActionMenu",
  line: /^function PageActionMenu\(/,
  tagged: '[data-kesai-src*="page-header-menu.tsx"]',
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
