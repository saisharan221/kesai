// SPDX-License-Identifier: MIT
// From Umami v3.5.1 (MIT); made standalone by Kesai Teardowns
// Copyright (c) 2022 Umami Software, Inc. This test file is Kesai's; no Umami code.
/**
 * Custom date range dialog (umami/date-range): behaviour tests. Kesai recorded these ten checks
 * on Umami itself (the capture's a11y.keyboard ids), ported here to run on any page with the kit.
 * Umami scored 7/10 (dialog-named, escape-closes and cancel-restores-focus fail).
 *
 * The tests find the part through the kit's hooks: data-kesai-trigger (what opens it) and
 * data-kesai-part="date-range" (the dialog, while open). Days are react-day-picker's .rdp-day
 * cells. Override with KESAI_ADAPTER='{"trigger":"…","part":"…"}'.
 *
 *   KESAI_URL=http://localhost:5173/ npx playwright test date-range.kesai.spec.ts
 */
import { expect, type Page, test } from "@playwright/test";

interface Adapter {
  trigger: string;
  part: string;
}
const ADAPTER: Adapter = {
  trigger: "[data-kesai-trigger]",
  part: '[data-kesai-part="date-range"]',
  ...(process.env.KESAI_ADAPTER ? (JSON.parse(process.env.KESAI_ADAPTER) as Partial<Adapter>) : {}),
};
const URL_UNDER_TEST = process.env.KESAI_URL ?? "http://localhost:5173/";

interface Active {
  tag: string;
  name: string;
}
const active = (page: Page): Promise<Active> =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return { tag: "body", name: "" };
    const name =
      el.getAttribute("aria-label") ??
      (el.getAttribute("aria-labelledby")
        ? (document.getElementById(el.getAttribute("aria-labelledby") ?? "")?.textContent ?? "")
        : (el.textContent ?? ""));
    return { tag: el.tagName.toLowerCase(), name: name.trim() };
  });

const isOpen = (page: Page) => page.locator(ADAPTER.part).isVisible();
const inDialog = (page: Page) =>
  page.evaluate(
    (sel) => !!document.querySelector(sel)?.contains(document.activeElement),
    ADAPTER.part,
  );
const onTrigger = (page: Page) =>
  page.evaluate((sel) => document.activeElement === document.querySelector(sel), ADAPTER.trigger);
const ring = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return false;
    const cs = getComputedStyle(el);
    const shadow = cs.boxShadow
      .split(/,(?![^(]*\))/)
      .some((s) => !/^\s*(none|rgba\(0, 0, 0, 0\)|oklab\(0 0 0 \/ 0\))/.test(s) && /\dpx/.test(s));
    return (cs.outlineStyle !== "none" && cs.outlineWidth !== "0px") || shadow;
  });

async function openWithKeyboard(page: Page) {
  await page.goto(URL_UNDER_TEST, { waitUntil: "load" });
  await page.locator(ADAPTER.trigger).first().focus();
  await page.keyboard.press("Enter");
  await page.locator(ADAPTER.part).waitFor({ state: "visible", timeout: 5_000 });
  await page.waitForTimeout(400);
}

/** Tab from the first control until focus is on a calendar day (at most 6 presses). */
async function tabToDay(page: Page) {
  for (let i = 0; i < 6; i++) {
    if (await page.evaluate(() => !!document.activeElement?.closest(".rdp-day"))) return true;
    await page.keyboard.press("Tab");
    await page.waitForTimeout(100);
  }
  return page.evaluate(() => !!document.activeElement?.closest(".rdp-day"));
}

const dayNumber = (s: string) => Number(/(\d+)(st|nd|rd|th)\b/.exec(s)?.[1] ?? Number.NaN);

type Check = { id: string; check: string; run: (page: Page) => Promise<[boolean, string]> };

const CHECKS: Check[] = [
  {
    id: "open-with-keyboard",
    check: "Enter on the trigger opens the dialog",
    run: async (page) => {
      const ok = await openWithKeyboard(page).then(
        () => true,
        () => false,
      );
      return [ok, "the dialog did not open from the keyboard"];
    },
  },
  {
    id: "open-moves-focus",
    check: "Opening moves focus into the dialog",
    run: async (page) => {
      await openWithKeyboard(page);
      const a = await active(page);
      return [await inDialog(page), `focus stayed outside the dialog, on ${a.tag} "${a.name}"`];
    },
  },
  {
    id: "dialog-named",
    check: "The dialog has an accessible name",
    run: async (page) => {
      await openWithKeyboard(page);
      const info = await page.evaluate((sel) => {
        const d = document.querySelector(sel);
        const by = d?.getAttribute("aria-labelledby");
        return {
          role: d?.getAttribute("role"),
          name:
            d?.getAttribute("aria-label") || (by ? document.getElementById(by)?.textContent : ""),
        };
      }, ADAPTER.part);
      return [
        info.role === "dialog" && !!info.name?.trim(),
        `role ${info.role}, name "${info.name ?? ""}"`,
      ];
    },
  },
  {
    id: "mode-arrows",
    check: "Arrow Right moves between “Single day” and “Date range”",
    run: async (page) => {
      await openWithKeyboard(page);
      const from = await active(page);
      await page.keyboard.press("ArrowRight");
      await page.waitForTimeout(150);
      const to = await active(page);
      return [from.name !== to.name && /Date range/.test(to.name), `"${from.name}" → "${to.name}"`];
    },
  },
  {
    id: "grid-arrows",
    check: "In the calendar, Arrow Right moves a day and Arrow Down a week",
    run: async (page) => {
      await openWithKeyboard(page);
      const onDay = await tabToDay(page);
      const a = await active(page);
      await page.keyboard.press("ArrowRight");
      await page.waitForTimeout(150);
      const b = await active(page);
      await page.keyboard.press("ArrowDown");
      await page.waitForTimeout(150);
      const c = await active(page);
      const step1 = dayNumber(b.name) - dayNumber(a.name);
      const step2 = dayNumber(c.name) - dayNumber(b.name);
      return [
        onDay && (step1 === 1 || dayNumber(b.name) === 1) && (step2 === 7 || step2 < 0),
        `"${a.name}" → "${b.name}" → "${c.name}"`,
      ];
    },
  },
  {
    id: "range-with-keyboard",
    check: "Enter on two days picks a range and leaves Apply enabled",
    run: async (page) => {
      await openWithKeyboard(page);
      await tabToDay(page);
      await page.keyboard.press("ArrowLeft");
      await page.keyboard.press("Enter");
      await page.waitForTimeout(150);
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Enter");
      await page.waitForTimeout(200);
      const part = page.locator(ADAPTER.part);
      const picked = await part.locator(".rdp-selected button").count();
      const apply = part.getByRole("button", { name: "Apply" });
      const disabled = await apply.evaluate(
        (b) => b.getAttribute("aria-disabled") === "true" || (b as HTMLButtonElement).disabled,
      );
      return [
        picked >= 2 && !disabled,
        `${picked} days selected, Apply ${disabled ? "disabled" : "enabled"}`,
      ];
    },
  },
  {
    id: "focus-trapped",
    check: "Tab and Shift+Tab keep focus inside the dialog",
    run: async (page) => {
      await openWithKeyboard(page);
      const out: string[] = [];
      for (const k of ["Tab", "Tab", "Tab", "Tab", "Tab", "Tab", "Shift+Tab", "Shift+Tab"]) {
        await page.keyboard.press(k);
        await page.waitForTimeout(100);
        if (!(await inDialog(page))) out.push(`${k} → ${(await active(page)).name}`);
      }
      return [out.length === 0, `focus left the dialog: ${out.join("; ")}`];
    },
  },
  {
    id: "escape-closes",
    check: "Escape closes the dialog",
    run: async (page) => {
      await openWithKeyboard(page);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(500);
      return [!(await isOpen(page)), "Escape left the dialog open"];
    },
  },
  {
    id: "cancel-restores-focus",
    check: "Cancel closes the dialog and returns focus to the trigger",
    run: async (page) => {
      await openWithKeyboard(page);
      await page.locator(ADAPTER.part).getByRole("button", { name: "Cancel" }).focus();
      await page.keyboard.press("Enter");
      await page.waitForTimeout(500);
      const open = await isOpen(page);
      const a = await active(page);
      return [
        !open && (await onTrigger(page)),
        open ? "Cancel did not close it" : `focus went to ${a.tag} "${a.name}"`,
      ];
    },
  },
  {
    id: "focus-visible",
    check: "The mode toggle, a calendar day and Cancel show a visible focus ring",
    run: async (page) => {
      await openWithKeyboard(page);
      const toggle = await ring(page);
      await tabToDay(page);
      const day = await ring(page);
      await page.keyboard.press("Tab");
      await page.waitForTimeout(100);
      const cancel = await ring(page);
      return [
        toggle && day && cancel,
        `ring on the toggle ${toggle}, a day ${day}, Cancel ${cancel}`,
      ];
    },
  },
];

test.describe("Custom date range behaviour (kesai umami/date-range)", () => {
  for (const c of CHECKS) {
    test(`${c.id}: ${c.check}`, async ({ page }) => {
      const [pass, note] = await c.run(page);
      expect(pass, note).toBe(true);
    });
  }
});
