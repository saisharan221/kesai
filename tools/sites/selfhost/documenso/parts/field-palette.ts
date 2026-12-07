/**
 * Documenso's field palette (envelope editor, step 2 → Add Fields): a two-column grid of field
 * types to drag onto the page for the selected recipient.
 *
 *   cd tools/sites && bun run selfhost/documenso/parts/field-palette.ts
 *
 * Needs the local instance (../up.sh). Picking a field type saves nothing until it is dropped on
 * the page; saves are held all the same.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { ENVELOPES, TEAM } from "../session.ts";
import { pause, readOnly, standingChecks } from "./common.ts";

const PAGE_FILE =
  "apps/remix/app/components/general/envelope-editor/envelope-editor-fields-page.tsx";
const FILE =
  "apps/remix/app/components/general/envelope-editor/envelope-editor-fields-drag-drop.tsx";
const PART = `section[data-kesai-src="${PAGE_FILE}:434"]`;
const BUTTONS = `${PART} [data-kesai-src="${FILE}:254"]`;

const ready = async (page: Page) => {
  await readOnly(page);
  await page.locator(BUTTONS).first().waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 600);
};

const spec: PartSpec = {
  site: "documenso",
  screen: "fields",
  part: "field-palette",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `${TEAM}/documents/${ENVELOPES.venue}/edit?step=addFields`,
  ready: BUTTONS,
  open: async (page) => {
    await ready(page);
    await page.mouse.move(2, 2);
  },
  pad: 8,
  selector: () => PART,
  states: [
    // No phone capture: the editor does not reflow at 390 wide.
    {
      state: "default",
      variants: ["light", "dark"],
      note: "Add Fields for Jonah Bramwell: Signature in the signing script, then Email, Name, Initials, Date and the rest",
    },
    {
      state: "hover",
      variants: ["light"],
      note: "Pointer over Name",
      drive: async (page) => {
        await page.locator(BUTTONS).filter({ hasText: "Name" }).first().hover();
        await pause(page, 300);
      },
    },
  ],
  notApplicable: {
    open: "not applicable: the palette stands in the sidebar",
    focus: "not captured separately: checked by keyboard",
    selected:
      "not captured: a picked type follows the pointer as a ghost field until it is dropped",
    empty: "not applicable",
    loading: "not captured",
    error: "not applicable",
    filled: "not applicable",
    disabled: "not captured: the buttons turn off once the document is sent",
  },
  keyboard: [
    ...standingChecks({ ready, part: PART, prefix: "fld" }),
    {
      id: "fld-selected-exposed",
      check: "After Enter on a field type, the picked button says so (aria-pressed or similar)",
      run: async (page) => {
        await ready(page);
        const btn = page.locator(BUTTONS).filter({ hasText: "Email" }).first();
        await btn.focus();
        await page.keyboard.press("Enter");
        await pause(page, 300);
        const o = await btn.evaluate((b) => ({
          pressed: b.getAttribute("aria-pressed"),
          checked: b.getAttribute("aria-checked"),
          selected: b.getAttribute("aria-selected"),
          data: b.getAttribute("data-selected"),
        }));
        const pass = o.pressed === "true" || o.checked === "true" || o.selected === "true";
        return { pass, note: `only data-selected="${o.data}" marks it`, observed: o };
      },
    },
  ],
  source: {
    path: FILE,
    component: "EnvelopeEditorFieldDragDrop",
    line: /^export const EnvelopeEditorFieldDragDrop = /,
    tagged: `${PART} [data-kesai-src="${FILE}:252"]`,
  },
  anatomy: [
    { element: "section", selector: PART },
    { element: "heading", selector: `${PART} h3` },
    { element: "grid", selector: `${PART} [data-kesai-src="${FILE}:252"]` },
    { element: "button", selector: `${BUTTONS} >> nth=1` },
    { element: "button-hover", selector: `${BUTTONS}:has-text("Name")`, trigger: "hover" },
  ],
  flow: {
    name: "tab-through",
    frameSelector: PART,
    framePad: 16,
    steps: [
      {
        key: "Tab",
        note: "Focus Signature",
        run: async (page) => {
          await page.locator(BUTTONS).first().focus();
        },
        settleMs: 300,
      },
      { key: "Tab", note: "Next field type" },
      { key: "Tab", note: "Next field type" },
    ],
  },
};

if (import.meta.main) await runPart(spec);
