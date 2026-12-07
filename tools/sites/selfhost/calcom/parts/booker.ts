/**
 * Cal.com's public booker (month view): event details, a month calendar of bookable days and the
 * chosen day's time slots, side by side.
 *
 *   cd tools/sites && bun run selfhost/calcom/parts/booker.ts
 *
 * Needs the local instance (../up.sh). Nothing is booked: picking a slot only opens the form,
 * which no check submits.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { activeInfo, focusedName, pause, ring, tabUntil } from "./common.ts";

const ROOT = '[data-testid="booker-container"]';
const DAY = `${ROOT} button[data-testid="day"]`;
const OPEN_DAY = `${DAY}:not([disabled])`;
const SLOT = `${ROOT} button[data-testid="time"]`;
const NEXT = `${ROOT} button[data-testid="incrementMonth"]`;
const MONTH = `${ROOT} [data-testid="selected-month-label"]`;

const ready = async (page: Page) => {
  await page.locator(SLOT).first().waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 600);
};

/** The weekday's slots, as their labels. */
const slots = (page: Page) =>
  page.locator(SLOT).evaluateAll((els) => els.map((e) => (e.textContent ?? "").trim()));

/** The day buttons that are open, by their number. */
const dayNumber = (page: Page) =>
  page.evaluate(() => Number((document.activeElement?.textContent ?? "").replace(/\D+/g, "")));

const spec: PartSpec = {
  site: "calcom",
  screen: "booker",
  part: "booker",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/mara/intro-call",
  ready: DAY,
  open: async (page) => {
    await ready(page);
    await page.mouse.move(2, 2);
  },
  selector: () => ROOT,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Intro call on load: today is picked and its slots listed",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the next open day: its tile darkens",
      drive: async (page) => {
        await page.locator(OPEN_DAY).nth(2).hover();
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Tab from the page start onto the first open day: a ring around the tile",
      drive: async (page) => {
        await page.locator("body").focus();
        await tabUntil(page, OPEN_DAY);
      },
    },
    {
      state: "selected",
      variants: ["light", "dark", "phone"],
      note: "The fourth open day clicked: its tile goes dark and the slot column shows its times",
      drive: async (page) => {
        await page.locator(OPEN_DAY).nth(3).click();
        await page.waitForTimeout(800);
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    open: "not applicable: the booker is the page; nothing opens it",
    loading:
      "not captured: slots arrive with the page from the local instance before any frame can be taken",
    empty: "not captured: every month of the seeded schedule has open weekdays",
    error: "not applicable: nothing is entered here",
    filled: "not applicable: no text field; days and slots are picked",
    disabled:
      "the closed weekend days are disabled buttons; they are visible in every state rather than a state of their own",
  },
  keyboard: [
    {
      id: "day-names",
      check: "Each open day is announced with its full date, not only its number",
      run: async (page) => {
        await ready(page);
        await page.locator("body").focus();
        await tabUntil(page, OPEN_DAY);
        const name = await focusedName(page);
        const pass =
          /\b(january|february|march|april|may|june|july|august|september|october|november|december)\b/i.test(
            name,
          );
        return {
          pass,
          note: `the day button is named "${name}": the number alone, with no month, weekday or year`,
          observed: { name },
        };
      },
    },
    {
      id: "day-arrows",
      check:
        "Arrow Right moves focus to the next day and Arrow Down to the same weekday a week later",
      run: async (page) => {
        await ready(page);
        await page.locator("body").focus();
        await tabUntil(page, OPEN_DAY);
        const a = await dayNumber(page);
        await page.keyboard.press("ArrowRight");
        await pause(page);
        const b = await dayNumber(page);
        await page.keyboard.press("ArrowDown");
        await pause(page);
        const c = await dayNumber(page);
        const now = await activeInfo(page);
        return {
          pass: b === a + 1 && c === b + 7,
          note: `focus stayed on day ${a} → ${b} → ${c} (${now.tag} "${now.name}"): each day is its own Tab stop and arrow keys do nothing`,
          observed: { a, b, c },
        };
      },
    },
    {
      id: "day-enter-shows-slots",
      check: "Enter on an open day picks it and the slot column lists that day's times",
      run: async (page) => {
        await ready(page);
        const before = await page.locator(`${ROOT} header`).first().innerText();
        await page.locator(OPEN_DAY).nth(3).focus();
        await page.keyboard.press("Enter");
        await page.waitForTimeout(800);
        const after = await page.locator(`${ROOT} header`).first().innerText();
        const n = (await slots(page)).length;
        return {
          pass: after !== before && n > 0,
          note: `the slot header stayed "${after}" with ${n} slots`,
          observed: { before, after, slots: n },
        };
      },
    },
    {
      id: "selected-day-exposed",
      check: "The picked day is exposed as selected (aria-pressed, aria-selected or aria-current)",
      run: async (page) => {
        await ready(page);
        await page.locator(OPEN_DAY).nth(3).click();
        await page.waitForTimeout(800);
        const attrs = await page
          .locator(OPEN_DAY)
          .nth(3)
          .evaluate((b) => ({
            pressed: b.getAttribute("aria-pressed"),
            selected: b.getAttribute("aria-selected"),
            current: b.getAttribute("aria-current"),
          }));
        const pass = attrs.pressed === "true" || attrs.selected === "true" || !!attrs.current;
        return {
          pass,
          note: "the picked day only changes colour: no aria-pressed, aria-selected or aria-current, so a screen reader cannot tell which day is picked",
          observed: attrs,
        };
      },
    },
    {
      id: "closed-days-disabled",
      check: "Days with no slots are disabled and skipped by Tab",
      run: async (page) => {
        await ready(page);
        const closed = await page.locator(`${DAY}[disabled]`).count();
        const reachable = await page
          .locator(`${DAY}[disabled]`)
          .evaluateAll(
            (els) =>
              els.filter(
                (e) => (e as HTMLElement).tabIndex >= 0 && !(e as HTMLButtonElement).disabled,
              ).length,
          );
        return {
          pass: closed > 0 && reachable === 0,
          note: `${closed} closed days, ${reachable} reachable`,
          observed: { closed, reachable },
        };
      },
    },
    {
      id: "month-next",
      check: "The next-month button has a name and Enter on it shows the next month",
      run: async (page) => {
        await ready(page);
        const before = await page.locator(MONTH).innerText();
        await page.locator(NEXT).focus();
        const name = await focusedName(page);
        await page.keyboard.press("Enter");
        await page.waitForTimeout(800);
        const after = await page.locator(MONTH).innerText();
        return {
          pass: !!name && after !== before,
          note: `named "${name}", month "${before}" → "${after}"`,
          observed: { name, before, after },
        };
      },
    },
    {
      id: "slot-enter-runs",
      check: "Enter on a time slot picks it and moves on to the booking form",
      run: async (page) => {
        await ready(page);
        const url = page.url();
        await page.locator(SLOT).first().focus();
        await page.keyboard.press("Enter");
        await page.waitForTimeout(1500);
        const form = await page
          .locator('[data-testid="booking-form"], form input[name="name"]')
          .first()
          .isVisible()
          .catch(() => false);
        return {
          pass: form || page.url() !== url,
          note: "Enter on a slot did nothing",
          observed: { url: page.url(), form },
        };
      },
    },
    {
      id: "format-toggle",
      check: "The 12h/24h toggle switches every slot between 12- and 24-hour times",
      run: async (page) => {
        await ready(page);
        const before = (await slots(page))[0] ?? "";
        const twelve = /am|pm/i.test(before);
        await page
          .locator(
            `${ROOT} [data-testid="${twelve ? "toggle-group-item-HH:mm" : "toggle-group-item-h:mma"}"]`,
          )
          .focus();
        await page.keyboard.press("Space");
        await page.waitForTimeout(500);
        const after = (await slots(page))[0] ?? "";
        return {
          pass: /am|pm/i.test(after) !== twelve,
          note: `the first slot read "${before}" before and "${after}" after`,
          observed: { before, after },
        };
      },
    },
    {
      id: "focus-visible",
      check: "Days, the month buttons and slots show a visible focus ring",
      run: async (page) => {
        await ready(page);
        await page.locator("body").focus();
        await tabUntil(page, OPEN_DAY);
        const day = await ring(page);
        await page.locator(NEXT).focus();
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Tab");
        const nav = await ring(page);
        await page.locator(SLOT).first().focus();
        await page.keyboard.press("Tab");
        await page.keyboard.press("Shift+Tab");
        const slot = await ring(page);
        return {
          pass: day && nav && slot,
          note: `ring on a day ${day}, next month ${nav}, a slot ${slot}`,
          observed: { day, nav, slot },
        };
      },
    },
  ],
  source: {
    path: "apps/web/modules/bookings/components/Booker.tsx",
    component: "BookerComponent",
    line: /^const BookerComponent = \(/,
    tagged: `${ROOT}[data-kesai-src^="apps/web/modules/bookings/components/Booker.tsx"]`,
  },
  anatomy: [
    { element: "booker", selector: ROOT },
    { element: "event-meta", selector: `${ROOT} [data-testid="event-meta"]` },
    { element: "host-name", selector: `${ROOT} [data-testid="event-meta"] p` },
    { element: "event-title", selector: `${ROOT} [data-testid="event-title"]` },
    { element: "month-label", selector: MONTH },
    { element: "month-nav", selector: NEXT, trigger: "hover" },
    { element: "weekday", selector: `${ROOT} [data-kesai-src$="DatePicker.tsx:467"]` },
    { element: "day-open", selector: OPEN_DAY, trigger: "hover" },
    { element: "day-closed", selector: `${DAY}[disabled]` },
    { element: "slot-header", selector: `${ROOT} header` },
    { element: "format-toggle", selector: `${ROOT} [role="group"][aria-label="Time format"]` },
    { element: "slot", selector: SLOT, trigger: "hover" },
  ],
  flow: {
    name: "pick-day-and-slot",
    frameSelector: ROOT,
    framePad: 16,
    steps: [
      {
        key: "Tab",
        note: "Tab to the first open day",
        run: async (page) => {
          await page.locator("body").focus();
          await tabUntil(page, OPEN_DAY);
        },
      },
      { key: "ArrowRight", note: "Arrow Right: nothing moves" },
      { key: "Tab", note: "Next open day" },
      { key: "Tab", note: "And the next" },
      { key: "Enter", note: "Pick it: the slot column shows its times", settleMs: 900 },
      {
        key: "Tab",
        note: "On to the first slot",
        run: async (page) => {
          await tabUntil(page, SLOT, 60);
        },
      },
      { key: "Tab", note: "Next slot" },
    ],
  },
};

if (import.meta.main) await runPart(spec);
