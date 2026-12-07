// Shared pieces of the Medusa part specs: the seed's record ids (looked up in the local database,
// so a re-seed keeps the specs working), and small keyboard helpers the checks share.
import { execFileSync } from "node:child_process";
import type { Page } from "playwright";
import { type Adapter, CHECKS } from "../../../../verify/src/suite.ts";
import "../../../../verify/src/commandbar.ts";
import "../../../../verify/src/sidebar.ts";
import "../../../../verify/src/toolbar.ts";
import { activeInfo } from "../../../src/partrun.ts";

/** One value from the local `medusa` database in kesai-pg (loopback, the seed's own records). */
function one(sql: string): string {
  const out = execFileSync(
    "docker",
    ["exec", "kesai-pg", "psql", "-U", "postgres", "-d", "medusa", "-tAc", sql],
    { encoding: "utf8" },
  ).trim();
  if (!out) throw new Error(`no row for: ${sql}`);
  return out.split("\n")[0] as string;
}

/** Ashby Tea Towel: 12 variants (Colour × Pack), so its variant table pages. */
export const productId = () => one("select id from product where handle = 'ashby-tea-towel'");
/** The Linen collection: seven products, so its table has rows to select. */
export const collectionId = () => one("select id from product_collection where handle = 'linen'");
/** Order #1: paid, shipped and delivered, so its activity has every kind of event. */
export const orderId = () => one('select id from "order" where display_id = 1');

export const pause = (page: Page, ms: number) => page.waitForTimeout(ms);

/** True when the focused element shows an outline or a non-empty box-shadow ring. */
export const ring = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return false;
    const cs = getComputedStyle(el);
    const shadow = cs.boxShadow
      .split(/,(?![^(]*\))/)
      .some((s) => !/^\s*(none|rgba\(0, 0, 0, 0\))/.test(s) && /\dpx/.test(s));
    return (cs.outlineStyle !== "none" && cs.outlineWidth !== "0px") || shadow;
  });

/** Is focus inside the element `sel`? */
export const focusIn = (page: Page, sel: string) =>
  page.evaluate((s) => !!document.querySelector(s)?.contains(document.activeElement), sel);

/** What has focus, as `tag "name"` for a note. */
export async function where(page: Page): Promise<string> {
  const a = await activeInfo(page);
  return a.tag === "body" ? "the page body" : `${a.tag} "${a.name}"`;
}

/** The accessible name of `sel`: aria-label, else the text of what aria-labelledby points at. */
export const nameOf = (page: Page, sel: string) =>
  page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return { role: null, name: null };
    const by = el.getAttribute("aria-labelledby");
    const name =
      el.getAttribute("aria-label") ??
      (by
        ? by
            .split(/\s+/)
            .map((id) => document.getElementById(id)?.textContent ?? "")
            .join(" ")
            .trim()
        : null);
    return { role: el.getAttribute("role"), name: name || null };
  }, sel);

/** Press Tab up to `max` times, recording each stop; returns the stops and whether one left `sel`. */
export async function tabAround(page: Page, sel: string, keys: string[]) {
  const seen: string[] = [];
  const out: string[] = [];
  for (const k of keys) {
    await page.keyboard.press(k);
    await pause(page, 120);
    const w = await where(page);
    seen.push(w);
    if (!(await focusIn(page, sel))) out.push(`${k} → ${w}`);
  }
  return { seen, out };
}

/**
 * One of @kesai/verify's behaviour checks, run on the original through `adapter`: the capture and
 * a kit are then judged by the same script.
 */
export function suiteCheck(id: string, adapter: Adapter) {
  return async (page: Page) => {
    const check = CHECKS[id];
    if (!check) throw new Error(`verify has no check "${id}"`);
    const r = await check(page, adapter);
    return { pass: r.pass, note: r.note, observed: r.observed };
  };
}
