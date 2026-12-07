/**
 * Cal.com's weekly availability editor (Availability → Working hours): a switch per weekday, the
 * day's time ranges as start/end selects, and add/copy buttons.
 *
 *   cd tools/sites && bun run selfhost/calcom/parts/weekly-schedule.ts
 *
 * Needs the local instance (../up.sh). Nothing is saved: no check presses Save, and every page
 * is reloaded fresh.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { activeInfo, focusedName, pause, ring, tabUntil } from "./common.ts";

const ROOT = '[data-kesai-src="packages/platform/atoms/availability/AvailabilitySettings.tsx:668"]';
const DAY = (d: string) => `${ROOT} [data-testid="${d}"]`;
const SWITCH = (d: string) => `${ROOT} [data-testid="${d}-switch"]`;
const TIME = `${ROOT} input[role="combobox"]`;
const ADD = `${ROOT} [data-testid="add-time-availability"]`;
const COPY = `${ROOT} [data-testid="copy-button"]`;

const ready = async (page: Page) => {
  await page.locator(SWITCH("Monday")).waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 500);
};

const rangesOf = (page: Page, day: string) =>
  page.locator(`${DAY(day)} input[role="combobox"]`).count();

const spec: PartSpec = {
  site: "calcom",
  screen: "availability",
  part: "weekly-schedule",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/availability/9001",
  ready: SWITCH("Monday"),
  open: async (page) => {
    await ready(page);
    await page.mouse.move(2, 2);
  },
  selector: () => ROOT,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Working hours: Monday to Friday on, 09:00–17:00; Saturday and Sunday off",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over Monday's add-range button: a tinted square behind the plus",
      drive: async (page) => {
        await page.locator(ADD).first().hover();
        await pause(page, 300);
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Keyboard focus on Monday's switch: a ring around the track",
      drive: async (page) => {
        await page.locator(SWITCH("Monday")).focus();
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Tab");
      },
    },
    {
      state: "selected",
      variants: ["light", "dark", "phone"],
      note: "Saturday switched on: its row gains the default 09:00–17:00 range",
      drive: async (page) => {
        await page.locator(SWITCH("Saturday")).click();
        await pause(page, 500);
        await page.mouse.move(2, 2);
      },
    },
    {
      state: "open",
      variants: ["light", "dark"],
      note: "Monday's start time opened: a list of 15-minute times with 09:00 checked",
      drive: async (page) => {
        await page
          .locator(`${DAY("Monday")} input[role="combobox"]`)
          .first()
          .click();
        await pause(page, 500);
      },
    },
    {
      state: "filled",
      variants: ["light", "dark"],
      note: "Plus on Monday: a second range, 17:00–18:00, under the first with a remove button",
      drive: async (page) => {
        await page.locator(ADD).first().click();
        await pause(page, 500);
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    loading: "not captured: the schedule arrives with the page from the local instance",
    empty: "not captured: switching every day off leaves seven bare rows, the same as Saturday's",
    error: "not captured: an end before the start is not offered by the end-time list",
    disabled: "not applicable: the editor is only read-only for someone else's schedule",
  },
  keyboard: [
    {
      id: "switches-named",
      check: "Every day's switch is announced with the day's name",
      run: async (page) => {
        await ready(page);
        const names: string[] = [];
        for (const d of ["Monday", "Saturday"]) {
          await page.locator(SWITCH(d)).focus();
          names.push(await focusedName(page));
        }
        const pass = /monday/i.test(names[0] ?? "") && /saturday/i.test(names[1] ?? "");
        return {
          pass,
          note: `names: ${names.map((n) => `"${n}"`).join(", ")}`,
          observed: { names },
        };
      },
    },
    {
      id: "switch-toggles",
      check: "Space on an off day's switch turns it on and shows its time range",
      run: async (page) => {
        await ready(page);
        const before = await rangesOf(page, "Saturday");
        await page.locator(SWITCH("Saturday")).focus();
        await page.keyboard.press("Space");
        await pause(page, 500);
        const after = await rangesOf(page, "Saturday");
        const checked = await page.locator(SWITCH("Saturday")).getAttribute("aria-checked");
        return {
          pass: before === 0 && after === 2 && checked === "true",
          note: `Saturday had ${before} time fields, then ${after}; aria-checked ${checked}`,
          observed: { before, after, checked },
        };
      },
    },
    {
      id: "time-fields-named",
      check:
        "Each start and end time field is announced with its day and whether it is the start or end",
      run: async (page) => {
        await ready(page);
        const loc = page.locator(`${DAY("Monday")} input[role="combobox"]`);
        await loc.nth(0).focus();
        const start = await focusedName(page);
        await loc.nth(1).focus();
        const end = await focusedName(page);
        const pass =
          /monday/i.test(start) && /start|from/i.test(start) && /end|to|until/i.test(end);
        return {
          pass,
          note: `Monday's start field is named "${start}" and its end field "${end}": a screen reader hears "combobox" with no day and no start or end`,
          observed: { start, end },
        };
      },
    },
    {
      id: "time-select-keyboard",
      check:
        "Arrow Down on a time field opens the list, and Arrow Down then Enter picks the next time",
      run: async (page) => {
        await ready(page);
        const field = page.locator(`${DAY("Monday")} input[role="combobox"]`).first();
        const before = (
          await page
            .locator(`${DAY("Monday")} [data-testid="select-control"]`)
            .first()
            .innerText()
        ).trim();
        await field.focus();
        await page.keyboard.press("ArrowDown");
        await pause(page, 400);
        const open = (await field.getAttribute("aria-expanded")) === "true";
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Enter");
        await pause(page, 400);
        const after = (
          await page
            .locator(`${DAY("Monday")} [data-testid="select-control"]`)
            .first()
            .innerText()
        ).trim();
        return {
          pass: open && after !== before,
          note: `list opened ${open}; start time "${before}" → "${after}"`,
          observed: { open, before, after },
        };
      },
    },
    {
      id: "add-range",
      check: "Enter on a day's plus button adds a second time range to that day",
      run: async (page) => {
        await ready(page);
        const before = await rangesOf(page, "Monday");
        await page.locator(ADD).first().focus();
        await page.keyboard.press("Enter");
        await pause(page, 500);
        const after = await rangesOf(page, "Monday");
        return {
          pass: after === before + 2,
          note: `Monday had ${before} time fields, then ${after}`,
          observed: { before, after },
        };
      },
    },
    {
      id: "buttons-named",
      check: "The add-range and copy buttons have accessible names",
      run: async (page) => {
        await ready(page);
        await page.locator(ADD).first().focus();
        const add = await focusedName(page);
        await page.locator(COPY).first().focus();
        const copy = await focusedName(page);
        return {
          pass: !!add && !!copy,
          note: `add "${add}", copy "${copy}": icon-only buttons whose tooltip is not their name`,
          observed: { add, copy },
        };
      },
    },
    {
      id: "copy-opens",
      check: "Enter on a day's copy button opens a list of days to copy its times to",
      run: async (page) => {
        await ready(page);
        await page.locator(COPY).first().focus();
        await page.keyboard.press("Enter");
        await pause(page, 600);
        // The day list is a dropdown outside the card: count its visible checkboxes.
        const boxes = await page
          .locator('input[type="checkbox"], [role="checkbox"], [role="menuitemcheckbox"]')
          .evaluateAll(
            (els) =>
              els.filter(
                (e) =>
                  e.getClientRects().length > 0 || !!e.closest("label")?.getClientRects().length,
              ).length,
          );
        const now = await activeInfo(page);
        return {
          pass: boxes >= 6,
          note: `${boxes} day checkboxes showed; focus on ${now.tag} "${now.name}"`,
          observed: { boxes, focus: now },
        };
      },
    },
    {
      id: "focus-visible",
      check: "Switches, time fields and the add and copy buttons show a visible focus ring",
      run: async (page) => {
        await ready(page);
        await page.locator("body").focus();
        await tabUntil(page, SWITCH("Monday"));
        const sw = await ring(page);
        await page.keyboard.press("Tab");
        await pause(page, 100);
        const time = await ring(page);
        await tabUntil(page, ADD, 6);
        const add = await ring(page);
        await page.keyboard.press("Tab");
        await pause(page, 100);
        const copy = await ring(page);
        return {
          pass: sw && time && add && copy,
          note: `ring on the switch ${sw}, a time field ${time}, plus ${add}, copy ${copy}`,
          observed: { sw, time, add, copy },
        };
      },
    },
  ],
  source: {
    path: "packages/features/schedules/components/ScheduleComponent.tsx",
    component: "ScheduleComponent",
    line: /^export const ScheduleComponent = </,
    tagged: `${ROOT} [data-kesai-src="packages/features/schedules/components/ScheduleComponent.tsx:206"]`,
  },
  anatomy: [
    { element: "schedule", selector: ROOT },
    { element: "day-row", selector: DAY("Monday") },
    { element: "day-switch", selector: SWITCH("Monday"), trigger: "select" },
    { element: "day-switch-off", selector: SWITCH("Saturday") },
    {
      element: "day-label",
      selector: `${DAY("Monday")} [data-kesai-src$="ScheduleComponent.tsx:111"]`,
    },
    {
      element: "time-select",
      selector: `${DAY("Monday")} [data-testid="select-control"]`,
      trigger: "open",
    },
    {
      element: "range-dash",
      selector: `${DAY("Monday")} [data-kesai-src$="ScheduleComponent.tsx:388"]`,
    },
    { element: "add-range", selector: ADD, trigger: "hover" },
    { element: "copy", selector: COPY, trigger: "hover" },
  ],
  flow: {
    name: "turn-on-saturday-and-add-a-range",
    frameSelector: ROOT,
    framePad: 16,
    steps: [
      {
        key: "Tab",
        note: "Tab to Monday's switch",
        run: async (page) => {
          await page.locator("body").focus();
          await tabUntil(page, SWITCH("Monday"));
        },
      },
      { key: "Tab", note: "Monday's start time" },
      { key: "ArrowDown", note: "Open the list of times", settleMs: 500 },
      { key: "Escape", note: "Close it" },
      { key: "Tab", note: "Monday's end time" },
      { key: "Tab", note: "Plus: add a range" },
      { key: "Enter", note: "A second range for Monday", settleMs: 600 },
      {
        key: "Tab",
        note: "On to Saturday's switch",
        run: async (page) => {
          await tabUntil(page, SWITCH("Saturday"), 40);
        },
      },
      { key: "Space", note: "Saturday on: 09:00–17:00 appears", settleMs: 600 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
