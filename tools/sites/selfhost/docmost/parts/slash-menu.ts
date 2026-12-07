// The slash menu, on the short "Duty notes" page: "/" on a fresh line.
import type { Page } from "playwright";
import { runPart } from "../../../src/partrun.ts";
import { pagePath, part, pause } from "./common.ts";

const MENU = "#slash-command";
const line = async (page: Page) => {
  // Start from one empty line every time, so the menu opens at the same place in every shot.
  // The first editor is the page title; the body mounts after it.
  await page.locator(".ProseMirror").nth(1).locator("p").last().waitFor();
  await page.locator(".ProseMirror").nth(1).locator("p").last().click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Backspace");
  await page.keyboard.type("Radio log");
  await page.keyboard.press("Enter");
};
const open = async (page: Page) => {
  await line(page);
  await page.keyboard.type("/");
  await page.locator(MENU).waitFor();
  await pause(page);
};

const spec = part({
  part: "slash-menu",
  route: await pagePath("Duty notes"),
  ready: ".ProseMirror p",
  selector: MENU,
  pad: 12,
  open,
  adapter: {
    trigger: '.ProseMirror[contenteditable="true"] >> nth=-1',
    openKey: "/",
    item: `${MENU} [role=option]`,
    highlighted: `${MENU} [role=option][aria-selected="true"]`,
    before: { keys: ["ControlOrMeta+a", "Backspace", "Enter"] },
  },
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: '"/" pressed on an empty line: first command highlighted',
    },
    {
      state: "selected",
      variants: ["light", "dark"],
      note: "Arrow Down three times",
      drive: async (p) => {
        for (let i = 0; i < 3; i++) await p.keyboard.press("ArrowDown");
      },
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the fourth command",
      drive: async (p) => {
        await p.locator(`${MENU} [role=option]`).nth(3).hover();
      },
    },
    {
      state: "filled",
      variants: ["light", "dark"],
      note: 'Typed "heading": only the heading commands remain',
      drive: async (p) => {
        await p.keyboard.type("heading");
      },
    },
  ],
  checks: [
    "arrow-down-moves",
    "arrow-up-moves",
    "highlight-announced",
    "enter-runs",
    "escape-closes",
  ],
  file: "features/editor/components/slash-menu/command-list.tsx",
  component: "CommandList",
  line: /^const CommandList = /,
  flow: [
    { key: "/", note: "Open on a new line", run: open, settleMs: 600 },
    { key: "ArrowDown", note: "Next command" },
    { key: "Escape", note: "Close" },
  ],
});
if (import.meta.main) await runPart(spec);
export default spec;
