/**
 * A preset filter's behaviour checks (Medusa's date filter: Today … Last 12 months, then Custom
 * with From and To dates), beside the suite like `toolbar.ts`. Loading it adds them to the
 * suite's `CHECKS`. `generate.ts` inlines it after `suite.ts` in the portable spec of a part that
 * has one of them, so it imports only from the suite and Playwright's `Page` type, and its
 * top-level names differ from the suite's and the other modules'.
 *
 * Kit hooks: the suite's. `data-kesai-trigger` opens the filter, `data-kesai-part` on its
 * popover, `data-kesai-item` on every preset; the last preset is Custom, which shows the date
 * fields (each a `role="group"` or a fieldset, as Medusa's date picker is).
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check, openPart } from "./suite.ts";

const prePause = (page: Page, ms: number) => page.waitForTimeout(ms);

/** The open filter's presets, by name, each tagged so focus can be matched to it. */
const prePresets = (page: Page, a: Adapter) =>
  page.evaluate(
    ({ part, item }) =>
      [...(document.querySelector(part)?.querySelectorAll<HTMLElement>(item) ?? [])].map(
        (el, i) => {
          el.dataset.kesaiPresetId = String(i);
          return (el.getAttribute("aria-label") ?? el.textContent ?? "").trim();
        },
      ),
    { part: a.part, item: a.item },
  );

/** Keyboard focus on preset `index`, by Tab from where opening put it; then Enter. */
async function preChoose(page: Page, index: number): Promise<boolean> {
  for (let i = 0; i < 20; i++) {
    const on = await page.evaluate(
      (want) => (document.activeElement as HTMLElement | null)?.dataset.kesaiPresetId === want,
      String(index),
    );
    if (on) {
      await page.keyboard.press("Enter");
      await prePause(page, 400);
      return true;
    }
    await page.keyboard.press("Tab");
    await prePause(page, 60);
  }
  return false;
}

export const PRESETS_CHECKS: Record<string, Check> = {
  async "presets-reachable"(page, a) {
    await openPart(page, a);
    const names = await prePresets(page, a);
    const reached = new Set<string>();
    for (let i = 0; i < names.length + 4; i++) {
      const id = await page.evaluate(
        () => (document.activeElement as HTMLElement | null)?.dataset.kesaiPresetId ?? null,
      );
      if (id) reached.add(id);
      await page.keyboard.press("Tab");
      await prePause(page, 60);
    }
    const missed = names.filter((_, i) => !reached.has(String(i)));
    return names.length > 0 && missed.length === 0
      ? { pass: true, observed: { presets: names.length } }
      : {
          pass: false,
          note:
            names.length === 0
              ? "The filter has no presets"
              : `Tab never reached ${missed.length} of ${names.length} presets (${missed.slice(0, 3).join(", ")})`,
          observed: { presets: names, missed },
        };
  },

  async "selected-exposed"(page, a) {
    await openPart(page, a);
    const names = await prePresets(page, a);
    if (names.length < 2) return { pass: false, note: "The filter has fewer than two presets" };
    if (!(await preChoose(page, 1)))
      return { pass: false, note: `Tab never reached "${names[1]}"` };
    const o = await page.evaluate(
      ({ part, item }) => {
        const el = document.querySelector(part)?.querySelectorAll(item)[1];
        if (!el) return null;
        return {
          pressed: el.getAttribute("aria-pressed"),
          checked: el.getAttribute("aria-checked"),
          current: el.getAttribute("aria-current"),
          selected: el.getAttribute("aria-selected"),
        };
      },
      { part: a.part, item: a.item },
    );
    const chosen =
      !!o && (o.pressed === "true" || o.checked === "true" || !!o.current || o.selected === "true");
    return chosen
      ? { pass: true, observed: o }
      : {
          pass: false,
          note: o
            ? `"${names[1]}" was chosen but carries no aria-pressed, aria-checked, aria-selected or aria-current`
            : `"${names[1]}" closed the filter when chosen`,
          observed: o,
        };
  },

  async "custom-dates-labelled"(page, a) {
    await openPart(page, a);
    const names = await prePresets(page, a);
    if (!names.length) return { pass: false, note: "The filter has no presets" };
    if (!(await preChoose(page, names.length - 1)))
      return { pass: false, note: `Tab never reached "${names[names.length - 1]}"` };
    const groups = await page.evaluate((part) => {
      const root = document.querySelector(part);
      return [...(root?.querySelectorAll('[role="group"], fieldset') ?? [])].map((el) => {
        const by = el.getAttribute("aria-labelledby") ?? "";
        return (
          el.getAttribute("aria-label") ||
          by
            .split(/\s+/)
            .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
            .join(" ")
            .trim()
        );
      });
    }, a.part);
    const named = groups.filter((n) => /\b(from|to|start|end)\b/i.test(n)).length;
    return groups.length >= 2 && named === groups.length
      ? { pass: true, observed: { groups } }
      : {
          pass: false,
          note: `${groups.length} date fields; ${named} named From or To`,
          observed: { groups },
        };
  },
};

Object.assign(CHECKS, PRESETS_CHECKS);
