/**
 * A select's naming checks (Umami's date filter: a combobox trigger over a list of presets),
 * beside the suite like `tabs.ts`. Loading it adds them to the suite's `CHECKS`. `generate.ts`
 * inlines it after `suite.ts` in the portable spec of a part that has one of them, so it imports
 * only from the suite and Playwright's `Page` type, and its top-level names differ from the suite's
 * and the other modules'.
 *
 * Kit hooks: the suite's. `data-kesai-trigger` is the select, the open list is the part's
 * `[role="listbox"]`.
 */
import type { Page } from "playwright";
import { CHECKS, type Check, openPart } from "./suite.ts";

/** An element's own accessible name: aria-label, aria-labelledby or a <label>, else "". */
const dfName = (page: Page, sel: string) =>
  page
    .locator(sel)
    .first()
    .evaluate((el) => {
      const by = (el.getAttribute("aria-labelledby") ?? "")
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
        .join(" ")
        .trim();
      const labels = (el as HTMLButtonElement).labels;
      const label = labels?.length ? [...labels].map((l) => l.textContent?.trim()).join(" ") : "";
      return {
        role: el.getAttribute("role"),
        name: (el.getAttribute("aria-label") || by || label || "").trim(),
      };
    });

export const DATEFILTER_CHECKS: Record<string, Check> = {
  async "trigger-named"(page, a) {
    if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
    await page.locator(a.trigger).first().waitFor({ state: "visible", timeout: 30_000 });
    const info = await dfName(page, a.trigger);
    const pass = /date|range|period/i.test(info.name);
    return pass
      ? { pass, observed: info }
      : {
          pass,
          note: `The ${info.role ?? "select"} is named "${info.name}": nothing says it picks dates`,
          observed: info,
        };
  },

  async "list-named"(page, a) {
    await openPart(page, a);
    const info = await dfName(page, `${a.part} [role="listbox"]`);
    const pass = info.name.length > 0;
    return pass
      ? { pass, observed: info }
      : { pass, note: "The open list has no accessible name", observed: info };
  },
};

Object.assign(CHECKS, DATEFILTER_CHECKS);
