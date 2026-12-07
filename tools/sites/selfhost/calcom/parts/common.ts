// Helpers shared by Cal.com's part specs (selfhost/calcom/parts/*.ts).
import type { Page } from "playwright";
import { activeInfo } from "../../../src/partrun.ts";

export const pause = (page: Page, ms = 150) => page.waitForTimeout(ms);

/** Focus is inside `sel`. */
export const focusIn = (page: Page, sel: string) =>
  page.evaluate((s) => !!document.querySelector(s)?.contains(document.activeElement), sel);

/** The focused element shows an outline or box-shadow (on itself or its parent). */
export const ring = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return false;
    for (const n of [el, el.parentElement]) {
      if (!n) continue;
      const cs = getComputedStyle(n);
      if (cs.outlineStyle !== "none" && Number.parseFloat(cs.outlineWidth) > 0) return true;
      if (cs.boxShadow && cs.boxShadow !== "none") return true;
    }
    return false;
  });

/** Press Tab until `pred` holds for the focused element (at most `max` presses). */
export async function tabUntil(page: Page, sel: string, max = 40): Promise<boolean> {
  for (let i = 0; i < max; i++) {
    if (await page.evaluate((s) => !!document.activeElement?.matches(s), sel)) return true;
    await page.keyboard.press("Tab");
    await pause(page, 60);
  }
  return page.evaluate((s) => !!document.activeElement?.matches(s), sel);
}

/** The accessible name of the focused element, as Chrome computes it. */
export async function focusedName(page: Page): Promise<string> {
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send("Accessibility.enable");
    const id = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return "";
      el.dataset.kesaiProbe = "1";
      return "1";
    });
    if (!id) return "";
    const doc = (await cdp.send("DOM.getDocument", { depth: 0 })) as { root: { nodeId: number } };
    const { nodeId } = (await cdp.send("DOM.querySelector", {
      nodeId: doc.root.nodeId,
      selector: '[data-kesai-probe="1"]',
    })) as { nodeId: number };
    const { nodes } = (await cdp.send("Accessibility.getPartialAXTree", {
      nodeId,
      fetchRelatives: false,
    })) as { nodes: { name?: { value: string } }[] };
    await page.evaluate(() => {
      for (const el of document.querySelectorAll("[data-kesai-probe]"))
        (el as HTMLElement).removeAttribute("data-kesai-probe");
    });
    return nodes[0]?.name?.value ?? "";
  } finally {
    await cdp.detach().catch(() => {});
  }
}

export { activeInfo };
