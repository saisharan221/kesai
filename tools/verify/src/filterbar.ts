/**
 * A filter bar's behaviour checks (Umami's applied-filter chips, each with a remove control, plus
 * Save segment and Clear all), beside the suite like `tabs.ts`. Loading it adds them to the
 * suite's `CHECKS`. `generate.ts` inlines it after `suite.ts` in the portable spec of a part that
 * has one of them, so it imports only from the suite and Playwright's `Page` type, and its
 * top-level names differ from the suite's and the other modules'.
 *
 * Kit hooks: `data-kesai-part` on the bar, `data-kesai-item` on every chip, `data-kesai-remove` on
 * a chip's remove control, `data-kesai-save` and `data-kesai-clear` on the two bar buttons. Save
 * fires `kesai:run` or opens a dialog. The original's controls are found by their source lines.
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check } from "./suite.ts";

const FB_REMOVE = ':is([data-kesai-remove], [data-kesai-src$="FilterBar.tsx:253"])';
const FB_SAVE = ':is([data-kesai-save], [data-kesai-src$="FilterBar.tsx:163"])';
const FB_CLEAR = ':is([data-kesai-clear], [data-kesai-src$="FilterBar.tsx:209"])';

/** The bar is on the page from the start: wait for its first chip. */
async function fbArrive(page: Page, a: Adapter): Promise<void> {
  if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
  await page
    .locator(`${a.part} :is(${a.item})`)
    .first()
    .waitFor({ state: "visible", timeout: 30_000 });
  await page.waitForTimeout(600);
}

const fbChips = (page: Page, a: Adapter) => page.locator(`${a.part} :is(${a.item})`).count();

/** The accessible name of the first match: aria-label, aria-labelledby, or its text. */
const fbName = (page: Page, sel: string) =>
  page
    .locator(sel)
    .first()
    .evaluate((el) => {
      const by = (el.getAttribute("aria-labelledby") ?? "")
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent ?? "")
        .join(" ");
      return (el.getAttribute("aria-label") || by || el.textContent || "").trim();
    })
    .catch(() => "");

export const FILTERBAR_CHECKS: Record<string, Check> = {
  async "filters-listed"(page, a) {
    await fbArrive(page, a);
    const info = await page.evaluate(
      ({ part, item }) => {
        const chips = [...document.querySelectorAll(`${part} :is(${item})`)];
        const listed = chips.filter((c) => {
          const li = c.closest('li, [role="listitem"]');
          return !!li?.parentElement?.closest('ul, ol, [role="list"]');
        });
        return { chips: chips.length, listed: listed.length };
      },
      { part: a.part, item: a.item },
    );
    const pass = info.chips > 0 && info.listed === info.chips;
    return pass
      ? { pass, observed: info }
      : {
          pass,
          note: `${info.listed} of ${info.chips} chips are list items: the filter count is never said`,
          observed: info,
        };
  },

  async "filter-remove-reachable"(page, a) {
    await fbArrive(page, a);
    const chips = await fbChips(page, a);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    const reached = new Set<number>();
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press("Tab");
      const idx = await page.evaluate(
        ({ part, remove }) => {
          const all = [...document.querySelectorAll(`${part} ${remove}`)];
          return all.indexOf(document.activeElement as Element);
        },
        { part: a.part, remove: FB_REMOVE },
      );
      if (idx >= 0) reached.add(idx);
    }
    const pass = chips > 0 && reached.size === chips;
    const observed = { chips, reached: reached.size };
    return pass
      ? { pass, observed }
      : { pass, note: `Tab reached ${reached.size} of ${chips} remove controls`, observed };
  },

  async "filter-remove-named"(page, a) {
    await fbArrive(page, a);
    const name = await fbName(page, `${a.part} ${FB_REMOVE}`);
    const pass = /remove/i.test(name);
    return pass
      ? { pass, observed: { name } }
      : {
          pass,
          note: `The remove control is named "${name}": nothing says what it removes`,
          observed: { name },
        };
  },

  async "filter-remove-keyboard"(page, a) {
    await fbArrive(page, a);
    const before = await fbChips(page, a);
    const remove = page.locator(`${a.part} ${FB_REMOVE}`).first();
    await remove.focus().catch(() => {});
    const focused = await remove.evaluate((el) => document.activeElement === el).catch(() => false);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1200);
    const after = await fbChips(page, a);
    const pass = focused && after === before - 1;
    const observed = { focused, before, after };
    return pass
      ? { pass, observed }
      : {
          pass,
          note: focused
            ? `Enter on the remove control left ${after} of ${before} chips`
            : "The remove control cannot take keyboard focus",
          observed,
        };
  },

  async "clear-all-named"(page, a) {
    await fbArrive(page, a);
    const name = await fbName(page, `${a.part} ${FB_CLEAR}`);
    const pass = name.length > 0;
    return pass
      ? { pass, observed: { name } }
      : { pass, note: "Clear all is an icon-only button with no name", observed: { name } };
  },

  async "clear-all-activates"(page, a) {
    await fbArrive(page, a);
    await page.locator(`${a.part} ${FB_CLEAR}`).first().focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1200);
    const after = await fbChips(page, a);
    const pass = after === 0;
    return pass
      ? { pass, observed: { after } }
      : { pass, note: `Enter on Clear all left ${after} chips`, observed: { after } };
  },

  async "save-segment-opens"(page, a) {
    await fbArrive(page, a);
    await page.evaluate(() => {
      const w = window as unknown as { __kesaiSave: number };
      w.__kesaiSave = 0;
      document.addEventListener("kesai:run", () => {
        w.__kesaiSave++;
      });
    });
    await page.locator(`${a.part} ${FB_SAVE}`).first().focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(800);
    const runs = await page.evaluate(
      () => (window as unknown as { __kesaiSave?: number }).__kesaiSave ?? 0,
    );
    const dialogs = await page.locator('[role="dialog"]').count();
    const pass = runs > 0 || dialogs > 0;
    const observed = { runs, dialogs };
    return pass
      ? { pass, observed }
      : { pass, note: "Enter on Save segment did nothing", observed };
  },
};

/**
 * Put a filter bar in a state its note names, or undefined when the note isn't about one.
 * Hover: "Pointer over the Path chip's remove icon". Focus: "Keyboard focus on Save segment".
 */
export async function filterBarState(
  page: Page,
  a: Adapter,
  state: { state: string; note?: string },
): Promise<string | null | undefined> {
  const note = state.note ?? "";
  if (state.state === "hover" && /\bchip's remove\b/.test(note)) {
    const name = /\bover the (\w+) chip's remove\b/.exec(note)?.[1];
    if (!name) return undefined;
    const chip = page.locator(`${a.part} :is(${a.item})`).filter({ hasText: name }).first();
    if (!(await chip.count())) return `no chip named "${name}"`;
    await chip.locator(FB_REMOVE).first().hover();
    return null;
  }
  if (state.state === "focus" && /\bfocus on Save segment\b/.test(note)) {
    await page.mouse.move(2, 2);
    await page.locator(`${a.part} ${FB_SAVE}`).first().focus();
    await page.waitForTimeout(500);
    return null;
  }
  return undefined;
}

Object.assign(CHECKS, FILTERBAR_CHECKS);
