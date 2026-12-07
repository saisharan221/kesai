/**
 * Documenso's send dialog (envelope editor → Send Document): Email or None as a segmented choice,
 * reply-to, subject and message, then Cancel and Send.
 *
 *   cd tools/sites && bun run selfhost/documenso/parts/send-dialog.ts
 *
 * Needs the local instance (../up.sh). The dialog waits for the editor's autosave to finish, so
 * saves go through; anything that sends is held and never reaches the server, and no check
 * presses Send.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { ENVELOPES, TEAM } from "../session.ts";
import { dialogChecks, pause } from "./common.ts";

const FILE = "apps/remix/app/components/dialogs/envelope-distribute-dialog.tsx";
const TRIGGER = 'button:has-text("Send Document"):visible';
const DIALOG = '[role="dialog"]:has([role="tab"])';
const TAB = `${DIALOG} [role="tab"]`;

/** Hold every request that would send the document. */
const noSend = (page: Page) =>
  page.route(
    (url) => url.pathname.startsWith("/api/trpc") && /distribute|send/i.test(url.pathname),
    () => new Promise<void>(() => {}),
  );
const ready = async (page: Page) => {
  await noSend(page);
  await page.locator(TRIGGER).first().waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 1200);
};
const fieldsLoaded = (page: Page) =>
  page
    .locator(`${DIALOG} input[name="meta.subject"]`)
    .waitFor({ state: "visible", timeout: 15_000 });

const spec: PartSpec = {
  site: "documenso",
  screen: "send",
  part: "send-dialog",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `${TEAM}/documents/${ENVELOPES.venue}/edit`,
  ready: TRIGGER,
  open: async (page) => {
    await ready(page);
    await page.locator(TRIGGER).first().click();
    await fieldsLoaded(page);
    await pause(page, 500);
    await page.mouse.move(2, 2);
  },
  pad: 8,
  selector: () => DIALOG,
  states: [
    // No phone capture: the editor does not reflow at 390 wide, and Send Document is off screen.
    {
      state: "default",
      variants: ["light", "dark"],
      note: "Send Document pressed on the venue hire draft: Email chosen, the subject and message filled from the document",
    },
    {
      state: "focus",
      variants: ["light"],
      note: "Tab to the subject field: a green ring, and the text selected",
      drive: async (page) => {
        await page.locator(`${DIALOG} input[name="meta.subject"]`).focus();
        await page.keyboard.press("ControlOrMeta+a");
        await pause(page, 300);
      },
    },
  ],
  notApplicable: {
    open: "the dialog is the part: default is its open state",
    hover: "not captured",
    selected: "not captured: Email is chosen in default",
    filled: "not captured: the subject and message arrive filled",
    loading: "not captured: a spinner shows until the editor's autosave finishes",
    empty: "not applicable",
    error: "not captured: a bad reply-to address shows a message under the field",
    disabled: "not captured: Send is pale until the form loads",
  },
  keyboard: [
    ...dialogChecks({
      ready,
      focusTrigger: async (page) => {
        await page.locator(TRIGGER).first().focus();
      },
      dialog: DIALOG,
    }),
    {
      id: "send-tabs-arrows",
      check: "Arrow Right moves from Email to None (the choice is a tab list)",
      run: async (page) => {
        await ready(page);
        await page.locator(TRIGGER).first().click();
        await fieldsLoaded(page);
        await page.locator(TAB).first().focus();
        await page.keyboard.press("ArrowRight");
        await pause(page, 300);
        const now = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? "");
        return { pass: now === "None", note: `focus on "${now}"`, observed: { now } };
      },
    },
  ],
  source: {
    path: FILE,
    component: "EnvelopeDistributeDialog",
    line: /^export const EnvelopeDistributeDialog = /,
    tagged: `${DIALOG}[data-kesai-src="${FILE}:303"], ${DIALOG} [data-kesai-src="${FILE}:303"]`,
  },
  anatomy: [
    { element: "dialog", selector: DIALOG },
    { element: "tabs", selector: `${DIALOG} [role="tablist"]` },
    { element: "input", selector: `${DIALOG} input[name="meta.subject"]` },
    { element: "textarea", selector: `${DIALOG} textarea` },
    { element: "cancel", selector: `${DIALOG} button:has-text("Cancel")` },
    { element: "send", selector: `${DIALOG} button:has-text("Send")` },
  ],
  flow: {
    name: "open-tab-escape",
    frameSelector: DIALOG,
    framePad: 16,
    steps: [
      {
        key: "Enter",
        note: "Open from Send Document",
        run: async (page) => {
          await noSend(page);
          await page.locator(TRIGGER).first().focus();
          await page.keyboard.press("Enter");
          await fieldsLoaded(page);
        },
        settleMs: 600,
      },
      { key: "Tab", note: "Next field" },
      { key: "Tab", note: "Next field" },
      { key: "Escape", note: "Close", settleMs: 500 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
