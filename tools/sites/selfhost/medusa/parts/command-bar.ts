/**
 * Medusa UI's CommandBar, as a table's bulk actions: select rows in a collection's products and
 * a dark pill rises from the bottom edge with the count and the commands, each with its key
 * (Remove, R). It is a non-modal Radix Popover portalled to the end of the page.
 *
 *   cd tools/sites && bun run selfhost/medusa/parts/command-bar.ts
 *
 * Needs the local instance (../up.sh). Nothing is removed: R only opens the confirmation, and
 * every check starts from a fresh page. The checks are @kesai/verify's own (commandbar.ts).
 */
import type { Page } from "playwright";
import type { Adapter } from "../../../../verify/src/suite.ts";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { collectionId, pause, suiteCheck } from "./common.ts";

const UI = "packages/design-system/ui/src";
const SRC = `${UI}/components/command-bar/command-bar.tsx`;
/** The bar itself (the pill), not the popper wrapper around it. */
const BAR = `[data-kesai-src="${SRC}:100"]`;
const TRIGGER = 'tbody [role="checkbox"]';

const ADAPTER: Adapter = {
  part: BAR,
  trigger: TRIGGER,
  openKey: "Space",
  input: "[data-kesai-none]",
  item: "button",
  highlighted: "[data-kesai-none]",
  expand: "[data-kesai-none]",
  ready: TRIGGER,
};

/** Focus the first row's checkbox, Space: the row is selected and the bar rises. */
async function open(page: Page) {
  await page.locator(TRIGGER).first().focus();
  await page.keyboard.press("Space");
  await page.locator(BAR).waitFor({ state: "visible" });
  await pause(page, 600);
}

/** Tab from the selected row until Remove has focus. */
async function tabToCommand(page: Page) {
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press("Tab");
    if (await page.evaluate((b) => !!document.activeElement?.closest(b), BAR)) return i + 1;
  }
  throw new Error("Tab never reached the bar");
}

const spec: PartSpec = {
  site: "medusa",
  screen: "command-bar",
  part: "command-bar",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `/collections/${collectionId()}`,
  ready: TRIGGER,
  open,
  pad: 12,
  selector: () => BAR,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Space on the first row's checkbox: 1 selected, and Remove with its key, R",
    },
    {
      state: "hover",
      // Dark: the hovered command fills most of the pill, so the pill's own colour no longer
      // dominates its pixels and the capture's background cross-check can't vouch for the shot.
      variants: ["light"],
      note: "Pointer over the first command, Remove",
      drive: async (page) => {
        await page.locator(`${BAR} button`).first().hover();
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Tab from the selected row (past every later row and section) to Remove: its background lightens",
      drive: async (page) => {
        await tabToCommand(page);
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    selected: "not applicable: commands run on press; nothing stays selected in the bar",
    open: "not applicable",
    filled: "not applicable",
    loading: "not captured: a command's work happens in the dialog it opens",
    empty: "not applicable: with nothing selected the bar is gone",
    error: "not applicable",
    disabled: "not applicable: no command here is ever disabled",
  },
  keyboard: [
    { id: "select-shows-bar", check: "Selecting a row from the keyboard (Space) shows the bar" },
    { id: "count-announced", check: "The selection count is announced as it changes" },
    { id: "shortcut-exposed", check: "Each command's key is exposed to assistive technology" },
    { id: "shortcut-runs", check: "Pressing a command's key runs it" },
    { id: "commands-reachable", check: "Tab reaches the commands" },
    { id: "command-focus-visible", check: "A focused command shows a focus indicator" },
  ].map((k) => ({ ...k, run: suiteCheck(k.id, ADAPTER) })),
  source: {
    path: SRC,
    component: "CommandBar",
    line: /^const Root = /,
    tagged: `${BAR}, ${BAR} [data-kesai-src^="${SRC}"]`,
  },
  anatomy: [
    { element: "bar", selector: BAR, trigger: "open" },
    { element: "count", selector: `[data-kesai-src="${SRC}:80"]` },
    { element: "separator", selector: `[data-kesai-src="${SRC}:121"]` },
    { element: "command", selector: `${BAR} button`, trigger: "hover" },
    { element: "shortcut", selector: `${BAR} button kbd` },
  ],
  flow: {
    name: "select-shortcut",
    frameSelector: "main",
    framePad: 0,
    steps: [
      {
        key: "Space",
        note: "Space on the first row's checkbox: the bar rises with 1 selected",
        run: async (page) => {
          await page.locator(TRIGGER).first().focus();
          await page.keyboard.press("Space");
        },
        settleMs: 700,
      },
      { key: "Tab", note: "Tab goes on to the row's product link, not to the bar" },
      { key: "R", note: "R runs Remove from anywhere: it asks to confirm", settleMs: 800 },
      { key: "Escape", note: "Escape cancels; the row stays selected", settleMs: 600 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
