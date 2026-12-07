/**
 * Docmost's part checks (page tree, formatting toolbar, members table, comment thread, breadcrumbs),
 * in their own file beside the suite. Loading it adds them to the suite's `CHECKS`. `generate.ts`
 * inlines it after `suite.ts` in the portable spec of a part that has one of them, so it imports
 * only from the suite and Playwright's `Page` type, and its top-level names differ from the suite's.
 *
 * All of these parts stand on the page. Hooks: `data-kesai-item` on rows or tools; a comment
 * thread's reply field is `data-kesai-input`.
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check } from "./suite.ts";

const dmPause = (page: Page, ms = 250) => page.waitForTimeout(ms);

const dmFocused = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    return {
      name: (el?.getAttribute("aria-label") ?? el?.textContent ?? "").trim().slice(0, 60),
      expanded: el?.getAttribute("aria-expanded") ?? null,
      pressed: el?.getAttribute("aria-pressed") ?? null,
    };
  });

const dmStart = async (page: Page, a: Adapter) => {
  if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
  await page.locator(a.part).first().waitFor({ timeout: 10_000 });
};

export const DOCMOST_CHECKS: Record<string, Check> = {
  async "tree-arrows"(page, a) {
    await dmStart(page, a);
    await page.locator(a.item).first().focus();
    const from = (await dmFocused(page)).name;
    await page.keyboard.press("ArrowDown");
    await dmPause(page);
    const to = (await dmFocused(page)).name;
    const pass = !!to && from !== to;
    return pass
      ? { pass, observed: { from, to } }
      : { pass, note: `Arrow Down left focus on "${to}"`, observed: { from, to } };
  },

  async "tree-expands"(page, a) {
    await dmStart(page, a);
    await page.locator(`${a.item}[aria-expanded="false"]`).first().focus();
    const before = await dmFocused(page);
    await page.keyboard.press("ArrowRight");
    await dmPause(page, 600);
    const after = await dmFocused(page);
    const pass = after.expanded === "true";
    return pass
      ? { pass, observed: { before, after } }
      : {
          pass,
          note: `Arrow Right on "${before.name}" left aria-expanded=${after.expanded}`,
          observed: { before, after },
        };
  },

  async "toolbar-role"(page, a) {
    await dmStart(page, a);
    const found = await page
      .locator(a.part)
      .first()
      .evaluate((el) => {
        const bar = el.matches('[role="toolbar"]') ? el : el.querySelector('[role="toolbar"]');
        return { role: !!bar, name: bar?.getAttribute("aria-label") ?? null };
      });
    const pass = found.role && !!found.name;
    return pass
      ? { pass, observed: found }
      : { pass, note: "No named toolbar role around the buttons", observed: found };
  },

  async "toggle-state"(page, a) {
    await dmStart(page, a);
    const states = await page
      .locator(a.part)
      .first()
      .evaluate((el) =>
        ["Bold", "Italic", "Underline"].map(
          (n) => el.querySelector(`[aria-label="${n}"]`)?.getAttribute("aria-pressed") ?? null,
        ),
      );
    const pass = states.every((s) => s === "true" || s === "false");
    return pass
      ? { pass, observed: { states } }
      : { pass, note: "Format buttons expose no pressed state", observed: { states } };
  },

  async "buttons-named"(page, a) {
    await dmStart(page, a);
    const unnamed = await page
      .locator(a.part)
      .first()
      .evaluate(
        (el) =>
          [...el.querySelectorAll("button")].filter(
            (b) =>
              !(b.getAttribute("aria-label") || b.getAttribute("title") || b.textContent?.trim()),
          ).length,
      );
    return unnamed === 0
      ? { pass: true, observed: { unnamed } }
      : { pass: false, note: `${unnamed} icon buttons have no name`, observed: { unnamed } };
  },

  async "reply-posts"(page, a) {
    await dmStart(page, a);
    await page.locator(a.input).first().click();
    await page.keyboard.type("Checked on the pontoon.");
    await page.keyboard.press("ControlOrMeta+Enter");
    await dmPause(page, 1200);
    const pass = await page
      .locator(a.part)
      .first()
      .evaluate((el, input) => {
        const field = el.querySelector(input);
        const all = (el.textContent ?? "").split("Checked on the pontoon.").length - 1;
        const left = (field?.textContent ?? "").includes("Checked on the pontoon.") ? 1 : 0;
        return all - left > 0;
      }, a.input);
    return pass
      ? { pass, observed: {} }
      : { pass, note: "Ctrl/⌘+Enter did not add the reply to the thread", observed: {} };
  },

  async "current-page-exposed"(page, a) {
    await dmStart(page, a);
    const current = await page
      .locator(a.part)
      .first()
      .evaluate((el) => el.querySelector('[aria-current="page"]')?.textContent?.trim() ?? null);
    return current
      ? { pass: true, observed: { current } }
      : { pass: false, note: "No crumb is marked aria-current", observed: { current } };
  },
};

Object.assign(CHECKS, DOCMOST_CHECKS);
