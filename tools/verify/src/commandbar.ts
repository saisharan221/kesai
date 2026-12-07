/**
 * A bulk-action command bar's behaviour checks (Medusa's), beside the suite like `toolbar.ts`.
 * Loading it adds them to the suite's `CHECKS`. `generate.ts` inlines it after `suite.ts` in the
 * portable spec of a part that has one of them, so it imports only from the suite and
 * Playwright's `Page` type, and its top-level names differ from the suite's and the other
 * modules'.
 *
 * The bar shows while table rows are selected. Kit hooks: the suite's. `data-kesai-trigger` is a
 * row's checkbox (its `data-kesai-open-key` is "Space": selecting the row opens the bar),
 * `data-kesai-part` the bar, `data-kesai-item` every command. A command's key is its
 * `aria-keyshortcuts`, else the text of its `<kbd>`.
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check, describeFocus, openPart } from "./suite.ts";

const cbPause = (page: Page, ms: number) => page.waitForTimeout(ms);

interface CbCommand {
  name: string;
  /** The key the bar shows (`<kbd>`), lower case. */
  shown: string;
  /** The key exposed to assistive technology (`aria-keyshortcuts`), lower case. */
  exposed: string;
}

/** The bar's commands: name, the key shown on it, and the key exposed in aria-keyshortcuts. */
const cbCommands = (page: Page, a: Adapter): Promise<CbCommand[]> =>
  page.evaluate(
    ({ part, item }) => {
      const root = document.querySelector(part);
      if (!root) return [];
      return [...root.querySelectorAll(item)].map((el) => {
        const kbd = el.querySelector("kbd")?.textContent?.trim() ?? "";
        const bare = el.cloneNode(true) as HTMLElement;
        for (const k of bare.querySelectorAll("kbd")) k.remove();
        const name = (el.getAttribute("aria-label") ?? bare.textContent ?? "")
          .trim()
          .replace(/\s+/g, " ");
        return {
          name,
          shown: kbd.toLowerCase(),
          exposed: (el.getAttribute("aria-keyshortcuts") ?? "").trim().toLowerCase(),
        };
      });
    },
    { part: a.part, item: a.item },
  );

/** Text of the page outside the bar: changes when a command does something. */
const cbOutside = (page: Page, part: string) =>
  page.evaluate((p) => {
    const clone = document.body.cloneNode(true) as HTMLElement;
    for (const el of clone.querySelectorAll(`${p}, [data-kesai-part]`)) el.remove();
    return clone.textContent?.replace(/\s+/g, " ").trim() ?? "";
  }, part);

/**
 * Outline and box-shadow of the focused element and its two nearest ancestors, for comparing
 * focused with at rest (as the suite's focus-visible does).
 */
const cbRing = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = [];
    let n = document.activeElement as HTMLElement | null;
    for (let i = 0; n && i < 3; i++, n = n.parentElement) {
      const cs = getComputedStyle(n);
      const outline =
        cs.outlineStyle !== "none" && Number.parseFloat(cs.outlineWidth) > 0
          ? `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`
          : "none";
      out.push(`${outline} | ${cs.boxShadow || "none"}`);
    }
    return out;
  });

/** Tab from where opening left focus until a command has it; how many presses, or -1. */
async function cbTabToCommand(page: Page, a: Adapter, max = 80): Promise<number> {
  for (let i = 1; i <= max; i++) {
    await page.keyboard.press("Tab");
    await cbPause(page, 60);
    const on = await page.evaluate(
      ({ part, item }) => !!document.activeElement?.closest(`${part} ${item}`),
      { part: a.part, item: a.item },
    );
    if (on) return i;
  }
  return -1;
}

export const COMMANDBAR_CHECKS: Record<string, Check> = {
  async "select-shows-bar"(page, a) {
    const o = await openPart(page, a);
    const commands = await cbCommands(page, a);
    return commands.length > 0
      ? { pass: true, observed: { key: o.key, commands: commands.map((c) => c.name) } }
      : { pass: false, note: `After ${o.key} on a row's checkbox the bar shows no command` };
  },

  async "count-announced"(page, a) {
    await openPart(page, a);
    const o = await page.evaluate((part) => {
      const root = document.querySelector(part);
      const counter = [...(root?.querySelectorAll<HTMLElement>("*") ?? [])].find(
        (el) => el.children.length === 0 && /\d/.test(el.textContent ?? ""),
      );
      const live = counter?.closest(
        '[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"], [role="log"]',
      );
      return {
        count: counter?.textContent?.trim() ?? null,
        live: live?.outerHTML.slice(0, 80) ?? null,
      };
    }, a.part);
    if (!o.count) return { pass: false, note: "The bar shows no selection count", observed: o };
    return o.live
      ? { pass: true, observed: o }
      : {
          pass: false,
          note: `"${o.count}" sits in no live region (aria-live, role="status"), so a screen reader isn't told the selection changed`,
          observed: o,
        };
  },

  async "shortcut-exposed"(page, a) {
    await openPart(page, a);
    const commands = await cbCommands(page, a);
    const hidden = commands.filter((c) => c.shown && c.exposed !== c.shown);
    if (commands.length === 0) return { pass: false, note: "The bar has no command" };
    return hidden.length === 0
      ? { pass: true, observed: commands }
      : {
          pass: false,
          note: `${hidden.length} of ${commands.length} commands show a key but don't expose it (no aria-keyshortcuts): ${hidden
            .map((c) => `${c.name} (${c.shown.toUpperCase()})`)
            .join(", ")}`,
          observed: commands,
        };
  },

  async "shortcut-runs"(page, a) {
    await openPart(page, a);
    const commands = await cbCommands(page, a);
    const first = commands.find((c) => c.shown || c.exposed);
    if (!first) return { pass: false, note: "No command shows a key" };
    const key = first.exposed || first.shown;
    await page.evaluate(() => {
      const w = window as unknown as { __kesaiRuns: string[] };
      w.__kesaiRuns = [];
      document.addEventListener("kesai:run", (e) => {
        w.__kesaiRuns.push(String((e as CustomEvent).detail?.value ?? ""));
      });
    });
    const urlBefore = page.url();
    const textBefore = await cbOutside(page, a.part);
    // Focus is still on the row's checkbox, where the selection was made.
    await page.keyboard.press(key.length === 1 ? key.toUpperCase() : key);
    await cbPause(page, 1200);
    const runs = await page.evaluate(
      () => (window as unknown as { __kesaiRuns?: string[] }).__kesaiRuns ?? [],
    );
    const changed = page.url() !== urlBefore || (await cbOutside(page, a.part)) !== textBefore;
    const observed = { command: first.name, key, runs, changed };
    return runs.length > 0 || changed
      ? { pass: true, observed }
      : {
          pass: false,
          note: `Pressing ${key.toUpperCase()} (${first.name}) did nothing: no kesai:run event, no change to the page`,
          observed,
        };
  },

  async "commands-reachable"(page, a) {
    await openPart(page, a);
    const tabs = await cbTabToCommand(page, a);
    return tabs > 0
      ? { pass: true, observed: { tabs } }
      : {
          pass: false,
          note: "Tab from the selected row never reached a command (80 presses)",
        };
  },

  async "command-focus-visible"(page, a) {
    await openPart(page, a);
    const rest = await page.evaluate(
      ({ part, item }) => {
        const el = document.querySelector(`${part} ${item}`) as HTMLElement | null;
        if (!el) return null;
        const out: string[] = [];
        let n: HTMLElement | null = el;
        for (let i = 0; n && i < 3; i++, n = n.parentElement) {
          const cs = getComputedStyle(n);
          const outline =
            cs.outlineStyle !== "none" && Number.parseFloat(cs.outlineWidth) > 0
              ? `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`
              : "none";
          out.push(`${outline} | ${cs.boxShadow || "none"}`);
        }
        return out;
      },
      { part: a.part, item: a.item },
    );
    const tabs = await cbTabToCommand(page, a);
    if (tabs < 0 || !rest) return { pass: false, note: "Tab never reached a command" };
    await cbPause(page, 200);
    const focused = await cbRing(page);
    const f = await describeFocus(page, a);
    const ring = focused.some((s, i) => {
      const [outline = "none", shadow = "none"] = s.split(" | ");
      const [rOutline = "none", rShadow = "none"] = (rest[i] ?? "none | none").split(" | ");
      return (
        (outline !== "none" && outline !== rOutline) || (shadow !== "none" && shadow !== rShadow)
      );
    });
    return ring
      ? { pass: true, observed: { command: f.name, focused } }
      : {
          pass: false,
          note: `With keyboard focus, ${f.tag} "${f.name}" gains neither an outline nor a box-shadow (only its background changes)`,
          observed: { command: f.name, rest, focused },
        };
  },
};

Object.assign(CHECKS, COMMANDBAR_CHECKS);
