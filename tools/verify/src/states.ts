/**
 * Drives a render of the part into each captured state, using only the adapter. These are the
 * same recipes the capture used on the original (see each state's note in site.json):
 *
 *   default   opened from the trigger (clicked, in every state, when its note says "pressed")
 *   selected  Arrow Down ×3 (the note's arrow), or the item the note names as chosen, clicked
 *   hover     pointer over the 4th row (a dialog: its first link or button)
 *   focus     Tab from the search field until a row has keyboard focus (a dialog: Tab once)
 *   open      the first collapsed section's toggle (aria-expanded="false") clicked, pointer away
 *   filled    the capture's query typed into the search field
 *
 * A kit may name the element a state acts on: `data-kesai-target="hover focus"` (space-separated
 * states). That element is then used, before any recipe below: pointed at (hover), given keyboard
 * focus (focus) or clicked (selected, open, filled). It lets a part whose capture acted on one
 * particular control (Cal.com's booker: "pointer over the next open day") be put in the same state.
 * For filled, a drawing surface (a canvas or `data-kesai-pad`) gets a pointer stroke instead of a
 * click (Documenso's signature pad), and a target with `data-kesai-fill="a|b"` is clicked and
 * then each value is typed where focus lands, Tab between them (Documenso's "Add Signer", then an
 * email and a name).
 *
 * A list part's focus note may name arrows instead ("Arrow Down twice: the highlight on the third
 * field"); they are pressed. `empty` types the note's query, like `filled`.
 *
 * A standing part (a toolbar: on the page from load, no trigger) isn't opened; its states follow
 * its own notes:
 *
 *   default   as loaded
 *   selected  the key in the note pressed on the page ("2"), or on a phone the named tool tapped
 *   hover     pointer over the tool or card the note names ("Pointer over the Ellipse tool"); with
 *             none named, over the row the note names ("the first …"), else the first row
 *   focus     Tab from the page start until a tool (a card: its fold toggle) has keyboard focus
 *   open      a card's first collapsed toggle (aria-expanded="false") clicked
 *
 * A standing table's notes name rows and cells instead:
 *
 *   selected  the first N rows' checkboxes checked ("The first two rows checked")
 *   hover     pointer over the Nth row's first cell ("Pointer over the third row")
 *   focus     keyboard focus put on a cell (the adapter's `focusCell`, else a click)
 */
import type { Page } from "playwright";
import { boardState } from "./board.ts";
import { chartPanelState } from "./chartpanel.ts";
import type { OriginalState } from "./data.ts";
import { fieldsState } from "./fields.ts";
import { filterBarState } from "./filterbar.ts";
import { metricsBarState } from "./metricsbar.ts";
import { settingsFormState } from "./settingsform.ts";
import { type Adapter, ensureClosed, openPart } from "./suite.ts";
import { tbFocusCell } from "./table.ts";
import { tabsState } from "./tabs.ts";
import { standing } from "./toolbar.ts";
import { worldMapState } from "./worldmap.ts";

export const FREEZE_CSS =
  "*,*::before,*::after{animation-play-state:paused!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}";

/** The query the capture typed, from the state's note (`Typed "compan": …`, `"fern" typed`). */
export function queryOf(note: string | undefined): string {
  const n = note ?? "";
  return /typed\s+"([^"]+)"/i.exec(n)?.[1] ?? /"([^"]+)"\s+typed/i.exec(n)?.[1] ?? "a";
}

async function open(page: Page, a: Adapter, phone: boolean, click = false): Promise<void> {
  if (!phone && !click) {
    await openPart(page, a);
    return;
  }
  // No keyboard shortcut on a phone: tap the trigger. Also used when the capture clicked it
  // ("Status pressed: …"), since a keyboard open highlights the first row and a click doesn't.
  if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
  await ensureClosed(page, a);
  await page
    .locator((phone && a.phoneTrigger) || a.trigger)
    .first()
    .click();
  await page.locator(a.part).first().waitFor({ state: "visible", timeout: 10_000 });
  // The pointer leaves the trigger, so its hover fill doesn't stay in the picture.
  if (!phone) await page.mouse.move(2, 2);
  await page.waitForTimeout(500);
}

/** The arrow a selected state's note presses: `Arrow Right once`, `Arrow Down ×3`. */
export function arrowOf(note: string | undefined): { key: string; times: number } {
  const m = /\barrow (right|left|up|down)\b(?:\s*(once|twice|three times|×\s*(\d+)))?/i.exec(
    note ?? "",
  );
  if (!m?.[1]) return { key: "ArrowDown", times: 3 };
  const dir = m[1].toLowerCase();
  const word = m[2]?.toLowerCase();
  const times = word === "twice" ? 2 : word === "three times" ? 3 : m[3] ? Number(m[3]) : 1;
  return { key: `Arrow${dir[0]?.toUpperCase()}${dir.slice(1)}`, times };
}

/** The item a selected state's note names as chosen: `Last 7 days chosen: its dot shows` → "Last 7 days". */
export function chosenOf(note: string | undefined): string | null {
  return /^(.+?) chosen\b/i.exec(note ?? "")?.[1]?.trim() ?? null;
}

const ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth"];

/** The row a hover note points at, from 0: `Pointer over the third colour swatch` → 2. */
export function ordinalOf(note: string | undefined): number | null {
  const m = /\bover the (\w+)\b/i.exec(note ?? "");
  const i = ORDINALS.indexOf(m?.[1]?.toLowerCase() ?? "");
  return i < 0 ? null : i;
}

/** The tool a note names: `Pointer over the Ellipse tool`, `Rectangle made the active tool`. */
export function toolOf(note: string | undefined): string | null {
  const n = note ?? "";
  return (
    /over the ([\w-]+(?: [\w-]+)?) (?:tool|link|card)\b/i.exec(n)?.[1] ??
    /^([\w-]+(?: [\w-]+)?) made the active tool/i.exec(n)?.[1] ??
    null
  );
}

/** The key a note says was pressed: `("2" on desktop …)`. */
export function keyOf(note: string | undefined): string | null {
  return /"([^"]{1,12})"/.exec(note ?? "")?.[1] ?? null;
}

/**
 * The part's item named `name` (its aria-label, title, its label's, or its text), as a target to
 * point at: a visually hidden radio is pointed at through its label.
 */
async function itemNamed(page: Page, a: Adapter, name: string) {
  const index = await page.evaluate(
    ({ p, item, name }) => {
      const want = name.toLowerCase();
      const items = [...(document.querySelector(p)?.querySelectorAll(item) ?? [])];
      const label = (el: Element) => {
        const host = el.closest("label") ?? el;
        return [
          el.getAttribute("aria-label"),
          el.getAttribute("title"),
          host.getAttribute("aria-label"),
          host.getAttribute("title"),
          host.textContent,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
      };
      return items.findIndex((el) => label(el).includes(want));
    },
    { p: a.part, item: a.item, name },
  );
  if (index < 0) return null;
  const item = page.locator(a.part).first().locator(a.item).nth(index);
  // A hidden radio sits under its label's icon: point at the label.
  const label = item.locator("xpath=ancestor::label[1]");
  return (await label.count()) ? label : item;
}

/** The body cells of a table grouped into rows by their top edge, top to bottom. */
const tableRows = (page: Page, a: Adapter) =>
  page.evaluate(
    ({ p, item }) => {
      const cells = [...document.querySelectorAll<HTMLElement>(`${p} :is(${item})`)].filter(
        (c) => c.getClientRects().length > 0,
      );
      const tops = [...new Set(cells.map((c) => Math.round(c.getBoundingClientRect().y)))].sort(
        (x, y) => x - y,
      );
      return tops.map((top) =>
        cells
          .filter((c) => Math.round(c.getBoundingClientRect().y) === top)
          .map((c) => {
            const r = c.getBoundingClientRect();
            return { x: r.x, y: r.y, w: r.width, h: r.height };
          })
          .sort((m, n) => m.x - n.x),
      );
    },
    { p: a.part, item: a.item },
  );

/** A table's state from its note, or undefined when the note isn't about rows or cells. */
async function tableState(
  page: Page,
  a: Adapter,
  state: OriginalState,
): Promise<string | null | undefined> {
  const note = state.note ?? "";
  if (state.state === "selected" && /\brows? checked\b/i.test(note)) {
    const word = /\bfirst (\w+) rows?\b/i.exec(note)?.[1]?.toLowerCase() ?? "one";
    const count = Math.max(1, ["one", "two", "three", "four", "five"].indexOf(word) + 1);
    const boxes = page
      .locator(a.part)
      .first()
      .locator('input[type="checkbox"]:not([aria-hidden="true"]), [role="checkbox"]');
    const all = await boxes.count();
    let checked = 0;
    for (let i = 0; i < all && checked < count; i++) {
      const name = ((await boxes.nth(i).getAttribute("aria-label")) ?? "").trim();
      if (/^select all/i.test(name)) continue;
      await boxes.nth(i).click();
      checked++;
    }
    await page.mouse.move(2, 2);
    return checked === count ? null : `only ${checked} of ${count} row checkboxes to check`;
  }
  if (state.state === "hover" && /\brow\b/i.test(note)) {
    const rows = await tableRows(page, a);
    const cell = rows[ordinalOf(note) ?? 0]?.[0];
    if (!cell) return "no such row to point at";
    await page.mouse.move(cell.x + Math.min(40, cell.w / 2), cell.y + cell.h / 2);
    return null;
  }
  if (state.state === "focus" && /\bcell\b/i.test(note)) {
    await tbFocusCell(page, a);
    return null;
  }
  return undefined;
}

async function standingState(page: Page, a: Adapter, state: OriginalState): Promise<string | null> {
  const phone = state.variant === "phone";
  const chart = await chartPanelState(page, a, state);
  if (chart !== undefined) return chart;
  const tabs = await tabsState(page, a, state);
  if (tabs !== undefined) return tabs;
  const bar = await metricsBarState(page, a, state);
  if (bar !== undefined) return bar;
  const filters = await filterBarState(page, a, state);
  if (filters !== undefined) return filters;
  const map = await worldMapState(page, a, state);
  if (map !== undefined) return map;
  const board = await boardState(page, a, state);
  if (board !== undefined) return board;
  const form = await settingsFormState(page, a, state);
  if (form !== undefined) return form;
  const fields = await fieldsState(page, a, state);
  if (fields !== undefined) return fields;
  const table = await tableState(page, a, state);
  if (table !== undefined) return table;
  switch (state.state) {
    case "default":
      return null;
    case "selected": {
      const key = keyOf(state.note);
      if (!phone && key) {
        await page.mouse.move(2, 2);
        await page.keyboard.press(key);
        return null;
      }
      const name = toolOf(state.note);
      const tool = name ? await itemNamed(page, a, name) : null;
      if (!tool) return `no tool named "${name ?? "?"}" to select`;
      await tool.click();
      return null;
    }
    case "hover": {
      const name = toolOf(state.note);
      if (!name) {
        // Not a toolbar: the row the note names ("the first relative time"), else the first.
        const row = page
          .locator(a.part)
          .first()
          .locator(a.item)
          .nth(ordinalOf(state.note) ?? 0);
        if (!(await row.count())) return "the part has nothing to hover";
        await row.hover();
        return null;
      }
      const tool = await itemNamed(page, a, name);
      if (!tool) return `no tool named "${name}" to point at`;
      await tool.hover();
      return null;
    }
    case "open": {
      // A card or drawer with a fold (a breakdown, a collapsed group): its first toggle, clicked.
      const toggle = page.locator(a.part).first().locator(a.expand).first();
      if (!(await toggle.count())) return "the part has no collapsible section (no expand toggle)";
      await toggle.click();
      await page.mouse.move(2, 2);
      return null;
    }
    case "focus": {
      await page.mouse.move(2, 2);
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press("Tab");
        // A tool, or (a card) its fold toggle: the first one Tab lands on.
        const on = await page.evaluate(
          ({ p, item, expand }) =>
            !!document.activeElement?.closest(`${p} ${item}, ${p} ${expand}`),
          { p: a.part, item: a.item, expand: a.expand },
        );
        if (on) return null;
      }
      return "Tab from the page start never put keyboard focus on a tool";
    }
    default:
      return `no recipe for the "${state.state}" state of a standing part`;
  }
}

/** A signature-like stroke across a drawing surface, with the pointer. */
async function strokeAcross(page: Page, target: ReturnType<Page["locator"]>): Promise<void> {
  const box = await target.boundingBox();
  if (!box) return;
  const y = box.y + box.height * 0.6;
  await page.mouse.move(box.x + box.width * 0.2, y);
  await page.mouse.down();
  for (const [fx, dy] of [
    [0.25, -0.25],
    [0.3, 0.1],
    [0.36, -0.2],
    [0.42, 0.05],
    [0.5, -0.15],
    [0.58, 0.08],
    [0.66, -0.1],
    [0.78, 0],
  ] as const)
    await page.mouse.move(box.x + box.width * fx, y + box.height * dy, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  await page.mouse.move(2, 2);
}

/** The kit's own target for a state (`data-kesai-target`), driven as that state's action. */
async function targetState(page: Page, a: Adapter, state: string): Promise<boolean> {
  const target = page.locator(`${a.part} [data-kesai-target~="${state}"]`).first();
  if (!(await target.count())) return false;
  switch (state) {
    case "hover":
      await target.hover();
      return true;
    case "focus":
      // A key press first, so the focus that follows is keyboard focus (:focus-visible).
      await page.mouse.move(2, 2);
      await page.keyboard.press("Shift");
      await target.focus();
      return true;
    case "filled": {
      if (
        await target.evaluate((e) => e.tagName === "CANVAS" || e.hasAttribute("data-kesai-pad"))
      ) {
        await strokeAcross(page, target);
        return true;
      }
      const fill = await target.getAttribute("data-kesai-fill");
      await target.click();
      for (const [i, value] of (fill ? fill.split("|") : []).entries()) {
        if (i) await page.keyboard.press("Tab");
        await page.keyboard.type(value);
      }
      await page.mouse.move(2, 2);
      return true;
    }
    case "selected": {
      // Every marked element, in order: a capture may select more than one (two table rows).
      const all = page.locator(`${a.part} [data-kesai-target~="selected"]`);
      for (let i = 0; i < (await all.count()); i++) await all.nth(i).click();
      await page.mouse.move(2, 2);
      return true;
    }
    case "open":
      await target.click();
      await page.mouse.move(2, 2);
      return true;
    default:
      return false;
  }
}

/** Put the part in `state`. Returns why it couldn't, or null when it is there. */
export async function driveState(
  page: Page,
  a: Adapter,
  state: OriginalState,
  /** Open with a click (as the capture did) rather than from the keyboard. */
  clicked = false,
): Promise<string | null> {
  const phone = state.variant === "phone";
  if (phone && a.phonePart) a = { ...a, part: a.phonePart };
  if (await standing(page, a)) {
    const why = (await targetState(page, a, state.state))
      ? null
      : await standingState(page, a, state);
    if (why) return why;
    await page.addStyleTag({ content: FREEZE_CSS });
    await page.waitForTimeout(600);
    return null;
  }
  await open(page, a, phone, clicked);
  const part = page.locator(a.part).first();
  if (state.state !== "default" && (await targetState(page, a, state.state))) {
    await page.addStyleTag({ content: FREEZE_CSS });
    await page.waitForTimeout(600);
    return null;
  }
  switch (state.state) {
    case "default":
      break;
    case "selected": {
      // The note's arrow ("Arrow Right once", "Arrow Down ×2"), else Arrow Down ×3 (a list).
      // A preset the note names as chosen ("Last 7 days chosen: …") is clicked, pointer away.
      const chosen = chosenOf(state.note);
      const pick = chosen ? await itemNamed(page, a, chosen) : null;
      if (pick) {
        await pick.click();
        await page.mouse.move(2, 2);
        break;
      }
      const arrow = arrowOf(state.note);
      for (let i = 0; i < arrow.times; i++) await page.keyboard.press(arrow.key);
      break;
    }
    case "hover": {
      // A list part: the row the note names ("the second colour swatch"), else the 4th row, as
      // captured. A dialog (no rows): its first link or button.
      const rows = part.locator(a.item);
      const row = (await rows.count())
        ? rows.nth(ordinalOf(state.note) ?? 3)
        : part.locator("a[href], button").first();
      if (!(await row.count())) return "the part has nothing to hover";
      await row.hover();
      break;
    }
    case "focus": {
      // A list whose keyboard focus is a highlight: the note's arrows ("Arrow Down twice").
      if (/\barrow (up|down|left|right)\b/i.test(state.note ?? "")) {
        const arrow = arrowOf(state.note);
        for (let i = 0; i < arrow.times; i++) await page.keyboard.press(arrow.key);
        await page.mouse.move(2, 2);
        break;
      }
      if (!(await part.locator(a.item).count())) {
        // No rows (a dialog): Tab once from where opening put focus, as captured.
        await page.keyboard.press("Tab");
        await page.mouse.move(2, 2);
        break;
      }
      let onRow = false;
      for (let i = 0; i < 6 && !onRow; i++) {
        await page.keyboard.press("Tab");
        onRow = await page.evaluate(
          ({ p, item }) => !!document.activeElement?.closest(`${p} ${item}`),
          { p: a.part, item: a.item },
        );
      }
      if (!onRow) return "Tab from the search field never put keyboard focus on a row";
      await page.mouse.move(2, 2);
      break;
    }
    case "open": {
      const toggle = part.locator(a.expand).first();
      if (!(await toggle.count())) return "the part has no collapsible section (no expand toggle)";
      await toggle.click();
      // As the captures do: the pointer leaves, so the toggle isn't caught mid-hover.
      await page.mouse.move(2, 2);
      break;
    }
    case "empty":
    case "filled": {
      // The search field, else (a picker's hex field) the part's text input.
      const field = (await page.locator(a.input).count())
        ? page.locator(a.input).first()
        : part.locator('input:not([type]), input[type="text"], input[type="search"]').first();
      if (!(await field.count())) return "the part has no field to type into";
      // An empty state whose note names no query: a search nothing matches.
      const typed = queryOf(state.note);
      await field.fill(state.state === "empty" && typed === "a" ? "zzzzqx" : typed);
      break;
    }
    default:
      return `no recipe for the "${state.state}" state`;
  }
  await page.addStyleTag({ content: FREEZE_CSS });
  await page.waitForTimeout(600);
  return null;
}

/** Apply a theme on top of the context's colour scheme: shadcn kits follow `.dark` on <html>. */
export async function applyTheme(page: Page, variant: OriginalState["variant"]): Promise<void> {
  const dark = variant === "dark";
  await page.evaluate((d) => {
    document.documentElement.classList.toggle("dark", d);
    document.documentElement.style.colorScheme = d ? "dark" : "light";
  }, dark);
}
