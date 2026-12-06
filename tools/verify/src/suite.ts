/**
 * The behaviour suite: one function per keyboard check, driven only through an `Adapter` of
 * selectors. This file is the single source of the checks. The CLI imports it, and `generate.ts`
 * inlines it verbatim into the portable Playwright spec that ships in each kit. That's why it
 * imports nothing but Playwright's `Page` type.
 *
 * Every check starts from a freshly loaded page, so a failure in one never leaks into the next.
 */
import type { Page } from "playwright";

/** How the suite finds the part. The defaults are the hook attributes a Kesai kit emits. */
export interface Adapter {
  /** The part's root while it is open. */
  part: string;
  /** Where focus is before the part opens; it must come back here on Escape. */
  trigger: string;
  /**
   * Keys that open the part with focus on the trigger, e.g. "ControlOrMeta+k". Empty: the
   * trigger's `data-kesai-open-key`, or Enter (keyboard activation of the trigger itself).
   */
  openKey: string;
  /** The part's search field, if it has one (a command menu does; a dialog may not). */
  input: string;
  /** Every row. */
  item: string;
  /** The highlighted row. */
  highlighted: string;
  /** A collapsible section's toggle (has aria-expanded); drives the "open" state. */
  expand: string;
  /** Something visible once the page is ready, before the part is opened. */
  ready?: string;
  /** On a phone, when it differs: what to tap to open the part, and the part's root. */
  phoneTrigger?: string;
  phonePart?: string;
}

/** The hooks agreed with the kits (tools/kits): what `@kesai/verify` looks for by default. */
export const KIT_ADAPTER: Adapter = {
  part: "[data-kesai-part]:not([hidden])",
  trigger: "[data-kesai-trigger]",
  openKey: "",
  input: "[data-kesai-input]",
  item: "[data-kesai-item]",
  highlighted:
    '[data-kesai-item][data-highlighted]:not([data-highlighted="false"]), [data-kesai-item][aria-selected="true"], [data-kesai-item][data-selected="true"]',
  expand: '[data-kesai-expand][aria-expanded="false"]',
};

export interface CheckResult {
  id: string;
  pass: boolean;
  note?: string;
  observed?: unknown;
}

export type Check = (page: Page, a: Adapter) => Promise<Omit<CheckResult, "id">>;

const wait = (page: Page, ms: number) => page.waitForTimeout(ms);

async function visible(page: Page, selector: string): Promise<boolean> {
  return page
    .locator(selector)
    .first()
    .isVisible()
    .catch(() => false);
}

export interface Opened {
  /** The keys that opened it. */
  key: string;
  /** Whether the open part has a search field. */
  hasInput: boolean;
}

/** Focus the trigger and open the part with the keyboard. */
export async function openPart(page: Page, a: Adapter): Promise<Opened> {
  if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
  const trigger = page.locator(a.trigger).first();
  await trigger.waitFor({ state: "visible", timeout: 30_000 });
  // Open = its search field or its rows are showing (some products keep a closed panel mounted).
  if ((await visible(page, a.input)) || (await visible(page, `${a.part} ${a.item}`))) {
    throw new Error("The part is already open on load; give a URL where it starts closed");
  }
  await trigger.focus();
  const key = a.openKey || (await trigger.getAttribute("data-kesai-open-key")) || "Enter";
  await page.keyboard.press(key);
  await page.locator(a.part).first().waitFor({ state: "visible", timeout: 10_000 });
  const hasInput = await page
    .locator(a.input)
    .first()
    .waitFor({ state: "visible", timeout: 1_500 })
    .then(() => true)
    .catch(() => false);
  await wait(page, 500);
  return { key, hasInput };
}

/** Open: the search field is showing, or (no search field) the part is. */
const isOpen = (page: Page, a: Adapter, o: Opened) => visible(page, o.hasInput ? a.input : a.part);

/** What has focus, described for a note. */
export function describeFocus(page: Page, a: Adapter) {
  return page.evaluate(
    ({ part, trigger }) => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body)
        return { tag: "body", name: "", inPart: false, isTrigger: false };
      const name = (
        el.getAttribute("aria-label") ??
        el.getAttribute("placeholder") ??
        el.textContent ??
        ""
      )
        .trim()
        .replace(/\s+/g, " ")
        .slice(0, 60);
      return {
        tag: el.tagName.toLowerCase(),
        name,
        inPart: !!el.closest(part),
        isTrigger: el === document.querySelector(trigger),
      };
    },
    { part: a.part, trigger: a.trigger },
  );
}

const highlightedLabel = (page: Page, a: Adapter) =>
  page
    .locator(`${a.part} :is(${a.highlighted})`)
    .first()
    .evaluate(
      // biome-ignore lint/performance/useDomNodeTextContent: the rendered label, split on line breaks
      (el) => ((el as HTMLElement).innerText || el.textContent || "").trim().split("\n")[0] ?? "",
    )
    .catch(() => "");

/** Does the focused element show a focus indicator (outline or box-shadow) right now? */
const focusRing = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return null;
    const cs = getComputedStyle(el);
    const outline = cs.outlineStyle !== "none" && Number.parseFloat(cs.outlineWidth) > 0;
    const shadow = cs.boxShadow !== "none" && cs.boxShadow !== "";
    return {
      outline: `${cs.outlineStyle} ${cs.outlineWidth}`,
      boxShadow: cs.boxShadow,
      visible: outline || shadow,
    };
  });

/** Text of the page outside the part: changes when running an item does something to the page. */
const outsideText = (page: Page, a: Adapter) =>
  page.evaluate((part) => {
    const clone = document.body.cloneNode(true) as HTMLElement;
    for (const el of clone.querySelectorAll(part)) el.remove();
    return clone.textContent?.replace(/\s+/g, " ").trim() ?? "";
  }, a.part);

export const CHECKS: Record<string, Check> = {
  async "open-focuses-input"(page, a) {
    const o = await openPart(page, a);
    const inInput = await page.evaluate((sel) => !!document.activeElement?.matches(sel), a.input);
    const f = await describeFocus(page, a);
    // A part without a search field: focus must move inside it.
    const pass = o.hasInput ? inInput : f.inPart;
    const where = o.hasInput ? "the search field" : "the part";
    return pass
      ? { pass, observed: f }
      : {
          pass,
          note: `After ${o.key}, focus was on ${f.tag} "${f.name}", not ${where}`,
          observed: f,
        };
  },

  async "arrow-down-moves"(page, a) {
    await openPart(page, a);
    const from = await highlightedLabel(page, a);
    await page.keyboard.press("ArrowDown");
    await wait(page, 200);
    const to = await highlightedLabel(page, a);
    const pass = !!from && !!to && from !== to;
    return pass
      ? { pass, observed: { from, to } }
      : {
          pass,
          note: from ? `The highlight stayed on "${from}"` : "No row was highlighted after opening",
          observed: { from, to },
        };
  },

  async "arrow-up-moves"(page, a) {
    await openPart(page, a);
    const first = await highlightedLabel(page, a);
    await page.keyboard.press("ArrowDown");
    await wait(page, 200);
    await page.keyboard.press("ArrowUp");
    await wait(page, 200);
    const back = await highlightedLabel(page, a);
    const pass = !!first && back === first;
    return pass
      ? { pass, observed: { now: back } }
      : {
          pass,
          note: `After Down then Up the highlight is on "${back}", not "${first}"`,
          observed: { first, back },
        };
  },

  async "highlight-announced"(page, a) {
    await openPart(page, a);
    await page.keyboard.press("ArrowDown");
    await wait(page, 200);
    const o = await page.evaluate(
      ({ input, hl, part }) => {
        const i = document.querySelector(`${part} ${input}`) ?? document.querySelector(input);
        const h = document.querySelector(`${part} :is(${hl})`);
        return {
          activeDescendant: i?.getAttribute("aria-activedescendant") ?? null,
          highlightedId: h?.id || null,
          highlightedRole: h?.getAttribute("role") ?? null,
          highlightedAriaSelected: h?.getAttribute("aria-selected") ?? null,
          focusOnHighlighted: !!h && document.activeElement === h,
        };
      },
      { input: a.input, hl: a.highlighted, part: a.part },
    );
    const pass =
      o.focusOnHighlighted ||
      (!!o.activeDescendant && o.activeDescendant === o.highlightedId) ||
      (o.highlightedAriaSelected === "true" && o.highlightedRole === "option");
    return pass
      ? { pass, observed: o }
      : {
          pass,
          note: "Focus stays in the input with no aria-activedescendant pointing at the highlighted row, and the row is not a selected option; the highlight is visual only",
          observed: o,
        };
  },

  async "enter-runs"(page, a) {
    await openPart(page, a);
    await page.evaluate(() => {
      const w = window as unknown as { __kesaiRuns: string[] };
      w.__kesaiRuns = [];
      document.addEventListener("kesai:run", (e) => {
        w.__kesaiRuns.push(String((e as CustomEvent).detail?.value ?? ""));
      });
    });
    await page.keyboard.press("ArrowDown");
    await wait(page, 200);
    const target = await highlightedLabel(page, a);
    const urlBefore = page.url();
    const textBefore = await outsideText(page, a);
    await page.keyboard.press("Enter");
    await wait(page, 1500);
    const runs = await page.evaluate(
      () => (window as unknown as { __kesaiRuns?: string[] }).__kesaiRuns ?? [],
    );
    const urlAfter = page.url();
    const pageChanged = (await outsideText(page, a)) !== textBefore;
    const pass = !!target && (runs.length > 0 || urlAfter !== urlBefore || pageChanged);
    const observed = { highlighted: target, runs, urlBefore, urlAfter, pageChanged };
    return pass
      ? { pass, observed }
      : {
          pass,
          note: `Enter on "${target}" fired no kesai:run event and changed neither the URL nor the page`,
          observed,
        };
  },

  async "escape-closes"(page, a) {
    const o = await openPart(page, a);
    await page.keyboard.press("Escape");
    await wait(page, 900);
    const closed = !(await isOpen(page, a, o));
    return closed ? { pass: true } : { pass: false, note: "The part stayed open after Escape" };
  },

  async "escape-restores-focus"(page, a) {
    const o = await openPart(page, a);
    await page.keyboard.press("Escape");
    await wait(page, 900);
    const f = await describeFocus(page, a);
    return f.isTrigger
      ? { pass: true, observed: f }
      : {
          pass: false,
          note: `Focus was on the trigger before ${o.key}; after Escape it went to ${f.tag === "body" ? "the document body" : `${f.tag} "${f.name}"`}`,
          observed: f,
        };
  },

  async "tab-reaches-all"(page, a) {
    await openPart(page, a);
    const tabbable = await page.evaluate((part) => {
      const root = document.querySelector(part);
      if (!root) return 0;
      const els = root.querySelectorAll<HTMLElement>(
        'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      return [...els].filter(
        (el) =>
          el.tabIndex >= 0 && !(el as HTMLButtonElement).disabled && el.getClientRects().length > 0,
      ).length;
    }, a.part);
    const seen = new Set<string>();
    let reached = 1; // the search field holds focus on open
    for (let i = 0; i < tabbable + 3; i++) {
      await page.keyboard.press("Tab");
      await wait(page, 120);
      const where = await page.evaluate((part) => {
        const el = document.activeElement as HTMLElement | null;
        if (!el?.closest(part)) return null;
        // An identity for the element that survives across evaluations.
        if (!el.dataset.kesaiVerifyId)
          el.dataset.kesaiVerifyId = Math.random().toString(36).slice(2);
        return el.dataset.kesaiVerifyId;
      }, a.part);
      if (!where) break;
      if (seen.has(where)) break; // a trap that cycled: every stop has been visited
      seen.add(where);
      reached = Math.max(reached, seen.size);
    }
    const pass = reached >= tabbable - 1;
    const observed = { tabbable, reached };
    return pass
      ? { pass, observed }
      : {
          pass,
          note: `Tab left the part after ${reached} of ${tabbable} focusable controls`,
          observed,
        };
  },

  async "focus-trapped"(page, a) {
    await openPart(page, a);
    const left: string[] = [];
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press(i % 5 === 4 ? "Shift+Tab" : "Tab");
      await wait(page, 100);
      const f = await describeFocus(page, a);
      if (!f.inPart) left.push(`${f.tag} "${f.name}"`);
    }
    return left.length === 0
      ? { pass: true }
      : {
          pass: false,
          note: `Tab left the part ${left.length} times out of 25, e.g. to ${left[0]}`,
          observed: left.slice(0, 5),
        };
  },

  async "focus-visible"(page, a) {
    await openPart(page, a);
    const stops: { name: string; visible: boolean }[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      await wait(page, 120);
      const f = await describeFocus(page, a);
      if (!f.inPart) break;
      const key = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        if (!el.dataset.kesaiVerifyId)
          el.dataset.kesaiVerifyId = Math.random().toString(36).slice(2);
        return el.dataset.kesaiVerifyId;
      });
      if (seen.has(key)) break;
      seen.add(key);
      stops.push({ name: `${f.tag} "${f.name}"`, visible: !!(await focusRing(page))?.visible });
    }
    const ringless = stops.filter((s) => !s.visible);
    const pass = stops.length > 0 && ringless.length === 0;
    if (pass) return { pass, observed: stops };
    return {
      pass,
      note:
        stops.length === 0
          ? "Tab never landed on a control inside the part"
          : `${ringless.length} of ${stops.length} Tab stops show neither an outline nor a box-shadow (${ringless
              .slice(0, 3)
              .map((s) => s.name)
              .join(", ")})`,
      observed: stops,
    };
  },
};

// A part without a search field ("opening moves focus into the dialog") is the same check.
CHECKS["open-moves-focus"] = CHECKS["open-focuses-input"] as Check;

/** Run one check on a fresh load of `url`. `prepare` runs before each navigation (themes, auth). */
export async function runCheck(
  page: Page,
  url: string,
  id: string,
  a: Adapter,
): Promise<CheckResult> {
  const check = CHECKS[id];
  if (!check) return { id, pass: false, note: `No automated check exists for "${id}"` };
  try {
    await page.goto(url, { waitUntil: "load", timeout: 60_000 });
    return { id, ...(await check(page, a)) };
  } catch (err) {
    const msg = err instanceof Error ? err.message.split("\n")[0] : String(err);
    return { id, pass: false, note: `The check could not run: ${msg}`.slice(0, 200) };
  }
}
