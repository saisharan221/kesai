/**
 * Create product: a route FocusModal (inset 8px, near full screen) with Medusa UI's ProgressTabs
 * as its header (Details, Organize, Variants, each with a status circle) and the Details step's
 * form below, Cancel / Save as draft / Continue in the footer.
 *
 *   cd tools/sites && bun run selfhost/medusa/parts/create-product.ts
 *
 * Needs the local instance (../up.sh). Nothing is saved: every check ends with Escape or a fresh
 * page.
 */
import type { Page } from "playwright";
import type { Adapter } from "../../../../verify/src/suite.ts";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { pause, suiteCheck } from "./common.ts";

/**
 * The modal on top. In v2.23.2 the products list renders its child route twice (LayoutComposer
 * and the SingleColumnPage inside it each render an `<Outlet />`), so two identical modals open,
 * stacked; the later one holds focus and the pointer.
 */
const DIALOG = '[role="dialog"]:has([role="tablist"]):not(:has(~ [role="dialog"]))';
const TRIGGER = 'a[href="/products/create"]';
const UI = "packages/design-system/ui/src";

const ADAPTER: Adapter = {
  part: DIALOG,
  trigger: TRIGGER,
  openKey: "Enter",
  input: "[data-kesai-none]",
  item: "[data-kesai-none]",
  highlighted: "[data-kesai-none]",
  expand: "[data-kesai-none]",
  ready: TRIGGER,
};

/** Create (a link on the products list), Enter: the modal opens on the Details step. */
async function open(page: Page) {
  await page.locator(TRIGGER).focus();
  await page.keyboard.press("Enter");
  await page.locator(`${DIALOG} [role="tab"]`).first().waitFor({ state: "visible" });
  await page.locator(`${DIALOG} input`).first().waitFor({ state: "visible" });
  await pause(page, 800);
}

const spec: PartSpec = {
  site: "medusa",
  screen: "create-product",
  part: "create-product",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/products",
  ready: TRIGGER,
  open,
  pad: 0,
  selector: () => DIALOG,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Create, from the keyboard: the Details step, focus on the modal itself",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over Close, the modal's first button",
      drive: async (page) => {
        await page.locator(`${DIALOG} button`).first().hover();
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Tab once: keyboard focus on Close",
      drive: async (page) => {
        await page.keyboard.press("Tab");
        await page.mouse.move(2, 2);
      },
    },
    {
      state: "filled",
      variants: ["light", "dark"],
      note: 'Typed "Rowan Napkins" in Title',
      drive: async (page) => {
        await page.locator(`${DIALOG} input`).first().fill("Rowan Napkins");
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    selected:
      "not captured: Organize and Variants open only after Continue validates the Details step",
    open: "not applicable",
    loading: "not captured: the store's regions and channels load before the form paints",
    empty: "not applicable",
    error: "not captured: Continue with an empty Title marks the field; the modal is unchanged",
    disabled: "not applicable",
  },
  keyboard: [
    { id: "open-moves-focus", check: "Opening moves focus into the modal" },
    { id: "dialog-named", check: "The modal has an accessible name" },
    { id: "focus-trapped", check: "Tab and Shift+Tab stay inside the modal" },
    { id: "shift-tab-wraps", check: "Shift+Tab from the first control wraps to the last" },
    { id: "escape-closes", check: "Escape closes the modal" },
    {
      id: "escape-restores-focus",
      check: "After Escape, focus returns to the Create link",
    },
    { id: "focus-visible", check: "Every Tab stop shows a focus indicator" },
  ].map((k) => ({ ...k, run: suiteCheck(k.id, ADAPTER) })),
  source: {
    path: `${UI}/components/progress-tabs/progress-tabs.tsx`,
    component: "ProgressTabs",
    line: /^const ProgressTabsRoot = /,
    tagged: `${DIALOG} [data-kesai-src^="${UI}/components/progress-tabs/progress-tabs.tsx"]`,
  },
  anatomy: [
    { element: "modal", selector: DIALOG, trigger: "open" },
    { element: "close", selector: `${DIALOG} button`, trigger: "hover" },
    { element: "steps", selector: `${DIALOG} [role="tablist"]` },
    { element: "current-step", selector: `${DIALOG} [role="tab"][aria-selected="true"]` },
    { element: "step", selector: `${DIALOG} [role="tab"] >> nth=1` },
    { element: "field", selector: `${DIALOG} input >> nth=0`, trigger: "filled" },
    { element: "upload", selector: `${DIALOG} button:has-text("Upload images")` },
    { element: "footer-actions", selector: `${DIALOG} button:has-text("Continue")` },
  ],
  flow: {
    name: "open-tab-escape",
    frameSelector: DIALOG,
    framePad: 0,
    steps: [
      {
        key: "Enter",
        note: "Enter on Create opens the modal",
        run: async (page) => {
          await page.locator(TRIGGER).focus();
          await page.keyboard.press("Enter");
        },
        settleMs: 1200,
      },
      { key: "Tab", note: "Close" },
      { key: "Tab", note: "The current step, Details" },
      { key: "ArrowRight", note: "Arrow Right: Organize" },
      { key: "Escape", note: "Escape closes the modal and goes back to Products", settleMs: 900 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
