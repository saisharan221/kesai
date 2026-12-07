// Helpers shared by Plane's part specs (selfhost/plane/parts/*.ts). The keyboard checks use the
// verify suite's ids (tools/verify/src/suite.ts), so the same check runs on a kit.
import type { ScreenVariant } from "@cc/core/sites";
import type { Page } from "playwright";
import { activeInfo, type KeyboardResult } from "../../../src/partrun.ts";

export { activeInfo };

/** Orbit Mobile's work items: every part is captured here. */
export const ROUTE = "/fernhill/projects/00000000-0000-4000-8000-00000000b001/issues/";
/** Loaded: the first row of the list (also the first row on a phone). */
export const READY = 'text="ORB-17"';
/** ORB-17, "Cache job attachments for offline viewing": the row whose pills are opened. */
export const ROW = '[data-kesai-component="IssueBlockRoot"]:has-text("ORB-17")';

export const pause = (page: Page, ms = 150) => page.waitForTimeout(ms);

/**
 * Plane opens with its sidebar expanded, which on a 390px phone covers two thirds of the
 * screen; a phone user collapses it first, so the phone captures do too.
 */
export async function prepare(page: Page, variant?: ScreenVariant): Promise<void> {
  await page.locator(READY).first().waitFor({ state: "visible", timeout: 30_000 });
  if (variant === "phone") {
    const collapse = page.locator('button[aria-label="Collapse sidebar"]:visible').first();
    if (await collapse.count()) await collapse.click();
  }
  await pause(page, 500);
}

/** Put the work items in a layout (Plane remembers the last one on the server). */
export async function layout(page: Page, name: "List" | "Board" | "Table"): Promise<void> {
  const btn = page.locator(`button[aria-label="${name} Layout"]`);
  if ((await btn.getAttribute("aria-selected")) !== "true") {
    await btn.click();
    await pause(page, 1500);
  }
}

/** A property pill on the ORB-17 row, by the start of its accessible name ("State", "Labels"). */
export const pill = (name: string) => `${ROW} button[aria-label^="${name}"]`;

/** Focus is inside `sel`. */
export const focusIn = (page: Page, sel: string) =>
  page.evaluate((s) => !!document.querySelector(s)?.contains(document.activeElement), sel);

/** The focused element (or its parent) shows an outline or box-shadow. */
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

export type KCheck = { id: string; check: string; run: (page: Page) => Promise<KeyboardResult> };

const visible = (page: Page, sel: string) =>
  page
    .locator(sel)
    .first()
    .isVisible()
    .catch(() => false);

/**
 * The suite's checks for a popup list that opens from a button: a property select (with or
 * without a search field), a filter list, or a menu. Opened from the focused trigger with Enter.
 *
 * - `popup`: the open popup.
 * - `item`: its rows.
 * - `highlighted`: the highlighted row (Base UI marks it `data-highlighted`).
 * - `input`: the search field, when the popup has one (then the first check is
 *   `open-focuses-input`, otherwise `open-moves-focus`).
 * - `enterChanges`: what Enter on the second row changes outside the popup, for the note.
 */
export function popupChecks(o: {
  focusTrigger: (page: Page) => Promise<void>;
  /** The button that opens it (re-rendered on close, so focus is compared by selector). */
  trigger: string;
  popup: string;
  item: string;
  highlighted: string;
  input?: string;
  openKey?: string;
  /** Leave out checks that do not apply, with the reason recorded in the evidence. */
  skip?: string[];
  /** Runs after enter-runs has changed the row, so later checks and the flow see the seed. */
  afterEnter?: () => Promise<void>;
}): KCheck[] {
  const open = async (page: Page) => {
    await o.focusTrigger(page);
    await page.evaluate(() => document.activeElement?.setAttribute("data-kesai-opener", ""));
    await page.keyboard.press(o.openKey ?? "Enter");
    await page.locator(o.popup).first().waitFor({ state: "visible", timeout: 10_000 });
    await pause(page, 500);
  };
  const current = (page: Page) =>
    page.evaluate(
      ({ popup, hl }) =>
        (document.querySelector(popup)?.querySelector(hl)?.textContent ?? "").trim(),
      { popup: o.popup, hl: o.highlighted },
    );
  const checks: KCheck[] = [
    o.input
      ? {
          id: "open-focuses-input",
          check: "Enter on the pill opens the list and puts focus in its search field",
          run: async (page) => {
            await open(page);
            const inInput = await page.evaluate(
              (s) => !!document.activeElement?.matches(s),
              o.input as string,
            );
            const now = await activeInfo(page);
            return { pass: inInput, note: `focus went to ${now.tag} "${now.name}"`, observed: now };
          },
        }
      : {
          id: "open-moves-focus",
          check: "Enter on the button opens it and moves focus into it",
          run: async (page) => {
            await open(page);
            const inside = await focusIn(page, o.popup);
            const now = await activeInfo(page);
            return {
              pass: inside,
              note: `focus stayed on ${now.tag} "${now.name}"`,
              observed: now,
            };
          },
        },
    {
      id: "arrow-down-moves",
      check: "Arrow Down moves the highlight to another row",
      run: async (page) => {
        await open(page);
        const from = await current(page);
        await page.keyboard.press("ArrowDown");
        await pause(page, 200);
        const to = await current(page);
        return {
          pass: !!to && from !== to,
          note: from ? `the highlight stayed on "${from}"` : `no row was highlighted, then "${to}"`,
          observed: { from, to },
        };
      },
    },
    {
      id: "arrow-up-moves",
      check: "Arrow Up moves it back",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("ArrowDown");
        await pause(page, 200);
        const first = await current(page);
        await page.keyboard.press("ArrowDown");
        await pause(page, 200);
        await page.keyboard.press("ArrowUp");
        await pause(page, 200);
        const back = await current(page);
        return {
          pass: !!first && back === first,
          note: `after Down, Down, Up the highlight is on "${back}", not "${first}"`,
          observed: { first, back },
        };
      },
    },
    {
      id: "highlight-announced",
      check:
        "The highlighted row is exposed: focused, pointed at by aria-activedescendant, or a selected option",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("ArrowDown");
        await pause(page, 200);
        const r = await page.evaluate(
          ({ popup, hl }) => {
            const h = document.querySelector(popup)?.querySelector(hl) as HTMLElement | null;
            const a = document.activeElement;
            return {
              focusOnHighlighted: !!h && a === h,
              activeDescendant: a?.getAttribute("aria-activedescendant") ?? null,
              highlightedId: h?.id || null,
              role: h?.getAttribute("role") ?? null,
              ariaSelected: h?.getAttribute("aria-selected") ?? null,
            };
          },
          { popup: o.popup, hl: o.highlighted },
        );
        const pass =
          r.focusOnHighlighted ||
          (!!r.activeDescendant && r.activeDescendant === r.highlightedId) ||
          (r.ariaSelected === "true" && r.role === "option");
        return {
          pass,
          note: "the highlight is visual only: no focus, aria-activedescendant or aria-selected on it",
          observed: r,
        };
      },
    },
    {
      id: "enter-runs",
      check: "Enter on the highlighted row applies it",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("ArrowDown");
        await pause(page, 200);
        const target = await current(page);
        const checkedBefore = await page.evaluate(
          (popup) =>
            [
              ...(document
                .querySelector(popup)
                ?.querySelectorAll('[aria-selected="true"], [aria-checked="true"]') ?? []),
            ].map((e) => (e.textContent ?? "").trim()),
          o.popup,
        );
        await page.keyboard.press("Enter");
        await pause(page, 1200);
        const label = await page
          .locator(o.trigger)
          .first()
          .evaluate((el) => `${el.getAttribute("aria-label") ?? ""} ${el.textContent ?? ""}`.trim())
          .catch(() => "");
        const shown = await page.evaluate(
          ({ popup, label }) => {
            const p = document.querySelector(popup);
            return {
              open: !!p && (p as HTMLElement).offsetParent !== null,
              trigger: label,
              checked: [
                ...(p?.querySelectorAll('[aria-selected="true"], [aria-checked="true"]') ?? []),
              ].map((e) => (e.textContent ?? "").trim()),
            };
          },
          { popup: o.popup, label },
        );
        await o.afterEnter?.();
        // Applied: the pill now names it, or (a multi-pick list that stays open) its check flipped.
        const toggled = checkedBefore.includes(target) !== shown.checked.includes(target);
        const pass = !!target && (shown.trigger.includes(target) || (shown.open && toggled));
        return {
          pass,
          note: `Enter on "${target}": the pill reads "${shown.trigger}"`,
          observed: { target, checkedBefore, ...shown },
        };
      },
    },
    {
      id: "escape-closes",
      check: "Escape closes it",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("Escape");
        await pause(page, 700);
        const still = await visible(page, o.popup);
        return { pass: !still, note: "it stayed open after Escape", observed: { still } };
      },
    },
    {
      id: "escape-restores-focus",
      check: "After Escape, focus returns to the button that opened it",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("Escape");
        await pause(page, 700);
        const back = await page
          .locator(o.trigger)
          .first()
          .evaluate((el) => el === document.activeElement)
          .catch(() => false);
        const now = await activeInfo(page);
        return {
          pass: back,
          note: `focus went to ${now.tag === "body" ? "the page body" : `${now.tag} "${now.name}"`}`,
          observed: now,
        };
      },
    },
    {
      id: "focus-visible",
      check: "The focused button and the field or row in focus show a visible focus ring",
      run: async (page) => {
        await o.focusTrigger(page);
        await page.keyboard.press("Shift");
        const trigger = await ring(page);
        await page.keyboard.press(o.openKey ?? "Enter");
        await page.locator(o.popup).first().waitFor({ state: "visible", timeout: 10_000 });
        await pause(page, 400);
        await page.keyboard.press("ArrowDown");
        await pause(page, 200);
        const inside = await ring(page);
        const now = await activeInfo(page);
        return {
          pass: trigger && inside,
          note: `ring on the trigger ${trigger}, on ${now.tag} "${now.name}" inside ${inside}`,
          observed: { trigger, inside, focused: now },
        };
      },
    },
  ];
  return checks.filter((c) => !o.skip?.includes(c.id));
}

/** The suite's dialog checks, run on the original. */
export function dialogChecks(o: {
  focusTrigger: (page: Page) => Promise<void>;
  dialog: string;
  openKey?: string;
  /** Opens it another way when there is no trigger to focus (a shortcut on the page). */
  openWith?: (page: Page) => Promise<void>;
  /** The first check: focus lands in a field, or anywhere inside. */
  first?: "open-focuses-input" | "open-moves-focus";
  input?: string;
}): KCheck[] {
  const open = async (page: Page) => {
    await o.focusTrigger(page);
    await page.evaluate(() => document.activeElement?.setAttribute("data-kesai-opener", ""));
    if (o.openWith) await o.openWith(page);
    else await page.keyboard.press(o.openKey ?? "Enter");
    await page.locator(o.dialog).first().waitFor({ state: "visible", timeout: 10_000 });
    await pause(page, 700);
  };
  const firstCheck: KCheck =
    o.first === "open-focuses-input"
      ? {
          id: "open-focuses-input",
          check: "Opening puts focus in its first field",
          run: async (page) => {
            await open(page);
            const ok = await page.evaluate(
              (s) => !!document.activeElement?.matches(s),
              o.input ?? "input",
            );
            const now = await activeInfo(page);
            return { pass: ok, note: `focus went to ${now.tag} "${now.name}"`, observed: now };
          },
        }
      : {
          id: "open-moves-focus",
          check: "Opening moves focus into it",
          run: async (page) => {
            await open(page);
            const inside = await focusIn(page, o.dialog);
            const now = await activeInfo(page);
            return {
              pass: inside,
              note: `focus stayed on ${now.tag} "${now.name}"`,
              observed: now,
            };
          },
        };
  return [
    firstCheck,
    {
      id: "dialog-named",
      check: "It has an accessible name",
      run: async (page) => {
        await open(page);
        const info = await page
          .locator(o.dialog)
          .first()
          .evaluate((d) => {
            const by = d.getAttribute("aria-labelledby");
            return {
              role: d.getAttribute("role"),
              label: d.getAttribute("aria-label"),
              labelledbyText: by
                ? by
                    .split(/\s+/)
                    .map((id) => document.getElementById(id)?.textContent ?? "")
                    .join(" ")
                    .trim()
                : null,
            };
          });
        return {
          pass:
            (info.role === "dialog" || info.role === "alertdialog") &&
            !!(info.label || info.labelledbyText),
          note: "no aria-label, and aria-labelledby names nothing",
          observed: info,
        };
      },
    },
    {
      id: "focus-trapped",
      check: "Tab and Shift+Tab keep focus inside it",
      run: async (page) => {
        await open(page);
        const out: string[] = [];
        for (const k of [
          "Tab",
          "Tab",
          "Tab",
          "Tab",
          "Tab",
          "Tab",
          "Tab",
          "Tab",
          "Tab",
          "Tab",
          "Tab",
          "Tab",
          "Shift+Tab",
          "Shift+Tab",
          "Shift+Tab",
        ]) {
          await page.keyboard.press(k);
          await pause(page, 80);
          if (!(await focusIn(page, o.dialog))) out.push(`${k} → ${(await activeInfo(page)).name}`);
        }
        const names = [...new Set(out.map((o) => o.split(" → ")[1]?.split("\n")[0]?.slice(0, 24)))];
        return {
          pass: out.length === 0,
          note: `focus left it on ${out.length} of 15 presses, to ${names.slice(0, 3).join(", ")}`.slice(
            0,
            200,
          ),
          observed: { out },
        };
      },
    },
    {
      id: "escape-closes",
      check: "Escape closes it",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("Escape");
        await pause(page, 800);
        const still = await visible(page, o.dialog);
        return { pass: !still, note: "Escape left it open", observed: { still } };
      },
    },
    {
      id: "escape-restores-focus",
      check: "After Escape, focus returns to what opened it",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("Escape");
        await pause(page, 800);
        const back = await page.evaluate(
          () => !!document.activeElement?.hasAttribute("data-kesai-opener"),
        );
        const now = await activeInfo(page);
        return {
          pass: back,
          note: `focus went to ${now.tag === "body" ? "the page body" : `${now.tag} "${now.name}"`}`,
          observed: now,
        };
      },
    },
    {
      id: "focus-visible",
      check: "Every control Tab reaches inside it shows a visible focus ring",
      run: async (page) => {
        await open(page);
        const missing: string[] = [];
        for (let i = 0; i < 8; i++) {
          if ((await focusIn(page, o.dialog)) && !(await ring(page)))
            missing.push((await activeInfo(page)).name || "(unnamed)");
          await page.keyboard.press("Tab");
          await pause(page, 80);
        }
        return {
          pass: missing.length === 0,
          note: `no ring on: ${[...new Set(missing)].join(", ")}`.slice(0, 200),
          observed: { missing },
        };
      },
    },
  ];
}

/**
 * Put ORB-17 back as seeded after checks that pick a value (Enter on a row applies it):
 * Backlog, Medium, Priya, Offline and Performance, starting tomorrow and due in nine days.
 */
export async function restoreRow(): Promise<void> {
  const sql = `
    update issues set
      state_id = (select id from states where project_id = issues.project_id and name = 'Backlog' and deleted_at is null),
      priority = 'medium', start_date = current_date + 1, target_date = current_date + 9
    where name = 'Cache job attachments for offline viewing';
    delete from issue_assignees where issue_id = (select id from issues where name = 'Cache job attachments for offline viewing')
      and (deleted_at is not null or assignee_id <> (select id from users where email = 'priya@fernhill.example.com'));
    insert into issue_assignees (id, created_at, updated_at, issue_id, assignee_id, project_id, workspace_id)
      select gen_random_uuid(), now(), now(), i.id, u.id, i.project_id, i.workspace_id
      from issues i, users u where i.name = 'Cache job attachments for offline viewing' and u.email = 'priya@fernhill.example.com'
      and not exists (select 1 from issue_assignees a where a.issue_id = i.id and a.assignee_id = u.id);
    delete from issue_labels where issue_id = (select id from issues where name = 'Cache job attachments for offline viewing')
      and (deleted_at is not null or label_id not in (select id from labels where name in ('Offline', 'Performance')));
    insert into issue_labels (id, created_at, updated_at, issue_id, label_id, project_id, workspace_id)
      select gen_random_uuid(), now(), now(), i.id, l.id, i.project_id, i.workspace_id
      from issues i join labels l on l.project_id = i.project_id and l.name in ('Offline', 'Performance')
      where i.name = 'Cache job attachments for offline viewing'
      and not exists (select 1 from issue_labels x where x.issue_id = i.id and x.label_id = l.id);
    update project_user_properties set display_filters = display_filters || '{"group_by":"state","layout":"list"}'::jsonb,
      display_properties = (select jsonb_object_agg(k, true) from jsonb_object_keys(display_properties) k);`;
  const p = Bun.spawnSync(
    ["docker", "exec", "-i", "kesai-pg", "psql", "-U", "postgres", "-d", "plane", "-q"],
    {
      stdin: new TextEncoder().encode(sql),
    },
  );
  if (p.exitCode !== 0) throw new Error(`restoreRow: ${p.stderr.toString()}`);
}

/** Outline and box-shadow of an element, to compare at rest and focused. */
const ringOf = (page: Page, id: string) =>
  page.evaluate((id) => {
    const el = document.querySelector(`[data-kesai-stop="${id}"]`);
    if (!el) return "";
    const cs = getComputedStyle(el);
    const ol =
      cs.outlineStyle !== "none" && Number.parseFloat(cs.outlineWidth) > 0
        ? `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`
        : "";
    return `${ol}|${cs.boxShadow}|${cs.borderColor}`;
  }, id);

/**
 * Checks for a part that stands on the page (a board, a table, a sidebar): Tab walks its controls
 * in order, and each one shows a focus ring it doesn't have at rest. `start` is focused first
 * (inside the part); at most `limit` stops are walked.
 */
export function standingChecks(o: {
  setup: (page: Page) => Promise<void>;
  root: string;
  start: string;
  limit?: number;
}): KCheck[] {
  const limit = o.limit ?? 40;
  const mark = (page: Page) =>
    page.evaluate((root) => {
      const r = document.querySelector(root);
      const all = [
        ...(r?.querySelectorAll("a[href],button,input,select,textarea,[tabindex]") ?? []),
      ].filter(
        (e) =>
          (e as HTMLElement).tabIndex >= 0 &&
          !(e as HTMLButtonElement).disabled &&
          e.getBoundingClientRect().width > 0,
      );
      for (const [i, e] of all.entries()) e.setAttribute("data-kesai-stop", String(i));
      return all.length;
    }, o.root);
  const here = (page: Page) =>
    page.evaluate(() => document.activeElement?.getAttribute("data-kesai-stop") ?? null);
  return [
    {
      id: "tab-reaches-all",
      check: "Tab visits its controls one after another without skipping any",
      run: async (page) => {
        await o.setup(page);
        const total = await mark(page);
        await page.locator(o.start).first().focus();
        const seen: number[] = [];
        let first = await here(page);
        if (first !== null) seen.push(Number(first));
        for (let i = 0; i < Math.min(total, limit); i++) {
          await page.keyboard.press("Tab");
          const id = await here(page);
          if (id === null) break;
          seen.push(Number(id));
        }
        first = null;
        const skips = seen.slice(1).filter((n, i) => n !== (seen[i] ?? -2) + 1).length;
        const left = seen.length < Math.min(total, limit + 1);
        return {
          pass: skips === 0 && !left,
          note: left
            ? `Tab left the part after ${seen.length} of ${total} controls`
            : `${skips} skips or jumps in ${seen.length} stops`,
          observed: { total, walked: seen.length, skips },
        };
      },
    },
    {
      id: "focus-visible",
      check: "Each control shows a visible focus ring when reached with Tab",
      run: async (page) => {
        await o.setup(page);
        const total = await mark(page);
        const n = Math.min(total, 15);
        const rest: string[] = [];
        for (let i = 0; i < n; i++) rest.push(await ringOf(page, String(i)));
        await page.locator(o.start).first().focus();
        await page.keyboard.press("Shift+Tab");
        const missing: string[] = [];
        for (let i = 0; i < n + 1; i++) {
          await page.keyboard.press("Tab");
          await pause(page, 80);
          const id = await here(page);
          if (id === null || Number(id) >= n) continue;
          const now = await ringOf(page, id);
          if (now === rest[Number(id)])
            missing.push((await activeInfo(page)).name.split("\n")[0]?.slice(0, 24) ?? "");
        }
        return {
          pass: missing.length === 0,
          note: `no ring on ${missing.length} of ${n}: ${[...new Set(missing)].slice(0, 3).join(", ")}`.slice(
            0,
            200,
          ),
          observed: { checked: n, missing },
        };
      },
    },
  ];
}
