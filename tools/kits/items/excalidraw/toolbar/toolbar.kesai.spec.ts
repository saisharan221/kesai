// SPDX-License-Identifier: MIT
// From Excalidraw v0.18.1 (MIT); made standalone by Kesai Teardowns
// Copyright (c) 2020 Excalidraw. This test file is Kesai's; no Excalidraw code.
/**
 * Toolbar (excalidraw/toolbar): behaviour tests. These are the eight keyboard checks recorded
 * for the part in the teardown, written against what the kit renders. Excalidraw itself passes
 * six of them; arrow-moves and group-named are the two this kit fixes.
 *
 * The tests find the part through its hook, data-kesai-part="toolbar", and the tools through
 * their radio inputs. Override either selector with KESAI_ADAPTER='{"part":"…","tool":"…"}'.
 * The page must render the toolbar with its shortcuts on (the default) and nothing focusable
 * before it that swallows Tab.
 *
 *   KESAI_URL=http://localhost:5173/ npx playwright test toolbar.kesai.spec.ts
 */
import { expect, type Page, test } from "@playwright/test";

/** How the suite finds the part. The defaults are what the kit emits. */
export interface Adapter {
  /** The toolbar's root. */
  part: string;
  /** Every tool's radio input, relative to the page. */
  tool: string;
}

export const KIT_ADAPTER: Adapter = {
  part: '[data-kesai-part="toolbar"]',
  tool: '[data-kesai-part="toolbar"] input[type="radio"]',
};

export interface CheckResult {
  id: string;
  pass: boolean;
  note?: string;
  observed?: unknown;
}

export type Check = (page: Page, a: Adapter) => Promise<Omit<CheckResult, "id">>;

/** The active tool: the checked radio's accessible name. */
const checkedTool = (page: Page, a: Adapter) =>
  page.evaluate(
    (sel) =>
      [...document.querySelectorAll<HTMLInputElement>(sel)]
        .find((r) => r.checked)
        ?.getAttribute("aria-label") ?? null,
    a.tool,
  );

const focusOnTool = (page: Page, a: Adapter) =>
  page.evaluate(
    (sel) => (document.activeElement as HTMLElement | null)?.matches(sel) ?? false,
    a.tool,
  );

/** The focused element's tag and accessible name. */
const activeInfo = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return { tag: "body", name: "" };
    const name = (el.getAttribute("aria-label") ?? el.textContent ?? "")
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 60);
    return { tag: el.tagName.toLowerCase(), name };
  });

/** Tab from a fresh page until focus is on a tool (at most `max` presses); 0 when none was. */
const tabToTools = async (page: Page, a: Adapter, max = 6) => {
  for (let i = 1; i <= max; i++) {
    await page.keyboard.press("Tab");
    await page.waitForTimeout(100);
    if (await focusOnTool(page, a)) return i;
  }
  return 0;
};

/** Whether the focused radio, or the icon drawn next to it, shows an outline or a box-shadow. */
const toolRing = (page: Page) =>
  page.evaluate(() => {
    const input = document.activeElement as HTMLElement | null;
    const icon = input?.nextElementSibling as HTMLElement | null;
    const visible = (el: HTMLElement | null) => {
      if (!el) return false;
      const cs = getComputedStyle(el);
      return (cs.outlineStyle !== "none" && cs.outlineWidth !== "0px") || cs.boxShadow !== "none";
    };
    return { input: visible(input), icon: visible(icon) };
  });

export const CHECKS: Record<string, Check> = {
  "number-key-selects": async (page, a) => {
    await page.keyboard.press("2");
    await page.waitForTimeout(200);
    const tool = await checkedTool(page, a);
    return { pass: tool === "Rectangle", note: `active tool is ${tool}`, observed: { tool } };
  },

  "tab-reaches-active-tool": async (page, a) => {
    const presses = await tabToTools(page, a);
    const now = await activeInfo(page);
    const checked = await page.evaluate(
      () => (document.activeElement as HTMLInputElement | null)?.checked ?? false,
    );
    return {
      pass: presses > 0 && checked,
      note: presses ? `reached ${now.name}, which is not the active tool` : "no tool within 6 Tabs",
      observed: { presses, focused: now, checked },
    };
  },

  "one-tab-stop": async (page, a) => {
    const presses = await tabToTools(page, a);
    await page.keyboard.press("Tab");
    await page.waitForTimeout(100);
    const next = await focusOnTool(page, a);
    const now = await activeInfo(page);
    return {
      pass: presses > 0 && !next,
      note: presses ? `Tab moved to another tool, ${now.name}` : "no tool within 6 Tabs",
      observed: now,
    };
  },

  "arrow-moves": async (page, a) => {
    await tabToTools(page, a);
    const from = await checkedTool(page, a);
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(200);
    const to = await checkedTool(page, a);
    const focused = await activeInfo(page);
    const inGroup = await focusOnTool(page, a);
    return {
      pass: !!to && to !== from && inGroup && focused.name === to,
      note: inGroup
        ? `active tool ${from} → ${to}, but focus is on "${focused.name}"`
        : `Arrow Right makes ${to} the active tool, then focus leaves the tools for "${focused.name || focused.tag}"`,
      observed: { from, to, focused },
    };
  },

  "group-named": async (page, a) => {
    const info = await page.evaluate((sel) => {
      const first = document.querySelector(sel);
      const group = first?.closest('[role="toolbar"], [role="radiogroup"], fieldset');
      return {
        role: group?.getAttribute("role") ?? group?.tagName.toLowerCase() ?? null,
        label:
          group?.getAttribute("aria-label") ?? group?.querySelector("legend")?.textContent ?? null,
      };
    }, a.tool);
    return {
      pass: !!info.role && !!info.label,
      note: "the tools are not inside a named toolbar, radiogroup or fieldset",
      observed: info,
    };
  },

  "tools-named": async (page, a) => {
    const names = await page.evaluate(
      (sel) => [...document.querySelectorAll(sel)].map((r) => r.getAttribute("aria-label") ?? ""),
      a.tool,
    );
    const missing = names.filter((n) => !n.trim()).length;
    return {
      pass: names.length > 0 && missing === 0,
      note: names.length ? `${missing} tools have no name` : "no tools found",
      observed: names,
    };
  },

  "shortcuts-exposed": async (page, a) => {
    const keys = await page.evaluate(
      (sel) =>
        [...document.querySelectorAll(sel)].map((r) => ({
          name: r.getAttribute("aria-label"),
          keys: r.getAttribute("aria-keyshortcuts"),
        })),
      a.tool,
    );
    const missing = keys.filter((k) => !k.keys);
    return {
      pass: keys.length > 0 && missing.length === 0,
      note: `${missing.length} tools have no aria-keyshortcuts: ${missing.map((m) => m.name).join(", ")}`,
      observed: keys,
    };
  },

  "focus-visible": async (page, a) => {
    const presses = await tabToTools(page, a);
    const r = await toolRing(page);
    return {
      pass: presses > 0 && (r.input || r.icon),
      note: presses
        ? "neither the radio nor its icon shows an outline or box-shadow"
        : "no tool within 6 Tabs",
      observed: r,
    };
  },
};

/** Run one check on a fresh load of `url`. */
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
    await page.locator(a.part).first().waitFor({ state: "visible", timeout: 30_000 });
    return { id, ...(await check(page, a)) };
  } catch (err) {
    const msg = err instanceof Error ? err.message.split("\n")[0] : String(err);
    return { id, pass: false, note: `The check could not run: ${msg}`.slice(0, 200) };
  }
}

/** The original's checks, by stable id. The sentence is what was tried on the original. */
export const PART_CHECKS: { id: string; check: string }[] = [
  {
    id: "number-key-selects",
    check: '"2" on the canvas makes Rectangle the active tool',
  },
  {
    id: "tab-reaches-active-tool",
    check: "Tab from the page start reaches the active tool",
  },
  {
    id: "one-tab-stop",
    check: "The tools are one Tab stop: Tab from the active tool leaves the tool group",
  },
  {
    id: "arrow-moves",
    check: "Arrow Right from the active tool moves to and selects the next tool",
  },
  {
    id: "group-named",
    check: "The tool set is exposed as one named group (toolbar or radio group)",
  },
  {
    id: "tools-named",
    check: "Every tool has an accessible name",
  },
  {
    id: "shortcuts-exposed",
    check: "Each tool's shortcut is exposed (aria-keyshortcuts)",
  },
  {
    id: "focus-visible",
    check: "The focused tool shows a visible focus indicator",
  },
];

const URL_UNDER_TEST = process.env.KESAI_URL ?? "http://localhost:5173/";
const ADAPTER: Adapter = {
  ...KIT_ADAPTER,
  ...(process.env.KESAI_ADAPTER ? (JSON.parse(process.env.KESAI_ADAPTER) as Partial<Adapter>) : {}),
};

test.describe("Toolbar behaviour (kesai excalidraw/toolbar)", () => {
  for (const c of PART_CHECKS) {
    test(`${c.id}: ${c.check}`, async ({ page }) => {
      const r = await runCheck(page, URL_UNDER_TEST, c.id, ADAPTER);
      expect(r.pass, r.note).toBe(true);
    });
  }
});
