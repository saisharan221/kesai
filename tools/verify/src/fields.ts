/**
 * A record's field list (Twenty's company page: groups of label / value rows, each value edited in
 * place), beside the suite like `toolbar.ts`. Loading it adds its checks to the suite's `CHECKS`.
 * `generate.ts` inlines it after `suite.ts` in the portable spec of a part that has one of them, so
 * it imports only from the suite and Playwright's `Page` type, and its top-level names differ from
 * the suite's and the other modules'.
 *
 * Kit hooks: `data-kesai-part` on the list, `data-kesai-item` on every field's value (its parent
 * holds the field's label), `data-kesai-expand` (with aria-expanded) on each group header,
 * `data-kesai-empty` on an empty value, and no `data-kesai-trigger` (the list stands on the page).
 * The original names the empty value to edit with `focusCell.click`.
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check } from "./suite.ts";

const rfPause = (page: Page, ms: number) => page.waitForTimeout(ms);

async function rfArrive(page: Page, a: Adapter): Promise<void> {
  if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
  await page.locator(a.part).first().waitFor({ state: "visible", timeout: 30_000 });
  await page
    .locator(`${a.part} :is(${a.item})`)
    .first()
    .waitFor({ state: "visible", timeout: 15_000 })
    .catch(() => {});
  await rfPause(page, 800);
}

/** The empty value a check edits (typing into it changes nothing until Enter). */
const rfEmpty = (page: Page, a: Adapter) =>
  page.locator(a.focusCell?.click ?? `${a.part} [data-kesai-item][data-kesai-empty]`).first();

/** The value of the field whose label contains `name`. */
async function rfValueOf(page: Page, a: Adapter, name: string) {
  const index = await page.evaluate(
    ({ p, item, name }) =>
      [...document.querySelectorAll<HTMLElement>(`${p} :is(${item})`)].findIndex((el) =>
        (el.parentElement?.textContent ?? "").toLowerCase().includes(name.toLowerCase()),
      ),
    { p: a.part, item: a.item, name },
  );
  return index < 0 ? null : page.locator(`${a.part} :is(${a.item})`).nth(index);
}

/** A person's click: point at the value, then press. Twenty edits on a real pointer press. */
async function rfPress(page: Page, target: ReturnType<Page["locator"]>): Promise<boolean> {
  await target.scrollIntoViewIfNeeded().catch(() => {});
  const b = await target.boundingBox();
  if (!b) return false;
  await page.mouse.move(b.x + Math.min(24, b.width / 2), b.y + b.height / 2);
  await rfPause(page, 300);
  await page.mouse.down();
  await page.mouse.up();
  await rfPause(page, 900);
  return true;
}

/** The focused text field, if any: its value and accessible name. */
const rfActiveInput = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLInputElement | null;
    if (!el || !["INPUT", "TEXTAREA"].includes(el.tagName)) return null;
    const by = el.getAttribute("aria-labelledby");
    const label = el.labels?.[0]?.textContent ?? "";
    return {
      value: el.value,
      name: (
        el.getAttribute("aria-label") ||
        (by ? (document.getElementById(by)?.textContent ?? "") : "") ||
        label ||
        el.getAttribute("title") ||
        el.placeholder ||
        ""
      ).trim(),
    };
  });

/** The label shown beside a value: its row's rendered text without the value's own. */
const rfLabelOf = (target: ReturnType<Page["locator"]>) =>
  target.evaluate((el) => {
    const row = el.parentElement as HTMLElement | null;
    // Rendered text on purpose: a label's hidden description tooltip isn't part of its name.
    // biome-ignore lint/performance/useDomNodeTextContent: the rendered text is the point
    const all = (row?.innerText ?? "").trim();
    // biome-ignore lint/performance/useDomNodeTextContent: the rendered text is the point
    const own = ((el as HTMLElement).innerText ?? "").trim();
    return all.replace(own, "").trim();
  });

export const FIELDS_CHECKS: Record<string, Check> = {
  async "fields-labelled"(page, a) {
    await rfArrive(page, a);
    const rows = await page.evaluate(
      ({ p, item }) =>
        [...document.querySelectorAll<HTMLElement>(`${p} :is(${item})`)].map((el) => {
          const by = el.getAttribute("aria-labelledby");
          const dd = el.tagName === "DD" || !!el.closest("dd");
          const named =
            !!el.getAttribute("aria-label") ||
            (by ? !!document.getElementById(by)?.textContent?.trim() : false) ||
            dd ||
            !!el.querySelector("[aria-label], [aria-labelledby], label");
          return { tag: el.tagName.toLowerCase(), named };
        }),
      { p: a.part, item: a.item },
    );
    const bad = rows.filter((r) => !r.named);
    const pass = rows.length > 0 && bad.length === 0;
    return pass
      ? { pass, observed: rows }
      : {
          pass,
          note: `${bad.length} of ${rows.length} values aren't tied to their label (no description list, aria-label or aria-labelledby)`,
          observed: rows,
        };
  },

  async "fields-reachable"(page, a) {
    await rfArrive(page, a);
    const total = await page.locator(`${a.part} :is(${a.item})`).count();
    await page.locator(a.part).first().locator("button, [tabindex], a[href]").first().focus();
    const seen = new Set<number>();
    for (let i = 0; i < 60; i++) {
      const at = await page.evaluate(
        ({ p, item }) =>
          [...document.querySelectorAll(`${p} :is(${item})`)].findIndex((v) =>
            v.contains(document.activeElement),
          ),
        { p: a.part, item: a.item },
      );
      if (at >= 0) seen.add(at);
      const inside = await page.evaluate((p) => !!document.activeElement?.closest(p), a.part);
      if (!inside && i > 0) break;
      await page.keyboard.press("Tab");
    }
    const pass = total > 0 && seen.size === total;
    return pass
      ? { pass, observed: { total } }
      : {
          pass,
          note: `Tab reached ${seen.size} of ${total} field values: the rest can only be edited with a pointer`,
          observed: { total, reached: seen.size },
        };
  },

  async "enter-edits"(page, a) {
    await rfArrive(page, a);
    const target = rfEmpty(page, a);
    if (!(await target.count())) return { pass: false, note: "no empty field to edit" };
    // The value itself, or the first thing in it that takes focus.
    const focused = await target.evaluate((el) => {
      const f = el.matches("[tabindex], button, a[href], input")
        ? (el as HTMLElement)
        : el.querySelector<HTMLElement>('[tabindex]:not([tabindex="-1"]), button, a[href], input');
      f?.focus();
      return !!f && f === document.activeElement;
    });
    if (!focused)
      return {
        pass: false,
        note: "the empty field's value can't take keyboard focus, so Enter can't edit it",
      };
    await page.keyboard.press("Enter");
    await rfPause(page, 800);
    const input = await rfActiveInput(page);
    await page.keyboard.press("Escape");
    await rfPause(page, 600);
    const pass = !!input;
    return pass
      ? { pass, observed: input }
      : { pass, note: "Enter on a focused field opened no editor", observed: { input } };
  },

  async "escape-cancels-edit"(page, a) {
    await rfArrive(page, a);
    const target = rfEmpty(page, a);
    if (!(await target.count())) return { pass: false, note: "no empty field to edit" };
    const before = ((await target.textContent()) ?? "").trim();
    await rfPress(page, target);
    const input = await rfActiveInput(page);
    if (!input) return { pass: false, note: "clicking the empty field opened no editor" };
    const typed = "kesai-escape-test";
    await page.keyboard.type(typed);
    await rfPause(page, 300);
    await page.keyboard.press("Escape");
    await page.mouse.move(2, 2);
    await rfPause(page, 1200);
    const still = await rfActiveInput(page);
    const after = ((await target.textContent()) ?? "").trim();
    const pass = !still && !after.includes(typed);
    const observed = { before, after, editorStillOpen: !!still };
    return pass
      ? { pass, observed }
      : {
          pass,
          note: still
            ? "Escape left the editor open"
            : `Escape kept the typed text: "${before}" became "${after}"`,
          observed,
        };
  },

  async "edit-escape-returns-focus"(page, a) {
    await rfArrive(page, a);
    const target = rfEmpty(page, a);
    if (!(await target.count())) return { pass: false, note: "no empty field to edit" };
    await rfPress(page, target);
    if (!(await rfActiveInput(page)))
      return { pass: false, note: "clicking the empty field opened no editor" };
    await page.keyboard.press("Escape");
    await rfPause(page, 900);
    const back = await target.evaluate((el) => {
      const act = document.activeElement;
      return {
        on: !!act && (el === act || el.contains(act)),
        tag: act?.tagName.toLowerCase() ?? null,
      };
    });
    return back.on
      ? { pass: true, observed: back }
      : {
          pass: false,
          note: `after Escape focus is on ${back.tag}, not the field: a keyboard user loses their place`,
          observed: back,
        };
  },

  async "editor-labelled"(page, a) {
    await rfArrive(page, a);
    const target = rfEmpty(page, a);
    if (!(await target.count())) return { pass: false, note: "no empty field to edit" };
    const label = await rfLabelOf(target);
    await rfPress(page, target);
    const input = await rfActiveInput(page);
    await page.keyboard.press("Escape");
    await rfPause(page, 600);
    if (!input) return { pass: false, note: "clicking the empty field opened no editor" };
    const pass = !!label && input.name.toLowerCase().includes(label.toLowerCase());
    return pass
      ? { pass, observed: { label, name: input.name } }
      : {
          pass,
          note: `the ${label} editor is named "${input.name}", not after its field`,
          observed: { label, name: input.name },
        };
  },

  async "group-collapses"(page, a) {
    await rfArrive(page, a);
    const first = page.locator(`${a.part} [aria-expanded="true"]`).first();
    if (!(await first.count())) return { pass: false, note: "no open group to collapse" };
    // Pin it: an [aria-expanded="true"] locator would move on to the next open group.
    await first.evaluate((el) => el.setAttribute("data-kesai-verify-group", ""));
    const toggle = page.locator("[data-kesai-verify-group]").first();
    const name = ((await toggle.textContent()) ?? "").trim();
    const visible = () =>
      page.evaluate(
        ({ p, item }) =>
          [...document.querySelectorAll(`${p} :is(${item})`)].filter(
            (el) => el.getClientRects().length > 0 && el.getBoundingClientRect().height > 0,
          ).length,
        { p: a.part, item: a.item },
      );
    const before = await visible();
    await toggle.focus();
    await page.keyboard.press("Enter");
    await rfPause(page, 800);
    const collapsed = await toggle.getAttribute("aria-expanded");
    const fewer = await visible();
    await page.keyboard.press("Enter");
    await rfPause(page, 800);
    const reopened = await toggle.getAttribute("aria-expanded");
    const pass = collapsed === "false" && fewer < before && reopened === "true";
    const observed = { name, before, fewer, collapsed, reopened };
    return pass
      ? { pass, observed }
      : {
          pass,
          note: `Enter on "${name}": aria-expanded ${collapsed}, values ${before} → ${fewer}, again → ${reopened}`,
          observed,
        };
  },
};

Object.assign(CHECKS, FIELDS_CHECKS);

/**
 * Put a field list in a state its note names, or undefined when the note isn't about a field.
 * Hover: "Pointer over the Address field". Open: "The Address field's editor open". Filled: "The
 * Linkedin field's editor open with linkedin.com/… typed". Focus: "Keyboard focus on the Contact
 * group header".
 */
export async function fieldsState(
  page: Page,
  a: Adapter,
  state: { state: string; note?: string },
): Promise<string | null | undefined> {
  const note = state.note ?? "";
  const group = /\bthe (\w+) group header\b/i.exec(note)?.[1];
  if (state.state === "focus" && group) {
    const toggle = page.locator(`${a.part} [aria-expanded]`).filter({ hasText: group }).first();
    if (!(await toggle.count())) return `no ${group} group header`;
    await page.mouse.move(2, 2);
    await page.keyboard.press("Shift");
    await toggle.focus();
    return null;
  }
  const field = /\bthe (\w+) field\b/i.exec(note)?.[1];
  if (!field) return undefined;
  const value = await rfValueOf(page, a, field);
  if (!value) return `no ${field} field`;
  if (state.state === "hover") {
    await value.hover();
    return null;
  }
  if (state.state === "open" || state.state === "filled") {
    await rfPress(page, value);
    if (!(await rfActiveInput(page))) return `pressing the ${field} value opened no editor`;
    const typed = /\bwith (\S+) typed\b/i.exec(note)?.[1];
    if (state.state === "filled" && typed) await page.keyboard.type(typed);
    await page.mouse.move(2, 2);
    return null;
  }
  return undefined;
}
