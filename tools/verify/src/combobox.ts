/**
 * A searchable list's behaviour checks (Twenty's filter menu, Umami's website switcher), beside
 * the suite like `toolbar.ts`. Loading it adds them to the suite's `CHECKS`. `generate.ts`
 * inlines it after `suite.ts` in the portable spec of a part that has one of them, so it imports
 * only from the suite and Playwright's `Page` type, and its top-level names differ from the
 * suite's and the other modules'.
 *
 * Kit hooks: the suite's. `data-kesai-input` is the search field, `data-kesai-item` every row.
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check, openPart } from "./suite.ts";

const cbPause = (page: Page, ms: number) => page.waitForTimeout(ms);

/** The visible rows' first lines, in order. */
const cbItems = (page: Page, a: Adapter): Promise<string[]> =>
  page.evaluate(
    ({ part, item }) =>
      [...document.querySelectorAll<HTMLElement>(`${part} :is(${item})`)]
        .filter((el) => el.getClientRects().length > 0)
        // biome-ignore lint/performance/useDomNodeTextContent: the rendered label, split on line breaks
        .map((el) => ((el.innerText || el.textContent || "").trim().split("\n")[0] ?? "").trim())
        .filter(Boolean),
    { part: a.part, item: a.item },
  );

/** Settle on a list that passes `ok`, or give up after ~5 s (some lists search the server). */
async function cbWaitItems(
  page: Page,
  a: Adapter,
  ok: (xs: string[]) => boolean,
): Promise<string[]> {
  let xs = await cbItems(page, a);
  for (let i = 0; i < 20 && !ok(xs); i++) {
    await cbPause(page, 250);
    xs = await cbItems(page, a);
  }
  return xs;
}

export const COMBOBOX_CHECKS: Record<string, Check> = {
  async "search-labelled"(page, a) {
    const o = await openPart(page, a);
    if (!o.hasInput) return { pass: false, note: "The part has no search field" };
    const info = await page
      .locator(a.input)
      .first()
      .evaluate((el) => {
        const by = el.getAttribute("aria-labelledby");
        const fromIds = (by ?? "")
          .split(/\s+/)
          .filter(Boolean)
          .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
          .join(" ")
          .trim();
        const labels = (el as HTMLInputElement).labels;
        return {
          ariaLabel: el.getAttribute("aria-label"),
          labelledby: fromIds || null,
          label: labels?.length ? [...labels].map((l) => l.textContent?.trim()).join(" ") : null,
          placeholder: el.getAttribute("placeholder"),
        };
      });
    const pass = !!(info.ariaLabel?.trim() || info.labelledby || info.label);
    return pass
      ? { pass, observed: info }
      : {
          pass,
          note: info.placeholder
            ? `The search field's only name is its placeholder ("${info.placeholder}"), which goes as soon as you type`
            : "The search field has no accessible name",
          observed: info,
        };
  },

  async "type-filters"(page, a) {
    const o = await openPart(page, a);
    if (!o.hasInput) return { pass: false, note: "The part has no search field" };
    const before = await cbWaitItems(page, a, (xs) => xs.length > 1);
    // A query that only one row contains: the first three letters of a row's first word.
    const query = before
      .map((t) =>
        t
          .toLowerCase()
          .replace(/[^a-z]/g, "")
          .slice(0, 3),
      )
      .find((q, _, all) => q.length === 3 && all.filter((x) => x === q).length === 1);
    if (!query)
      return { pass: false, note: "No row has a word to search for", observed: { before } };
    await page.locator(a.input).first().click();
    await page.keyboard.type(query);
    const after = await cbWaitItems(page, a, (xs) => xs.length < before.length);
    const target = before.find((t) =>
      t
        .toLowerCase()
        .replace(/[^a-z]/g, "")
        .startsWith(query),
    );
    const pass = after.length < before.length && !!target && after.includes(target);
    return pass
      ? { pass, observed: { query, before: before.length, after } }
      : {
          pass,
          note: `After typing "${query}" the list went from ${before.length} to ${after.length} rows${target && !after.includes(target) ? `, without "${target}"` : ""}`,
          observed: { query, before, after },
        };
  },
};

Object.assign(CHECKS, COMBOBOX_CHECKS);
