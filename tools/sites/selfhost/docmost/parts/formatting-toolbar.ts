// The bubble toolbar over selected text.
import type { Page } from "playwright";
import { runPart } from "../../../src/partrun.ts";
import { pagePath, part, pause, SRC } from "./common.ts";

const FILE = "features/editor/components/bubble-menu/bubble-menu.tsx";
const BAR = `${SRC(FILE)}:has(button[aria-label="Bold"])`;
const open = async (page: Page) => {
  await page.getByText("Charge both handheld radios").click({ clickCount: 3 });
  await page.locator(BAR).first().waitFor();
  await pause(page, 700);
};

const spec = part({
  part: "formatting-toolbar",
  route: await pagePath("Harbour handbook"),
  ready: ".ProseMirror li",
  selector: BAR,
  pad: 12,
  open,
  adapter: { before: { keys: [] } },
  states: [
    {
      state: "default",
      variants: ["light", "dark"],
      note: "A list item selected: the toolbar floats above it",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the Bold button",
      drive: async (p) => {
        await p.locator(`${BAR} [aria-label="Bold"]`).hover();
        await pause(p);
      },
    },
  ],
  checks: ["toolbar-role", "toggle-state", "buttons-named"],
  file: FILE,
  component: "EditorBubbleMenu",
  line: /^export const EditorBubbleMenu/,
});
// The checks start from a loaded page: select the text first.
for (const k of spec.keyboard) {
  const run = k.run;
  k.run = async (page) => {
    await open(page);
    return run(page);
  };
}
if (import.meta.main) await runPart(spec);
export default spec;
