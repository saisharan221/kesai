/**
 * Formbricks' add-question picker (survey editor → "Add question to block"): eighteen question
 * types in five labelled groups (Input, Choice, Rating & Scoring, Contact, Content), each row an
 * icon and a name, in a menu that scrolls.
 *
 *   cd tools/sites && bun run selfhost/formbricks/parts/add-question.ts
 *
 * Needs the local instance (../up.sh). The checks that run a row add a question to the waitlist
 * survey's editor; ../up.sh re-seeds it.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { menuChecks, pause } from "./common.ts";
import { WAITLIST } from "./ids.ts";

const TRIGGER =
  'button[aria-haspopup="menu"]:has([data-kesai-src$="add-element-to-block-button.tsx:91"])';
const MENU = '[role="menu"]:has([data-kesai-src$="add-element-to-block-button.tsx:113"])';
const ITEM = '[role="menuitem"]';
// Plain CSS (anatomy is measured with querySelector): the first row of the Input group, and
// Single-Select, the first row of the Choice group (after its separator and label).
const FREE_TEXT = `${MENU} [role="group"]:nth-child(1) > ${ITEM}:nth-child(2)`;
const SINGLE = `${MENU} [role="group"]:nth-child(2) > ${ITEM}:nth-child(3)`;

const ready = async (page: Page) => {
  await page.locator(TRIGGER).first().waitFor({ state: "visible", timeout: 30_000 });
  await page.locator(TRIGGER).first().scrollIntoViewIfNeeded();
  await pause(page, 400);
};

const spec: PartSpec = {
  site: "formbricks",
  screen: "editor",
  part: "add-question",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `${WAITLIST}/edit`,
  ready: TRIGGER,
  viewport: { width: 1440, height: 1100 },
  open: async (page) => {
    await ready(page);
    await page.locator(TRIGGER).first().click();
    await page.locator(MENU).waitFor({ state: "visible" });
    await pause(page, 500);
    await page.mouse.move(2, 2);
    await pause(page, 200);
  },
  pad: 8,
  selector: () => MENU,
  states: [
    {
      state: "default",
      variants: ["light"],
      note: "Opened by pointer: Input and Choice groups in view, the rest below a scroll",
    },
    {
      state: "hover",
      variants: ["light"],
      note: "Pointer over Single-Select: the row turns grey",
      drive: async (page) => {
        await page.locator(SINGLE).hover();
        await pause(page, 300);
      },
    },
    {
      state: "focus",
      variants: ["light"],
      note: "Opened with Enter, then Arrow Down: File Upload highlighted",
      drive: async (page) => {
        await page.keyboard.press("Escape");
        await pause(page, 400);
        await page.locator(TRIGGER).first().focus();
        await page.keyboard.press("Enter");
        await page.locator(MENU).waitFor({ state: "visible" });
        await pause(page, 300);
        await page.keyboard.press("ArrowDown");
        await pause(page, 300);
      },
    },
  ],
  notApplicable: {
    open: "the menu is the part: default is its open state",
    selected: "not applicable: a row adds a question and closes the menu",
    filled: "not applicable: no field",
    empty: "not applicable: the question types are fixed",
    disabled: "every type is enabled on this survey",
    loading: "not applicable",
    error: "not applicable",
  },
  keyboard: menuChecks({
    ready,
    focusTrigger: async (page) => {
      await page.locator(TRIGGER).first().focus();
    },
    menu: MENU,
    item: ITEM,
  }),
  source: {
    path: "apps/web/modules/survey/editor/components/add-element-to-block-button.tsx",
    component: "AddElementToBlockButton",
    line: /^export const AddElementToBlockButton = /,
    tagged: `${MENU} [data-kesai-src$="add-element-to-block-button.tsx:113"]`,
  },
  anatomy: [
    { element: "menu", selector: MENU, trigger: "open" },
    { element: "group-label", selector: `${MENU} [role="group"] > div:not([role])` },
    { element: "row", selector: FREE_TEXT },
    { element: "row-hover", selector: SINGLE, trigger: "hover" },
    { element: "row-icon", selector: `${FREE_TEXT} svg` },
    { element: "separator", selector: `${MENU} [role="separator"]` },
    { element: "trigger", selector: TRIGGER },
  ],
  flow: {
    name: "open-arrows-escape",
    frameSelector: MENU,
    framePad: 24,
    steps: [
      {
        key: "Enter",
        note: "Open from Add question to block",
        run: async (page) => {
          await page.locator(TRIGGER).first().focus();
          await page.keyboard.press("Enter");
        },
        settleMs: 900,
      },
      { key: "ArrowDown", note: "Next type" },
      { key: "ArrowDown", note: "And the next" },
      { key: "Escape", note: "Close", settleMs: 700 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
