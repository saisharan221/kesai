// The ⌘K search.
import type { Page } from "playwright";
import { runPart } from "../../../src/partrun.ts";
import { arrowsAfter, pagePath, part, pause } from "./common.ts";

const BOX = ".mantine-Spotlight-content";
const open = async (page: Page) => {
  if ((page.viewportSize()?.width ?? 1440) < 600)
    await page
      .getByRole("button", { name: /search/i })
      .first()
      .click();
  else await page.keyboard.press("ControlOrMeta+k");
  await page.locator(BOX).waitFor();
  await pause(page);
};
const type = async (page: Page) => {
  await page.keyboard.type("check");
  await pause(page, 1500);
};

const spec = part({
  part: "search-spotlight",
  route: await pagePath("Harbour handbook"),
  ready: ".ProseMirror h2",
  selector: BOX,
  pad: 0,
  open: async (page) => {
    await open(page);
    await type(page);
  },
  adapter: {
    trigger: 'button[data-kesai-src*="search-control.tsx"]',
    openKey: "ControlOrMeta+k",
    input: `${BOX} input`,
    item: `${BOX} .mantine-Spotlight-action`,
    highlighted: `${BOX} .mantine-Spotlight-action[data-selected]`,
  },
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: 'Typed "check": matching pages with the matched words in bold',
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
      state: "empty",
      variants: ["light", "dark"],
      note: 'Typed "checkzzz": nothing matches',
      drive: async (p) => {
        await p.keyboard.type("zzz");
        await pause(p, 1500);
      },
    },
  ],
  checks: [
    "open-focuses-input",
    "arrow-down-moves",
    "arrow-up-moves",
    "highlight-announced",
    "enter-runs",
    "escape-closes",
    "escape-restores-focus",
    "dialog-named",
  ],
  file: "features/search/components/search-spotlight.tsx",
  component: "SearchSpotlight",
  line: /^export function SearchSpotlight\(/,
});
arrowsAfter(
  spec,
  async (p) => {
    await open(p);
    await type(p);
    await p.keyboard.press("ArrowDown");
    await pause(p, 200);
  },
  `${BOX} .mantine-Spotlight-action[data-selected]`,
);
for (const k of spec.keyboard) {
  if (k.id !== "enter-runs") continue;
  k.run = async (page) => {
    await open(page);
    await type(page);
    const before = page.url();
    await page.keyboard.press("Enter");
    await pause(page, 1500);
    return page.url() !== before ? { pass: true } : { pass: false, note: "Enter opened nothing" };
  };
}
if (import.meta.main) await runPart(spec);
export default spec;
