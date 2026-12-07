/**
 * A sidebar navigation's behaviour checks (Medusa's), beside the suite like `toolbar.ts`. Loading
 * it adds them to the suite's `CHECKS`. `generate.ts` inlines it after `suite.ts` in the portable
 * spec of a part that has one of them, so it imports only from the suite and Playwright's `Page`
 * type, and its top-level names differ from the suite's and the other modules'.
 *
 * The sidebar is a standing part: on the page from load, nothing opens it. Kit hooks: the
 * suite's. `data-kesai-part` on the sidebar, `data-kesai-item` on every destination link, and no
 * `data-kesai-trigger`. The current page's link is the one with `aria-current="page"`.
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check, describeFocus } from "./suite.ts";

const sbPause = (page: Page, ms: number) => page.waitForTimeout(ms);

/** Wait for the page, then for the sidebar. */
async function sbReady(page: Page, a: Adapter) {
  if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
  await page.locator(a.part).first().waitFor({ state: "visible", timeout: 30_000 });
  await sbPause(page, 300);
}

/** The visible destination links in the sidebar, by name. */
const sbLinks = (page: Page, a: Adapter) =>
  page.evaluate(
    ({ part, item }) =>
      [...(document.querySelector(part)?.querySelectorAll<HTMLElement>(item) ?? [])]
        .filter(
          (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden",
        )
        .map((el, i) => {
          el.dataset.kesaiNavId ||= String(i);
          return {
            id: el.dataset.kesaiNavId,
            name: (el.getAttribute("aria-label") ?? el.textContent ?? "")
              .trim()
              .replace(/\s+/g, " "),
            current: el.getAttribute("aria-current"),
          };
        }),
    { part: a.part, item: a.item },
  );

export const SIDEBAR_CHECKS: Record<string, Check> = {
  async "sidebar-named"(page, a) {
    await sbReady(page, a);
    const o = await page.evaluate((part) => {
      const root = document.querySelector(part);
      const navs = [
        ...(root?.matches('nav, [role="navigation"]') ? [root] : []),
        ...(root?.querySelectorAll('nav, [role="navigation"]') ?? []),
      ];
      const nameOf = (el: Element) => {
        const by = el.getAttribute("aria-labelledby");
        const fromIds = (by ?? "")
          .split(/\s+/)
          .filter(Boolean)
          .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
          .join(" ")
          .trim();
        return fromIds || el.getAttribute("aria-label")?.trim() || "";
      };
      return {
        landmarks: navs.length,
        names: navs.map(nameOf),
        pageLandmarks: document.querySelectorAll('nav, [role="navigation"]').length,
      };
    }, a.part);
    if (o.landmarks === 0)
      return { pass: false, note: "The sidebar has no navigation landmark (nav)", observed: o };
    // One navigation landmark on the page may go unnamed; with several, each needs a name.
    const unnamed = o.names.filter((n) => !n).length;
    return unnamed === 0 || o.pageLandmarks === 1
      ? { pass: true, observed: o }
      : {
          pass: false,
          note: `${unnamed} of the sidebar's ${o.landmarks} navigation landmarks have no name, beside ${o.pageLandmarks - o.landmarks} other on the page`,
          observed: o,
        };
  },

  async "sidebar-current-exposed"(page, a) {
    await sbReady(page, a);
    const links = await sbLinks(page, a);
    const current = links.filter((l) => l.current === "page" || l.current === "true");
    return current.length > 0
      ? { pass: true, observed: { current: current.map((l) => l.name) } }
      : {
          pass: false,
          note: "No link in the sidebar has aria-current, so the current page is shown by colour only",
          observed: { links: links.map((l) => l.name) },
        };
  },

  async "links-reachable"(page, a) {
    await sbReady(page, a);
    const links = await sbLinks(page, a);
    const reached = new Set<string>();
    let entered = false;
    for (let i = 0; i < links.length + 30; i++) {
      await page.keyboard.press("Tab");
      await sbPause(page, 60);
      const id = await page.evaluate(
        (item) =>
          (document.activeElement?.closest(item) as HTMLElement | null)?.dataset.kesaiNavId ?? null,
        a.item,
      );
      const f = await describeFocus(page, a);
      if (f.inPart) entered = true;
      else if (entered) break;
      if (id) reached.add(id);
    }
    const missed = links.filter((l) => !reached.has(l.id));
    return links.length > 0 && missed.length === 0
      ? { pass: true, observed: { links: links.length } }
      : {
          pass: false,
          note:
            links.length === 0
              ? "The sidebar has no visible links"
              : `Tab never reached ${missed.length} of ${links.length} links (${missed
                  .slice(0, 3)
                  .map((m) => m.name)
                  .join(", ")})`,
          observed: { links: links.length, missed: missed.map((m) => m.name) },
        };
  },
};

Object.assign(CHECKS, SIDEBAR_CHECKS);
