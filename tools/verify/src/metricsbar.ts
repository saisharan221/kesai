/**
 * A metrics bar's behaviour checks (Umami's overview KPIs: a label, a big value and a change pill
 * per card), beside the suite like `tabs.ts`. Loading it adds them to the suite's `CHECKS`.
 * `generate.ts` inlines it after `suite.ts` in the portable spec of a part that has one of them,
 * so it imports only from the suite and Playwright's `Page` type, and its top-level names differ
 * from the suite's and the other modules'.
 *
 * Kit hooks: `data-kesai-part` on the bar, `data-kesai-item` on every card, `data-kesai-change` on
 * each change pill (its `title` is the raw difference, as in Umami). The original's pills are
 * ChangeLabel rows with that title.
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check } from "./suite.ts";

const MB_CHANGE = ':is([data-kesai-change], [data-kesai-component="ChangeLabel"][title])';

/** The bar is on the page from the start: wait for its first card. */
async function mbArrive(page: Page, a: Adapter): Promise<void> {
  if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
  await page
    .locator(`${a.part} :is(${a.item})`)
    .first()
    .waitFor({ state: "visible", timeout: 30_000 });
  await page.waitForTimeout(600);
}

/** Each card's text as a screen reader gets it: text nodes and aria-labels, skipping aria-hidden. */
const mbCardTexts = (page: Page, a: Adapter) =>
  page.locator(`${a.part} :is(${a.item})`).evaluateAll((cards) =>
    cards.map((c) => {
      const parts: string[] = [];
      const walk = (n: Node) => {
        if (n.nodeType === Node.TEXT_NODE) {
          const t = n.textContent?.trim();
          if (t) parts.push(t);
          return;
        }
        if (!(n instanceof Element) || n.getAttribute("aria-hidden") === "true") return;
        const label = n.getAttribute("aria-label");
        if (label) {
          parts.push(label);
          return;
        }
        for (const k of n.childNodes) walk(k);
      };
      walk(c);
      return parts.join(" ").replace(/\s+/g, " ");
    }),
  );

export const METRICSBAR_CHECKS: Record<string, Check> = {
  async "metrics-grouped"(page, a) {
    await mbArrive(page, a);
    const info = await page.evaluate(
      ({ part, item }) => {
        const bar = document.querySelector(part);
        const cards = [...(bar?.querySelectorAll(item) ?? [])];
        const paired = cards.filter((c) => {
          const dt = c.querySelector("dt");
          const dd = c.querySelector("dd");
          if (dt && dd && dt.closest("dl") && dd.closest("dl")) return true;
          const g = c.closest('[role="group"]') ?? (c.matches('[role="group"]') ? c : null);
          return !!g && !!(g.getAttribute("aria-label") || g.getAttribute("aria-labelledby"));
        });
        return { cards: cards.length, paired: paired.length };
      },
      { part: a.part, item: a.item },
    );
    const pass = info.cards > 0 && info.paired === info.cards;
    return pass
      ? { pass, observed: info }
      : {
          pass,
          note: `${info.paired} of ${info.cards} cards tie their value to their label: the rest are loose text`,
          observed: info,
        };
  },

  async "change-direction-named"(page, a) {
    await mbArrive(page, a);
    const texts = await mbCardTexts(page, a);
    const pass =
      texts.length > 0 &&
      texts.every((t) => /\b(up|down|increase|decrease|no change|unchanged)\b/i.test(t));
    return pass
      ? { pass, observed: { texts } }
      : {
          pass,
          note: `The direction is only an arrow and a colour; a screen reader hears "${texts[0] ?? ""}"`,
          observed: { texts },
        };
  },

  async "change-detail-reachable"(page, a) {
    await mbArrive(page, a);
    const title = await page
      .locator(`${a.part} :is(${a.item})`)
      .first()
      .locator(MB_CHANGE)
      .first()
      .getAttribute("title")
      .catch(() => null);
    const raw = (title ?? "").trim().replace(/^[-−+]/, "");
    const text = (await mbCardTexts(page, a))[0] ?? "";
    const tokens = text.split(/[\s,()]+/).map((t) => t.replace(/^[-−+]/, ""));
    const pass = !!raw && tokens.includes(raw);
    const observed = { title, text };
    return pass
      ? { pass, observed }
      : {
          pass,
          note: `The difference (${title ?? "none"}) is only a pointer tooltip: "${text}"`,
          observed,
        };
  },

  async "no-dead-tab-stops"(page, a) {
    await mbArrive(page, a);
    const stops = await page.evaluate(
      (part) =>
        [...(document.querySelector(part)?.querySelectorAll<HTMLElement>("*") ?? [])].filter(
          (n) => n.tabIndex >= 0 && !n.matches("a[href], button, [role=button]"),
        ).length,
      a.part,
    );
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    let landed = 0;
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press("Tab");
      if (await page.evaluate((p) => !!document.activeElement?.closest(p), a.part)) landed++;
    }
    const pass = stops === 0 && landed === 0;
    const observed = { stops, landed };
    return pass
      ? { pass, observed }
      : { pass, note: `${stops} inert tab stops; Tab landed in the bar ${landed} times`, observed };
  },

  async "reduced-motion-static"(page, a) {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    const card = page.locator(`${a.part} :is(${a.item})`).first();
    await card.waitFor({ state: "visible", timeout: 30_000 });
    const first = await card.textContent();
    await page.waitForTimeout(1500);
    const later = await card.textContent();
    const pass = first === later;
    const observed = { first, later };
    return pass
      ? { pass, observed }
      : { pass, note: "With reduced motion the numbers still count up", observed };
  },
};

/**
 * Put a metrics bar in a state its note names, or undefined when the note isn't about one.
 * Hover: "Pointer over the Views change". Loading: "Stats request held back on load": the stats
 * request is held and the page reloaded; a kit demo honours `data-kesai-hold` on <html> the same
 * way (set before it mounts).
 */
export async function metricsBarState(
  page: Page,
  a: Adapter,
  state: { state: string; variant?: string; note?: string },
): Promise<string | null | undefined> {
  const note = state.note ?? "";
  if (state.state === "hover" && /\bchange\b/.test(note)) {
    const name = /\bover the ([A-Z][\w ]*?) change\b/.exec(note)?.[1];
    if (!name) return undefined;
    const card = page.locator(`${a.part} :is(${a.item})`).filter({ hasText: name }).first();
    if (!(await card.count())) return `no metric named "${name}"`;
    await card.locator(MB_CHANGE).first().hover();
    return null;
  }
  if (state.state === "loading" && /\bstats request held\b/i.test(note)) {
    await page.route("**/api/websites/*/stats**", () => {
      // Held, never answered, as the capture held it.
    });
    // The reload drops the theme class the run set; set it again before anything renders.
    await page.addInitScript(
      (dark) => {
        // The parser may replace the first <html>: mark whichever one is there, until load.
        const mark = () => {
          const html = document.documentElement;
          if (!html) return;
          html.setAttribute("data-kesai-hold", "");
          if (dark === null) return;
          html.classList.toggle("dark", dark);
          html.style.colorScheme = dark ? "dark" : "light";
        };
        mark();
        const watch = new MutationObserver(mark);
        watch.observe(document, { childList: true, subtree: true });
        addEventListener("load", () => watch.disconnect());
      },
      state.variant === undefined ? null : state.variant === "dark",
    );
    await page.reload();
    await page.locator(a.part).first().waitFor({ timeout: 30_000 });
    await page.waitForTimeout(700);
    await page.mouse.move(2, 2);
    return null;
  }
  return undefined;
}

Object.assign(CHECKS, METRICSBAR_CHECKS);
