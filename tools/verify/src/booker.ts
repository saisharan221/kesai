/**
 * A booking calendar's behaviour checks (Cal.com's booker: a month of days beside the picked
 * day's time slots), beside the suite like `toolbar.ts`. Loading it adds them to the suite's
 * `CHECKS`. `generate.ts` inlines it after `suite.ts` in the portable spec of a part that has one
 * of them, so it imports only from the suite and Playwright's `Page` type, and its top-level names
 * differ from the suite's and the other modules'.
 *
 * The booker is a standing part: on the page from load, no trigger. A calendar inside a dialog
 * (Cal.com's date override) has one; the checks open the part from it first. Kit hooks, inside
 * `data-kesai-part`:
 *
 *   data-kesai-day="yyyy-mm-dd"   every day of the shown month (closed days `disabled` or
 *                                 `aria-disabled="true"`)
 *   data-kesai-slot               every time slot of the picked day
 *   data-kesai-month              the month's label
 *   data-kesai-next-month         the next-month button
 *   data-kesai-format             the 12h/24h group; its options are radios or pressed buttons
 *
 * A picked slot fires the suite's `kesai:run` event (or changes the URL).
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check, describeFocus, openPart } from "./suite.ts";

const bkPause = (page: Page, ms: number) => page.waitForTimeout(ms);

const BK_DAY = "[data-kesai-day]";
const BK_OPEN_DAY = '[data-kesai-day]:not([disabled]):not([aria-disabled="true"])';
const BK_SLOT = "[data-kesai-slot]";

async function bkReady(page: Page, a: Adapter) {
  if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
  // A calendar inside a dialog (a date override): open it from its trigger first.
  if ((await page.locator(a.trigger).count()) > 0) await openPart(page, a);
  await page.locator(`${a.part} ${BK_DAY}`).first().waitFor({ state: "visible", timeout: 30_000 });
  await bkPause(page, 300);
}

/** The focused day's date, or null when focus is not on a day of the part. */
const bkFocusedDay = (page: Page, a: Adapter) =>
  page.evaluate((part) => {
    const el = document.activeElement?.closest("[data-kesai-day]");
    return el && document.querySelector(part)?.contains(el)
      ? el.getAttribute("data-kesai-day")
      : null;
  }, a.part);

/** Tab from the page start until a day has focus (the roving one, or the first open day). */
async function bkTabToDay(page: Page, a: Adapter): Promise<string | null> {
  await page.mouse.move(2, 2);
  for (let i = 0; i < 60; i++) {
    const d = await bkFocusedDay(page, a);
    if (d) return d;
    await page.keyboard.press("Tab");
    await bkPause(page, 40);
  }
  return null;
}

const bkDays = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T12:00:00`) - Date.parse(`${from}T12:00:00`)) / 86_400_000);

const bkSlots = (page: Page, a: Adapter) =>
  page
    .locator(`${a.part} ${BK_SLOT}`)
    .evaluateAll((els) => els.map((e) => (e.textContent ?? "").trim()));

/** Chrome's accessible name of the element matched by `selector`. */
async function bkName(page: Page, selector: string): Promise<string> {
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send("Accessibility.enable");
    const doc = (await cdp.send("DOM.getDocument", { depth: 0 })) as { root: { nodeId: number } };
    const { nodeId } = (await cdp.send("DOM.querySelector", {
      nodeId: doc.root.nodeId,
      selector,
    })) as { nodeId: number };
    if (!nodeId) return "";
    const { nodes } = (await cdp.send("Accessibility.getPartialAXTree", {
      nodeId,
      fetchRelatives: false,
    })) as { nodes: { name?: { value: string } }[] };
    return nodes[0]?.name?.value ?? "";
  } finally {
    await cdp.detach().catch(() => {});
  }
}

const BK_MONTHS =
  /\b(january|february|march|april|may|june|july|august|september|october|november|december)\b/i;

export const BOOKER_CHECKS: Record<string, Check> = {
  async "day-names"(page, a) {
    await bkReady(page, a);
    const day = await bkTabToDay(page, a);
    if (!day) return { pass: false, note: "Tab from the page start never reached a day" };
    const name = await bkName(page, `${a.part} [data-kesai-day="${day}"]`);
    const pass = BK_MONTHS.test(name);
    return pass
      ? { pass, observed: { day, name } }
      : { pass, note: `The day is named "${name}", with no month`, observed: { day, name } };
  },

  async "day-arrows"(page, a) {
    await bkReady(page, a);
    const start = await bkTabToDay(page, a);
    if (!start) return { pass: false, note: "Tab from the page start never reached a day" };
    await page.keyboard.press("ArrowRight");
    await bkPause(page, 150);
    const right = await bkFocusedDay(page, a);
    await page.keyboard.press("ArrowDown");
    await bkPause(page, 150);
    const down = await bkFocusedDay(page, a);
    const observed = { start, right, down };
    if (right && down && bkDays(start, right) === 1 && bkDays(right, down) === 7)
      return { pass: true, observed };
    const f = await describeFocus(page, a);
    return {
      pass: false,
      note: `From ${start}, Arrow Right went to ${right ?? `${f.tag} "${f.name}"`} and Arrow Down to ${down ?? "outside the days"}`,
      observed,
    };
  },

  async "day-enter-shows-slots"(page, a) {
    await bkReady(page, a);
    const days = page.locator(`${a.part} ${BK_OPEN_DAY}`);
    if ((await days.count()) < 4) return { pass: false, note: "Fewer than four open days" };
    const before = await bkSlots(page, a);
    const target = days.nth(3);
    const date = await target.getAttribute("data-kesai-day");
    await target.focus();
    await page.keyboard.press("Enter");
    await bkPause(page, 600);
    const after = await bkSlots(page, a);
    const header = await page
      .locator(a.part)
      .first()
      .evaluate((root) => (root.textContent ?? "").replace(/\s+/g, " "));
    const n = Number(date?.slice(8, 10));
    const pass = after.length > 0 && new RegExp(`\\b0?${n}\\b`).test(header);
    const observed = { date, before: before.length, after: after.length };
    return pass
      ? { pass, observed }
      : { pass, note: `Enter on ${date} left ${after.length} slots, the day not shown`, observed };
  },

  async "selected-day-exposed"(page, a) {
    await bkReady(page, a);
    const target = page.locator(`${a.part} ${BK_OPEN_DAY}`).nth(3);
    const date = await target.getAttribute("data-kesai-day");
    await target.click();
    await bkPause(page, 500);
    const attrs = await page.locator(`${a.part} [data-kesai-day="${date}"]`).evaluate((el) => {
      const cell = el.closest('[role="gridcell"]');
      const on = (x: Element | null, k: string) => x?.getAttribute(k) ?? null;
      return {
        pressed: on(el, "aria-pressed"),
        selected: on(el, "aria-selected") ?? on(cell, "aria-selected"),
        current: on(el, "aria-current"),
      };
    });
    const pass =
      attrs.pressed === "true" ||
      attrs.selected === "true" ||
      (!!attrs.current && attrs.current !== "false");
    return pass
      ? { pass, observed: { date, ...attrs } }
      : {
          pass,
          note: `The picked day ${date} carries no aria-pressed, aria-selected or aria-current`,
          observed: attrs,
        };
  },

  async "closed-days-disabled"(page, a) {
    await bkReady(page, a);
    const o = await page.evaluate((part) => {
      const root = document.querySelector(part);
      const closed = [...(root?.querySelectorAll<HTMLElement>("[data-kesai-day]") ?? [])].filter(
        (d) => (d as HTMLButtonElement).disabled || d.getAttribute("aria-disabled") === "true",
      );
      return {
        closed: closed.length,
        reachable: closed.filter((d) => d.tabIndex >= 0 && !(d as HTMLButtonElement).disabled)
          .length,
      };
    }, a.part);
    const pass = o.closed > 0 && o.reachable === 0;
    return pass
      ? { pass, observed: o }
      : {
          pass,
          note: o.closed
            ? `${o.reachable} of ${o.closed} closed days take a Tab stop`
            : "No day is disabled",
          observed: o,
        };
  },

  async "month-next"(page, a) {
    await bkReady(page, a);
    const label = page.locator(`${a.part} [data-kesai-month]`).first();
    const before = (await label.textContent())?.trim() ?? "";
    const next = `${a.part} [data-kesai-next-month]`;
    const name = await bkName(page, next);
    await page.locator(next).first().focus();
    await page.keyboard.press("Enter");
    await bkPause(page, 500);
    const after = (await label.textContent())?.trim() ?? "";
    const pass = !!name && after !== before;
    return pass
      ? { pass, observed: { name, before, after } }
      : {
          pass,
          note: name ? `The month stayed "${before}"` : "The next-month button has no name",
          observed: { name, before, after },
        };
  },

  async "slot-enter-runs"(page, a) {
    await bkReady(page, a);
    await page.evaluate(() => {
      const w = window as unknown as { __kesaiRuns: string[] };
      w.__kesaiRuns = [];
      document.addEventListener("kesai:run", (e) => {
        w.__kesaiRuns.push(String((e as CustomEvent).detail?.value ?? ""));
      });
    });
    const slot = page.locator(`${a.part} ${BK_SLOT}`).first();
    if (!(await slot.count())) return { pass: false, note: "No time slot is listed" };
    const url = page.url();
    await slot.focus();
    await page.keyboard.press("Enter");
    await bkPause(page, 800);
    const runs = await page.evaluate(
      () => (window as unknown as { __kesaiRuns?: string[] }).__kesaiRuns ?? [],
    );
    const pass = runs.length > 0 || page.url() !== url;
    return pass
      ? { pass, observed: { runs } }
      : { pass, note: "Enter on a slot fired no kesai:run and left the URL", observed: { runs } };
  },

  async "format-toggle"(page, a) {
    await bkReady(page, a);
    const before = (await bkSlots(page, a))[0] ?? "";
    const twelve = /am|pm/i.test(before);
    const opts = page.locator(
      `${a.part} [data-kesai-format] :is([role="radio"], button[aria-pressed], input[type="radio"])`,
    );
    const n = await opts.count();
    if (n < 2) return { pass: false, note: "The 12h/24h group has fewer than two options" };
    let target = -1;
    for (let i = 0; i < n; i++) {
      const text = (
        (await opts.nth(i).textContent()) ??
        (await opts.nth(i).getAttribute("value")) ??
        ""
      ).trim();
      if (twelve ? /24/.test(text) : /12/.test(text)) target = i;
    }
    if (target < 0) return { pass: false, note: "No option names the other format" };
    await opts.nth(target).focus();
    await page.keyboard.press("Space");
    await bkPause(page, 400);
    const after = (await bkSlots(page, a))[0] ?? "";
    const pass = /am|pm/i.test(after) !== twelve;
    return pass
      ? { pass, observed: { before, after } }
      : { pass, note: `The first slot stayed "${after}"`, observed: { before, after } };
  },
};

Object.assign(CHECKS, BOOKER_CHECKS);
