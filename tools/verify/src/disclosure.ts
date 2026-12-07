/**
 * A card's disclosure checks (Medusa's order summary and order timeline), beside the suite like
 * `toolbar.ts`. Loading it adds them to the suite's `CHECKS`. `generate.ts` inlines it after
 * `suite.ts` in the portable spec of a part that has one of them, so it imports only from the
 * suite and Playwright's `Page` type, and its top-level names differ from the suite's and the
 * other modules'.
 *
 * The card is a standing part: on the page from load, nothing opens it. Kit hooks: the suite's.
 * `data-kesai-part` on the card, `data-kesai-expand` on the control that folds part of it open
 * (a shipping breakdown, "Show N more activities"), and no `data-kesai-trigger`.
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check, describeFocus } from "./suite.ts";

const discPause = (page: Page, ms: number) => page.waitForTimeout(ms);

/** The fold-open control, whatever its state. */
const DISC_TOGGLE = "[data-kesai-expand]";

/** Wait for the page, then for the card. */
async function discReady(page: Page, a: Adapter) {
  if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
  await page.locator(a.part).first().waitFor({ state: "visible", timeout: 30_000 });
  await discPause(page, 300);
}

/** How many elements in the card are on screen: grows when a fold opens. */
const discShown = (page: Page, a: Adapter) =>
  page.evaluate(
    (part) =>
      [...(document.querySelector(part)?.querySelectorAll("*") ?? [])].filter(
        (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden",
      ).length,
    a.part,
  );

/** Tab from the page start until keyboard focus is on the card's fold-open control. */
async function discTabToToggle(page: Page, a: Adapter): Promise<boolean> {
  await page.mouse.move(2, 2);
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press("Tab");
    await discPause(page, 50);
    const on = await page.evaluate(
      (sel) => !!document.activeElement?.closest(sel),
      `${a.part} ${DISC_TOGGLE}`,
    );
    if (on) return true;
  }
  return false;
}

/** Keyboard focus on the toggle, then Enter: whether the card showed more. */
async function discExpandByKeyboard(page: Page, a: Adapter) {
  const before = await discShown(page, a);
  const reached = await discTabToToggle(page, a);
  if (reached) await page.keyboard.press("Enter");
  await discPause(page, 500);
  const after = await discShown(page, a);
  return { reached, before, after };
}

export const DISCLOSURE_CHECKS: Record<string, Check> = {
  async "toggle-focusable"(page, a) {
    await discReady(page, a);
    const toggle = page.locator(a.part).first().locator(DISC_TOGGLE).first();
    if (!(await toggle.count())) return { pass: false, note: "The card has no fold-open control" };
    const reached = await discTabToToggle(page, a);
    return reached
      ? { pass: true }
      : { pass: false, note: "Tab from the page start never reached the fold-open control" };
  },

  async "toggle-with-keyboard"(page, a) {
    await discReady(page, a);
    const o = await discExpandByKeyboard(page, a);
    return o.reached && o.after > o.before
      ? { pass: true, observed: o }
      : {
          pass: false,
          note: o.reached
            ? "Enter on the fold-open control showed nothing more"
            : "Tab never reached the fold-open control",
          observed: o,
        };
  },

  async "toggle-state-exposed"(page, a) {
    await discReady(page, a);
    const toggle = page.locator(a.part).first().locator(DISC_TOGGLE).first();
    if (!(await toggle.count())) return { pass: false, note: "The card has no fold-open control" };
    const before = await toggle.getAttribute("aria-expanded");
    await toggle.click();
    await discPause(page, 300);
    const after = await toggle.getAttribute("aria-expanded").catch(() => null);
    return before === "false" && after === "true"
      ? { pass: true, observed: { before, after } }
      : {
          pass: false,
          note: `aria-expanded is ${before ?? "missing"} before and ${after ?? "missing"} after opening`,
          observed: { before, after },
        };
  },

  async "lines-structured"(page, a) {
    await discReady(page, a);
    const o = await page.evaluate((part) => {
      const root = document.querySelector(part);
      return {
        tables: root?.querySelectorAll('table, [role="table"]').length ?? 0,
        lists: root?.querySelectorAll('ul, ol, [role="list"]').length ?? 0,
      };
    }, a.part);
    return o.tables + o.lists > 0
      ? { pass: true, observed: o }
      : { pass: false, note: "No table or list in the card ties a price to its line", observed: o };
  },

  async "expand-with-keyboard"(page, a) {
    await discReady(page, a);
    const o = await discExpandByKeyboard(page, a);
    return o.reached && o.after > o.before
      ? { pass: true, observed: o }
      : {
          pass: false,
          note: o.reached
            ? "Enter on Show more revealed nothing"
            : "Tab never reached the Show more control",
          observed: o,
        };
  },

  async "expand-keeps-focus"(page, a) {
    await discReady(page, a);
    const o = await discExpandByKeyboard(page, a);
    const f = await describeFocus(page, a);
    return o.reached && f.inPart
      ? { pass: true, observed: { focused: `${f.tag} "${f.name}"` } }
      : {
          pass: false,
          note: o.reached
            ? `After expanding, focus went to ${f.tag} "${f.name}", outside the card`
            : "Tab never reached the Show more control",
          observed: { focused: `${f.tag} "${f.name}"` },
        };
  },

  async "events-are-a-list"(page, a) {
    await discReady(page, a);
    const o = await page.evaluate((part) => {
      const root = document.querySelector(part);
      const list = root?.matches('ol, ul, [role="list"]')
        ? root
        : root?.querySelector('ol, ul, [role="list"]');
      return {
        list: list?.tagName.toLowerCase() ?? null,
        items: list?.querySelectorAll(':scope > li, :scope > [role="listitem"]').length ?? 0,
      };
    }, a.part);
    return o.list && o.items > 0
      ? { pass: true, observed: o }
      : { pass: false, note: "The events are not exposed as a list", observed: o };
  },

  async "full-time-reachable"(page, a) {
    await discReady(page, a);
    const o = await page.evaluate((part) => {
      const root = document.querySelector(part);
      const times = [...(root?.querySelectorAll("time") ?? [])];
      return {
        times: times.length,
        dated: times.filter((t) => /^\d{4}-\d{2}-\d{2}/.test(t.getAttribute("datetime") ?? ""))
          .length,
      };
    }, a.part);
    return o.times > 0 && o.dated === o.times
      ? { pass: true, observed: o }
      : {
          pass: false,
          note:
            o.times === 0
              ? "No event time is a <time> with a datetime"
              : `${o.times - o.dated} of ${o.times} event times carry no full datetime`,
          observed: o,
        };
  },
};

Object.assign(CHECKS, DISCLOSURE_CHECKS);
