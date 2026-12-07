/**
 * Cal.com's date override dialog (Availability → "Add an override"): a month calendar on the
 * left; once days are picked, the hours for them (or "Mark unavailable") on the right.
 *
 *   cd tools/sites && bun run selfhost/calcom/parts/date-override.ts
 *
 * Needs the local instance (../up.sh). Nothing is saved: no check presses "Add Override".
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { activeInfo, dialogChecks, pause, tabUntil } from "./common.ts";

const TRIGGER = 'button:has-text("Add an override")';
const DIALOG = '[role="dialog"]:has([data-testid="dialog-title"])';
const CONTENT = '[data-testid="dialog-creation"]';
const DAY = `${CONTENT} button[data-testid="day"]:not([disabled])`;

const ready = async (page: Page) => {
  await page.locator(TRIGGER).waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 400);
};

const spec: PartSpec = {
  site: "calcom",
  screen: "availability",
  part: "date-override",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/availability/9001",
  ready: TRIGGER,
  open: async (page) => {
    await page.locator(TRIGGER).click();
    await page.locator(CONTENT).waitFor({ state: "visible" });
    await pause(page, 700);
  },
  pad: 16,
  selector: () => CONTENT,
  roleSelector: DIALOG,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: '"Add an override": the month calendar, the right half empty until a day is picked',
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the third open day: a dark border on its tile",
      drive: async (page) => {
        await page.locator(DAY).nth(2).hover();
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Tab from the title onto the first open day: the browser's focus ring",
      drive: async (page) => {
        await tabUntil(page, DAY, 12);
      },
    },
    {
      state: "selected",
      variants: ["light", "dark", "phone"],
      note: "The fourth open day picked: the right half asks which hours, 09:00–17:00, with a Mark unavailable switch",
      drive: async (page) => {
        await page.locator(DAY).nth(3).click();
        await pause(page, 600);
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    open: "the dialog is the part: default is its open state",
    loading: "not applicable: the calendar is local",
    empty: "the default state is the empty right half",
    error: "not captured: an end before the start is not offered",
    filled: "not applicable: no text field",
    disabled:
      "Add Override is disabled until a day is picked; visible in default, not a state of its own",
  },
  keyboard: [
    ...dialogChecks({
      ready,
      focusTrigger: async (page) => {
        await page.locator(TRIGGER).focus();
      },
      dialog: DIALOG,
    }),
    {
      id: "day-arrows",
      check:
        "Arrow Right moves focus to the next day and Arrow Down to the same weekday a week later",
      run: async (page) => {
        await ready(page);
        await page.locator(TRIGGER).focus();
        await page.keyboard.press("Enter");
        await page.locator(CONTENT).waitFor({ state: "visible" });
        await pause(page, 600);
        await tabUntil(page, DAY, 12);
        const num = () =>
          page.evaluate(() =>
            Number((document.activeElement?.textContent ?? "").replace(/\D+/g, "")),
          );
        const a = await num();
        await page.keyboard.press("ArrowRight");
        await pause(page);
        const b = await num();
        await page.keyboard.press("ArrowDown");
        await pause(page);
        const c = await num();
        const now = await activeInfo(page);
        return {
          pass: b === a + 1 && c === b + 7,
          note: `day ${a} → ${b} → ${c} (${now.tag} "${now.name}"): days are separate Tab stops and arrows do nothing`,
          observed: { a, b, c },
        };
      },
    },
  ],
  source: {
    path: "packages/features/schedules/components/DateOverrideInputDialog.tsx",
    component: "DateOverrideForm",
    line: /^const DateOverrideForm = \(/,
    tagged: `${CONTENT} [data-kesai-src="packages/features/schedules/components/DateOverrideInputDialog.tsx:146"]`,
  },
  anatomy: [
    { element: "dialog", selector: CONTENT, trigger: "open" },
    { element: "title", selector: `${CONTENT} [data-testid="dialog-title"]` },
    { element: "calendar", selector: `${CONTENT} [data-kesai-src$="DatePicker.tsx:416"]` },
    { element: "month-label", selector: `${CONTENT} [data-testid="selected-month-label"]` },
    {
      element: "month-nav",
      selector: `${CONTENT} [data-testid="incrementMonth"]`,
      trigger: "hover",
    },
    { element: "day", selector: DAY, trigger: "hover" },
    {
      element: "hours-pane",
      selector: `${CONTENT} [data-kesai-src$="DateOverrideInputDialog.tsx:164"]`,
    },
    { element: "close", selector: `${CONTENT} [data-testid="dialog-rejection"]`, trigger: "hover" },
  ],
  flow: {
    name: "open-pick-day-close",
    frameSelector: CONTENT,
    framePad: 24,
    steps: [
      {
        key: "Enter",
        note: "Open from the Add an override button",
        run: async (page) => {
          await page.locator(TRIGGER).focus();
          await page.keyboard.press("Enter");
        },
        settleMs: 900,
      },
      { key: "Tab", note: "Previous month" },
      { key: "Tab", note: "Next month" },
      { key: "Tab", note: "The first open day" },
      { key: "ArrowRight", note: "Arrow Right: nothing moves" },
      { key: "Enter", note: "Pick it: the hours appear on the right", settleMs: 700 },
      { key: "Escape", note: "Escape closes the dialog", settleMs: 700 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
