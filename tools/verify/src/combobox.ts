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
import { type Adapter, CHECKS, type Check, describeFocus, openPart } from "./suite.ts";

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

/** Is focus in the search field? */
const cbInSearch = (page: Page, a: Adapter) =>
  page.evaluate((sel) => !!document.activeElement?.matches(sel), a.input);

/** The highlighted row's first line: the adapter's highlight, else a focused row. */
const cbActive = (page: Page, a: Adapter) =>
  page.evaluate(
    ({ part, item, hl }) => {
      const el =
        document.querySelector<HTMLElement>(`${part} :is(${hl})[data-highlighted]`) ??
        (document.activeElement?.closest(`${part} :is(${item})`) as HTMLElement | null) ??
        document.querySelector<HTMLElement>(`${part} :is(${hl})`);
      // biome-ignore lint/performance/useDomNodeTextContent: the rendered label, split on line breaks
      return ((el?.innerText || el?.textContent || "").trim().split("\n")[0] ?? "").trim();
    },
    { part: a.part, item: a.item, hl: a.highlighted },
  );

const cbClose = async (page: Page) => {
  await page.keyboard.press("Escape");
  await cbPause(page, 400);
  await page.mouse.move(2, 2);
};

export const COMBOBOX_CHECKS: Record<string, Check> = {
  async "open-focus-consistent"(page, a) {
    // A person opens it as soon as it shows, then again by key and by pointer. The first open
    // is where a race shows: an autofocused search against a list that focuses its current row.
    await page.locator(a.trigger).first().waitFor({ state: "visible", timeout: 30_000 });
    const landed: string[] = [];
    for (const how of ["key", "click", "key", "click", "key", "click"]) {
      if (how === "key") await openPart(page, a);
      else {
        await page.locator(a.trigger).first().click();
        await page.locator(a.part).first().waitFor({ state: "visible", timeout: 5_000 });
        await cbPause(page, 400);
      }
      landed.push(
        `${how}: ${(await cbInSearch(page, a)) ? "search" : (await describeFocus(page, a)).tag}`,
      );
      await cbClose(page);
    }
    const search = landed.filter((l) => l.endsWith("search")).length;
    return search === landed.length
      ? { pass: true, observed: landed }
      : {
          pass: false,
          note: `The search field had focus on ${search} of ${landed.length} opens (${landed.join(", ")})`,
          observed: landed,
        };
  },

  async "search-reachable"(page, a) {
    const o = await openPart(page, a);
    if (!o.hasInput) return { pass: false, note: "The part has no search field" };
    // Move into the list the way a person would, by key and then by pointer; a combobox keeps
    // focus in the field throughout.
    await page.keyboard.press("ArrowDown");
    await cbPause(page, 200);
    if (await cbInSearch(page, a)) {
      const rows = page.locator(`${a.part} :is(${a.item})`);
      if ((await rows.count()) > 1) await rows.nth(1).hover();
      await cbPause(page, 200);
    }
    if (await cbInSearch(page, a))
      return { pass: true, observed: "focus stays in the search field" };
    await page.keyboard.press("Shift+Tab");
    await cbPause(page, 200);
    const reached = await cbInSearch(page, a);
    const f = await describeFocus(page, a);
    return reached
      ? { pass: true, observed: "Shift+Tab from the list" }
      : {
          pass: false,
          note: `Shift+Tab from the list went to ${f.tag} "${f.name}", not the search field`,
          observed: f,
        };
  },

  async "arrows-move"(page, a) {
    await openPart(page, a);
    await page.keyboard.press("ArrowDown");
    await cbPause(page, 200);
    const first = await cbActive(page, a);
    await page.keyboard.press("ArrowUp");
    await cbPause(page, 200);
    const up = await cbActive(page, a);
    await page.keyboard.press("ArrowDown");
    await cbPause(page, 200);
    const down = await cbActive(page, a);
    const pass = !!up && !!down && up !== down;
    return pass
      ? { pass, observed: { first, up, down } }
      : {
          pass,
          note: `Arrow Up then Down left the active row on "${up}" and "${down}"`,
          observed: { first, up, down },
        };
  },

  async "empty-announced"(page, a) {
    const o = await openPart(page, a);
    if (!o.hasInput) return { pass: false, note: "The part has no search field" };
    await page.locator(a.input).first().fill("zzzzqx");
    await cbWaitItems(page, a, (xs) => xs.length === 0);
    await cbPause(page, 400);
    const info = await page.evaluate((part) => {
      const root = document.querySelector(part);
      const live = [
        ...(root?.querySelectorAll(
          '[role="status"], [role="alert"], [aria-live]:not([aria-live="off"])',
        ) ?? []),
      ];
      return {
        text: (root?.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 120),
        live: live.map((l) => (l.textContent ?? "").trim()).filter(Boolean),
      };
    }, a.part);
    const pass = info.live.some((t) => /no (results|match|websites?)/i.test(t));
    return pass
      ? { pass, observed: info }
      : {
          pass,
          note: /no results/i.test(info.text)
            ? '"No results" is shown but not in a live region, so a screen reader says nothing as the list empties'
            : "Nothing says the search matched nothing",
          observed: info,
        };
  },

  async "enter-chooses"(page, a) {
    await openPart(page, a);
    await page.evaluate(() => {
      const w = window as unknown as { __kesaiRuns: string[] };
      w.__kesaiRuns = [];
      document.addEventListener("kesai:run", (e) => {
        w.__kesaiRuns.push(String((e as CustomEvent).detail?.value ?? ""));
      });
    });
    const before = (await page.locator(a.trigger).first().textContent())?.trim() ?? "";
    await page.keyboard.press("ArrowDown");
    await cbPause(page, 200);
    let target = await cbActive(page, a);
    // Landed on the current one (focus moved to the selected row): move to another, as a person would.
    for (const key of ["ArrowUp", "ArrowDown", "ArrowDown"]) {
      if (target && target !== before && !before.includes(target)) break;
      await page.keyboard.press(key);
      await cbPause(page, 200);
      target = await cbActive(page, a);
    }
    const url = page.url();
    await page.keyboard.press("Enter");
    await cbPause(page, 1200);
    const after =
      (
        await page
          .locator(a.trigger)
          .first()
          .textContent()
          .catch(() => "")
      )?.trim() ?? "";
    const runs = await page.evaluate(
      () => (window as unknown as { __kesaiRuns?: string[] }).__kesaiRuns ?? [],
    );
    const pass =
      !!target &&
      target !== before &&
      (after.includes(target) || runs.length > 0 || page.url() !== url);
    const observed = { before, target, after, runs };
    return pass
      ? { pass, observed }
      : {
          pass,
          note: `Enter on "${target}" did not switch to it (trigger still "${after}")`,
          observed,
        };
  },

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
    // Settle on a non-empty result: a server search empties the list while it fetches.
    const after = await cbWaitItems(page, a, (xs) => xs.length > 0 && xs.length < before.length);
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

  async "arrows-browse"(page, a) {
    // Arrow Down reaches a row whether the list highlights one on open or the first Down enters
    // the list; Down again moves on and Up comes back. Works for roving focus and for a highlight.
    await openPart(page, a);
    const seen: string[] = [await cbActive(page, a)];
    for (const key of ["ArrowDown", "ArrowDown", "ArrowUp"]) {
      await page.keyboard.press(key);
      await cbPause(page, 200);
      seen.push(await cbActive(page, a));
    }
    const [, first, next, back] = seen;
    const pass = !!first && !!next && next !== first && back === first;
    return pass
      ? { pass, observed: seen }
      : {
          pass,
          note: !first
            ? "Arrow Down from the opened part highlighted no row"
            : next === first
              ? `A second Arrow Down left the highlight on "${first}"`
              : `Arrow Up went to "${back}", not back to "${first}"`,
          observed: seen,
        };
  },

  async "trigger-tabbable"(page, a) {
    // From the top of the page, Tab until the trigger has focus (a view bar sits early in the order).
    if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
    await page.locator(a.trigger).first().waitFor({ state: "visible", timeout: 30_000 });
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.mouse.click(2, 2);
    const seen: string[] = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      await cbPause(page, 60);
      const on = await page.evaluate(
        (sel) => !!document.activeElement?.closest(sel) || !!document.activeElement?.matches(sel),
        a.trigger,
      );
      if (on) return { pass: true, observed: { presses: i + 1 } };
      seen.push((await describeFocus(page, a)).name);
    }
    return {
      pass: false,
      note: "Tab from the page start never put focus on the trigger: it opens only by pointer",
      observed: { passed: seen.slice(0, 12) },
    };
  },

  async "current-marked"(page, a) {
    // The row for the current choice says so to assistive tech, not only by its tint.
    await openPart(page, a);
    const before = (
      (await page
        .locator(a.trigger)
        .first()
        .textContent()
        .catch(() => "")) ?? ""
    ).trim();
    const info = await page.evaluate(
      ({ part, item, current }) => {
        const rows = [...document.querySelectorAll<HTMLElement>(`${part} :is(${item})`)];
        const row = rows.find((r) => {
          // biome-ignore lint/performance/useDomNodeTextContent: the rendered label, split on line breaks
          const t = (r.innerText || r.textContent || "").trim().split("\n")[0] ?? "";
          return !!t && current.includes(t);
        });
        const host = row?.closest('[role="option"], [role="menuitemradio"], [aria-current]') ?? row;
        return {
          row: (row?.innerText ?? "").trim().split("\n")[0] ?? null,
          role: host?.getAttribute("role") ?? null,
          ariaSelected: host?.getAttribute("aria-selected") ?? null,
          ariaChecked: host?.getAttribute("aria-checked") ?? null,
          ariaCurrent: host?.getAttribute("aria-current") ?? null,
        };
      },
      { part: a.part, item: a.item, current: before },
    );
    const pass =
      !!info.row &&
      ((info.role === "option" && info.ariaSelected === "true") ||
        (info.role === "menuitemradio" && info.ariaChecked === "true") ||
        (!!info.ariaCurrent && info.ariaCurrent !== "false"));
    return pass
      ? { pass, observed: info }
      : {
          pass,
          note: info.row
            ? `The current row "${info.row}" is marked only visually (no aria-selected, aria-checked or aria-current)`
            : `No row matches the trigger's "${before}"`,
          observed: info,
        };
  },
};

Object.assign(CHECKS, COMBOBOX_CHECKS);
