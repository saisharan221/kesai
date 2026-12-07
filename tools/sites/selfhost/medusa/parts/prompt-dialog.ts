/**
 * Medusa UI's Prompt, as the product detail page uses it: header ⋯ → Delete asks
 * "Are you sure?" before deleting the product.
 *
 *   cd tools/sites && bun run selfhost/medusa/parts/prompt-dialog.ts
 *
 * Needs the local instance (../up.sh). Nothing is deleted: every check ends with Cancel or Escape.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { focusIn, nameOf, pause, productId, ring, tabAround, where } from "./common.ts";

const GENERAL = '[data-kesai-src$="product-general-section.tsx:119"]';
const TRIGGER = `${GENERAL} [data-kesai-el="IconButton"]`;
const DIALOG = '[role="alertdialog"]';
const UI = "packages/design-system/ui/src";

/** Keyboard only: focus the header's ⋯, Enter opens its menu, End to Delete, Enter. */
async function openWithKeyboard(page: Page) {
  await page.locator(TRIGGER).focus();
  await page.keyboard.press("Enter");
  await page.locator('[role="menu"]').waitFor({ state: "visible" });
  await pause(page, 250);
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await page.locator(DIALOG).waitFor({ state: "visible", timeout: 5_000 });
  await pause(page, 500);
}

const isOpen = (page: Page) => page.locator(DIALOG).isVisible();

const spec: PartSpec = {
  site: "medusa",
  screen: "delete-prompt",
  part: "prompt-dialog",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `/products/${productId()}`,
  ready: GENERAL,
  open: openWithKeyboard,
  pad: 16,
  selector: () => DIALOG,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Header ⋯ → Delete, from the keyboard: focus lands on Cancel",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over Cancel",
      drive: async (page) => {
        await page.locator(`${DIALOG} button`).first().hover();
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Tab once: keyboard focus moves from Cancel to Delete",
      drive: async (page) => {
        await page.keyboard.press("Tab");
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    open: "the dialog is the part: default is its open state",
    selected: "not applicable: two buttons, nothing to select",
    filled:
      "not applicable: this prompt has no text field (a verification text is optional and unused here)",
    loading: "not captured: Delete shows its spinner only while the product is being deleted",
    empty: "not applicable",
    error: "not applicable",
    disabled: "not applicable",
  },
  keyboard: [
    {
      id: "open-moves-focus",
      check: "Opening moves focus into the dialog",
      run: async (page) => {
        await openWithKeyboard(page);
        const inside = await focusIn(page, DIALOG);
        return {
          pass: inside,
          note: `focus stayed outside the dialog, on ${await where(page)}`,
          observed: { focused: await where(page) },
        };
      },
    },
    {
      id: "dialog-named",
      check: "The dialog has an accessible name",
      run: async (page) => {
        await openWithKeyboard(page);
        const info = await nameOf(page, DIALOG);
        return {
          pass: !!info.name,
          note: "the alert dialog has no aria-label or aria-labelledby",
          observed: info,
        };
      },
    },
    {
      id: "focus-trapped",
      check: "Tab and Shift+Tab keep focus inside the dialog",
      run: async (page) => {
        await openWithKeyboard(page);
        const r = await tabAround(page, DIALOG, ["Tab", "Tab", "Tab", "Shift+Tab", "Shift+Tab"]);
        return {
          pass: r.out.length === 0,
          note: `focus left the dialog: ${r.out.join("; ")}`,
          observed: r,
        };
      },
    },
    {
      id: "tab-reaches-all",
      check: "Tab reaches Cancel and Delete",
      run: async (page) => {
        await openWithKeyboard(page);
        const r = await tabAround(page, DIALOG, ["Tab", "Tab"]);
        const all = ["Cancel", "Delete"].every((n) => r.seen.some((s) => s.includes(`"${n}"`)));
        return {
          pass: all,
          note: `Tab stops: ${r.seen.join(" → ")}`,
          observed: r,
        };
      },
    },
    {
      id: "escape-closes",
      check: "Escape closes the dialog",
      run: async (page) => {
        await openWithKeyboard(page);
        await page.keyboard.press("Escape");
        await pause(page, 500);
        const open = await isOpen(page);
        return { pass: !open, note: "Escape left the dialog open", observed: { open } };
      },
    },
    {
      id: "escape-restores-focus",
      check: "After Escape, focus returns to the ⋯ button that opened the menu",
      run: async (page) => {
        await openWithKeyboard(page);
        await page.keyboard.press("Escape");
        await pause(page, 600);
        const back = await page.evaluate(
          (sel) => document.activeElement === document.querySelector(sel),
          TRIGGER,
        );
        return {
          pass: back,
          note: `focus went to ${await where(page)}: the prompt is rendered into its own root by usePrompt, so nothing hands focus back to the menu's button`,
          observed: { focused: await where(page) },
        };
      },
    },
    {
      id: "focus-visible",
      check: "Cancel and Delete show a visible focus ring",
      run: async (page) => {
        await openWithKeyboard(page);
        const cancel = await ring(page);
        await page.keyboard.press("Tab");
        await pause(page, 120);
        const del = await ring(page);
        return {
          pass: cancel && del,
          note: `ring on Cancel ${cancel}, Delete ${del}`,
          observed: { cancel, del },
        };
      },
    },
  ],
  source: {
    path: `${UI}/components/prompt/prompt.tsx`,
    component: "Prompt",
    line: /^const Root = /,
    tagged: `${DIALOG} [data-kesai-src^="${UI}/components/prompt/prompt.tsx"]`,
  },
  anatomy: [
    { element: "dialog", selector: DIALOG, trigger: "open" },
    { element: "overlay", selector: "[data-state='open'].fixed.inset-0:not([role])" },
    { element: "header", selector: `${DIALOG} [data-kesai-component="Header"]` },
    { element: "title", selector: `${DIALOG} h2` },
    { element: "description", selector: `${DIALOG} p` },
    { element: "footer", selector: `${DIALOG} [data-kesai-component="Footer"]` },
    { element: "cancel", selector: `${DIALOG} button >> nth=0`, trigger: "hover" },
    { element: "confirm", selector: `${DIALOG} button >> nth=1`, trigger: "hover" },
  ],
  flow: {
    name: "open-tab-escape",
    frameSelector: DIALOG,
    framePad: 24,
    steps: [
      {
        key: "Enter",
        note: "Open the product's ⋯ menu from the keyboard",
        run: async (page) => {
          await page.locator(TRIGGER).focus();
          await page.keyboard.press("Enter");
        },
        settleMs: 500,
      },
      { key: "End", note: "Last item, Delete" },
      { key: "Enter", note: "The prompt opens: focus on Cancel", settleMs: 700 },
      { key: "Tab", note: "To Delete" },
      { key: "Tab", note: "Back to Cancel: focus stays in the prompt" },
      { key: "Escape", note: "Escape: the prompt closes", settleMs: 600 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
