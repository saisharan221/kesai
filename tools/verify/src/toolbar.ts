/**
 * A toolbar's behaviour checks, in their own file beside the suite. Loading it adds them to the
 * suite's `CHECKS`. `generate.ts` inlines it after `suite.ts` in the portable spec of a part that
 * has one of them, so it imports only from the suite and Playwright's `Page` type, and its
 * top-level names differ from the suite's.
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check, describeFocus, openPart } from "./suite.ts";

/**
 * A toolbar: a row of tools, one of them active, that is always on the page. Nothing opens it, so
 * its page has no trigger (a standing part).
 *
 * Kit hooks: `data-kesai-part` on the tool group, `data-kesai-item` on every tool, and no
 * `data-kesai-trigger`. The active tool is the item matched by TOOL_ON.
 */
const TOOL_ON = ':checked, [aria-checked="true"], [aria-pressed="true"]';

const pause = (page: Page, ms: number) => page.waitForTimeout(ms);

const onScreen = (page: Page, selector: string): Promise<boolean> =>
  page
    .locator(selector)
    .first()
    .isVisible()
    .catch(() => false);

/**
 * Is the part just there? Nothing opens a toolbar, so its page has no trigger. Waits for the page
 * first, and a trigger that renders a moment after the part still counts as one.
 */
export async function standing(page: Page, a: Adapter): Promise<boolean> {
  if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
  // Steps that reveal a trigger: there is one, it's just not on the page yet.
  if (a.before) return false;
  const hasTrigger = async () => !!a.trigger && (await page.locator(a.trigger).count()) > 0;
  const deadline = Date.now() + 30_000;
  while (!(await hasTrigger()) && !(await onScreen(page, a.part))) {
    if (Date.now() > deadline) throw new Error("Neither the part nor a trigger for it showed up");
    await pause(page, 100);
  }
  if (await hasTrigger()) return false;
  await pause(page, 1_000);
  return !(await hasTrigger());
}

/** Get to the part's items: a standing part is already there, any other is opened first. */
async function arrive(page: Page, a: Adapter): Promise<void> {
  if (!(await standing(page, a))) await openPart(page, a);
}

interface Tool {
  name: string;
  /** Its `aria-keyshortcuts`, as written. */
  keys: string;
  /** Its number key: from aria-keyshortcuts, else a lone digit shown on the tool or its title. */
  digit: string;
  /** It is the active tool. */
  on: boolean;
  focused: boolean;
}

/** Every tool in the part, in DOM order. */
const toolsOf = (page: Page, a: Adapter): Promise<Tool[]> =>
  page.evaluate(
    ({ part, item, on }) => {
      const root = document.querySelector(part);
      if (!root) return [];
      const text = (s: string | null | undefined) => (s ?? "").trim().replace(/\s+/g, " ");
      const lone = (s: string) => /(?:^|\s)(\d)(?=\s|$)/.exec(s)?.[1] ?? "";
      // The item may wrap its control (a <label> around a visually hidden radio): the control is
      // what takes focus, is checked and carries the ARIA; the wrapper's title still counts.
      const CONTROL = 'input, button, [role="radio"], [role="button"], [tabindex]';
      return [...root.querySelectorAll<HTMLElement>(item)].map((wrap) => {
        const el = wrap.matches(CONTROL)
          ? wrap
          : (wrap.querySelector<HTMLElement>(CONTROL) ?? wrap);
        const label = (el as HTMLInputElement).labels?.[0] ?? (wrap !== el ? wrap : null);
        const byId = (el.getAttribute("aria-labelledby") ?? "")
          .split(/\s+/)
          .filter(Boolean)
          .map((id) => document.getElementById(id)?.textContent ?? "")
          .join(" ");
        const name =
          text(byId) ||
          text(el.getAttribute("aria-label")) ||
          text(label?.textContent) ||
          text(el.textContent) ||
          text(el.getAttribute("title"));
        const keys = text(el.getAttribute("aria-keyshortcuts"));
        const shown = [el.textContent, label?.textContent, el.title, label?.title]
          .map(text)
          .join(" ");
        return {
          name,
          keys,
          digit: lone(keys) || lone(shown),
          on: el.matches(on),
          focused: el === document.activeElement,
        };
      });
    },
    { part: a.part, item: a.item, on: TOOL_ON },
  );

/** A tool by its name, or by its place when it has none. */
const called = (tools: Tool[], i: number) => tools[i]?.name || `tool ${i + 1}`;

/**
 * Tab from where focus is until it lands on a tool. Returns the presses it took (0 when focus is
 * already on one), or null when 40 presses never got there.
 */
async function tabToTool(page: Page, a: Adapter): Promise<number | null> {
  for (let presses = 0; ; presses++) {
    if ((await toolsOf(page, a)).some((t) => t.focused)) return presses;
    if (presses === 40) return null;
    await page.keyboard.press("Tab");
    await pause(page, 100);
  }
}

/**
 * Does the focused control show a focus indicator? On the control itself, or on the element right
 * after it: a visually hidden radio or checkbox draws its ring on the icon beside it.
 */
const ringOnFocus = (page: Page): Promise<boolean> =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return false;
    const ring = (x: Element | null) => {
      if (!x) return false;
      const cs = getComputedStyle(x);
      // A ring on an element nobody can see (a radio at opacity 0) is no indicator.
      let opacity = 1;
      for (let n: Element | null = x; n; n = n.parentElement) {
        opacity *= Number.parseFloat(getComputedStyle(n).opacity || "1");
      }
      const r = x.getBoundingClientRect();
      if (opacity <= 0.05 || cs.visibility === "hidden" || r.width < 4 || r.height < 4)
        return false;
      const outline = cs.outlineStyle !== "none" && Number.parseFloat(cs.outlineWidth) > 0;
      return outline || (cs.boxShadow !== "none" && cs.boxShadow !== "");
    };
    return ring(el) || (el.tagName === "INPUT" && ring(el.nextElementSibling));
  });

export const TOOLBAR_CHECKS: Record<string, Check> = {
  async "number-key-selects"(page, a) {
    await arrive(page, a);
    const before = await toolsOf(page, a);
    const target = before.findIndex((t) => !t.on && t.digit);
    const key = before[target]?.digit;
    if (!key) {
      return {
        pass: false,
        note: before.length
          ? "No tool that is off shows a number key (aria-keyshortcuts, or a digit on the tool), so there is no key to try"
          : "The part has no tools",
      };
    }
    // On the canvas: a shortcut works with focus on the page, not on a control.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.keyboard.press(key);
    await pause(page, 300);
    const after = await toolsOf(page, a);
    const on = after.flatMap((t, i) => (t.on ? [called(after, i)] : []));
    const pass = !!after[target]?.on && on.length === 1;
    const observed = { key, tool: called(before, target), active: on };
    return pass
      ? { pass, observed }
      : {
          pass,
          note: `"${key}" did not make ${called(before, target)} the active tool; the active tool is ${on.join(", ") || "not marked"}`,
          observed,
        };
  },

  async "tab-reaches-active-tool"(page, a) {
    await arrive(page, a);
    const presses = await tabToTool(page, a);
    const tools = await toolsOf(page, a);
    const focused = tools.findIndex((t) => t.focused);
    const on = tools.findIndex((t) => t.on);
    const pass = presses !== null && focused === on;
    const observed = {
      presses,
      focused: focused < 0 ? null : called(tools, focused),
      active: on < 0 ? null : called(tools, on),
    };
    if (pass) return { pass, observed };
    let note = `Tab reached ${called(tools, focused)}, which is not the active tool, ${called(tools, on)}`;
    if (presses === null) note = "Tab never reached a tool in 40 presses";
    else if (on < 0) note = `Tab reached ${called(tools, focused)}, but no tool is marked active`;
    return { pass, note, observed };
  },

  async "one-tab-stop"(page, a) {
    await arrive(page, a);
    if ((await tabToTool(page, a)) === null) {
      return { pass: false, note: "Tab never reached a tool in 40 presses" };
    }
    const before = await toolsOf(page, a);
    const from = before.findIndex((t) => t.focused);
    await page.keyboard.press("Tab");
    await pause(page, 150);
    const after = await toolsOf(page, a);
    const to = after.findIndex((t) => t.focused);
    const f = await describeFocus(page, a);
    const observed = { from: called(before, from), to: `${f.tag} "${f.name}"` };
    if (to < 0) return { pass: true, observed };
    return {
      pass: false,
      note:
        to === from
          ? `Tab from ${called(before, from)} did not move focus`
          : `Tab from ${called(before, from)} moved to another tool, ${called(after, to)}: each tool is its own Tab stop`,
      observed,
    };
  },

  async "arrow-moves"(page, a) {
    await arrive(page, a);
    if ((await tabToTool(page, a)) === null) {
      return { pass: false, note: "Tab never reached a tool in 40 presses" };
    }
    const before = await toolsOf(page, a);
    const from = before.findIndex((t) => t.focused);
    const wasOn = before.findIndex((t) => t.on);
    await page.keyboard.press("ArrowRight");
    await pause(page, 300);
    const after = await toolsOf(page, a);
    const focused = after.findIndex((t) => t.focused);
    const on = after.findIndex((t) => t.on);
    const f = await describeFocus(page, a);
    const where = f.tag === "body" ? "the document body" : `${f.tag} "${f.name}"`;
    const observed = {
      from: called(before, from),
      focused: focused < 0 ? where : called(after, focused),
      active: on < 0 ? null : called(after, on),
    };
    // Focus is on another tool, and that tool is now the active one.
    if (focused >= 0 && focused !== from && on === focused) return { pass: true, observed };
    let note = `Arrow Right moved focus to ${called(after, focused)}, but the active tool is ${on < 0 ? "not marked" : `still ${called(after, on)}`}`;
    if (focused === from) note = `Arrow Right left focus on ${called(before, from)}`;
    else if (focused < 0 && on >= 0 && on !== wasOn)
      note = `Arrow Right made ${called(after, on)} the active tool, but focus left the tools for ${where}, so a second arrow does nothing`;
    else if (focused < 0) note = `Arrow Right moved focus off the tools, to ${where}`;
    return { pass: false, note, observed };
  },

  async "group-named"(page, a) {
    await arrive(page, a);
    const o = await page.evaluate(
      ({ part, item }) => {
        const root = document.querySelector(part);
        const tools = root ? [...root.querySelectorAll(item)] : [];
        const group =
          tools[0]?.closest('[role="toolbar"], [role="radiogroup"], [role="group"], fieldset') ??
          null;
        if (!group) return { tools: tools.length, role: null, name: "", inside: 0 };
        const byId = (group.getAttribute("aria-labelledby") ?? "")
          .split(/\s+/)
          .filter(Boolean)
          .map((id) => document.getElementById(id)?.textContent ?? "")
          .join(" ");
        const name =
          byId.trim() ||
          group.getAttribute("aria-label")?.trim() ||
          group.querySelector("legend")?.textContent?.trim() ||
          "";
        return {
          tools: tools.length,
          role: group.getAttribute("role") ?? group.tagName.toLowerCase(),
          name,
          inside: tools.filter((t) => group.contains(t)).length,
        };
      },
      { part: a.part, item: a.item },
    );
    if (o.role && o.name && o.inside === o.tools) return { pass: true, observed: o };
    let note = `The ${o.role} has no aria-label, aria-labelledby or legend, so the group has no name`;
    if (!o.tools) note = "The part has no tools";
    else if (!o.role)
      note =
        "The tools sit in no toolbar, radiogroup, group or fieldset, so nothing exposes them as one group";
    else if (o.inside !== o.tools)
      note = `Only ${o.inside} of ${o.tools} tools are inside the ${o.role}`;
    return { pass: false, note, observed: o };
  },

  async "tools-named"(page, a) {
    await arrive(page, a);
    const tools = await toolsOf(page, a);
    const unnamed = tools.filter((t) => !t.name).length;
    const observed = tools.map((t) => t.name);
    if (tools.length && !unnamed) return { pass: true, observed };
    return {
      pass: false,
      note: tools.length
        ? `${unnamed} of ${tools.length} tools have no accessible name`
        : "The part has no tools",
      observed,
    };
  },

  async "shortcuts-exposed"(page, a) {
    await arrive(page, a);
    const tools = await toolsOf(page, a);
    const missing = tools.flatMap((t, i) => (t.keys ? [] : [called(tools, i)]));
    const observed = tools.map((t) => ({ name: t.name, keys: t.keys || null }));
    if (tools.length && !missing.length) return { pass: true, observed };
    return {
      pass: false,
      note: tools.length
        ? `${missing.length} of ${tools.length} tools have no aria-keyshortcuts: ${missing.slice(0, 4).join(", ")}`
        : "The part has no tools",
      observed,
    };
  },
};

/**
 * `focus-visible` on a standing part: Tab from the page start until focus is inside the part,
 * then every Tab stop in it must show a focus indicator. The suite's own check opens the part
 * from its trigger first, which a standing part doesn't have.
 */
const standingFocusVisible: Check = async (page, a) => {
  const stops: { name: string; visible: boolean }[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    await pause(page, 120);
    const f = await describeFocus(page, a);
    if (!f.inPart && stops.length === 0) continue;
    if (!f.inPart) break;
    // An identity for the element that survives across evaluations: stop when Tab comes round.
    const id = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      el.dataset.kesaiVerifyId ||= Math.random().toString(36).slice(2);
      return el.dataset.kesaiVerifyId;
    });
    if (seen.has(id)) break;
    seen.add(id);
    stops.push({ name: `${f.tag} "${f.name}"`, visible: await ringOnFocus(page) });
  }
  const ringless = stops.filter((s) => !s.visible);
  if (stops.length > 0 && ringless.length === 0) return { pass: true, observed: stops };
  return {
    pass: false,
    note:
      stops.length === 0
        ? "Tab never landed on a control inside the part"
        : `${ringless.length} of ${stops.length} Tab stops show neither an outline nor a box-shadow (${ringless
            .slice(0, 3)
            .map((s) => s.name)
            .join(", ")})`,
    observed: stops,
  };
};

/**
 * `tab-reaches-all` on a standing part (a board, a sidebar): Tab from the page start into the
 * part, then on until focus leaves it; every control in it must have been a stop on the way.
 */
const standingTabReachesAll: Check = async (page, a) => {
  // Every tabbable control in the part, marked so each Tab can be matched to one.
  const total = await page.evaluate((part) => {
    const root = document.querySelector(part);
    if (!root) return 0;
    const els = [
      ...root.querySelectorAll<HTMLElement>(
        'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])',
      ),
    ].filter(
      (el) =>
        el.tabIndex >= 0 && !(el as HTMLButtonElement).disabled && el.getClientRects().length > 0,
    );
    const controls = els.filter((el) => !els.some((o) => o !== el && el.contains(o)));
    controls.forEach((el, i) => {
      el.dataset.kesaiStandingStop = String(i);
    });
    return controls.length;
  }, a.part);
  if (!total) return { pass: false, note: "The part has no tab stop" };
  const where = () =>
    page.evaluate((part) => {
      const el = document.activeElement as HTMLElement | null;
      return {
        inPart: !!el && el !== document.body && !!el.closest(part),
        stop: el?.dataset.kesaiStandingStop ?? null,
      };
    }, a.part);
  const reached = new Set<string>();
  let entered = false;
  for (let i = 0; i < total + 60; i++) {
    await page.keyboard.press("Tab");
    const f = await where();
    if (!f.inPart) {
      if (entered) break;
      continue;
    }
    entered = true;
    if (f.stop === null) continue;
    if (reached.has(f.stop)) break; // Tab came round: every stop it has was visited
    reached.add(f.stop);
  }
  const observed = { stops: total, reached: reached.size };
  if (reached.size === total) return { pass: true, observed };
  return {
    pass: false,
    note: entered
      ? `Tab reached ${reached.size} of the ${total} controls in the part`
      : "Tab from the page start never reached the part",
    observed,
  };
};

Object.assign(CHECKS, TOOLBAR_CHECKS);

// The suite's tab-reaches-all opens the part first; a standing part is walked from the page start.
const openedTabReachesAll = CHECKS["tab-reaches-all"] as Check;
CHECKS["tab-reaches-all"] = async (page, a) =>
  (await standing(page, a)) ? standingTabReachesAll(page, a) : openedTabReachesAll(page, a);

// The suite's focus-visible stays the check for a part that opens; a standing part gets the one
// above. Only the dispatch is added here.
const openedFocusVisible = CHECKS["focus-visible"] as Check;
CHECKS["focus-visible"] = async (page, a) =>
  (await standing(page, a)) ? standingFocusVisible(page, a) : openedFocusVisible(page, a);
