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
  /** The part stays mounted (and visible to Playwright) while closed; judge open by its contents. */
  mountedWhenClosed?: boolean;
  /**
   * Steps that make the trigger appear, once the page is ready: a click at a point, then keys.
   * Excalidraw shows its Stroke swatch only while shapes are selected (click the canvas, ⌘A).
   */
  before?: { click?: { x: number; y: number }; keys?: string[] };
  /**
   * A table: how a person puts keyboard focus on a cell, when a plain click doesn't. Click this,
   * then press the keys. Twenty opens a cell's editor on click: Escape, then Arrow Left.
   */
  focusCell?: { click: string; keys?: string[] };
  /** A navigation drawer's workspace switcher. Default: `[data-kesai-switcher]`. */
  switcher?: string;
  /** A board's columns (each holds its cards). Default: `[data-kesai-column]`. */
  column?: string;
  /**
   * The original opens only by pointer (its trigger takes no keyboard focus): states and checks
   * open it with a click. Never set for a kit, which must open from the keyboard.
   */
  clickOpen?: boolean;
  /**
   * The original saves what is chosen (a record's relation): abort its writes (GraphQL
   * mutations) so the checks change nothing on the instance. Never set for a kit.
   */
  blockWrites?: boolean;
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
  /** How it ran: a keyboard script, or an axe rule. */
  kind?: "keyboard" | "axe";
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

/** Is the part showing right now, before anything was opened? */
async function showing(page: Page, a: Adapter): Promise<boolean> {
  if (await visible(page, a.input)) return true;
  if (a.mountedWhenClosed) return visible(page, `${a.part} ${a.item}`);
  return visible(page, a.part);
}

/**
 * A page may load with the part already open (a demo that shows it straight away). Close it the
 * way a user would, Escape first, then the trigger's toggle, so every check starts from closed.
 */
export async function ensureClosed(page: Page, a: Adapter): Promise<void> {
  if (!(await showing(page, a))) return;
  await page.keyboard.press("Escape");
  await wait(page, 600);
  if (!(await showing(page, a))) return;
  await page.locator(a.trigger).first().click();
  await wait(page, 600);
  if (await showing(page, a)) {
    throw new Error(
      "The part is open on load and neither Escape nor its trigger closed it; give a URL where it starts closed",
    );
  }
}

/** The keys that open the part: the adapter's, the trigger's data-kesai-open-key, or Enter. */
async function openKeyOf(page: Page, a: Adapter): Promise<string> {
  const attr = await page.locator(a.trigger).first().getAttribute("data-kesai-open-key");
  return a.openKey || attr || "Enter";
}

async function afterOpen(page: Page, a: Adapter, key: string): Promise<Opened> {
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

/** Writes aborted per page under `blockWrites`: a save the original sent counts as a choice. */
const blockedWrites = new WeakMap<Page, { count: number }>();
const isWrite = (body: string) =>
  /^\s*mutation\b/m.test(body) || /"query"\s*:\s*"\s*mutation\b/.test(body);

/** The adapter's `before` steps, which make the trigger appear. */
export async function runBefore(page: Page, a: Adapter): Promise<void> {
  if (a.blockWrites && !blockedWrites.has(page)) {
    const blocked = { count: 0 };
    blockedWrites.set(page, blocked);
    await page.route("**/graphql", (route) => {
      if (!isWrite(route.request().postData() ?? "")) return route.continue();
      blocked.count++;
      return route.abort("blockedbyclient");
    });
  }
  if (a.before?.click) await page.mouse.click(a.before.click.x, a.before.click.y);
  for (const key of a.before?.keys ?? []) await page.keyboard.press(key);
}

/** Make sure the page is ready and the part closed, with the trigger on screen. */
async function prepare(page: Page, a: Adapter) {
  if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
  await runBefore(page, a);
  const trigger = page.locator(a.trigger).first();
  await trigger.waitFor({ state: "visible", timeout: 30_000 });
  await ensureClosed(page, a);
  return trigger;
}

/** Focus the trigger and open the part with the keyboard. */
export async function openPart(page: Page, a: Adapter): Promise<Opened> {
  const trigger = await prepare(page, a);
  if (a.clickOpen) {
    await trigger.click();
    return afterOpen(page, a, "a click");
  }
  await trigger.focus();
  const key = await openKeyOf(page, a);
  await page.keyboard.press(key);
  return afterOpen(page, a, key);
}

/** Tabbable controls inside the part, in DOM order (ids written to data-kesai-verify-id). */
const tabbables = (page: Page, a: Adapter) =>
  page.evaluate((part) => {
    const root = document.querySelector(part);
    if (!root) return [] as { id: string; name: string }[];
    const els = [
      ...root.querySelectorAll<HTMLElement>(
        'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])',
      ),
    ].filter(
      (el) =>
        el.tabIndex >= 0 && !(el as HTMLButtonElement).disabled && el.getClientRects().length > 0,
    );
    // Controls, not containers: a wrapper made focusable (a scroll area, a focus sink) that
    // holds other controls is not "the first control".
    const controls = els.filter((el) => !els.some((other) => other !== el && el.contains(other)));
    return controls.map((el) => {
      if (!el.dataset.kesaiVerifyId) el.dataset.kesaiVerifyId = Math.random().toString(36).slice(2);
      const name = (el.getAttribute("aria-label") ?? el.textContent ?? "")
        .trim()
        .replace(/\s+/g, " ");
      return { id: el.dataset.kesaiVerifyId, name: name.slice(0, 60) };
    });
  }, a.part);

const focusedId = (page: Page) =>
  page.evaluate(
    () => (document.activeElement as HTMLElement | null)?.dataset.kesaiVerifyId ?? null,
  );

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

/**
 * The focus-indicator styles of an element and its two nearest ancestors inside the part (a
 * focus ring may sit on a wrapper): outline and box-shadow. Compared focused vs unfocused, so a
 * resting shadow (a card) never counts as a focus ring.
 */
const ringStyles = (page: Page, part: string, id: string) =>
  page.evaluate(
    ({ part, id }) => {
      const el = document.querySelector<HTMLElement>(`[data-kesai-verify-id="${id}"]`);
      if (!el) return null;
      const chain: HTMLElement[] = [];
      for (let n: HTMLElement | null = el; n && chain.length < 3; n = n.parentElement) {
        chain.push(n);
        if (n.matches(part)) break;
      }
      return chain.map((n) => {
        const cs = getComputedStyle(n);
        const outline =
          cs.outlineStyle !== "none" && Number.parseFloat(cs.outlineWidth) > 0
            ? `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`
            : "none";
        // A ring on an element nobody can see (a radio at opacity 0, a 1 px visually hidden
        // input) is no indicator: it must be painted, at least 4×4 px.
        let opacity = 1;
        for (let x: Element | null = n; x; x = x.parentElement) {
          opacity *= Number.parseFloat(getComputedStyle(x).opacity || "1");
        }
        const r = n.getBoundingClientRect();
        const painted =
          opacity > 0.05 && cs.visibility !== "hidden" && r.width >= 4 && r.height >= 4;
        return { outline, boxShadow: cs.boxShadow || "none", painted };
      });
    },
    { part, id },
  );

type RingStyles = NonNullable<Awaited<ReturnType<typeof ringStyles>>>;

/**
 * A visible indicator appears on focus: an outline or box-shadow that differs from at rest, on an
 * element that is painted (not transparent, hidden or under 4×4 px).
 */
function ringAppears(rest: RingStyles | null, focused: RingStyles | null): boolean {
  if (!rest || !focused) return false;
  return focused.some((f, i) => {
    if (!f.painted) return false;
    const r = rest[i];
    const outline = f.outline !== "none" && f.outline !== r?.outline;
    const shadow = f.boxShadow !== "none" && f.boxShadow !== r?.boxShadow;
    return outline || shadow;
  });
}

/** Every tab stop inside the part, tagged with data-kesai-verify-id. */
const tabStops = (page: Page, a: Adapter) =>
  page.evaluate((part) => {
    const root = document.querySelector(part);
    if (!root) return [] as { id: string; name: string }[];
    return [
      ...root.querySelectorAll<HTMLElement>(
        'a[href], button, input, select, textarea, summary, [contenteditable="true"], [tabindex]',
      ),
    ]
      .filter((el) => {
        if (el.tabIndex < 0 || (el as HTMLButtonElement).disabled || el.closest("[inert]"))
          return false;
        if (el.getClientRects().length === 0) return false;
        return getComputedStyle(el).visibility !== "hidden";
      })
      .map((el) => {
        if (!el.dataset.kesaiVerifyId)
          el.dataset.kesaiVerifyId = Math.random().toString(36).slice(2);
        const name = (
          el.getAttribute("aria-label") ??
          el.getAttribute("placeholder") ??
          el.textContent ??
          ""
        )
          .trim()
          .replace(/\s+/g, " ");
        return {
          id: el.dataset.kesaiVerifyId,
          name: `${el.tagName.toLowerCase()} "${name.slice(0, 40)}"`,
        };
      });
  }, a.part);

/**
 * Text of the page outside the part: changes when running an item does something to the page.
 * The part is tagged when it is open, so it stays excluded once closed (a `hidden` part no longer
 * matches the adapter's selector, and its own text must not read as "the page changed").
 */
const tagPart = (page: Page, a: Adapter) =>
  page.evaluate((part) => {
    for (const el of document.querySelectorAll(part)) el.setAttribute("data-kesai-verify-part", "");
  }, a.part);

const outsideText = (page: Page) =>
  page.evaluate(() => {
    const clone = document.body.cloneNode(true) as HTMLElement;
    for (const el of clone.querySelectorAll("[data-kesai-verify-part], [data-kesai-part]"))
      el.remove();
    return clone.textContent?.replace(/\s+/g, " ").trim() ?? "";
  });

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
    const down = await highlightedLabel(page, a);
    await page.keyboard.press("ArrowUp");
    await wait(page, 200);
    const back = await highlightedLabel(page, a);
    // Up only counts once Down has moved: a highlight that never moves is not "moved back".
    const pass = !!first && down !== first && back === first;
    return pass
      ? { pass, observed: { now: back } }
      : {
          pass,
          note:
            down === first
              ? `The highlight never left "${first}", so Up had nothing to move back from`
              : `After Down then Up the highlight is on "${back}", not "${first}"`,
          observed: { first, down, back },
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
    await tagPart(page, a);
    const textBefore = await outsideText(page);
    const listShown = () => visible(page, `${a.part} :is(${a.item})`);
    const writesBefore = blockedWrites.get(page)?.count ?? 0;
    await page.keyboard.press("Enter");
    await wait(page, 1500);
    // A menu whose item opens a next step in place (a field's value input) stays open with the
    // list gone and the chosen item named: that ran it too.
    const partText = await page
      .locator(a.part)
      .first()
      .textContent({ timeout: 500 })
      .catch(() => null);
    const nextStep = !!partText && !!target && partText.includes(target) && !(await listShown());
    const runs = await page.evaluate(
      () => (window as unknown as { __kesaiRuns?: string[] }).__kesaiRuns ?? [],
    );
    const urlAfter = page.url();
    const pageChanged = (await outsideText(page)) !== textBefore;
    // An original whose writes are blocked: the save it sent (and the page may then roll back).
    const saved = (blockedWrites.get(page)?.count ?? 0) > writesBefore;
    const pass =
      !!target && (runs.length > 0 || urlAfter !== urlBefore || pageChanged || nextStep || saved);
    const observed = {
      highlighted: target,
      runs,
      urlBefore,
      urlAfter,
      pageChanged,
      nextStep,
      saved,
    };
    return pass
      ? { pass, observed }
      : {
          pass,
          note: `Enter on "${target}" fired no kesai:run event, changed neither the URL nor anything outside the part, and opened no next step for it`,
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
    const stops = await tabStops(page, a);
    const reached = new Set<string>();
    const first = await focusedId(page);
    if (first) reached.add(first);
    for (let i = 0; i < stops.length + 3; i++) {
      await page.keyboard.press("Tab");
      await wait(page, 120);
      const f = await describeFocus(page, a);
      if (!f.inPart) break;
      const id = await focusedId(page);
      if (!id || reached.has(id)) {
        if (id) break; // a trap that cycled: every stop it has was visited
        continue;
      }
      reached.add(id);
    }
    const missed = stops.filter((s) => !reached.has(s.id));
    const observed = { stops: stops.length, reached: stops.length - missed.length };
    return missed.length === 0 && stops.length > 0
      ? { pass: true, observed }
      : {
          pass: false,
          note:
            stops.length === 0
              ? "The part has no tab stop"
              : `Tab never reached ${missed.length} of ${stops.length} controls in the part (${missed
                  .slice(0, 3)
                  .map((m) => m.name)
                  .join(", ")})`,
          observed,
        };
  },

  async "open-with-shortcut"(page, a) {
    await prepare(page, a);
    const key = await openKeyOf(page, a);
    if (key === "Enter") {
      return { pass: false, note: "The part declares no keyboard shortcut (data-kesai-open-key)" };
    }
    // From the page, not the trigger: a shortcut works wherever focus is.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press(key);
    const opened = await page
      .locator(a.part)
      .first()
      .waitFor({ state: "visible", timeout: 5_000 })
      .then(() => true)
      .catch(() => false);
    return opened
      ? { pass: true, observed: { key } }
      : {
          pass: false,
          note: `${key} with focus on the page did not open the part`,
          observed: { key },
        };
  },

  async "open-focuses-first"(page, a) {
    await openPart(page, a);
    const stops = await tabbables(page, a);
    const now = await focusedId(page);
    const f = await describeFocus(page, a);
    const first = stops[0];
    const pass = !!first && now === first.id;
    return pass
      ? { pass, observed: { first: first?.name } }
      : {
          pass,
          note: first
            ? `Focus landed on ${f.tag} "${f.name}", not the first control "${first.name}"`
            : "The part has no focusable control",
          observed: { first: first?.name, focused: f },
        };
  },

  async "dialog-named"(page, a) {
    await openPart(page, a);
    const o = await page.evaluate((part) => {
      const el = document.querySelector(part);
      const dlg =
        el?.closest('[role="dialog"], [role="alertdialog"], dialog') ??
        el?.querySelector('[role="dialog"], [role="alertdialog"], dialog') ??
        null;
      if (!dlg) return { role: null, name: "", labelledby: null };
      const labelledby = dlg.getAttribute("aria-labelledby");
      const fromIds = (labelledby ?? "")
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
        .join(" ")
        .trim();
      const name =
        fromIds || dlg.getAttribute("aria-label")?.trim() || dlg.getAttribute("title") || "";
      return { role: dlg.getAttribute("role") ?? dlg.tagName.toLowerCase(), name, labelledby };
    }, a.part);
    if (!o.role)
      return {
        pass: false,
        note: "No element with role dialog in or around the part",
        observed: o,
      };
    return o.name
      ? { pass: true, observed: o }
      : {
          pass: false,
          note: o.labelledby
            ? `aria-labelledby="${o.labelledby}" points at no element with text, so the dialog has no name`
            : "The dialog has no aria-labelledby, aria-label or title, so it has no name",
          observed: o,
        };
  },

  async "shift-tab-wraps"(page, a) {
    await openPart(page, a);
    const stops = await tabbables(page, a);
    const first = stops[0];
    const last = stops[stops.length - 1];
    if (!first || !last || stops.length < 2) {
      return { pass: false, note: "The part has fewer than two focusable controls" };
    }
    await page.locator(`[data-kesai-verify-id="${first.id}"]`).focus();
    await page.keyboard.press("Shift+Tab");
    await wait(page, 150);
    const now = await focusedId(page);
    const f = await describeFocus(page, a);
    return now === last.id
      ? { pass: true, observed: { from: first.name, to: last.name } }
      : {
          pass: false,
          note: `Shift+Tab from "${first.name}" went to ${f.tag} "${f.name}", not the last control "${last.name}"`,
          observed: { focused: f },
        };
  },

  async "page-down-scrolls"(page, a) {
    await openPart(page, a);
    const o = await page.evaluate((part) => {
      const root = document.querySelector(part);
      if (!root) return null;
      const all = [root, ...root.querySelectorAll<HTMLElement>("*")] as HTMLElement[];
      const scroller = all.find((el) => {
        const cs = getComputedStyle(el);
        return /(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 4;
      });
      if (!scroller) return { scrollable: false, id: null };
      if (!scroller.dataset.kesaiVerifyId) scroller.dataset.kesaiVerifyId = "scroller";
      return { scrollable: true, id: scroller.dataset.kesaiVerifyId };
    }, a.part);
    if (!o?.scrollable) {
      return {
        pass: false,
        note: "Nothing in the part scrolls at this size, so Page Down has nothing to do",
      };
    }
    // From a link or button inside the part, as the original was tried.
    const link = page.locator(`${a.part} a[href], ${a.part} button`).first();
    if (await link.count()) await link.focus();
    const scroller = page.locator(`[data-kesai-verify-id="${o.id}"]`);
    const before = await scroller.evaluate((el) => el.scrollTop);
    await page.keyboard.press("PageDown");
    await wait(page, 400);
    const after = await scroller.evaluate((el) => el.scrollTop);
    return after > before
      ? { pass: true, observed: { before, after } }
      : {
          pass: false,
          note: "Page Down did not scroll the part's content",
          observed: { before, after },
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
    const stops = await tabStops(page, a);
    // Each control at rest: taken while it doesn't have focus.
    const rest = new Map<string, RingStyles | null>();
    const startOn = await focusedId(page);
    for (const s of stops)
      if (s.id !== startOn) rest.set(s.id, await ringStyles(page, a.part, s.id));
    // A part that keeps focus on its one stop (a listbox, a menu that traps Tab) never lets
    // focus move off it: take its rest while a throwaway target inside the part holds focus
    // (inside, so a popup doesn't close on focus leaving), then put focus back.
    if (startOn && stops.length === 1 && stops[0]?.id === startOn) {
      const parked = await page.evaluate((part) => {
        const root = document.querySelector(part);
        if (!root) return false;
        const sink = document.createElement("span");
        sink.tabIndex = -1;
        sink.dataset.kesaiVerifySink = "";
        sink.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;";
        root.appendChild(sink);
        sink.focus();
        return document.activeElement === sink;
      }, a.part);
      if (parked) {
        rest.set(startOn, await ringStyles(page, a.part, startOn));
        await page.evaluate(
          ({ part, id }) => {
            document.querySelector<HTMLElement>(`${part} [data-kesai-verify-id="${id}"]`)?.focus();
            document.querySelector(`${part} [data-kesai-verify-sink]`)?.remove();
          },
          { part: a.part, id: startOn },
        );
      }
    }
    const results: { name: string; visible: boolean }[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < stops.length + 3; i++) {
      await page.keyboard.press("Tab");
      await wait(page, 150);
      const f = await describeFocus(page, a);
      if (!f.inPart) break;
      const id = await focusedId(page);
      if (!id || seen.has(id)) break;
      seen.add(id);
      // The control focus started on: its rest is measured now that focus has moved off it.
      if (startOn && !rest.has(startOn) && id !== startOn) {
        rest.set(startOn, await ringStyles(page, a.part, startOn));
      }
      const focused = await ringStyles(page, a.part, id);
      results.push({
        name: `${f.tag} "${f.name}"`,
        visible: ringAppears(rest.get(id) ?? null, focused),
      });
    }
    const ringless = results.filter((s) => !s.visible);
    const pass = results.length > 0 && ringless.length === 0;
    if (pass) return { pass, observed: results };
    return {
      pass,
      note:
        results.length === 0
          ? "Tab never landed on a control inside the part"
          : `${ringless.length} of ${results.length} Tab stops gain no outline or box-shadow when focused (${ringless
              .slice(0, 3)
              .map((s) => s.name)
              .join(", ")})`,
      observed: results,
    };
  },

  /**
   * Enter on what opens the part opens it, whatever its own shortcut is. In Cal.com that is the
   * "…" menu's Embed row (which ignores Enter); in a kit, its trigger.
   */
  async "menu-enter-opens"(page, a) {
    const trigger = await prepare(page, a);
    await trigger.focus();
    await page.keyboard.press("Enter");
    const opened = await page
      .locator(a.part)
      .first()
      .waitFor({ state: "visible", timeout: 3_000 })
      .then(() => true)
      .catch(() => false);
    const f = await describeFocus(page, a);
    return opened
      ? { pass: true, observed: f }
      : {
          pass: false,
          note: `Enter on the trigger left the part closed (focus on ${f.tag} "${f.name}")`,
          observed: f,
        };
  },
};

// A part without a search field ("opening moves focus into the dialog") is the same check.
CHECKS["open-moves-focus"] = CHECKS["open-focuses-input"] as Check;

// ---------------------------------------------------------------------------------------------
// axe, scoped to the part. The runner is supplied by the caller: the CLI injects axe-core, the
// portable spec uses @axe-core/playwright. The verdicts are made here, the same for both.

export interface AxeViolation {
  id: string;
  impact: string | null;
  help: string;
  nodes: number;
}

export type AxeRunner = (page: Page, include: string) => Promise<AxeViolation[]>;

/** A rule the original violated when it was captured (`a11y.axe.rules`). */
export interface RecordedAxeRule {
  id: string;
  impact: string;
  help?: string;
}

/**
 * Axe checks from the violations found in each rendered state. One check per rule the original
 * violated (id = the axe rule id), passing when no state violates it; plus one failing check per
 * rule the kit violates that the original didn't: a kit must not be worse.
 */
export function axeChecks(
  found: { state: string; violations: AxeViolation[] }[],
  original: RecordedAxeRule[],
): CheckResult[] {
  const where = new Map<string, { states: string[]; v: AxeViolation }>();
  for (const f of found) {
    for (const v of f.violations) {
      const w = where.get(v.id) ?? { states: [], v };
      w.states.push(f.state);
      where.set(v.id, w);
    }
  }
  const describe = (id: string) => {
    const w = where.get(id);
    if (!w) return "";
    const states = w.states.slice(0, 4).join(", ") + (w.states.length > 4 ? ", …" : "");
    return `axe ${id} (${w.v.impact ?? "unknown"}, ${w.v.nodes} node${w.v.nodes === 1 ? "" : "s"}): ${w.v.help}; in ${states}`;
  };
  const out: CheckResult[] = original.map((r) =>
    where.has(r.id)
      ? {
          id: r.id,
          pass: false,
          note: `Still violated, as on the original. ${describe(r.id)}`.slice(0, 300),
        }
      : { id: r.id, pass: true, observed: { scanned: found.map((f) => f.state) } },
  );
  for (const id of where.keys()) {
    if (original.some((r) => r.id === id)) continue;
    out.push({
      id,
      pass: false,
      note: `New: the original did not violate this. ${describe(id)}`.slice(0, 300),
    });
  }
  return out;
}

/** Open the part and run axe on it: the default state, for runs that render no other states. */
export async function axeOnOpen(page: Page, url: string, a: Adapter, runAxe: AxeRunner) {
  await page.goto(url, { waitUntil: "load", timeout: 60_000 });
  await openPart(page, a);
  return runAxe(page, a.part);
}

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
