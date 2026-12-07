/**
 * A navigation drawer's behaviour checks (Twenty's left sidebar: a workspace switcher, icon
 * buttons, a list of page links and collapsible groups), beside the suite like `toolbar.ts`.
 * Loading it adds them to the suite's `CHECKS`. `generate.ts` inlines it after `suite.ts` in the
 * portable spec of a part that has one of them, so it imports only from the suite and Playwright's
 * `Page` type, and its top-level names differ from the suite's and the other modules'.
 *
 * Kit hooks: `data-kesai-part` on the drawer, `data-kesai-item` on every page link and group
 * toggle, `data-kesai-expand` (with aria-expanded) on a group toggle, `data-kesai-switcher` on the
 * workspace switcher, and no `data-kesai-trigger` (the drawer stands on the page). A kit's link
 * navigates or fires `kesai:run`.
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check } from "./suite.ts";

const ndPause = (page: Page, ms: number) => page.waitForTimeout(ms);

/** The drawer is on the page from the start: wait for it and its first link. */
async function ndArrive(page: Page, a: Adapter): Promise<void> {
  if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
  await page.locator(a.part).first().waitFor({ state: "visible", timeout: 30_000 });
  await page
    .locator(`${a.part} :is(${a.item})`)
    .first()
    .waitFor({ state: "visible", timeout: 15_000 })
    .catch(() => {});
  await ndPause(page, 600);
}

const ndSwitcher = (a: Adapter) => `${a.part} :is(${a.switcher ?? "[data-kesai-switcher]"})`;

/** Where focus is: its text or name, and whether it is the selector given. */
const ndFocus = (page: Page, sel: string) =>
  page.evaluate((s) => {
    const el = document.activeElement as HTMLElement | null;
    return {
      on: !!el?.matches(s),
      tag: el?.tagName.toLowerCase() ?? null,
      name: (el?.getAttribute("aria-label") || el?.textContent || "").trim().slice(0, 40),
    };
  }, sel);

/** Tab from the page start, collecting the names of the items focus lands on. */
async function ndTabItems(page: Page, a: Adapter): Promise<string[]> {
  await page.mouse.move(2, 2);
  const reached: string[] = [];
  let inside = false;
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    const f = await page.evaluate(
      ({ p, item }) => {
        const el = document.activeElement as HTMLElement | null;
        return {
          inPart: !!el?.closest(p),
          item: el?.matches(`${p} :is(${item})`)
            ? (el.getAttribute("aria-label") || el.textContent || "").trim()
            : null,
        };
      },
      { p: a.part, item: a.item },
    );
    if (f.inPart) inside = true;
    else if (inside) break;
    if (f.item && !reached.includes(f.item)) reached.push(f.item);
  }
  return reached;
}

export const DRAWER_CHECKS: Record<string, Check> = {
  async "nav-landmark"(page, a) {
    await ndArrive(page, a);
    const info = await page.evaluate((p) => {
      const part = document.querySelector(p);
      const nav =
        part?.closest('nav, [role="navigation"]') ??
        part?.querySelector('nav, [role="navigation"]') ??
        null;
      const label = nav?.getAttribute("aria-label") ?? "";
      const by = nav?.getAttribute("aria-labelledby");
      const labelled = by ? (document.getElementById(by)?.textContent ?? "").trim() : "";
      return { landmark: !!nav, name: label || labelled };
    }, a.part);
    const pass = info.landmark && !!info.name;
    return pass
      ? { pass, observed: info }
      : {
          pass,
          note: info.landmark
            ? "the drawer is a navigation landmark with no accessible name"
            : "the drawer is not a navigation landmark (no nav element or role): a screen reader can't jump to it",
          observed: info,
        };
  },

  async "current-page-marked"(page, a) {
    await ndArrive(page, a);
    const marked = await page.evaluate(
      ({ p, item }) =>
        [...document.querySelectorAll(`${p} :is(${item})`)]
          .filter((el) => {
            const v = el.getAttribute("aria-current");
            return v && v !== "false";
          })
          .map((el) => (el.getAttribute("aria-label") || el.textContent || "").trim()),
      { p: a.part, item: a.item },
    );
    const pass = marked.length === 1;
    return pass
      ? { pass, observed: { marked } }
      : {
          pass,
          note: `${marked.length} links carry aria-current; the current page should be exactly one`,
          observed: { marked },
        };
  },

  async "nav-links-reachable"(page, a) {
    await ndArrive(page, a);
    const items = await page.evaluate(
      ({ p, item }) =>
        [...document.querySelectorAll<HTMLElement>(`${p} :is(${item})`)]
          .filter((el) => el.getClientRects().length > 0)
          .map((el) => (el.getAttribute("aria-label") || el.textContent || "").trim()),
      { p: a.part, item: a.item },
    );
    const reached = await ndTabItems(page, a);
    const missed = items.filter((n) => !reached.includes(n));
    const pass = items.length > 0 && missed.length === 0;
    return pass
      ? { pass, observed: { reached } }
      : {
          pass,
          note: `Tab reached ${reached.length} of ${items.length} links (missed ${missed.slice(0, 3).join(", ")})`,
          observed: { items, reached },
        };
  },

  async "enter-follows-link"(page, a) {
    await ndArrive(page, a);
    // The second page link: the first is the current page.
    const link = page.locator(a.part).first().locator(`:is(${a.item}):not([aria-expanded])`).nth(1);
    if (!(await link.count())) return { pass: false, note: "the drawer has no second link" };
    const name = ((await link.textContent()) ?? "").trim();
    await page.evaluate(() => {
      const w = window as unknown as { __kesaiNav: number };
      w.__kesaiNav = 0;
      document.addEventListener("kesai:run", () => {
        w.__kesaiNav++;
      });
    });
    const url = page.url();
    await link.focus();
    await page.keyboard.press("Enter");
    await ndPause(page, 1200);
    const runs = await page
      .evaluate(() => (window as unknown as { __kesaiNav?: number }).__kesaiNav ?? 0)
      .catch(() => 0);
    const moved = page.url() !== url;
    const pass = moved || runs > 0;
    const observed = { name, moved, runs, url: page.url() };
    return pass
      ? { pass, observed }
      : { pass, note: `Enter on "${name}" neither navigated nor fired kesai:run`, observed };
  },

  async "group-expands"(page, a) {
    await ndArrive(page, a);
    const first = page.locator(`${a.part} :is(${a.item})[aria-expanded="false"]`).first();
    if (!(await first.count())) return { pass: false, note: "the drawer has no collapsed group" };
    // Pin this toggle: a plain [aria-expanded="false"] locator would move on to the next group.
    await first.evaluate((el) => el.setAttribute("data-kesai-verify-group", ""));
    const toggle = page.locator("[data-kesai-verify-group]").first();
    const name = ((await toggle.textContent()) ?? "").trim();
    const count = () =>
      page.evaluate(
        ({ p, item }) =>
          [...document.querySelectorAll(`${p} :is(${item})`)].filter(
            (el) => el.getClientRects().length > 0,
          ).length,
        { p: a.part, item: a.item },
      );
    const before = await count();
    await toggle.focus();
    await page.keyboard.press("Enter");
    await ndPause(page, 700);
    const expanded = await toggle.getAttribute("aria-expanded");
    const after = await count();
    await page.keyboard.press("Enter");
    await ndPause(page, 700);
    const collapsed = await toggle.getAttribute("aria-expanded");
    const pass = expanded === "true" && after > before && collapsed === "false";
    const observed = { name, before, after, expanded, collapsed };
    return pass
      ? { pass, observed }
      : {
          pass,
          note: `Enter on "${name}": aria-expanded ${expanded}, links ${before} → ${after}, again → ${collapsed}`,
          observed,
        };
  },

  async "switcher-opens"(page, a) {
    await ndArrive(page, a);
    const sel = ndSwitcher(a);
    const sw = page.locator(sel).first();
    if (!(await sw.count())) return { pass: false, note: "the drawer has no workspace switcher" };
    await sw.focus();
    await page.keyboard.press("Enter");
    await ndPause(page, 700);
    const opened = await sw.getAttribute("aria-expanded");
    const menu = await page
      .locator('[role="menu"], [role="listbox"], [role="dialog"]')
      .first()
      .isVisible()
      .catch(() => false);
    await page.keyboard.press("Escape");
    await ndPause(page, 700);
    const closed = await sw.getAttribute("aria-expanded");
    const back = await ndFocus(page, sel);
    const pass = opened === "true" && closed !== "true" && back.on;
    const observed = { opened, menu, closed, focus: back };
    return pass
      ? { pass, observed }
      : {
          pass,
          note:
            opened !== "true"
              ? "Enter on the workspace switcher didn't open it"
              : closed === "true"
                ? "Escape didn't close the workspace menu"
                : `after Escape focus was on ${back.tag} "${back.name}", not the switcher`,
          observed,
        };
  },

  async "controls-named"(page, a) {
    await ndArrive(page, a);
    const unnamed = await page.evaluate((p) => {
      const part = document.querySelector(p);
      const els = [
        ...(part?.querySelectorAll<HTMLElement>(
          'a[href], button, [role="button"], [role="separator"][tabindex]',
        ) ?? []),
      ].filter((el) => el.getClientRects().length > 0);
      const name = (el: HTMLElement) => {
        const by = el.getAttribute("aria-labelledby");
        return (
          el.getAttribute("aria-label") ||
          (by ? document.getElementById(by)?.textContent : "") ||
          el.getAttribute("title") ||
          el.textContent ||
          ""
        ).trim();
      };
      return {
        total: els.length,
        unnamed: els.filter((el) => !name(el)).map((el) => el.outerHTML.slice(0, 80)),
      };
    }, a.part);
    const pass = unnamed.total > 0 && unnamed.unnamed.length === 0;
    return pass
      ? { pass, observed: unnamed }
      : {
          pass,
          note: `${unnamed.unnamed.length} of ${unnamed.total} controls have no accessible name`,
          observed: unnamed,
        };
  },
};

Object.assign(CHECKS, DRAWER_CHECKS);
