// Helpers shared by the part specs (selfhost/documenso/parts/*.ts), as Cal.com's.
import type { Page } from "playwright";
import { activeInfo, type KeyboardResult } from "../../../src/partrun.ts";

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

type KCheck = { id: string; check: string; run: (page: Page) => Promise<KeyboardResult> };

/**
 * The suite's dialog checks (ids the verify CLI runs on a kit), run on the original: open with
 * the keyboard from `trigger`, then each check on a fresh page.
 */
export function dialogChecks(o: {
  /** Prepare the page (wait for it) before the trigger is focused. */
  ready: (page: Page) => Promise<void>;
  /** Focus the trigger. */
  focusTrigger: (page: Page) => Promise<void>;
  /** The open dialog. */
  dialog: string;
  /** Keys that open it from the focused trigger (default Enter). */
  openKey?: string;
  /** Where focus should return, when not the focused trigger (a menu row's own button). */
  opener?: string;
  /** Opens it another way, when the keyboard cannot (recorded by a check of its own). */
  openWith?: (page: Page) => Promise<void>;
}): KCheck[] {
  const open = async (page: Page) => {
    await o.ready(page);
    await o.focusTrigger(page);
    // Remember the element that opened it, to check where focus returns.
    if (o.opener)
      await page
        .locator(o.opener)
        .first()
        .evaluate((el) => el.setAttribute("data-kesai-opener", ""));
    else await page.evaluate(() => document.activeElement?.setAttribute("data-kesai-opener", ""));
    if (o.openWith) await o.openWith(page);
    else await page.keyboard.press(o.openKey ?? "Enter");
    await page.locator(o.dialog).first().waitFor({ state: "visible", timeout: 10_000 });
    await pause(page, 600);
  };
  const isOpen = (page: Page) =>
    page
      .locator(o.dialog)
      .first()
      .isVisible()
      .catch(() => false);
  return [
    {
      id: "open-moves-focus",
      check: "Opening moves focus into the dialog",
      run: async (page) => {
        await open(page);
        const inside = await focusIn(page, o.dialog);
        const now = await activeInfo(page);
        return { pass: inside, note: `focus stayed on ${now.tag} "${now.name}"`, observed: now };
      },
    },
    {
      id: "dialog-named",
      check: "The dialog has an accessible name",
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
          note: "the dialog has no aria-label and its aria-labelledby names nothing",
          observed: info,
        };
      },
    },
    {
      id: "focus-trapped",
      check: "Tab and Shift+Tab keep focus inside the dialog",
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
          "Shift+Tab",
          "Shift+Tab",
          "Shift+Tab",
        ]) {
          await page.keyboard.press(k);
          await pause(page, 80);
          if (!(await focusIn(page, o.dialog))) out.push(`${k} → ${(await activeInfo(page)).name}`);
        }
        return {
          pass: out.length === 0,
          note: `focus left the dialog: ${out.join("; ")}`,
          observed: { out },
        };
      },
    },
    {
      id: "escape-closes",
      check: "Escape closes the dialog",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("Escape");
        await pause(page, 600);
        const still = await isOpen(page);
        return { pass: !still, note: "Escape left the dialog open", observed: { still } };
      },
    },
    {
      id: "escape-restores-focus",
      check: "After Escape, focus returns to the button that opened it",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("Escape");
        await pause(page, 700);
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
      check: "Every control in the dialog shows a visible focus ring",
      run: async (page) => {
        await open(page);
        const missing: string[] = [];
        for (let i = 0; i < 8; i++) {
          if (!(await ring(page))) missing.push((await activeInfo(page)).name || "(unnamed)");
          await page.keyboard.press("Tab");
          await pause(page, 80);
        }
        return {
          pass: missing.length === 0,
          note: `no ring on: ${[...new Set(missing)].join(", ")}`,
          observed: { missing },
        };
      },
    },
  ];
}

/**
 * The suite's menu checks (a menu of rows that opens from a button), run on the original:
 * open-moves-focus, arrow-down-moves, arrow-up-moves, highlight-announced, enter-runs,
 * escape-closes, escape-restores-focus, focus-visible.
 */
export function menuChecks(o: {
  ready: (page: Page) => Promise<void>;
  focusTrigger: (page: Page) => Promise<void>;
  /** The open menu. */
  menu: string;
  /** Its rows. */
  item: string;
  openKey?: string;
}): KCheck[] {
  const open = async (page: Page) => {
    await o.ready(page);
    await o.focusTrigger(page);
    await page.evaluate(() => document.activeElement?.setAttribute("data-kesai-opener", ""));
    await page.keyboard.press(o.openKey ?? "Enter");
    await page.locator(o.menu).first().waitFor({ state: "visible", timeout: 10_000 });
    await pause(page, 400);
  };
  /** The highlighted row's text: the focused row, or one marked data-highlighted. */
  const highlighted = (page: Page) =>
    page.evaluate(
      ({ menu, item }) => {
        const m = document.querySelector(menu);
        const rows = [...(m?.querySelectorAll(item) ?? [])];
        const h =
          rows.find((r) => r.contains(document.activeElement)) ??
          rows.find((r) => r.hasAttribute("data-highlighted")) ??
          rows.find(
            (r) =>
              r.getAttribute("data-selected") === "true" ||
              r.getAttribute("aria-selected") === "true",
          );
        // The row's position as well as its text: two rows can share a label (an organisation and
        // its team are both "Harbourline Studio").
        return h ? `${rows.indexOf(h) + 1}. ${(h.textContent ?? "").trim()}` : "";
      },
      { menu: o.menu, item: o.item },
    );
  return [
    {
      id: "open-moves-focus",
      check: "Opening moves focus into the menu",
      run: async (page) => {
        await open(page);
        const inside = await focusIn(page, o.menu);
        const now = await activeInfo(page);
        return { pass: inside, note: `focus stayed on ${now.tag} "${now.name}"`, observed: now };
      },
    },
    {
      id: "arrow-down-moves",
      check: "Arrow Down moves the highlight to the next row",
      run: async (page) => {
        await open(page);
        const from = await highlighted(page);
        await page.keyboard.press("ArrowDown");
        await pause(page);
        const to = await highlighted(page);
        return {
          pass: !!to && to !== from,
          note: `highlight "${from}" → "${to}"`,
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
        await pause(page);
        const first = await highlighted(page);
        await page.keyboard.press("ArrowDown");
        await pause(page);
        await page.keyboard.press("ArrowUp");
        await pause(page);
        const back = await highlighted(page);
        return {
          pass: !!first && back === first,
          note: `back on "${back}", not "${first}"`,
          observed: { first, back },
        };
      },
    },
    {
      id: "highlight-announced",
      check: "The highlighted row has focus, so a screen reader announces it",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("ArrowDown");
        await pause(page);
        const o2 = await page.evaluate(
          ({ menu, item }) => {
            const m = document.querySelector(menu);
            const el = document.activeElement;
            return {
              onRow: !!el && !!m?.contains(el) && !!el.closest(item),
              role: el?.getAttribute("role") ?? null,
            };
          },
          { menu: o.menu, item: o.item },
        );
        return { pass: o2.onRow, note: "focus is not on the highlighted row", observed: o2 };
      },
    },
    {
      id: "enter-runs",
      check: "Enter runs the highlighted row",
      run: async (page) => {
        await open(page);
        const url = page.url();
        // biome-ignore lint/performance/useDomNodeTextContent: visible text is the point: the page changed
        const before = await page.evaluate(() => document.body.innerText.length);
        await page.keyboard.press("Enter");
        await pause(page, 1500);
        const closed = !(await page
          .locator(o.menu)
          .first()
          .isVisible()
          .catch(() => false));
        // biome-ignore lint/performance/useDomNodeTextContent: visible text is the point: the page changed
        const after = await page.evaluate(() => document.body.innerText.length);
        const pass = page.url() !== url || (closed && after !== before);
        return {
          pass,
          note: "Enter on the first row did nothing visible",
          observed: { url: page.url(), closed },
        };
      },
    },
    {
      id: "escape-closes",
      check: "Escape closes the menu",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("Escape");
        await pause(page, 500);
        const still = await page
          .locator(o.menu)
          .first()
          .isVisible()
          .catch(() => false);
        return { pass: !still, note: "Escape left the menu open", observed: { still } };
      },
    },
    {
      id: "escape-restores-focus",
      check: "After Escape, focus returns to the button that opened it",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("Escape");
        await pause(page, 500);
        const back = await page.evaluate(
          () => !!document.activeElement?.hasAttribute("data-kesai-opener"),
        );
        const now = await activeInfo(page);
        return { pass: back, note: `focus went to ${now.tag} "${now.name}"`, observed: now };
      },
    },
    {
      id: "focus-visible",
      check: "The highlighted row shows a visible focus indicator",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("ArrowDown");
        await pause(page);
        const shown = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el) return false;
          for (const n of [el, el.parentElement]) {
            if (!n) continue;
            const cs = getComputedStyle(n);
            if (cs.outlineStyle !== "none" && Number.parseFloat(cs.outlineWidth) > 0) return true;
            if (cs.boxShadow !== "none") return true;
          }
          return false;
        });
        return {
          pass: shown,
          note: "the highlighted row changes background only: no outline or ring",
          observed: { shown },
        };
      },
    },
  ];
}

/**
 * The suite's combobox checks, run on the original: focus stays in the field (`input`) and the
 * highlighted option (`highlighted`) is pointed at by aria-activedescendant. Opens with
 * `openKey` (default Arrow Down) from the focused field.
 */
export function comboChecks(o: {
  ready: (page: Page) => Promise<void>;
  /** The field, which is also the trigger. */
  input: string;
  /** The open list. */
  list: string;
  /** The highlighted option; several selectors are tried in order (the first that matches). */
  highlighted: string | string[];
  openKey?: string;
}): KCheck[] {
  const hl = (Array.isArray(o.highlighted) ? o.highlighted : [o.highlighted]).map(
    (h) => `${o.list} ${h}`,
  );
  const open = async (page: Page) => {
    await o.ready(page);
    await page.locator(o.input).first().focus();
    await page.keyboard.press(o.openKey ?? "ArrowDown");
    await page.locator(o.list).first().waitFor({ state: "visible", timeout: 10_000 });
    await pause(page, 400);
  };
  const shown = (page: Page) =>
    page
      .locator(o.list)
      .first()
      .isVisible()
      .catch(() => false);
  const current = (page: Page) =>
    page.evaluate((sels) => {
      for (const h of sels) {
        const el = document.querySelector(h);
        if (el) return (el.textContent ?? "").trim();
      }
      return "";
    }, hl);
  const inField = (page: Page) =>
    page.evaluate((s) => !!document.activeElement?.matches(s), o.input);
  return [
    {
      id: "open-focuses-input",
      check: "Arrow Down on the field opens the list and focus stays in the field",
      run: async (page) => {
        await open(page);
        const pass = (await shown(page)) && (await inField(page));
        const now = await activeInfo(page);
        return { pass, note: `focus on ${now.tag} "${now.name}"`, observed: now };
      },
    },
    {
      id: "arrow-down-moves",
      check: "Arrow Down moves the highlight to the next option",
      run: async (page) => {
        await open(page);
        const from = await current(page);
        await page.keyboard.press("ArrowDown");
        await pause(page);
        const to = await current(page);
        return {
          pass: !!from && !!to && to !== from,
          note: `highlight "${from}" → "${to}"`,
          observed: { from, to },
        };
      },
    },
    {
      id: "arrow-up-moves",
      check: "Arrow Up moves it back",
      run: async (page) => {
        await open(page);
        const first = await current(page);
        await page.keyboard.press("ArrowDown");
        await pause(page);
        await page.keyboard.press("ArrowUp");
        await pause(page);
        const back = await current(page);
        return {
          pass: !!first && back === first,
          note: `back on "${back}", not "${first}"`,
          observed: { first, back },
        };
      },
    },
    {
      id: "highlight-announced",
      check: "The highlighted option is exposed (aria-activedescendant on the field)",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("ArrowDown");
        await pause(page);
        const r = await page.evaluate(
          ({ input, sels }) => {
            const i = document.querySelector(input);
            const h = sels.map((x) => document.querySelector(x)).find(Boolean) ?? null;
            return {
              activeDescendant: i?.getAttribute("aria-activedescendant") ?? null,
              highlightedId: h?.id || null,
              ariaSelected: h?.getAttribute("aria-selected") ?? null,
            };
          },
          { input: o.input, sels: hl },
        );
        const pass =
          (!!r.activeDescendant && r.activeDescendant === r.highlightedId) ||
          r.ariaSelected === "true";
        return {
          pass,
          note: `aria-activedescendant "${r.activeDescendant}" vs highlighted "${r.highlightedId}"`,
          observed: r,
        };
      },
    },
    {
      id: "enter-runs",
      check: "Enter picks the highlighted option and closes the list",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("ArrowDown");
        await pause(page);
        const target = await current(page);
        const before = await page
          .locator(o.input)
          .first()
          .evaluate((i) => {
            const box = i.closest("[class]")?.parentElement?.textContent ?? "";
            return box.trim();
          });
        await page.keyboard.press("Enter");
        await pause(page, 800);
        const open2 = await shown(page);
        // biome-ignore lint/performance/useDomNodeTextContent: visible text is the point: the page changed
        const body = await page.evaluate(() => document.body.innerText);
        const pass = !open2 && !!target && body.includes(target);
        return {
          pass,
          note: `Enter on "${target}" left the list ${open2 ? "open" : "closed"}`,
          observed: { target, before, open: open2 },
        };
      },
    },
    {
      id: "escape-closes",
      check: "Escape closes the list",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("Escape");
        await pause(page, 400);
        const pass = !(await shown(page));
        return { pass, note: "the list stayed open" };
      },
    },
    {
      id: "escape-restores-focus",
      check: "After Escape, focus stays in the field",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("Escape");
        await pause(page, 400);
        const pass = await inField(page);
        const now = await activeInfo(page);
        return { pass, note: `focus went to ${now.tag} "${now.name}"`, observed: now };
      },
    },
    {
      id: "focus-visible",
      check: "The focused field shows a visible focus ring",
      run: async (page) => {
        await o.ready(page);
        await page.locator(o.input).first().focus();
        await page.keyboard.press("Shift");
        await pause(page, 200);
        const own = await ring(page);
        // react-select draws the ring on the control around its hidden input.
        const control = await page.evaluate(() => {
          for (
            let n = document.activeElement?.parentElement;
            n && n !== document.body;
            n = n.parentElement
          ) {
            const cs = getComputedStyle(n);
            if (
              cs.boxShadow !== "none" ||
              (cs.outlineStyle !== "none" && Number.parseFloat(cs.outlineWidth) > 0)
            )
              return true;
            if (Number.parseFloat(cs.borderTopWidth) > 0) {
              return cs.borderTopColor;
            }
          }
          return false;
        });
        const pass = own || control === true;
        return {
          pass,
          note: `no outline or shadow around the field (the control's border is ${String(control)})`,
          observed: { own, control },
        };
      },
    },
  ];
}

/**
 * Keep a capture from changing the seeded data: tRPC mutations (POSTs under /api/trpc) are held
 * and never answered, so autosaving editors and dialogs that save leave the database as the seed
 * made it, and nothing reports a failed save (an aborted request shows an error toast over the
 * part). Queries are GETs and pass.
 */
export async function readOnly(page: Page): Promise<void> {
  await page.route(
    (url) => url.pathname.startsWith("/api/trpc"),
    (route) =>
      route.request().method() === "POST" ? new Promise<void>(() => {}) : route.continue(),
  );
}

/**
 * Checks for a part that stands on the page (nothing opens it): every control in it has an
 * accessible name, and every Tab stop inside it shows a ring. Ids are `<prefix>-controls-named`
 * and `<prefix>-focus-visible`.
 */
export function standingChecks(o: {
  ready: (page: Page) => Promise<void>;
  /** The part (CSS only: queried with querySelector). */
  part: string;
  prefix: string;
}): KCheck[] {
  const CONTROLS =
    'a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [tabindex="0"]';
  return [
    {
      id: `${o.prefix}-controls-named`,
      check: "Every control in the part has an accessible name",
      run: async (page) => {
        await o.ready(page);
        const all = page.locator(o.part).first().locator(CONTROLS);
        const n = await all.count();
        const unnamed: string[] = [];
        for (let i = 0; i < n; i++) {
          const el = all.nth(i);
          if (!(await el.isVisible().catch(() => false))) continue;
          await el.focus().catch(() => {});
          if (!(await el.evaluate((e) => e === document.activeElement).catch(() => false)))
            continue;
          if (!(await focusedName(page)))
            unnamed.push(
              await el.evaluate((e) => e.getAttribute("data-kesai-src") ?? e.tagName.toLowerCase()),
            );
        }
        return {
          pass: unnamed.length === 0,
          note: `${unnamed.length} of ${n} controls have no name`,
          observed: { unnamed, total: n },
        };
      },
    },
    {
      id: `${o.prefix}-focus-visible`,
      check: "Every Tab stop in the part shows a visible focus ring",
      run: async (page) => {
        await o.ready(page);
        await page.locator(o.part).first().locator(CONTROLS).first().focus();
        const missing: string[] = [];
        let stops = 0;
        for (let i = 0; i < 60; i++) {
          const inside = await page.evaluate(
            (s) => !!document.querySelector(s)?.contains(document.activeElement),
            o.part,
          );
          if (!inside) break;
          stops++;
          if (!(await ring(page))) {
            const a = await activeInfo(page);
            missing.push(`${a.tag} "${a.name.slice(0, 24)}"`);
          }
          await page.keyboard.press("Tab");
          await pause(page, 50);
        }
        return {
          pass: stops > 0 && missing.length === 0,
          note: `${missing.length} of ${stops} stops show no ring: ${missing.slice(0, 4).join(", ")}`,
          observed: { stops, missing },
        };
      },
    },
  ];
}
