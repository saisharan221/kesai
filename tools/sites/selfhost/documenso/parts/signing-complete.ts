/**
 * Documenso's signing-complete page (after a recipient signs): a signature card, a heading, a
 * status line and the actions that follow.
 *
 *   cd tools/sites && bun run selfhost/documenso/parts/signing-complete.ts
 *
 * Needs the local instance (../up.sh). Nothing is saved.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { TOKENS } from "../session.ts";
import { pause, standingChecks } from "./common.ts";

const FILE = "apps/remix/app/routes/_recipient+/sign.$token+/complete.tsx";
const PART = `div[data-kesai-src="${FILE}:160"]`;

const ready = async (page: Page) => {
  await page.locator(PART).first().waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 600);
};

const spec: PartSpec = {
  site: "documenso",
  screen: "complete",
  part: "signing-complete",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `/sign/${TOKENS.done}/complete`,
  ready: PART,
  open: async (page) => {
    await ready(page);
    await page.mouse.move(2, 2);
  },
  pad: 16,
  selector: () => PART,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Odile signed the mutual NDA: her signature on a card, Document Signed, and what happens next",
    },
    {
      state: "focus",
      variants: ["light"],
      note: "Tab to Share, the first action: its focus ring",
      drive: async (page) => {
        await page.keyboard.press("Tab");
        await page.locator(`${PART} button`).first().focus();
        await pause(page, 300);
      },
    },
  ],
  notApplicable: {
    open: "not applicable: the page is the part",
    hover: "not captured",
    selected: "not applicable",
    empty: "not applicable",
    loading: "not captured",
    error: "not applicable",
    filled: "not applicable",
    disabled: "not applicable",
  },
  keyboard: standingChecks({ ready, part: PART, prefix: "done" }),
  source: {
    path: FILE,
    component: "CompletedSigningPage",
    line: /^export default function CompletedSigningPage/,
    tagged: PART,
  },
  anatomy: [
    { element: "page", selector: PART },
    { element: "heading", selector: `${PART} h2 >> nth=0` },
  ],
  flow: {
    name: "tab-through",
    frameSelector: PART,
    framePad: 16,
    steps: [
      {
        key: "Tab",
        note: "Focus the first action",
        run: async (page) => {
          await page.locator(`${PART} a, ${PART} button`).first().focus();
        },
        settleMs: 300,
      },
      { key: "Tab", note: "Next action" },
      { key: "Tab", note: "Next action" },
    ],
  },
};

if (import.meta.main) await runPart(spec);
