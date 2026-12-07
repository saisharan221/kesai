/**
 * Cal.com's reject dialog (Bookings → an unconfirmed booking → Reject): a title, a warning line,
 * an optional reason and Close / Reject the booking.
 *
 *   cd tools/sites && bun run selfhost/calcom/parts/reject-dialog.ts
 *
 * Needs the local instance (../up.sh). Nothing is rejected: no check presses "Reject the booking".
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { dialogChecks, pause } from "./common.ts";

const TRIGGER = '[data-testid="reject"]:visible';
const DIALOG = '[role="dialog"]:has([data-testid="rejection-confirm"])';
const REASON = `${DIALOG} textarea`;

const ready = async (page: Page) => {
  await page.locator(TRIGGER).first().waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 400);
};

const spec: PartSpec = {
  site: "calcom",
  screen: "bookings",
  part: "reject-dialog",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/bookings/upcoming",
  ready: TRIGGER,
  open: async (page) => {
    await ready(page);
    await page.locator(TRIGGER).first().click();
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
      note: "Reject on Wren Hallowell's design review: the question, an empty reason and two buttons",
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Focus in the reason field: its ring",
      drive: async (page) => {
        await page.locator(REASON).focus();
        await pause(page, 200);
      },
    },
    {
      state: "filled",
      variants: ["light", "dark", "phone"],
      note: "A reason typed: “That week is booked for the print run.”",
      drive: async (page) => {
        await page.locator(REASON).fill("That week is booked for the print run.");
        await page.locator(REASON).blur();
        await pause(page, 300);
      },
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over Reject the booking: the button darkens",
      drive: async (page) => {
        await page.locator(`${DIALOG} [data-testid="rejection-confirm"]`).hover();
        await pause(page, 300);
      },
    },
  ],
  notApplicable: {
    open: "the dialog is the part: default is its open state",
    loading: "not captured: Reject the booking was never pressed",
    empty: "the default state is the empty reason",
    error: "not applicable: the reason is optional",
    selected: "not applicable",
    disabled: "not applicable",
  },
  keyboard: dialogChecks({
    ready,
    focusTrigger: async (page) => {
      await page.locator(TRIGGER).first().focus();
    },
    dialog: DIALOG,
  }),
  source: {
    path: "apps/web/components/dialog/RejectionReasonDialog.tsx",
    component: "RejectionReasonDialog",
    line: /^export function RejectionReasonDialog\(/,
    tagged: `${DIALOG} [data-kesai-src="apps/web/components/dialog/RejectionReasonDialog.tsx:42"]`,
  },
  anatomy: [
    { element: "dialog", selector: DIALOG, trigger: "open" },
    { element: "title", selector: `${DIALOG} [data-testid="dialog-title"]` },
    { element: "subtitle", selector: `${DIALOG} [data-testid="dialog-subtitle"]` },
    { element: "label", selector: `${DIALOG} label` },
    { element: "reason", selector: REASON, trigger: "focus" },
    { element: "footer", selector: `${DIALOG} [data-kesai-src$="Dialog.tsx:160"]` },
    { element: "close", selector: `${DIALOG} [data-testid="dialog-rejection"]`, trigger: "hover" },
    {
      element: "reject",
      selector: `${DIALOG} [data-testid="rejection-confirm"]`,
      trigger: "hover",
    },
  ],
  flow: {
    name: "open-type-escape",
    frameSelector: DIALOG,
    framePad: 24,
    steps: [
      {
        key: "Enter",
        note: "Open from Reject",
        run: async (page) => {
          await page.locator(TRIGGER).first().focus();
          await page.keyboard.press("Enter");
        },
        settleMs: 900,
      },
      { key: "Tab", note: "Next control" },
      { key: "Tab", note: "And the next" },
      { key: "Escape", note: "Close", settleMs: 700 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
