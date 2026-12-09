/**
 * Umami's custom date range dialog (overview → date filter → "Custom range"), taken all the way.
 *
 *   cd tools/sites && bun run selfhost/umami/parts/date-range.ts
 *
 * Needs the local instance (../up.sh). See src/partrun.ts for what is written. Nothing is
 * applied: every check ends with the dialog still open or cancelled.
 */
import type { Page } from "playwright";
import { activeInfo, type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { WEBSITE } from "../session.ts";

const TRIGGER = 'button[role="combobox"]:has-text("Last 24 hours")';
const FORM = '[data-kesai-component="DatePickerForm"]';
const CONTENT = `[data-kesai-el="Dialog"][data-kesai-src^="src/components/input/DateFilter.tsx"]`;
const DIALOG = `[role="dialog"]:has(${FORM})`;
const DAY = ".rdp-day:not(.rdp-selected):not(.rdp-disabled):not(.rdp-hidden) button";
const SELECTED_DAY = ".rdp-selected button";
const CANCEL = `${FORM}[data-kesai-src$="DatePickerForm.tsx:129"]`;

const openWithPointer = async (page: Page) => {
  await page.locator(TRIGGER).click();
  await page.getByRole("option", { name: "Custom range" }).click();
  await page.locator(CONTENT).waitFor({ state: "visible" });
  await page.waitForTimeout(600);
};

/** Keyboard only: focus the date filter, open its list, End to "Custom range", Enter. */
const openWithKeyboard = async (page: Page) => {
  await page.locator(TRIGGER).focus();
  await page.keyboard.press("Enter");
  await page.locator('[role="listbox"]').waitFor({ state: "visible" });
  await page.waitForTimeout(300);
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await page.locator(CONTENT).waitFor({ state: "visible", timeout: 5_000 });
  await page.waitForTimeout(600);
};

const inDialog = (page: Page) =>
  page.evaluate((sel) => !!document.querySelector(sel)?.contains(document.activeElement), CONTENT);

const dialogOpen = (page: Page) => page.locator(CONTENT).isVisible();

const ring = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return false;
    const cs = getComputedStyle(el);
    return (cs.outlineStyle !== "none" && cs.outlineWidth !== "0px") || cs.boxShadow !== "none";
  });

/** Tab from the first control until focus is on a calendar day (at most 6 presses). */
const tabToDay = async (page: Page) => {
  for (let i = 0; i < 6; i++) {
    const on = await page.evaluate(() => !!document.activeElement?.closest(".rdp-day"));
    if (on) return true;
    await page.keyboard.press("Tab");
    await page.waitForTimeout(120);
  }
  return page.evaluate(() => !!document.activeElement?.closest(".rdp-day"));
};

const spec: PartSpec = {
  site: "umami",
  screen: "date-range",
  part: "date-range",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `/websites/${WEBSITE}`,
  ready: TRIGGER,
  open: openWithPointer,
  // A modal box with a shadow over a dimmed page: keep its edge in the crop.
  pad: 16,
  selector: () => CONTENT,
  roleSelector: DIALOG,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: 'Date filter → "Custom range": two months, the last 24 hours already selected',
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over a day in the first month",
      drive: async (page) => {
        await page.locator(`table[role="grid"] >> nth=0`).locator(DAY).nth(9).hover();
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Tab three times: keyboard focus on the selected start day",
      drive: async (page) => {
        await tabToDay(page);
      },
    },
    {
      state: "selected",
      variants: ["light", "dark"],
      note: "A new range picked in the first month: the 10th to the 20th",
      drive: async (page) => {
        const grid = page.locator(`table[role="grid"] >> nth=0`);
        await grid.getByRole("button", { name: /\b10th\b/ }).click();
        await grid.getByRole("button", { name: /\b20th\b/ }).click();
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    open: "the dialog is the part: default is its open state",
    loading: "not applicable: the calendar is local, nothing is fetched until Apply",
    empty: "not applicable: a range is always set (the current filter's)",
    error: "not applicable: an end before the start is refused by disabling Apply",
    filled: "not applicable: there is no text field; days are picked",
    disabled:
      "not captured: Apply is disabled only for an end before the start, which the calendar's own range logic never produces",
  },
  keyboard: [
    {
      id: "open-with-keyboard",
      check: 'The date filter opens with Enter and "Custom range" opens the dialog',
      run: async (page) => {
        const open = await openWithKeyboard(page)
          .then(() => true)
          .catch(() => false);
        return {
          pass: open,
          note: "the dialog did not open from the keyboard",
          observed: { open },
        };
      },
    },
    {
      id: "open-moves-focus",
      check: "Opening moves focus into the dialog",
      run: async (page) => {
        await openWithKeyboard(page);
        const inside = await inDialog(page);
        const now = await activeInfo(page);
        return {
          pass: inside,
          note: `focus stayed outside the dialog, on ${now.tag} "${now.name}"`,
          observed: { focused: now },
        };
      },
    },
    {
      id: "dialog-named",
      check: "The dialog has an accessible name",
      run: async (page) => {
        await openWithKeyboard(page);
        const info = await page.evaluate((sel) => {
          const d = document.querySelector(sel);
          const by = d?.getAttribute("aria-labelledby");
          return {
            role: d?.getAttribute("role") ?? null,
            label: d?.getAttribute("aria-label") ?? null,
            labelledby: by ?? null,
            labelledbyText: by ? (document.getElementById(by)?.textContent ?? null) : null,
          };
        }, DIALOG);
        return {
          pass: info.role === "dialog" && !!(info.label || info.labelledbyText),
          note: "the dialog has no aria-label or aria-labelledby and no heading: it is announced only as “dialog”",
          observed: info,
        };
      },
    },
    {
      id: "mode-arrows",
      check: "Arrow Right moves between “Single day” and “Date range”",
      run: async (page) => {
        await openWithKeyboard(page);
        const from = await activeInfo(page);
        await page.keyboard.press("ArrowRight");
        await page.waitForTimeout(150);
        const to = await activeInfo(page);
        return {
          pass: from.name !== to.name && /Date range/.test(to.name),
          note: `focus went "${from.name}" → "${to.name}"`,
          observed: { from, to },
        };
      },
    },
    {
      id: "grid-arrows",
      check: "In the calendar, Arrow Right moves a day and Arrow Down a week",
      run: async (page) => {
        await openWithKeyboard(page);
        const onDay = await tabToDay(page);
        const a = await activeInfo(page);
        await page.keyboard.press("ArrowRight");
        await page.waitForTimeout(150);
        const b = await activeInfo(page);
        await page.keyboard.press("ArrowDown");
        await page.waitForTimeout(150);
        const c = await activeInfo(page);
        const day = (s: string) => Number(/(\d+)(st|nd|rd|th)\b/.exec(s)?.[1] ?? Number.NaN);
        const step1 = day(b.name) - day(a.name);
        const step2 = day(c.name) - day(b.name);
        return {
          pass: onDay && (step1 === 1 || day(b.name) === 1) && (step2 === 7 || step2 < 0),
          note: `"${a.name}" → "${b.name}" → "${c.name}"`,
          observed: { a: a.name, b: b.name, c: c.name },
        };
      },
    },
    {
      id: "range-with-keyboard",
      check: "Enter on two days picks a range and leaves Apply enabled",
      run: async (page) => {
        await openWithKeyboard(page);
        await tabToDay(page);
        await page.keyboard.press("ArrowLeft");
        await page.keyboard.press("Enter");
        await page.waitForTimeout(150);
        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("Enter");
        await page.waitForTimeout(200);
        const picked = await page.locator(`${CONTENT} ${SELECTED_DAY}`).count();
        const apply = await page
          .locator(`${FORM}[data-kesai-src$="DatePickerForm.tsx:130"]`)
          .evaluate(
            (b) => b.getAttribute("aria-disabled") === "true" || (b as HTMLButtonElement).disabled,
          );
        return {
          pass: picked >= 2 && !apply,
          note: `${picked} days marked selected, Apply ${apply ? "disabled" : "enabled"}`,
          observed: { picked, applyDisabled: apply },
        };
      },
    },
    {
      id: "focus-trapped",
      check: "Tab and Shift+Tab keep focus inside the dialog",
      run: async (page) => {
        await openWithKeyboard(page);
        const out: string[] = [];
        const seen: string[] = [];
        for (const k of ["Tab", "Tab", "Tab", "Tab", "Tab", "Tab", "Shift+Tab", "Shift+Tab"]) {
          await page.keyboard.press(k);
          await page.waitForTimeout(120);
          const a = await activeInfo(page);
          seen.push(a.name.slice(0, 30));
          if (!(await inDialog(page))) out.push(`${k} → ${a.name}`);
        }
        return {
          pass: out.length === 0,
          note: out.length
            ? `focus left the dialog: ${out.join("; ")}`
            : `cycled ${seen.join(" → ")}`,
          observed: { seen, out },
        };
      },
    },
    {
      id: "escape-closes",
      check: "Escape closes the dialog",
      run: async (page) => {
        await openWithKeyboard(page);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(500);
        const open = await dialogOpen(page);
        return {
          pass: !open,
          note: "Escape does nothing: DateFilter.tsx:145 renders <Modal isOpen={true}> with no onOpenChange, so the close request is dropped; only Cancel and Apply close it",
          observed: { stillOpen: open },
        };
      },
    },
    {
      id: "cancel-restores-focus",
      check: "Cancel closes the dialog and returns focus to the date filter",
      run: async (page) => {
        await openWithKeyboard(page);
        await page.locator(CANCEL).focus();
        await page.keyboard.press("Enter");
        await page.waitForTimeout(500);
        const open = await dialogOpen(page);
        const after = await activeInfo(page);
        const onTrigger = await page
          .locator(TRIGGER)
          .evaluate((el) => el === document.activeElement);
        return {
          pass: !open && onTrigger,
          note: open
            ? "Cancel did not close the dialog"
            : `the dialog closed but focus fell to ${after.tag === "body" ? "the page body" : `${after.tag} "${after.name.slice(0, 40)}"`}, not the date filter: the dialog's own trigger is a hidden button (ControlledDialog.tsx:8), so there is nothing visible to return to`,
          observed: { open, after, onTrigger },
        };
      },
    },
    {
      id: "focus-visible",
      check: "The mode toggle, a calendar day and Cancel show a visible focus ring",
      run: async (page) => {
        await openWithKeyboard(page);
        const toggle = await ring(page);
        await tabToDay(page);
        const day = await ring(page);
        await page.keyboard.press("Tab");
        await page.waitForTimeout(120);
        const cancel = await ring(page);
        return {
          pass: toggle && day && cancel,
          note: `ring on the mode toggle ${toggle}, a day ${day}, Cancel ${cancel}`,
          observed: { toggle, day, cancel },
        };
      },
    },
  ],
  source: {
    path: "src/components/metrics/DatePickerForm.tsx",
    component: "DatePickerForm",
    line: /^export function DatePickerForm\(/,
    tagged: `${FORM}[data-kesai-src="src/components/metrics/DatePickerForm.tsx:83"]`,
  },
  anatomy: [
    { element: "dialog", selector: CONTENT, trigger: "open" },
    { element: "backdrop", selector: ".zen-layer-modal" },
    { element: "form", selector: `${FORM}[data-kesai-src$="DatePickerForm.tsx:83"]` },
    { element: "mode-toggle", selector: `${CONTENT} [data-kesai-el="ToggleGroup"]` },
    {
      element: "mode-on",
      selector: `${CONTENT} [data-kesai-el="ToggleGroupItem"][aria-pressed="true"]`,
      trigger: "select",
    },
    {
      element: "mode-off",
      selector: `${CONTENT} [data-kesai-el="ToggleGroupItem"][aria-pressed="false"]`,
      trigger: "hover",
    },
    { element: "calendar", selector: `${CONTENT} [data-kesai-el="Calendar"]` },
    { element: "month-caption", selector: `${CONTENT} .rdp-caption_label` },
    { element: "month-nav", selector: `${CONTENT} .rdp-button_next` },
    { element: "weekday", selector: `${CONTENT} .rdp-weekday` },
    { element: "day", selector: `${CONTENT} ${DAY}`, trigger: "hover" },
    { element: "day-selected", selector: `${CONTENT} ${SELECTED_DAY}`, trigger: "select" },
    { element: "actions", selector: `${FORM}[data-kesai-src$="DatePickerForm.tsx:128"]` },
    { element: "cancel", selector: CANCEL, trigger: "hover" },
    {
      element: "apply",
      selector: `${FORM}[data-kesai-src$="DatePickerForm.tsx:130"]`,
      trigger: "hover",
    },
  ],
  flow: {
    name: "open-pick-range-cancel",
    frameSelector: CONTENT,
    framePad: 24,
    steps: [
      {
        key: "Enter",
        note: "Open the date filter from the keyboard",
        run: async (page) => {
          await page.locator(TRIGGER).focus();
          await page.keyboard.press("Enter");
        },
        settleMs: 600,
      },
      { key: "End", note: 'Last option, "Custom range"' },
      { key: "Enter", note: "Open the dialog: focus on “Single day”", settleMs: 900 },
      { key: "Tab", note: "Previous month" },
      { key: "Tab", note: "Next month" },
      { key: "Tab", note: "Into the calendar, on the start day" },
      { key: "ArrowDown", note: "A week later" },
      { key: "Enter", note: "Start a new range" },
      { key: "ArrowRight", note: "Next day" },
      { key: "Enter", note: "End the range" },
      { key: "Escape", note: "Escape: nothing happens", settleMs: 600 },
      { key: "Tab", note: "To Cancel" },
      { key: "Enter", note: "Cancel: the dialog closes, focus falls to the page", settleMs: 900 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
