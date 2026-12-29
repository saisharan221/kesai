// The space switcher at the top of the sidebar.
import type { Page } from "playwright";
import { runPart } from "../../../src/partrun.ts";
import { arrowsAfter, pagePath, part, pause } from "./common.ts";

const TRIGGER = 'button[data-kesai-src*="switch-space.tsx"]';
const LIST = ".mantine-Select-dropdown";
const open = async (page: Page) => {
  await page.locator(TRIGGER).click();
  await page.locator(`${LIST} [role=option]`).first().waitFor();
  await pause(page, 700);
};

const spec = part({
  part: "space-switcher",
  route: await pagePath("Harbour handbook"),
  ready: TRIGGER,
  selector: LIST,
  pad: 0,
  margin: { top: 66, right: 0, bottom: 0, left: 0 },
  open,
  adapter: {
    trigger: TRIGGER,
    item: `${LIST} [role=option]`,
    highlighted: `${LIST} [role=option][data-combobox-selected]`,
    input: 'input[placeholder="Search for spaces"]',
  },
  states: [
    {
      state: "default",
      variants: ["light", "dark"],
      note: "The current space pressed: a search field over the other spaces",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the second space",
      drive: async (p) => {
        await p.locator(`${LIST} [role=option]`).nth(1).hover();
      },
    },
  ],
  checks: ["open-focuses-input", "arrow-down-moves", "escape-closes", "escape-restores-focus"],
  file: "features/space/components/sidebar/space-select.tsx",
  component: "SpaceSelect",
  line: /^export function SpaceSelect\(/,
});
arrowsAfter(
  spec,
  async (p) => {
    await open(p);
    await p.keyboard.press("ArrowDown");
    await pause(p, 200);
  },
  `${LIST} [role=option][data-combobox-selected]`,
);
if (import.meta.main) await runPart(spec);
export default spec;
