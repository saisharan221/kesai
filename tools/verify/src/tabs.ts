/**
 * A tabbed panel's behaviour checks (Umami's Pages panel: tabs over a ranked table with a More
 * link), beside the suite like `toolbar.ts`. Loading it adds them to the suite's `CHECKS`.
 * `generate.ts` inlines it after `suite.ts` in the portable spec of a part that has one of them,
 * so it imports only from the suite and Playwright's `Page` type, and its top-level names differ
 * from the suite's and the other modules'.
 *
 * Kit hooks: `data-kesai-part` on the panel, `[role="tab"]` tabs in a `[role="tablist"]`, a
 * `[role="tabpanel"]`, `data-kesai-item` on every row, `data-kesai-more` on the link to the full
 * list. A kit's More fires `kesai:run` or navigates.
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check } from "./suite.ts";

const tsPause = (page: Page, ms: number) => page.waitForTimeout(ms);

/** The panel is on the page from the start: wait for it and its first row. */
async function tsArrive(page: Page, a: Adapter): Promise<void> {
  if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
  const part = page.locator(a.part).first();
  await part.waitFor({ state: "visible", timeout: 30_000 });
  await part.scrollIntoViewIfNeeded().catch(() => {});
  await page
    .locator(`${a.part} :is(${a.item})`)
    .first()
    .waitFor({ state: "visible", timeout: 15_000 })
    .catch(() => {});
  await tsPause(page, 600);
}

const tsTabs = (a: Adapter) => `${a.part} [role="tab"]`;
const tsMore = (a: Adapter) => `${a.part} :is([data-kesai-more], a[href*="view="])`;

/** The tab names in order, which is selected, and which has focus. */
const tsTabState = (page: Page, a: Adapter) =>
  page.evaluate((sel) => {
    const tabs = [...document.querySelectorAll<HTMLElement>(sel)];
    const name = (t: Element | undefined | null) =>
      (t?.getAttribute("aria-label") || t?.textContent || "").trim();
    return {
      names: tabs.map(name),
      selected: name(tabs.find((t) => t.getAttribute("aria-selected") === "true")),
      focused: tabs.includes(document.activeElement as HTMLElement)
        ? name(document.activeElement)
        : null,
    };
  }, tsTabs(a));

export const TABS_CHECKS: Record<string, Check> = {
  async "tabs-exposed"(page, a) {
    await tsArrive(page, a);
    const info = await page.evaluate((part) => {
      const p = document.querySelector(part);
      const tabs = [...(p?.querySelectorAll('[role="tab"]') ?? [])];
      const sel = tabs.find((t) => t.getAttribute("aria-selected") === "true");
      const panelId = sel?.getAttribute("aria-controls");
      const panel = panelId ? document.getElementById(panelId) : null;
      return {
        tablist: !!p?.querySelector('[role="tablist"]'),
        tabs: tabs.length,
        selected: sel?.textContent?.trim() ?? null,
        controls: panel?.getAttribute("role") === "tabpanel",
        labelledby: !!sel?.id && panel?.getAttribute("aria-labelledby") === sel.id,
      };
    }, a.part);
    const pass =
      info.tablist && info.tabs >= 2 && !!info.selected && info.controls && info.labelledby;
    return pass
      ? { pass, observed: info }
      : {
          pass,
          note: !info.tablist
            ? "No tablist: the tabs are announced as plain buttons"
            : !info.selected
              ? "No tab is marked selected"
              : "The selected tab and its panel don't point at each other (aria-controls, aria-labelledby)",
          observed: info,
        };
  },

  async "tab-arrows"(page, a) {
    await tsArrive(page, a);
    const { names } = await tsTabState(page, a);
    if (names.length < 2) return { pass: false, note: "The panel has fewer than two tabs" };
    await page.locator(tsTabs(a)).first().focus();
    await page.keyboard.press("ArrowRight");
    await tsPause(page, 150);
    const right = (await tsTabState(page, a)).focused;
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await tsPause(page, 150);
    const wrapped = (await tsTabState(page, a)).focused;
    const pass = right === names[1] && wrapped === names[names.length - 1];
    const note = `Arrow Right from "${names[0]}" → "${right}"; Arrow Left twice → "${wrapped}"`;
    return pass ? { pass, observed: note } : { pass, note, observed: { names, right, wrapped } };
  },

  async "tab-enter-activates"(page, a) {
    await tsArrive(page, a);
    const before = await tsTabState(page, a);
    await page.locator(tsTabs(a)).first().focus();
    await page.keyboard.press("ArrowRight");
    await tsPause(page, 150);
    const target = (await tsTabState(page, a)).focused;
    await page.keyboard.press("Enter");
    await tsPause(page, 1200);
    const after = await tsTabState(page, a);
    // Its panel is the one shown.
    const shown = await page.evaluate((part) => {
      const p = document.querySelector(part);
      const sel = p?.querySelector('[role="tab"][aria-selected="true"]');
      const panel = document.getElementById(sel?.getAttribute("aria-controls") ?? "");
      return !!panel && (panel as HTMLElement).getClientRects().length > 0;
    }, a.part);
    const pass = !!target && after.selected === target && shown;
    const observed = { before: before.selected, target, after: after.selected, shown };
    return pass
      ? { pass, observed }
      : {
          pass,
          note: `Enter on "${target}" left "${after.selected}" selected${shown ? "" : ", and no panel shows"}`,
          observed,
        };
  },

  async "row-link-purpose"(page, a) {
    await tsArrive(page, a);
    const link = page.locator(`${a.part} :is(${a.item}) a[href]`).first();
    if (!(await link.count())) return { pass: false, note: "The rows have no links" };
    const info = await link.evaluate((el) => {
      const by = (el.getAttribute("aria-describedby") ?? "")
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent ?? "")
        .join(" ");
      return {
        text: el.textContent?.trim() ?? "",
        label: el.getAttribute("aria-label"),
        title: el.getAttribute("title") ?? el.parentElement?.getAttribute("title") ?? null,
        description: by.trim() || null,
        href: el.getAttribute("href"),
      };
    });
    const said = `${info.label ?? ""} ${info.title ?? ""} ${info.description ?? ""}`;
    const pass = /filter/i.test(said);
    return pass
      ? { pass, observed: info }
      : {
          pass,
          note: `The link is named only "${info.text}"; it filters the dashboard to that row, which nothing tells a screen reader`,
          observed: info,
        };
  },

  async "more-activates"(page, a) {
    await tsArrive(page, a);
    const more = page.locator(tsMore(a)).first();
    if (!(await more.count())) return { pass: false, note: "The panel has no More link" };
    await page.evaluate(() => {
      const w = window as unknown as { __kesaiMore: number };
      w.__kesaiMore = 0;
      document.addEventListener("kesai:run", () => {
        w.__kesaiMore++;
      });
    });
    const url = page.url();
    await more.focus();
    const role = await more.getAttribute("role");
    await page.keyboard.press("Space");
    await tsPause(page, 1200);
    const runs = await page
      .evaluate(() => (window as unknown as { __kesaiMore?: number }).__kesaiMore ?? 0)
      .catch(() => 0);
    const moved = page.url() !== url;
    const pass = moved || runs > 0;
    const observed = { role, moved, runs, url: page.url() };
    return pass
      ? { pass, observed }
      : { pass, note: `Space on More (${role ?? "a link"}) did nothing`, observed };
  },
};

/**
 * Put a tabbed panel in a state its note names, or undefined when the note isn't about tabs.
 * Focus: "Keyboard focus on the Path tab, then Arrow Right to URL". Selected: "Entry page tab
 * chosen". Loading: "… tab chosen with the metrics request held back": the original's metrics
 * request is held, and a kit demo honours `data-kesai-hold` on <html> the same way.
 */
export async function tabsState(
  page: Page,
  a: Adapter,
  state: { state: string; note?: string },
): Promise<string | null | undefined> {
  const note = state.note ?? "";
  const named = /\b([A-Z]\w*(?: [a-z]\w*)?) tab\b/.exec(note)?.[1];
  if (!named || !/\btab\b/.test(note)) return undefined;
  const tab = page.locator(tsTabs(a)).filter({ hasText: named }).first();
  if (!(await tab.count())) return `no tab named "${named}"`;
  if (state.state === "focus") {
    await page.mouse.move(2, 2);
    await tab.focus();
    const arrow = /\barrow (right|left)\b/i.exec(note)?.[1];
    if (arrow)
      await page.keyboard.press(arrow.toLowerCase() === "right" ? "ArrowRight" : "ArrowLeft");
    return null;
  }
  if (state.state === "selected" || state.state === "loading") {
    if (state.state === "loading") {
      await page.route("**/api/websites/*/metrics**", () => {
        // Held, never answered, as the capture held it.
      });
      await page.evaluate(() => document.documentElement.setAttribute("data-kesai-hold", ""));
    }
    await tab.click();
    await tsPause(page, state.state === "loading" ? 700 : 1200);
    await page.mouse.move(2, 2);
    return null;
  }
  return undefined;
}

Object.assign(CHECKS, TABS_CHECKS);
