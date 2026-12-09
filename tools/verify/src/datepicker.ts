/**
 * A date picker's behaviour checks (Umami's custom range), beside the suite like `toolbar.ts`.
 * Loading it adds them to the suite's `CHECKS`. `generate.ts` inlines it after `suite.ts` in the
 * portable spec of a part that has one of them, so it imports only from the suite and Playwright's
 * `Page` type, and its top-level names differ from the suite's and the toolbar's.
 *
 * Kit hooks: the suite's (`data-kesai-trigger` opens the dialog, `data-kesai-part` on it). The
 * calendar is found by ARIA: a `role="grid"` whose cells hold the days, each day's date in
 * `data-day` (react-day-picker) or its accessible name; the mode toggle is the `role="group"`,
 * `radiogroup` or `toolbar` of pressable buttons outside the grid; Cancel and Apply by their text.
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check, describeFocus, openPart } from "./suite.ts";

const dpPause = (page: Page, ms: number) => page.waitForTimeout(ms);

/** What has focus inside the calendar: its date (yyyy-mm-dd) and whether its day is selected. */
interface DpDay {
  date: string | null;
  selected: boolean;
}

const dpFocusedDay = (page: Page, a: Adapter): Promise<DpDay | null> =>
  page.evaluate((part) => {
    const el = document.activeElement as HTMLElement | null;
    const root = document.querySelector(part);
    if (!el || !root?.contains(el) || !el.closest('[role="grid"]')) return null;
    const cell = el.closest('[role="gridcell"], td') ?? el;
    const iso = (s: string | null | undefined) => {
      if (!s) return null;
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
      const t = Date.parse(s.replace(/^[A-Za-z]+, /, "").replace(/(\d)(st|nd|rd|th)\b/, "$1"));
      if (Number.isNaN(t)) return null;
      const d = new Date(t);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };
    const date =
      iso(cell.getAttribute("data-day")) ??
      iso(el.getAttribute("data-day")) ??
      iso(el.getAttribute("aria-label")) ??
      iso(cell.getAttribute("aria-label"));
    const on = (x: Element) =>
      x.getAttribute("aria-selected") === "true" ||
      (x.hasAttribute("data-selected") && x.getAttribute("data-selected") !== "false");
    return { date, selected: on(cell) || on(el) };
  }, a.part);

/** Selected days in the calendar, as dates (the cells' data-day, else their position). */
const dpSelectedDays = (page: Page, a: Adapter): Promise<string[]> =>
  page.evaluate((part) => {
    const root = document.querySelector(part);
    if (!root) return [];
    const cells = [...root.querySelectorAll('[role="grid"] [role="gridcell"], [role="grid"] td')];
    return cells
      .filter(
        (c) =>
          c.getAttribute("aria-selected") === "true" ||
          (c.hasAttribute("data-selected") && c.getAttribute("data-selected") !== "false"),
      )
      .map((c, i) => c.getAttribute("data-day") ?? `cell ${i}`);
  }, a.part);

/** Days between two yyyy-mm-dd dates, at noon so daylight saving doesn't shift them. */
const dpDays = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T12:00:00`) - Date.parse(`${from}T12:00:00`)) / 86_400_000);

/** Put keyboard focus on the calendar's day that takes Tab (the roving one), by tabbing to it. */
async function dpTabToDay(page: Page, a: Adapter): Promise<DpDay | null> {
  for (let i = 0; i < 30; i++) {
    const day = await dpFocusedDay(page, a);
    if (day) return day;
    await page.keyboard.press("Tab");
    await dpPause(page, 100);
  }
  return null;
}

/** A button in the part whose text matches, and whether it can be pressed. */
const dpButton = (page: Page, a: Adapter, text: RegExp) =>
  page.evaluate(
    ({ part, source, flags }) => {
      const re = new RegExp(source, flags);
      const root = document.querySelector(part);
      const b = [...(root?.querySelectorAll<HTMLButtonElement>("button") ?? [])].find((x) =>
        re.test((x.textContent ?? "").trim()),
      );
      if (!b) return null;
      if (!b.dataset.kesaiVerifyId) b.dataset.kesaiVerifyId = Math.random().toString(36).slice(2);
      return {
        id: b.dataset.kesaiVerifyId,
        name: (b.textContent ?? "").trim(),
        enabled: !b.disabled && b.getAttribute("aria-disabled") !== "true",
      };
    },
    { part: a.part, source: text.source, flags: text.flags },
  );

const dpWhere = async (page: Page, a: Adapter) => {
  const f = await describeFocus(page, a);
  return f.tag === "body" ? "the document body" : `${f.tag} "${f.name}"`;
};

export const DATEPICKER_CHECKS: Record<string, Check> = {
  async "open-with-keyboard"(page, a) {
    const o = await openPart(page, a).catch((e: Error) => e);
    if (o instanceof Error) {
      return { pass: false, note: `The trigger, focused, did not open the part: ${o.message}` };
    }
    return { pass: true, observed: { key: o.key } };
  },

  async "mode-arrows"(page, a) {
    await openPart(page, a);
    const group = await page.evaluate((part) => {
      const root = document.querySelector(part);
      const g = [
        ...(root?.querySelectorAll('[role="group"], [role="radiogroup"], [role="toolbar"]') ?? []),
      ].find(
        (x) =>
          !x.closest('[role="grid"]') &&
          x.querySelectorAll('button[aria-pressed], [role="radio"]').length >= 2,
      );
      if (!g) return null;
      const items = [...g.querySelectorAll<HTMLElement>('button[aria-pressed], [role="radio"]')];
      const start = items.find((x) => x.tabIndex >= 0) ?? items[0];
      for (const x of items) {
        if (!x.dataset.kesaiVerifyId) x.dataset.kesaiVerifyId = Math.random().toString(36).slice(2);
      }
      return {
        ids: items.map((x) => x.dataset.kesaiVerifyId ?? ""),
        names: items.map((x) => (x.textContent ?? "").trim()),
        start: start?.dataset.kesaiVerifyId ?? "",
      };
    }, a.part);
    if (!group) {
      return {
        pass: false,
        note: "The part has no group of two or more pressable buttons (the mode toggle)",
      };
    }
    await page.locator(`[data-kesai-verify-id="${group.start}"]`).focus();
    const from = group.ids.indexOf(group.start);
    await page.keyboard.press("ArrowRight");
    await dpPause(page, 200);
    const to = await page.evaluate(
      () => (document.activeElement as HTMLElement | null)?.dataset.kesaiVerifyId ?? "",
    );
    const at = group.ids.indexOf(to);
    const observed = {
      from: group.names[from],
      to: at < 0 ? await dpWhere(page, a) : group.names[at],
    };
    if (at >= 0 && at !== from) return { pass: true, observed };
    return {
      pass: false,
      note:
        at === from
          ? `Arrow Right left focus on "${group.names[from]}"`
          : `Arrow Right moved focus out of the mode toggle, to ${observed.to}`,
      observed,
    };
  },

  async "grid-arrows"(page, a) {
    await openPart(page, a);
    const start = await dpTabToDay(page, a);
    if (!start?.date) {
      return {
        pass: false,
        note: start
          ? "The focused day has no date (data-day or a date in its name)"
          : "Tab never reached a day in the calendar",
      };
    }
    await page.keyboard.press("ArrowRight");
    await dpPause(page, 200);
    const right = await dpFocusedDay(page, a);
    await page.keyboard.press("ArrowDown");
    await dpPause(page, 200);
    const down = await dpFocusedDay(page, a);
    const observed = { start: start.date, right: right?.date ?? null, down: down?.date ?? null };
    const stepRight = right?.date ? dpDays(start.date, right.date) : null;
    const stepDown = right?.date && down?.date ? dpDays(right.date, down.date) : null;
    if (stepRight === 1 && stepDown === 7) return { pass: true, observed };
    let note = `Arrow Down moved ${stepDown} days from ${right?.date}, not a week`;
    if (stepRight !== 1)
      note = right
        ? `Arrow Right moved from ${start.date} to ${right.date ?? "a day with no date"}, not the next day`
        : `Arrow Right moved focus out of the calendar, to ${await dpWhere(page, a)}`;
    else if (!down)
      note = `Arrow Down moved focus out of the calendar, to ${await dpWhere(page, a)}`;
    return { pass: false, note, observed };
  },

  async "range-with-keyboard"(page, a) {
    await openPart(page, a);
    const first = await dpTabToDay(page, a);
    if (!first?.date) return { pass: false, note: "Tab never reached a dated day in the calendar" };
    const before = await dpSelectedDays(page, a);
    await page.keyboard.press("Enter");
    await dpPause(page, 200);
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
    await dpPause(page, 200);
    const second = await dpFocusedDay(page, a);
    await page.keyboard.press("Enter");
    await dpPause(page, 300);
    const after = await dpSelectedDays(page, a);
    const apply = await dpButton(page, a, /^(apply|done|ok|save)$/i);
    const ends = [first.date, second?.date ?? ""];
    const picked = ends.every((d) => after.includes(d));
    const observed = { first: first.date, second: second?.date ?? null, before, after, apply };
    if (picked && after.length >= 2 && apply?.enabled) return { pass: true, observed };
    let note = `Enter on ${first.date} and ${second?.date ?? "?"} left ${after.length ? after.join(", ") : "no days"} selected`;
    if (picked && !apply) note = "The range is picked, but the part has no Apply button";
    else if (picked) note = `The range is picked, but ${apply?.name} is disabled`;
    return { pass: false, note, observed };
  },

  async "cancel-restores-focus"(page, a) {
    await openPart(page, a);
    const cancel = await dpButton(page, a, /^(cancel|close)$/i);
    if (!cancel) return { pass: false, note: "The part has no Cancel button" };
    await page.locator(`[data-kesai-verify-id="${cancel.id}"]`).focus();
    await page.keyboard.press("Enter");
    await dpPause(page, 900);
    const closed = !(await page
      .locator(a.part)
      .first()
      .isVisible()
      .catch(() => false));
    const f = await describeFocus(page, a);
    const observed = { closed, focus: f };
    if (closed && f.isTrigger) return { pass: true, observed };
    return {
      pass: false,
      note: closed
        ? `Cancel closed the part, but focus went to ${await dpWhere(page, a)}, not the trigger`
        : "Cancel did not close the part",
      observed,
    };
  },
};

Object.assign(CHECKS, DATEPICKER_CHECKS);
