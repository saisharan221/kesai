/**
 * A colour picker's behaviour checks (Excalidraw's), beside the suite like `toolbar.ts`. Loading
 * it adds them to the suite's `CHECKS`. `generate.ts` inlines it after `suite.ts` in the portable
 * spec of a part that has one of them, so it imports only from the suite and Playwright's `Page`
 * type, and its top-level names differ from the suite's, the toolbar's and the date picker's.
 *
 * Kit hooks: the suite's. `data-kesai-trigger` is the swatch that opens the picker,
 * `data-kesai-part` its content, `data-kesai-item` every palette colour, and the current colour is
 * the item the adapter's `highlighted` matches (`data-highlighted` in a kit). A colour's letter
 * key is its `aria-keyshortcuts`, or the letter after " — " in its name. Shades are the buttons
 * whose name starts with "Shade"; the hex field is the part's text input.
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check, describeFocus, openPart } from "./suite.ts";

const cpPause = (page: Page, ms: number) => page.waitForTimeout(ms);

interface CpSwatch {
  name: string;
  key: string;
  current: boolean;
}

/** Every palette colour in the part: its name (before " — "), its letter key, whether current. */
const cpSwatches = (page: Page, a: Adapter): Promise<CpSwatch[]> =>
  page.evaluate(
    ({ part, item, hl }) => {
      const root = document.querySelector(part);
      if (!root) return [];
      return [...root.querySelectorAll(item)].map((el) => {
        const label = (el.getAttribute("aria-label") ?? el.getAttribute("title") ?? "").trim();
        const [name = "", shown = ""] = label.split(" — ");
        const keys = (el.getAttribute("aria-keyshortcuts") ?? "").trim();
        const key = (
          /^[a-z]$/i.test(keys) ? keys : /^[a-z]$/i.test(shown) ? shown : ""
        ).toLowerCase();
        return { name: name.trim(), key, current: el.matches(hl) };
      });
    },
    { part: a.part, item: a.item, hl: a.highlighted },
  );

const cpCurrent = async (page: Page, a: Adapter) =>
  (await cpSwatches(page, a)).find((s) => s.current)?.name ?? null;

const cpWhere = async (page: Page, a: Adapter) => {
  const f = await describeFocus(page, a);
  return f.tag === "body" ? "the document body" : `${f.tag} "${f.name}"`;
};

const cpHasShades = (page: Page, a: Adapter) =>
  page.evaluate(
    (part) =>
      [...(document.querySelector(part)?.querySelectorAll("button") ?? [])].some((b) =>
        /^shade\b/i.test(b.getAttribute("aria-label") ?? ""),
      ),
    a.part,
  );

export const COLOURPICKER_CHECKS: Record<string, Check> = {
  async "hotkey-picks"(page, a) {
    await openPart(page, a);
    const target = (await cpSwatches(page, a)).find((s) => !s.current && s.key);
    if (!target) return { pass: false, note: "No colour shows a letter key" };
    await page.keyboard.press(target.key);
    await cpPause(page, 250);
    const now = await cpCurrent(page, a);
    const observed = { name: target.name, key: target.key, now };
    if (now === target.name) return { pass: true, observed };
    return {
      pass: false,
      note: `Pressed "${target.key}" for ${target.name}; the current colour is ${now ?? "not marked"}`,
      observed,
    };
  },

  async "current-exposed"(page, a) {
    await openPart(page, a);
    const o = await page.evaluate(
      ({ part, hl }) => {
        const b = document.querySelector(part)?.querySelector(hl);
        const attr = (n: string) => b?.getAttribute(n) ?? null;
        return {
          // A colour is named by aria-label; a list row (a website) by its text.
          label: attr("aria-label") ?? (b?.textContent?.trim() || null),
          pressed: attr("aria-pressed"),
          checked: attr("aria-checked"),
          current: attr("aria-current"),
          selected: attr("aria-selected"),
        };
      },
      { part: a.part, hl: a.highlighted },
    );
    if (!o.label) return { pass: false, note: "No item is marked current", observed: o };
    const on = (v: string | null) => !!v && v !== "false";
    const pass =
      o.pressed === "true" || o.checked === "true" || on(o.current) || o.selected === "true";
    if (pass) return { pass, observed: o };
    return {
      pass,
      note: `The current item ("${o.label}") is marked only by its look; aria-pressed, -checked, -current and -selected are all unset`,
      observed: o,
    };
  },

  async "tab-cycles-sections"(page, a) {
    await openPart(page, a);
    // Only a colour with shades has a shade row: move to one first.
    for (let i = 0; i < 6 && !(await cpHasShades(page, a)); i++) {
      await page.keyboard.press("ArrowRight");
      await cpPause(page, 200);
    }
    const from = await cpCurrent(page, a);
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press("Tab");
      await cpPause(page, 200);
      const f = await describeFocus(page, a);
      seen.push(f.inPart ? `${f.tag} ${f.name}` : `outside: ${await cpWhere(page, a)}`);
    }
    const hexAt = seen.findIndex((s) => s.startsWith("input"));
    const shade = seen.some((s) => /^button Shade\b/i.test(s));
    const after = seen[hexAt + 1] ?? "";
    // Wraps: after the hex field, Tab comes back to a colour.
    const back = hexAt >= 0 && after.startsWith("button") && !/^button Shade\b/i.test(after);
    const observed = { from, seen };
    if (hexAt >= 0 && shade && back) return { pass: true, observed };
    return { pass: false, note: `From ${from}, Tab went ${seen.join(" → ")}`, observed };
  },
};

Object.assign(CHECKS, COLOURPICKER_CHECKS);
