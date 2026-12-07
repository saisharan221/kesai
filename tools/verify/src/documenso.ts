/**
 * Documenso's part checks (signature pad, recipients editor, documents table), in their own file
 * beside the suite. Loading it adds them to the suite's `CHECKS`. `generate.ts` inlines it after
 * `suite.ts` in the portable spec of a part that has one of them, so it imports only from the
 * suite and Playwright's `Page` type, and its top-level names differ from the suite's.
 *
 * The recipients editor and the documents table stand on the page (nothing opens them); the
 * signature pad opens from its trigger. Kit hooks beyond the suite's: `data-kesai-pad`,
 * `data-kesai-confirm`, `data-kesai-handle`, `data-kesai-role`, `data-kesai-add`,
 * `data-kesai-order`.
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check, describeFocus, openPart } from "./suite.ts";

const dsoPause = (page: Page, ms: number) => page.waitForTimeout(ms);

/** The accessible name of the focused element, or of the element a selector finds (rough). */
const dsoName = (page: Page, selector?: string) =>
  page.evaluate((sel) => {
    const el = (sel ? document.querySelector(sel) : document.activeElement) as HTMLElement | null;
    if (!el) return "";
    const t = (s: string | null | undefined) => (s ?? "").trim().replace(/\s+/g, " ");
    const by = t(
      (el.getAttribute("aria-labelledby") ?? "")
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent ?? "")
        .join(" "),
    );
    const label = (el as HTMLInputElement).labels?.[0]?.textContent;
    return by || t(el.getAttribute("aria-label")) || t(label) || t(el.textContent) || t(el.title);
  }, selector);

/** Names of every element a selector finds inside the part (visible ones only). */
const dsoNames = (page: Page, a: Adapter, inner: string) =>
  page.evaluate(
    ({ part, inner }) => {
      const root = document.querySelector(part);
      const t = (s: string | null | undefined) => (s ?? "").trim().replace(/\s+/g, " ");
      return [...(root?.querySelectorAll<HTMLElement>(inner) ?? [])]
        .filter((el) => el.getClientRects().length > 0)
        .map((el) => {
          const by = t(
            (el.getAttribute("aria-labelledby") ?? "")
              .split(/\s+/)
              .filter(Boolean)
              .map((id) => document.getElementById(id)?.textContent ?? "")
              .join(" "),
          );
          const label = (el as HTMLInputElement).labels?.[0]?.textContent;
          return (
            by || t(el.getAttribute("aria-label")) || t(label) || t(el.textContent) || t(el.title)
          );
        });
    },
    { part: a.part, inner },
  );

/** A standing part: wait for it (the page has no trigger to open it). */
async function dsoArrive(page: Page, a: Adapter): Promise<void> {
  if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
  await page.locator(a.part).first().waitFor({ state: "visible", timeout: 30_000 });
  await dsoPause(page, 400);
}

const dsoIn = (a: Adapter, inner: string) =>
  inner
    .split(",")
    .map((s) => `${a.part} ${s.trim()}`)
    .join(", ");

const dsoEmails = (page: Page, a: Adapter) =>
  page
    .locator(dsoIn(a, 'input[type="email"]'))
    .evaluateAll((es) => es.map((e) => (e as HTMLInputElement).value));

// ── Signature pad ────────────────────────────────────────────────────────────────────────────

const DSO_TAB = (a: Adapter, name: string) =>
  `${a.part} [role="tab"]:has-text("${name}"), ${a.part} button:has-text("${name}")`;

async function dsoDraw(page: Page, a: Adapter) {
  const pad = page.locator(dsoIn(a, "[data-kesai-pad], canvas")).first();
  const box = await pad.boundingBox();
  if (!box) throw new Error("no drawing surface");
  const y = box.y + box.height * 0.6;
  await page.mouse.move(box.x + box.width * 0.2, y);
  await page.mouse.down();
  for (const [fx, dy] of [
    [0.3, -0.2],
    [0.42, 0.1],
    [0.55, -0.15],
    [0.7, 0.05],
  ] as const)
    await page.mouse.move(box.x + box.width * fx, y + box.height * dy, { steps: 6 });
  await page.mouse.up();
  await dsoPause(page, 300);
}

export const DOCUMENSO_CHECKS: Record<string, Check> = {
  "field-keyboard-reachable": async (page, a) => {
    if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
    await page.locator(a.trigger).first().waitFor({ state: "visible", timeout: 30_000 });
    if (
      await page
        .locator(a.part)
        .first()
        .isVisible()
        .catch(() => false)
    ) {
      await page.keyboard.press("Escape");
      await dsoPause(page, 600);
    }
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    const stops: string[] = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      await dsoPause(page, 60);
      const f = await describeFocus(page, a);
      stops.push(`${f.tag} "${f.name}"`);
      if (f.isTrigger) {
        await page.keyboard.press("Enter");
        const opened = await page
          .locator(a.part)
          .first()
          .waitFor({ state: "visible", timeout: 5_000 })
          .then(() => true)
          .catch(() => false);
        return {
          pass: opened,
          note: opened ? undefined : "Enter on the field did not open the pad",
          observed: { stops },
        };
      }
    }
    return { pass: false, note: "Tab never reached the field", observed: { stops } };
  },

  "sig-tabs-exposed": async (page, a) => {
    await openPart(page, a);
    const info = await page
      .locator(a.part)
      .first()
      .evaluate((d) => ({
        tablists: d.querySelectorAll('[role="tablist"]').length,
        tabs: [...d.querySelectorAll('[role="tab"]')].map((t) => ({
          name: (t.textContent ?? "").trim(),
          selected: t.getAttribute("aria-selected"),
        })),
      }));
    const pass =
      info.tablists === 1 && info.tabs.length >= 3 && info.tabs.some((t) => t.selected === "true");
    return {
      pass,
      note: pass ? undefined : `${info.tablists} tablist, ${info.tabs.length} tabs`,
      observed: info,
    };
  },

  "sig-tab-arrows": async (page, a) => {
    await openPart(page, a);
    await page.locator(DSO_TAB(a, "Draw")).first().focus();
    await page.keyboard.press("ArrowRight");
    await dsoPause(page, 200);
    const now = await dsoName(page);
    return {
      pass: /Type/.test(now),
      note: /Type/.test(now) ? undefined : `focus went to "${now}"`,
      observed: { now },
    };
  },

  // The send dialog's Email / None choice: Arrow Right from Email moves focus to None.
  "send-tabs-arrows": async (page, a) => {
    await openPart(page, a);
    await page.locator(DSO_TAB(a, "Email")).first().focus();
    await page.keyboard.press("ArrowRight");
    await dsoPause(page, 300);
    const now = await dsoName(page);
    return {
      pass: now === "None",
      note: now === "None" ? undefined : `focus on "${now}"`,
      observed: { now },
    };
  },

  "sig-type-with-keyboard": async (page, a) => {
    await openPart(page, a);
    await page.locator(DSO_TAB(a, "Type")).first().focus();
    await page.keyboard.press("Enter");
    await dsoPause(page, 500);
    const field = await page
      .locator(dsoIn(a, "input"))
      .first()
      .inputValue()
      .catch(() => null);
    return {
      pass: !!field,
      note: field ? undefined : "no text field with the name",
      observed: { field },
    };
  },

  "sig-sign-needs-signature": async (page, a) => {
    await openPart(page, a);
    const sign = page
      .locator(dsoIn(a, '[data-kesai-confirm], button:has-text("Sign") >> nth=-1'))
      .first();
    const before = await sign.isDisabled();
    await dsoDraw(page, a);
    const after = await sign.isDisabled();
    return {
      pass: before && !after,
      note: before && !after ? undefined : `disabled before ${before}, after a stroke ${after}`,
      observed: { before, after },
    };
  },

  // ── Recipients editor ─────────────────────────────────────────────────────────────────────

  "rec-fields-named": async (page, a) => {
    await dsoArrive(page, a);
    const names = await dsoNames(page, a, 'input:not([type="checkbox"]):not([type="hidden"])');
    const pass = names.length > 0 && names.every((n) => !!n);
    return {
      pass,
      note: pass ? undefined : `labels ${JSON.stringify(names)}`,
      observed: { names },
    };
  },

  "rec-buttons-named": async (page, a) => {
    await dsoArrive(page, a);
    const names = await dsoNames(page, a, 'button, [role="button"]');
    const unnamed = names.filter((n) => !n).length;
    return {
      pass: names.length > 0 && unnamed === 0,
      note: unnamed ? `${unnamed} of ${names.length} have no name` : undefined,
      observed: { names },
    };
  },

  "rec-role-keyboard": async (page, a) => {
    await dsoArrive(page, a);
    const role = page.locator(dsoIn(a, '[data-kesai-role], button[role="combobox"]')).first();
    await role.focus();
    // Mark the button itself: picking a role may move its row.
    await role.evaluate((e) => e.setAttribute("data-dso-role-start", ""));
    await page.keyboard.press("Enter");
    const opened = await page
      .locator('[role="listbox"]')
      .first()
      .waitFor({ state: "visible", timeout: 3_000 })
      .then(() => true)
      .catch(() => false);
    await page.keyboard.press("ArrowDown");
    await dsoPause(page, 200);
    const picked = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      const id = el?.getAttribute("aria-activedescendant");
      const target = (id && document.getElementById(id)) || el;
      return (target?.textContent ?? "").trim();
    });
    await page.keyboard.press("Enter");
    await dsoPause(page, 400);
    const closed = !(await page
      .locator('[role="listbox"]')
      .first()
      .isVisible()
      .catch(() => false));
    const back = await page.evaluate(
      () => document.activeElement?.hasAttribute("data-dso-role-start") ?? false,
    );
    const kept = await page.evaluate(
      ({ part, sel }) =>
        document.querySelector(part)?.querySelector(sel)?.hasAttribute("data-dso-role-start") ??
        false,
      { part: a.part, sel: '[data-kesai-role], button[role="combobox"]' },
    );
    const pass = opened && closed && back && /approve/i.test(picked);
    return {
      pass,
      note: pass
        ? undefined
        : `opened ${opened}, picked "${picked}", closed ${closed}, focus back ${back}`,
      observed: { opened, picked, closed, back, keptPlace: kept },
    };
  },

  "rec-add-focuses": async (page, a) => {
    await dsoArrive(page, a);
    const before = (await dsoEmails(page, a)).length;
    await page.locator(dsoIn(a, '[data-kesai-add], button:has-text("Add Signer")')).first().focus();
    await page.keyboard.press("Enter");
    await dsoPause(page, 600);
    const after = (await dsoEmails(page, a)).length;
    const onEmail = await page.evaluate(() => {
      const e = document.activeElement as HTMLInputElement | null;
      return !!e && e.tagName === "INPUT" && !e.value;
    });
    const pass = after === before + 1 && onEmail;
    return {
      pass,
      note: pass
        ? undefined
        : `recipients ${before} → ${after}; focus on an empty field ${onEmail}`,
      observed: { before, after, onEmail },
    };
  },

  "rec-reorder-keyboard": async (page, a) => {
    await dsoArrive(page, a);
    const before = await dsoEmails(page, a);
    await page
      .locator(dsoIn(a, '[data-kesai-handle], [data-kesai-item] [role="button"]'))
      .first()
      .focus();
    await page.keyboard.press("Space");
    await dsoPause(page, 300);
    await page.keyboard.press("ArrowDown");
    await dsoPause(page, 300);
    await page.keyboard.press("Space");
    await dsoPause(page, 700);
    const after = await dsoEmails(page, a);
    const pass = before.length > 1 && before[0] === after[1] && before[1] === after[0];
    return {
      pass,
      note: pass
        ? undefined
        : `${JSON.stringify(before.slice(0, 2))} → ${JSON.stringify(after.slice(0, 2))}`,
      observed: { before, after },
    };
  },

  "rec-order-toggle": async (page, a) => {
    await dsoArrive(page, a);
    const box = page.locator(dsoIn(a, '[data-kesai-order], [role="checkbox"]')).first();
    await box.focus();
    await page.keyboard.press("Space");
    await dsoPause(page, 500);
    const state = await box.getAttribute("aria-checked");
    const groups = await page.locator(dsoIn(a, '[role="status"]:has-text("Group")')).count();
    const pass = state === "false" && groups === 0;
    return {
      pass,
      note: pass ? undefined : `aria-checked ${state}, ${groups} group labels left`,
      observed: { state, groups },
    };
  },

  // ── Documents table ───────────────────────────────────────────────────────────────────────

  "tbl-headers": async (page, a) => {
    await dsoArrive(page, a);
    const info = await page
      .locator(a.part)
      .first()
      .evaluate((p) => {
        const t = p.querySelector("table");
        const heads = [...(t?.querySelectorAll("thead th") ?? [])].map((h) => {
          const text = (h.textContent ?? "").trim();
          const c = h.querySelector("[aria-label], [aria-labelledby]");
          return text || c?.getAttribute("aria-label") || (c ? "labelled" : "");
        });
        const cells = t?.querySelector("tbody tr")?.querySelectorAll("td").length ?? 0;
        return { heads, cells };
      });
    const pass =
      info.heads.length > 0 && info.heads.length === info.cells && info.heads.every((h) => !!h);
    return {
      pass,
      note: pass ? undefined : `${info.heads.length} headers for ${info.cells} columns`,
      observed: info,
    };
  },

  "tbl-select-named": async (page, a) => {
    await dsoArrive(page, a);
    const head = await dsoName(page, `${a.part} thead [role="checkbox"]`);
    const row = await dsoName(page, `${a.part} tbody [role="checkbox"]`);
    const pass = !!head && !!row;
    return {
      pass,
      note: pass ? undefined : `names ${JSON.stringify([head, row])}`,
      observed: { head, row },
    };
  },

  "tbl-select-space": async (page, a) => {
    await dsoArrive(page, a);
    const box = page.locator(dsoIn(a, 'tbody [role="checkbox"]')).first();
    await box.focus();
    await page.keyboard.press("Space");
    await dsoPause(page, 300);
    const row = await box.getAttribute("aria-checked");
    const all = await page
      .locator(dsoIn(a, 'thead [role="checkbox"]'))
      .first()
      .getAttribute("aria-checked");
    const pass = row === "true" && all === "mixed";
    return {
      pass,
      note: pass ? undefined : `row ${row}, select-all ${all}`,
      observed: { row, all },
    };
  },

  "tbl-title-link": async (page, a) => {
    await dsoArrive(page, a);
    const link = page
      .locator(dsoIn(a, 'tbody tr a[href*="/documents/"], tbody tr a[href*="#doc-"]'))
      .filter({ hasNotText: /^(Edit|Download)$/ })
      .first();
    const href = await link.getAttribute("href");
    await link.focus();
    const name = await dsoName(page);
    const before = page.url();
    await page.keyboard.press("Enter");
    await page.waitForURL((u) => u.toString() !== before, { timeout: 5_000 }).catch(() => {});
    const moved = page.url() !== before;
    const pass = !!href && !!name && moved;
    return {
      pass,
      note: pass ? undefined : `link "${name}" → ${href}; navigated ${moved}`,
      observed: { href, name, moved },
    };
  },

  "tbl-recipients-named": async (page, a) => {
    await dsoArrive(page, a);
    const name = await dsoName(page, `${a.part} tbody tr td:nth-child(5) button`);
    const pass = /Jonah/.test(name);
    return { pass, note: pass ? undefined : `the first stack reads "${name}"`, observed: { name } };
  },

  "tbl-row-menu-named": async (page, a) => {
    await dsoArrive(page, a);
    const names = await page.locator(dsoIn(a, "tbody tr")).evaluateAll((rows) =>
      rows.map((r) => {
        const bs = r.querySelectorAll<HTMLElement>("button");
        const b = bs[bs.length - 1];
        if (!b) return "";
        return (b.getAttribute("aria-label") ?? b.textContent ?? b.title ?? "").trim();
      }),
    );
    const unnamed = names.filter((n) => !n).length;
    return {
      pass: names.length > 0 && unnamed === 0,
      note: unnamed ? `${unnamed} of ${names.length} unnamed` : undefined,
      observed: { names },
    };
  },

  "tbl-row-menu-keyboard": async (page, a) => {
    await dsoArrive(page, a);
    const btn = page.locator(dsoIn(a, "tbody tr")).first().locator("button").last();
    await btn.focus();
    await page.keyboard.press("Enter");
    const opened = await page
      .locator('[role="menu"]')
      .first()
      .waitFor({ state: "visible", timeout: 3_000 })
      .then(() => true)
      .catch(() => false);
    await dsoPause(page, 300);
    const inside = await page.evaluate(() => !!document.activeElement?.closest('[role="menu"]'));
    await page.keyboard.press("Escape");
    await dsoPause(page, 300);
    const back = await btn.evaluate((e) => e === document.activeElement);
    const pass = opened && inside && back;
    return {
      pass,
      note: pass ? undefined : `opened ${opened}, inside ${inside}, back ${back}`,
      observed: { opened, inside, back },
    };
  },

  "tbl-pager-named": async (page, a) => {
    await dsoArrive(page, a);
    const names = await page
      .locator(a.part)
      .first()
      .evaluate((p) =>
        [...p.querySelectorAll<HTMLElement>("button")]
          .filter((b) => !b.closest("table") && b.getClientRects().length > 0)
          .map((b) => (b.getAttribute("aria-label") ?? b.textContent ?? "").trim()),
      );
    const pass = names.length > 0 && names.every((n) => !!n);
    return {
      pass,
      note: pass ? undefined : `pager controls ${JSON.stringify(names)}`,
      observed: { names },
    };
  },
};

/** Tab through a standing part from its first control and look for a ring on each stop. */
const dsoStandingFocus: Check = async (page, a) => {
  await dsoArrive(page, a);
  await page.evaluate((part) => {
    const root = document.querySelector(part);
    const first = root?.querySelector<HTMLElement>(
      'a[href], button:not([disabled]), input, [tabindex="0"]',
    );
    first?.focus();
  }, a.part);
  const missing: string[] = [];
  let stops = 0;
  for (let i = 0; i < 80; i++) {
    const f = await describeFocus(page, a);
    if (!f.inPart) break;
    stops++;
    const ringed = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return false;
      const s = getComputedStyle(el);
      return (
        (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) ||
        (s.boxShadow !== "none" && s.boxShadow !== "")
      );
    });
    if (!ringed) missing.push(`${f.tag} "${f.name}"`);
    await page.keyboard.press("Tab");
    await dsoPause(page, 60);
  }
  const pass = stops > 0 && missing.length === 0;
  return {
    pass,
    note: pass
      ? undefined
      : stops
        ? `${missing.length} of ${stops} stops show no ring (${missing.slice(0, 3).join(", ")})`
        : "no Tab stop inside the part",
    observed: { stops, missing },
  };
};

DOCUMENSO_CHECKS["rec-focus-visible"] = dsoStandingFocus;
DOCUMENSO_CHECKS["tbl-focus-visible"] = dsoStandingFocus;

Object.assign(CHECKS, DOCUMENSO_CHECKS);
