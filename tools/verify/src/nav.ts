/**
 * A navigation list's behaviour checks (Cal.com's event-type section nav: a column of links, one
 * of them the current page), beside the suite like `toolbar.ts`. Loading it adds them to the
 * suite's `CHECKS`. `generate.ts` inlines it after `suite.ts` in the portable spec of a part that
 * has one of them, so it imports only from the suite and Playwright's `Page` type, and its
 * top-level names differ from the suite's and the other modules'.
 *
 * A navigation list is a standing part: on the page from load, no trigger. Kit hooks:
 * `data-kesai-part` on the list (or its `<nav>`), `data-kesai-item` on every link. The current
 * link carries `aria-current="page"`.
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check, describeFocus } from "./suite.ts";

const nvPause = (page: Page, ms: number) => page.waitForTimeout(ms);

async function nvReady(page: Page, a: Adapter) {
  if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
  await page
    .locator(`${a.part} ${a.item}`)
    .first()
    .waitFor({ state: "visible", timeout: 30_000 });
  await nvPause(page, 300);
}

/** The links, in DOM order, with their names and whether one has focus. */
const nvLinks = (page: Page, a: Adapter) =>
  page.evaluate(
    ({ part, item }) => {
      const root = document.querySelector(part);
      const text = (s: string | null | undefined) => (s ?? "").trim().replace(/\s+/g, " ");
      return [...(root?.querySelectorAll<HTMLElement>(item) ?? [])].map((el) => {
        const link = el.matches("a, button, [tabindex]")
          ? el
          : (el.querySelector<HTMLElement>("a, button, [tabindex]") ?? el);
        const byId = (link.getAttribute("aria-labelledby") ?? "")
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent ?? "")
          .join(" ");
        return {
          name: text(link.getAttribute("aria-label")) || text(byId) || text(link.textContent),
          current: link.getAttribute("aria-current"),
          focused: document.activeElement === link,
        };
      });
    },
    { part: a.part, item: a.item },
  );

/** Tab from the page start until a link of the part has focus; its index, or -1. */
async function nvTabIn(page: Page, a: Adapter): Promise<number> {
  await page.mouse.move(2, 2);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  for (let i = 0; i < 60; i++) {
    const at = (await nvLinks(page, a)).findIndex((l) => l.focused);
    if (at >= 0) return at;
    await page.keyboard.press("Tab");
    await nvPause(page, 40);
  }
  return -1;
}

/** The focused element's outline and box-shadow, to compare with the same element at rest. */
const nvRing = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el) return null;
    const cs = getComputedStyle(el);
    return {
      outline: cs.outlineStyle !== "none" ? `${cs.outlineWidth} ${cs.outlineColor}` : "",
      shadow: cs.boxShadow === "none" ? "" : cs.boxShadow,
    };
  });

export const NAV_CHECKS: Record<string, Check> = {
  async "nav-named"(page, a) {
    await nvReady(page, a);
    const o = await page.evaluate((part) => {
      const root = document.querySelector(part);
      const nav = root?.closest('nav, [role="navigation"]') ?? root?.querySelector("nav");
      const by = (nav?.getAttribute("aria-labelledby") ?? "")
        .split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent ?? "")
        .join(" ")
        .trim();
      return { nav: !!nav, name: nav?.getAttribute("aria-label") ?? by };
    }, a.part);
    const generic = /^(tabs|navigation|nav|menu)$/i.test(o.name.trim());
    const pass = o.nav && !!o.name && !generic;
    return pass
      ? { pass, observed: o }
      : {
          pass,
          note: !o.nav
            ? "The links are not in a <nav> landmark"
            : o.name
              ? `The <nav> is named "${o.name}", which says nothing about what it navigates`
              : "The <nav> has no name",
          observed: o,
        };
  },

  async "current-page-exposed"(page, a) {
    await nvReady(page, a);
    const links = await nvLinks(page, a);
    const current = links.filter((l) => l.current && l.current !== "false");
    const pass = current.length === 1;
    return pass
      ? { pass, observed: { current: current[0]?.name } }
      : {
          pass,
          note: current.length
            ? `${current.length} links are marked current`
            : "No link carries aria-current, so the current section is shown by colour only",
          observed: { links: links.map((l) => `${l.name} ${l.current ?? ""}`) },
        };
  },

  async "links-named"(page, a) {
    await nvReady(page, a);
    const links = await nvLinks(page, a);
    const nameless = links.filter((l) => !l.name);
    const pass = links.length > 0 && nameless.length === 0;
    return pass
      ? { pass, observed: links.map((l) => l.name) }
      : { pass, note: `${nameless.length} of ${links.length} links have no name` };
  },

  async "links-tab-order"(page, a) {
    await nvReady(page, a);
    const n = (await nvLinks(page, a)).length;
    const first = await nvTabIn(page, a);
    if (first < 0) return { pass: false, note: "Tab never reached a link in 60 presses" };
    const order = [first];
    for (let i = 1; i < n; i++) {
      await page.keyboard.press("Tab");
      await nvPause(page, 60);
      order.push((await nvLinks(page, a)).findIndex((l) => l.focused));
    }
    const pass = order.every((v, i) => v === i);
    if (pass) return { pass, observed: { order } };
    const f = await describeFocus(page, a);
    return {
      pass,
      note: `Tab visited links ${order.join(", ")} (last on ${f.tag} "${f.name}"), not each in order`,
      observed: { order },
    };
  },

  async "link-focus-visible"(page, a) {
    await nvReady(page, a);
    const at = await nvTabIn(page, a);
    if (at < 0) return { pass: false, note: "Tab never reached a link in 60 presses" };
    const focused = await nvRing(page);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await nvPause(page, 150);
    const links = page.locator(`${a.part} ${a.item}`);
    const rest = await links.nth(at).evaluate((el) => {
      const link = el.matches("a, button, [tabindex]")
        ? el
        : (el.querySelector("a, button, [tabindex]") ?? el);
      const cs = getComputedStyle(link);
      return {
        outline: cs.outlineStyle !== "none" ? `${cs.outlineWidth} ${cs.outlineColor}` : "",
        shadow: cs.boxShadow === "none" ? "" : cs.boxShadow,
      };
    });
    const visible = (s: { outline: string; shadow: string } | null) =>
      !!s && (!!s.outline && !/^0px/.test(s.outline) ? true : /\dpx/.test(s.shadow));
    const pass =
      !!focused &&
      visible(focused) &&
      (focused.outline !== rest.outline || focused.shadow !== rest.shadow);
    return pass
      ? { pass, observed: { focused, rest } }
      : {
          pass,
          note: "The focused link gains no outline or box-shadow",
          observed: { focused, rest },
        };
  },
};

Object.assign(CHECKS, NAV_CHECKS);
