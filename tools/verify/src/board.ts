/**
 * A kanban board's behaviour checks (Twenty's Opportunities by stage: a column per stage, cards
 * that can be picked up and moved), beside the suite like `toolbar.ts`. Loading it adds them to
 * the suite's `CHECKS`. `generate.ts` inlines it after `suite.ts` in the portable spec of a part
 * that has one of them, so it imports only from the suite and Playwright's `Page` type, and its
 * top-level names differ from the suite's and the other modules'.
 *
 * Kit hooks: `data-kesai-part` on the board, `data-kesai-column` on each column (the element that
 * holds its cards), `data-kesai-item` on every card, `data-kesai-expand` (with aria-expanded) on
 * each column's menu button, and no `data-kesai-trigger` (the board stands on the page). A card's
 * title link navigates or fires `kesai:run`. Moving a card by keyboard is announced in an
 * `aria-live` region.
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check } from "./suite.ts";

const kbPause = (page: Page, ms: number) => page.waitForTimeout(ms);

const kbColumn = (a: Adapter) => a.column ?? "[data-kesai-column]";

/** The board is on the page from the start: wait for it and its first card. */
async function kbArrive(page: Page, a: Adapter): Promise<void> {
  if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
  await page.locator(a.part).first().waitFor({ state: "visible", timeout: 30_000 });
  await page
    .locator(`${a.part} :is(${a.item})`)
    .first()
    .waitFor({ state: "visible", timeout: 15_000 })
    .catch(() => {});
  await kbPause(page, 600);
}

/** What every live region on the page says now. */
const kbLive = (page: Page) =>
  page.evaluate(() =>
    [
      ...document.querySelectorAll(
        '[aria-live]:not([aria-live="off"]), [role="status"], [role="log"]',
      ),
    ]
      .map((el) => (el.textContent ?? "").trim())
      .filter(Boolean)
      .join(" | "),
  );

/** The first card: its column index, grabbed state, and a short title (its link's text). */
const kbCard = (page: Page, a: Adapter, i = 0) =>
  page.evaluate(
    ({ p, item, col, i }) => {
      const cards = [...document.querySelectorAll<HTMLElement>(`${p} :is(${item})`)];
      const card = cards[i];
      if (!card) return null;
      const cols = [...document.querySelectorAll(`${p} :is(${col})`)];
      const title = (
        card.querySelector("a[href]")?.textContent ??
        card.getAttribute("aria-label") ??
        ""
      ).trim();
      return {
        column: cols.findIndex((c) => c.contains(card)),
        grabbed:
          card.getAttribute("aria-pressed") === "true" ||
          card.getAttribute("aria-grabbed") === "true" ||
          card.dataset.grabbed === "true",
        title,
      };
    },
    { p: a.part, item: a.item, col: kbColumn(a), i },
  );

export const BOARD_CHECKS: Record<string, Check> = {
  async "columns-named"(page, a) {
    await kbArrive(page, a);
    const cols = await page.evaluate(
      ({ p, col }) =>
        [...document.querySelectorAll<HTMLElement>(`${p} :is(${col})`)].map((c) => {
          const by = c.getAttribute("aria-labelledby");
          const name =
            c.getAttribute("aria-label") ||
            (by ? (document.getElementById(by)?.textContent ?? "").trim() : "");
          return { role: c.getAttribute("role") ?? c.tagName.toLowerCase(), name };
        }),
      { p: a.part, col: kbColumn(a) },
    );
    const grouping = ["group", "list", "region", "section", "ul", "ol"];
    const bad = cols.filter((c) => !c.name || !grouping.includes(c.role));
    const pass = cols.length > 0 && bad.length === 0;
    return pass
      ? { pass, observed: cols }
      : {
          pass,
          note:
            cols.length === 0
              ? "no columns found"
              : `${bad.length} of ${cols.length} columns are unnamed ${bad[0]?.role ?? "div"}s: a screen reader can't tell which stage a card is in`,
          observed: cols,
        };
  },

  async "cards-reachable"(page, a) {
    await kbArrive(page, a);
    const total = await page.locator(`${a.part} :is(${a.item})`).count();
    // From the first column's menu button, the board's first control, through every card.
    await page.locator(`${a.part} :is(${a.expand})`).first().focus();
    const seen = new Set<number>();
    for (let i = 0; i < 200 && seen.size < total; i++) {
      await page.keyboard.press("Tab");
      const at = await page.evaluate(
        ({ p, item }) =>
          [...document.querySelectorAll(`${p} :is(${item})`)].indexOf(
            document.activeElement as Element,
          ),
        { p: a.part, item: a.item },
      );
      if (at >= 0) seen.add(at);
      const inside = await page.evaluate((p) => !!document.activeElement?.closest(p), a.part);
      if (!inside && seen.size > 0) break;
    }
    const pass = total > 0 && seen.size === total;
    return pass
      ? { pass, observed: { total } }
      : {
          pass,
          note: `Tab reached ${seen.size} of ${total} cards`,
          observed: { total, seen: seen.size },
        };
  },

  async "card-named"(page, a) {
    await kbArrive(page, a);
    const names = await page.evaluate(
      ({ p, item }) =>
        [...document.querySelectorAll<HTMLElement>(`${p} :is(${item})`)].slice(0, 6).map((c) => {
          const by = c.getAttribute("aria-labelledby");
          const name = (
            c.getAttribute("aria-label") ||
            (by ? document.getElementById(by)?.textContent : null) ||
            c.textContent ||
            ""
          ).trim();
          const title = (c.querySelector("a[href]")?.textContent ?? "").trim();
          return { name: name.slice(0, 120), length: name.length, title };
        }),
      { p: a.part, item: a.item },
    );
    // Named after the record: starts with its title and isn't every field run together.
    const bad = names.filter((n) => !n.title || !n.name.startsWith(n.title) || n.length > 80);
    const pass = names.length > 0 && bad.length === 0;
    return pass
      ? { pass, observed: names }
      : {
          pass,
          note: `a card reads as "${bad[0]?.name.slice(0, 60) ?? ""}…" (${bad[0]?.length ?? 0} characters): every field run together, not the record's name`,
          observed: names,
        };
  },

  async "card-checkbox-named"(page, a) {
    await kbArrive(page, a);
    const card = page.locator(`${a.part} :is(${a.item})`).first();
    await card.hover();
    await kbPause(page, 300);
    const info = await card.evaluate((c) => {
      const box = c.querySelector<HTMLElement>('[role="checkbox"], input[type="checkbox"]');
      if (!box) return null;
      const by = box.getAttribute("aria-labelledby");
      const label = box.id ? document.querySelector(`label[for="${box.id}"]`)?.textContent : null;
      const name = (
        box.getAttribute("aria-label") ||
        (by ? document.getElementById(by)?.textContent : null) ||
        label ||
        ""
      ).trim();
      return { name, title: (c.querySelector("a[href]")?.textContent ?? "").trim() };
    });
    if (!info) return { pass: false, note: "the card has no selection checkbox" };
    const pass = !!info.name && !!info.title && info.name.includes(info.title);
    return pass
      ? { pass, observed: info }
      : {
          pass,
          note: info.name
            ? `the checkbox is named "${info.name}", not after "${info.title}"`
            : `the checkbox on "${info.title}" has no accessible name`,
          observed: info,
        };
  },

  async "card-moves-by-keyboard"(page, a) {
    await kbArrive(page, a);
    const before = await kbCard(page, a);
    if (!before) return { pass: false, note: "the board has no cards" };
    await page.locator(`${a.part} :is(${a.item})`).first().focus();
    await page.keyboard.press("Space");
    await kbPause(page, 500);
    const lifted = await kbCard(page, a);
    const liftSaid = await kbLive(page);
    await page.keyboard.press("ArrowRight");
    await kbPause(page, 700);
    const moveSaid = await kbLive(page);
    // Cancel: the card must go back where it was, nothing saved.
    await page.keyboard.press("Escape");
    await kbPause(page, 900);
    const after = await kbCard(page, a);
    const picked = !!lifted?.grabbed || liftSaid.length > 0;
    const moved = moveSaid !== liftSaid && moveSaid.length > 0;
    const back = !!after && !after.grabbed && after.column === before.column;
    const pass = picked && moved && back;
    const observed = { before, lifted, liftSaid, moveSaid, after };
    return pass
      ? { pass, observed }
      : {
          pass,
          note: !picked
            ? "Space on a focused card didn't pick it up"
            : !moved
              ? "Arrow Right on a picked-up card announced no move"
              : "Escape didn't put the card back in its column",
          observed,
        };
  },

  async "move-announced-by-name"(page, a) {
    await kbArrive(page, a);
    const card = await kbCard(page, a);
    if (!card) return { pass: false, note: "the board has no cards" };
    await page.locator(`${a.part} :is(${a.item})`).first().focus();
    await page.keyboard.press("Space");
    await kbPause(page, 500);
    const lift = await kbLive(page);
    await page.keyboard.press("ArrowRight");
    await kbPause(page, 700);
    const move = await kbLive(page);
    await page.keyboard.press("Escape");
    await kbPause(page, 900);
    const said = `${lift} ${move}`;
    const id = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i.test(said);
    // The title as the card shows it may be truncated: its first two words are enough.
    const words = card.title.split(/\s+/).slice(0, 2).join(" ");
    const named = !!words && said.includes(words);
    const pass = named && !id;
    const observed = { title: card.title, lift, move };
    return pass
      ? { pass, observed }
      : {
          pass,
          note: id
            ? `the move is announced with internal ids ("${move.slice(0, 90)}"), not the card and column names`
            : said.trim()
              ? `the announcement doesn't name the card ("${said.slice(0, 90)}")`
              : "nothing is announced while moving a card",
          observed,
        };
  },

  async "column-menu-opens"(page, a) {
    await kbArrive(page, a);
    const first = page.locator(`${a.part} :is(${a.expand})`).first();
    if (!(await first.count())) return { pass: false, note: "no column menu button" };
    // Pin it: the expand selector matches closed buttons only, so it would move on once open.
    await first.evaluate((el) => el.setAttribute("data-kesai-verify-menu", ""));
    const toggle = page.locator("[data-kesai-verify-menu]").first();
    await toggle.focus();
    await page.keyboard.press("Enter");
    await kbPause(page, 700);
    const opened = await toggle.getAttribute("aria-expanded");
    const inMenu = await page.evaluate(
      () => !!document.activeElement?.closest('[role="menu"], [role="listbox"]'),
    );
    await page.keyboard.press("Escape");
    await kbPause(page, 700);
    const closed = await toggle.getAttribute("aria-expanded");
    const back = await toggle.evaluate((t) => t === document.activeElement);
    const pass = opened === "true" && inMenu && closed !== "true" && back;
    const observed = { opened, inMenu, closed, back };
    return pass
      ? { pass, observed }
      : {
          pass,
          note:
            opened !== "true"
              ? "Enter on the column's menu button didn't open it"
              : !inMenu
                ? "the column menu opened without focus in it"
                : closed === "true"
                  ? "Escape didn't close the column menu"
                  : "after Escape focus didn't return to the column's menu button",
          observed,
        };
  },

  async "card-title-opens"(page, a) {
    await kbArrive(page, a);
    const link = page.locator(`${a.part} :is(${a.item})`).first().locator("a[href]").first();
    if (!(await link.count())) return { pass: false, note: "the card has no title link" };
    const name = ((await link.textContent()) ?? "").trim();
    await page.evaluate(() => {
      const w = window as unknown as { __kesaiCard: number };
      w.__kesaiCard = 0;
      document.addEventListener("kesai:run", () => {
        w.__kesaiCard++;
      });
    });
    const url = page.url();
    await link.focus();
    await page.keyboard.press("Enter");
    await kbPause(page, 1500);
    const runs = await page
      .evaluate(() => (window as unknown as { __kesaiCard?: number }).__kesaiCard ?? 0)
      .catch(() => 0);
    const moved = page.url() !== url;
    const pass = moved || runs > 0;
    const observed = { name, moved, runs, url: page.url() };
    return pass
      ? { pass, observed }
      : {
          pass,
          note: `Enter on "${name}" neither opened the record nor fired kesai:run`,
          observed,
        };
  },
};

Object.assign(CHECKS, BOARD_CHECKS);

/**
 * Put a board in a state its note names, or undefined when the note isn't about cards. Focus:
 * "Keyboard focus on the first card". Selected: "The first card's checkbox checked".
 */
export async function boardState(
  page: Page,
  a: Adapter,
  state: { state: string; note?: string },
): Promise<string | null | undefined> {
  const note = state.note ?? "";
  if (!/\bcard\b/i.test(note)) return undefined;
  const card = page.locator(`${a.part} :is(${a.item})`).first();
  if (state.state === "focus") {
    // A key press first, so the browser treats the focus as keyboard focus.
    await page.mouse.move(2, 2);
    await page.keyboard.press("Shift");
    await card.focus();
    return null;
  }
  if (state.state === "selected") {
    await card.hover();
    await kbPause(page, 300);
    const box = card.locator('[role="checkbox"], input[type="checkbox"]').first();
    if (!(await box.count())) return "the card has no checkbox";
    await box.click();
    await page.mouse.move(2, 2);
    return null;
  }
  return undefined;
}
