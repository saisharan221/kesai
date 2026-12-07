/**
 * Cal.com's "Add a new event type" dialog (Event types → New): title, URL slug, description,
 * duration, then Close / Continue.
 *
 *   cd tools/sites && bun run selfhost/calcom/parts/new-event-type.ts
 *
 * Needs the local instance (../up.sh). Nothing is created: no check presses Continue.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { dialogChecks, pause } from "./common.ts";

const TRIGGER = '[data-testid="new-event-type"]:visible';
const DIALOG = '[role="dialog"]:has([data-testid="event-type-quick-chat"])';
const TITLE = '[data-testid="event-type-quick-chat"]';

const ready = async (page: Page) => {
  await page.locator(TRIGGER).waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 400);
};

const spec: PartSpec = {
  site: "calcom",
  screen: "event-types",
  part: "new-event-type",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/event-types",
  ready: TRIGGER,
  open: async (page) => {
    await page.locator(TRIGGER).click();
    await page.locator(DIALOG).waitFor({ state: "visible" });
    await pause(page, 700);
    await page.mouse.move(2, 2);
  },
  pad: 16,
  selector: () => DIALOG,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "New clicked: the empty form, 15 minutes prefilled; focus stays on the page",
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Tab from Title into the URL field: its ring",
      drive: async (page) => {
        await page.locator(TITLE).focus();
        await page.keyboard.press("Tab");
      },
    },
    {
      state: "filled",
      variants: ["light", "dark", "phone"],
      note: 'Typed "Portfolio review" in Title: the URL slug follows as portfolio-review',
      drive: async (page) => {
        await page.locator(TITLE).fill("Portfolio review");
        await pause(page, 400);
      },
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over Continue",
      drive: async (page) => {
        await page.locator(`${DIALOG} button[type="submit"]`).hover();
      },
    },
  ],
  notApplicable: {
    open: "the dialog is the part: default is its open state",
    loading: "not captured: Continue was never pressed",
    empty: "the default state is the empty form",
    error: "not captured: submitting an empty title was not tried, to keep the seed unchanged",
    selected: "not applicable",
    disabled: "not applicable",
  },
  keyboard: dialogChecks({
    ready,
    focusTrigger: async (page) => {
      await page.locator(TRIGGER).focus();
    },
    dialog: DIALOG,
  }),
  source: {
    path: "packages/features/eventtypes/components/CreateEventTypeForm.tsx",
    component: "CreateEventTypeForm",
    line: /^export default function CreateEventTypeForm\(/,
    tagged: `${DIALOG} [data-kesai-src="packages/features/eventtypes/components/CreateEventTypeForm.tsx:49"]`,
  },
  anatomy: [
    { element: "dialog", selector: DIALOG, trigger: "open" },
    { element: "title", selector: `${DIALOG} [data-testid="dialog-title"]` },
    { element: "subtitle", selector: `${DIALOG} [data-testid="dialog-subtitle"]` },
    { element: "label", selector: `${DIALOG} label` },
    { element: "input", selector: TITLE, trigger: "focus" },
    {
      element: "slug-prefix",
      selector: `${DIALOG} [data-kesai-src$="CreateEventTypeForm.tsx:70"]`,
    },
    { element: "editor-toolbar", selector: `${DIALOG} [data-kesai-src$="ToolbarPlugin.tsx:458"]` },
    { element: "footer", selector: `${DIALOG} [data-kesai-src$="Dialog.tsx:160"]` },
    { element: "close", selector: `${DIALOG} [data-testid="dialog-rejection"]`, trigger: "hover" },
    { element: "continue", selector: `${DIALOG} button[type="submit"]`, trigger: "hover" },
  ],
  flow: {
    name: "open-type-escape",
    frameSelector: DIALOG,
    framePad: 24,
    steps: [
      {
        key: "Enter",
        note: "Open from New",
        run: async (page) => {
          await page.locator(TRIGGER).focus();
          await page.keyboard.press("Enter");
        },
        settleMs: 900,
      },
      { key: "P", note: "Type into Title" },
      { key: "Tab", note: "URL slug" },
      { key: "Tab", note: "Description toolbar" },
      { key: "Escape", note: "Close", settleMs: 700 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
