// The comment thread in the page's side panel.
import type { Page } from "playwright";
import { runPart } from "../../../src/partrun.ts";
import { pagePath, part, pause } from "./common.ts";

const CSS = "aside [data-comment-id]";
const open = async (page: Page) => {
  await page.locator('button[aria-label="Comments"]').click();
  await page.locator(CSS).first().waitFor();
  await pause(page, 800);
};

const spec = part({
  part: "comment-thread",
  route: await pagePath("Harbour handbook"),
  ready: 'button[aria-label="Comments"]',
  selector: CSS,
  pad: 8,
  open,
  adapter: { input: `${CSS} .ProseMirror[contenteditable="true"]` },
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "A page comment with two replies and a reply field",
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "The reply field clicked",
      drive: async (p) => {
        await p.locator(`${CSS} .ProseMirror[contenteditable="true"]`).last().click();
      },
    },
  ],
  checks: ["buttons-named", "focus-visible"],
  file: "features/comment/components/comment-list-with-tabs.tsx",
  component: "CommentListWithTabs",
  line: /^function CommentListWithTabs/,
});
for (const k of spec.keyboard) {
  const run = k.run;
  k.run = async (page) => {
    await open(page);
    return run(page);
  };
}
if (import.meta.main) await runPart(spec);
export default spec;
