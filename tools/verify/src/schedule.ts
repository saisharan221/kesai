/**
 * A weekly availability editor's behaviour checks (Cal.com's working hours: a switch per weekday,
 * the day's time ranges, add and copy buttons), beside the suite like `toolbar.ts`. Loading it
 * adds them to the suite's `CHECKS`; `generate.ts` inlines it into the portable spec of a part
 * that has one of them, so it imports only from the suite and Playwright's `Page` type, and its
 * top-level names differ from the suite's and the other modules'.
 *
 * A standing part. Kit hooks, inside `data-kesai-part`:
 *
 *   data-kesai-weekday="monday"   each day's row (lower-case English weekday)
 *   role="switch"                 the day's on/off switch, inside its row
 *   data-kesai-time               each start or end time field (it shows its time as its value
 *                                 or text, and opens a list of times)
 *   data-kesai-add                the row's add-a-range button
 *   data-kesai-copy               the row's copy-times button
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check, describeFocus } from "./suite.ts";

const wsPause = (page: Page, ms: number) => page.waitForTimeout(ms);

const wsRow = (a: Adapter, day: string) => `${a.part} [data-kesai-weekday="${day}"]`;

async function wsReady(page: Page, a: Adapter) {
  if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
  await page
    .locator(`${wsRow(a, "monday")} [role="switch"]`)
    .first()
    .waitFor({ state: "visible", timeout: 30_000 });
  await wsPause(page, 300);
}

/** Chrome's accessible name of the element matched by `selector`. */
async function wsName(page: Page, selector: string): Promise<string> {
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

/** The focusable element of the nth time field of a day (the field, or the control inside it). */
async function wsTimeSelector(page: Page, a: Adapter, day: string, n: number): Promise<string> {
  const id = await page
    .locator(`${wsRow(a, day)} [data-kesai-time]`)
    .nth(n)
    .evaluate((el) => {
      const target =
        (el as HTMLElement).tabIndex >= 0 && el.matches("input, button, select, [role]")
          ? el
          : (el.querySelector<HTMLElement>("input, button, select, [tabindex]") ?? el);
      if (!(target as HTMLElement).dataset.kesaiVerifyId)
        (target as HTMLElement).dataset.kesaiVerifyId = Math.random().toString(36).slice(2);
      return (target as HTMLElement).dataset.kesaiVerifyId;
    });
  return `[data-kesai-verify-id="${id}"]`;
}

/** The time a field shows: its value, else its text. */
const wsTimeText = (page: Page, a: Adapter, day: string, n: number) =>
  page
    .locator(`${wsRow(a, day)} [data-kesai-time]`)
    .nth(n)
    .evaluate((el) => {
      const input = el.matches("input, select") ? el : el.querySelector("input, select");
      const v = (input as HTMLInputElement | null)?.value;
      return (v || (el.textContent ?? "")).trim();
    });

const wsTimes = (page: Page, a: Adapter, day: string) =>
  page.locator(`${wsRow(a, day)} [data-kesai-time]`).count();

export const SCHEDULE_CHECKS: Record<string, Check> = {
  async "switches-named"(page, a) {
    await wsReady(page, a);
    const names: Record<string, string> = {};
    for (const d of ["monday", "saturday"])
      names[d] = await wsName(page, `${wsRow(a, d)} [role="switch"]`);
    const pass = /monday/i.test(names.monday ?? "") && /saturday/i.test(names.saturday ?? "");
    return pass
      ? { pass, observed: names }
      : { pass, note: `Switches named "${names.monday}" and "${names.saturday}"`, observed: names };
  },

  async "switch-toggles"(page, a) {
    await wsReady(page, a);
    const sw = page.locator(`${wsRow(a, "saturday")} [role="switch"]`).first();
    const before = await wsTimes(page, a, "saturday");
    const was = await sw.getAttribute("aria-checked");
    await sw.focus();
    await page.keyboard.press("Space");
    await wsPause(page, 400);
    const after = await wsTimes(page, a, "saturday");
    const now = await sw.getAttribute("aria-checked");
    const observed = { before, after, was, now };
    const pass = was !== "true" && now === "true" && before === 0 && after >= 2;
    return pass
      ? { pass, observed }
      : {
          pass,
          note: `Saturday went aria-checked ${was} → ${now}, time fields ${before} → ${after}`,
          observed,
        };
  },

  async "time-fields-named"(page, a) {
    await wsReady(page, a);
    const start = await wsName(page, await wsTimeSelector(page, a, "monday", 0));
    const end = await wsName(page, await wsTimeSelector(page, a, "monday", 1));
    const pass = /monday/i.test(start) && /start|from/i.test(start) && /end|to|until/i.test(end);
    return pass
      ? { pass, observed: { start, end } }
      : {
          pass,
          note: `Monday's fields are named "${start}" and "${end}"`,
          observed: { start, end },
        };
  },

  async "time-select-keyboard"(page, a) {
    await wsReady(page, a);
    const sel = await wsTimeSelector(page, a, "monday", 0);
    const before = await wsTimeText(page, a, "monday", 0);
    await page.locator(sel).focus();
    await page.keyboard.press("ArrowDown");
    await wsPause(page, 300);
    const open = await page.evaluate((s) => {
      const el = document.querySelector(s);
      if (el?.getAttribute("aria-expanded") === "true") return true;
      return [...document.querySelectorAll('[role="listbox"]')].some(
        (l) => (l as HTMLElement).getClientRects().length > 0,
      );
    }, sel);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await wsPause(page, 300);
    const after = await wsTimeText(page, a, "monday", 0);
    const pass = open && !!after && after !== before;
    return pass
      ? { pass, observed: { open, before, after } }
      : {
          pass,
          note: open ? `The start time stayed "${after}"` : "Arrow Down opened no list of times",
          observed: { open, before, after },
        };
  },

  async "add-range"(page, a) {
    await wsReady(page, a);
    const before = await wsTimes(page, a, "monday");
    await page
      .locator(`${wsRow(a, "monday")} [data-kesai-add]`)
      .first()
      .focus();
    await page.keyboard.press("Enter");
    await wsPause(page, 400);
    const after = await wsTimes(page, a, "monday");
    const pass = after === before + 2;
    return pass
      ? { pass, observed: { before, after } }
      : {
          pass,
          note: `Monday's time fields went ${before} → ${after}`,
          observed: { before, after },
        };
  },

  async "buttons-named"(page, a) {
    await page.locator(a.part).first().waitFor({ state: "visible", timeout: 30_000 });
    // A part without a week's rows (a table): every control in it needs a name.
    if (!(await page.locator(`${a.part} [data-kesai-add]`).count())) {
      const names = await page
        .locator(`${a.part} :is(a[href], button, input, select, [role="button"])`)
        .evaluateAll((els) =>
          els.map((e) =>
            (e.getAttribute("aria-label") || e.textContent || e.getAttribute("title") || "").trim(),
          ),
        );
      const unnamed = names.filter((n) => !n).length;
      const pass = names.length > 0 && unnamed === 0;
      return pass
        ? { pass, observed: { controls: names.length } }
        : { pass, note: `${unnamed} of ${names.length} controls have no name`, observed: names };
    }
    await wsReady(page, a);
    const add = await wsName(page, `${wsRow(a, "monday")} [data-kesai-add]`);
    const copy = await wsName(page, `${wsRow(a, "monday")} [data-kesai-copy]`);
    const pass = !!add.trim() && !!copy.trim();
    return pass
      ? { pass, observed: { add, copy } }
      : { pass, note: `Add is named "${add}", copy "${copy}"`, observed: { add, copy } };
  },

  async "copy-opens"(page, a) {
    await wsReady(page, a);
    await page
      .locator(`${wsRow(a, "monday")} [data-kesai-copy]`)
      .first()
      .focus();
    await page.keyboard.press("Enter");
    await wsPause(page, 500);
    const boxes = await page
      .locator('input[type="checkbox"], [role="checkbox"], [role="menuitemcheckbox"]')
      .evaluateAll(
        (els) =>
          els.filter(
            (e) => e.getClientRects().length > 0 || !!e.closest("label")?.getClientRects().length,
          ).length,
      );
    const f = await describeFocus(page, a);
    const pass = boxes >= 6;
    return pass
      ? { pass, observed: { boxes, focus: f } }
      : { pass, note: `${boxes} day checkboxes showed`, observed: { boxes, focus: f } };
  },
};

Object.assign(CHECKS, SCHEDULE_CHECKS);
