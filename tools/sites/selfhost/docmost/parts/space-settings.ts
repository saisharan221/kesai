// The space settings dialog.
import type { Page } from "playwright";
import { runPart } from "../../../src/partrun.ts";
import { pagePath, part, pause } from "./common.ts";

const TRIGGER = 'button[data-kesai-src$="space-sidebar.tsx:154"]';
const DIALOG = "[role=dialog]:has([role=tablist])";
const open = async (page: Page) => {
  await page.locator(TRIGGER).first().click();
  await page.locator(DIALOG).waitFor();
  await pause(page, 900);
};

const spec = part({
  part: "space-settings",
  route: await pagePath("Harbour handbook"),
  ready: TRIGGER,
  selector: DIALOG,
  open,
  adapter: { trigger: TRIGGER },
  states: [
    { state: "default", variants: ["light", "dark"], note: "Space settings pressed" },
    {
      state: "selected",
      variants: ["light", "dark"],
      note: "The Settings tab chosen",
      drive: async (p) => {
        await p.locator(`${DIALOG} [role=tab]`).first().click();
        await pause(p, 800);
      },
    },
  ],
  checks: ["open-moves-focus", "dialog-named", "escape-closes", "escape-restores-focus"],
  file: "features/space/components/settings-modal.tsx",
  component: "SpaceSettingsModal",
  line: /^export default function SpaceSettingsModal/,
});
if (import.meta.main) await runPart(spec);
export default spec;
