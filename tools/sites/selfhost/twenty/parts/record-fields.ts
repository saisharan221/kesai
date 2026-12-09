/**
 * Twenty's record field list (a company's page, Lumen Harbor Bank): collapsible groups (General,
 * Business, Contact, System) of label / value rows, each value edited in place.
 *
 *   cd tools/sites && bun run selfhost/twenty/parts/record-fields.ts
 *
 * Needs the local instance (../up.sh). See src/partrun.ts for what is written. The keyboard checks
 * are the verify suite's own (tools/verify/src/fields.ts), run with the original's adapter. Every
 * editor is left with Escape, which discards what was typed (checked by reloading): nothing on
 * the instance changes.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { originalAdapter, suiteCheck } from "./suite-check.ts";

const A = originalAdapter("twenty/record-fields");
const LIST = A.part;
const VALUE = `${LIST} ${A.item}`;
const ROW = `${LIST} [data-kesai-src$="RecordInlineCellContainer.tsx:92"]`;
const GROUP = `${LIST} [data-kesai-src$="FieldsWidgetGroupContainer.tsx:78"]`;
const COMPANY = "/object/company/2f487e24-ed82-4ae0-904f-45faa1e62b6b";

const show = async (page: Page) => {
  await page.locator(VALUE).first().waitFor({ state: "visible", timeout: 20_000 });
  await page.waitForTimeout(800);
};

/** A person's click on a field's value: point, then press. Twenty edits on a real press. */
const press = async (page: Page, label: string) => {
  const value = page.locator(ROW).filter({ hasText: label }).first().locator(A.item).first();
  const b = await value.boundingBox();
  if (!b) throw new Error(`no ${label} value`);
  await page.mouse.move(b.x + Math.min(24, b.width / 2), b.y + b.height / 2);
  await page.waitForTimeout(300);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(900);
};

const suite = (id: string) => suiteCheck(A, id);

const spec: PartSpec = {
  site: "twenty",
  screen: "company",
  part: "record-fields",
  lock: LOCK,
  checkout: CHECKOUT,
  route: COMPANY,
  ready: VALUE,
  open: show,
  pad: 0,
  selector: () => LIST,
  axeSelector: LIST,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Four groups open; empty values (Account Owner, Linkedin) show their field name greyed",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the Address field (its value gets a grey pill)",
      drive: async (page) => {
        await page.locator(ROW).filter({ hasText: "Address" }).first().locator(A.item).hover();
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Keyboard focus on the Contact group header",
      drive: async (page) => {
        await page.mouse.move(2, 2);
        await page.keyboard.press("Shift");
        await page.locator(GROUP).filter({ hasText: "Contact" }).first().focus();
      },
    },
    {
      state: "open",
      variants: ["light", "dark"],
      note: "The Address field's editor open (a pointer press on its value)",
      drive: async (page) => {
        await press(page, "Address");
        await page.mouse.move(2, 2);
      },
    },
    {
      state: "filled",
      variants: ["light", "dark"],
      note: "The Linkedin field's editor open with linkedin.com/company/lumen-harbor typed",
      drive: async (page) => {
        await press(page, "Linkedin");
        await page.keyboard.type("linkedin.com/company/lumen-harbor");
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    selected: "not applicable: field rows can't be selected",
    empty:
      "shown in default: an empty value shows its field name in light grey (Account Owner, Linkedin)",
    loading: "not captured: the record loads in under a frame here",
    error: "not captured: it would need a failing server",
    disabled:
      "not captured: read-only system fields (Creation date, Created by) look the same as the others until pressed",
  },
  keyboard: [
    {
      id: "fields-labelled",
      check: "Each value is tied to its field's label for assistive tech",
      run: suite("fields-labelled"),
    },
    {
      id: "fields-reachable",
      check: "Tab reaches every field's value",
      run: suite("fields-reachable"),
    },
    {
      id: "enter-edits",
      check: "Enter on a focused value opens its editor",
      run: suite("enter-edits"),
    },
    {
      id: "escape-cancels-edit",
      check: "Escape in an editor closes it and discards what was typed",
      run: suite("escape-cancels-edit"),
    },
    {
      id: "edit-escape-returns-focus",
      check: "After Escape, focus returns to the field that was being edited",
      run: suite("edit-escape-returns-focus"),
    },
    {
      id: "editor-labelled",
      check: "The editor's input is named after its field",
      run: suite("editor-labelled"),
    },
    {
      id: "group-collapses",
      check: "Enter on a group header collapses its fields; Enter again opens them",
      run: suite("group-collapses"),
    },
    {
      id: "focus-visible",
      check: "Every Tab stop in the field list shows a visible focus indicator",
      run: suite("focus-visible"),
    },
  ],
  source: {
    path: "packages/twenty-front/src/modules/page-layout/widgets/fields/components/FieldsWidget.tsx",
    component: "FieldsWidget",
    line: /^export const FieldsWidget = /,
    tagged: LIST,
  },
  anatomy: [
    { element: "list", selector: LIST },
    { element: "group-header", selector: GROUP, trigger: "hover" },
    { element: "row", selector: ROW, trigger: "hover" },
    {
      element: "label",
      selector: `${ROW} [data-kesai-src$="RecordInlineCellContainer.tsx:105"]`,
    },
    { element: "value", selector: VALUE, trigger: "hover" },
    { element: "link-pill", selector: `${VALUE} a[href]`, trigger: "hover" },
  ],
  flow: {
    name: "tab-through-fields",
    frameSelector: LIST,
    framePad: 0,
    steps: [
      {
        key: "Tab",
        note: "From the General header: the Domain Name label (its description tooltip)",
        run: async (page) => {
          await page.locator(GROUP).first().focus();
        },
        settleMs: 400,
      },
      { key: "Tab", note: "The domain link" },
      { key: "Tab", note: "The Account Owner label: its value is skipped" },
      { key: "Tab", note: "The Business header" },
      { key: "Tab", note: "The Annual Revenue label" },
    ],
  },
};

if (import.meta.main) await runPart(spec);
