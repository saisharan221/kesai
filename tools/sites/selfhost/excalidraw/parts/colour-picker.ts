/**
 * Excalidraw's colour picker popover (shape properties → Stroke), taken all the way.
 *
 *   cd tools/sites && bun run selfhost/excalidraw/parts/colour-picker.ts
 *
 * Needs the local instance (../up.sh). See src/partrun.ts for what is written. Every check
 * selects the seed's shapes first (⌘A): the picker edits their stroke on this page only.
 */
import type { Page } from "playwright";
import { activeInfo, type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";

const TRIGGER = '.color-picker__button.active-color[aria-label="Stroke"]';
const CONTENT = ".color-picker-content";
const DIALOG = `[role="dialog"]:has(> ${CONTENT})`;
const SWATCH = `${CONTENT} .color-picker-content--default:not(.shades) .color-picker__button`;

const selectAll = async (page: Page) => {
  await page.locator(".App-toolbar").first().waitFor({ state: "visible" });
  await page.mouse.click(700, 450);
  await page.keyboard.press("ControlOrMeta+a");
  await page.locator(TRIGGER).waitFor({ state: "visible" });
};

/** Keyboard open: focus the Stroke trigger and press Enter. */
const openWithKeyboard = async (page: Page) => {
  await selectAll(page);
  await page.locator(TRIGGER).focus();
  await page.keyboard.press("Enter");
  await page.locator(CONTENT).waitFor({ state: "visible" });
  await page.waitForTimeout(400);
};

const inPicker = (page: Page) =>
  page.evaluate((sel) => !!document.querySelector(sel)?.contains(document.activeElement), CONTENT);

const activeSwatch = (page: Page) =>
  page.evaluate(
    (sel) =>
      document.querySelector(`${sel}.active`)?.getAttribute("aria-label")?.split(" — ")[0] ?? null,
    SWATCH,
  );

const strokeColour = (page: Page) =>
  page.locator(TRIGGER).evaluate((el) => getComputedStyle(el).getPropertyValue("--swatch-color"));

const ring = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return false;
    const cs = getComputedStyle(el);
    const outline = el.querySelector<HTMLElement>(".color-picker__button-outline");
    const ocs = outline ? getComputedStyle(outline) : null;
    const shows = (s: CSSStyleDeclaration | null) =>
      !!s &&
      ((s.outlineStyle !== "none" && s.outlineWidth !== "0px") ||
        s.boxShadow !== "none" ||
        (s.borderStyle !== "none" && s.borderWidth !== "0px" && s.opacity !== "0"));
    return shows(cs) || shows(ocs);
  });

const spec: PartSpec = {
  site: "excalidraw",
  screen: "properties",
  part: "colour-picker",
  lock: LOCK,
  checkout: CHECKOUT,
  styleRoots: ["packages/excalidraw", "excalidraw-app"],
  route: "/",
  ready: ".App-toolbar",
  open: async (page) => {
    await selectAll(page);
    await page.locator(TRIGGER).click();
    await page.locator(CONTENT).waitFor({ state: "visible" });
    await page.waitForTimeout(500);
  },
  // Floats over the canvas with a shadow: keep its edge in the crop.
  pad: 0,
  margin: 18,
  selector: () => CONTENT,
  roleSelector: DIALOG,
  states: [
    {
      state: "default",
      variants: ["light", "dark"],
      note: "Opened from the Stroke swatch with the seed's shapes selected; the current colour is ringed",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the third colour swatch",
      drive: async (page) => {
        await page.locator(SWATCH).nth(2).hover();
      },
    },
    {
      state: "selected",
      variants: ["light", "dark"],
      note: "Arrow Right once: the next colour is applied straight away and ringed",
      drive: async (page) => {
        await page.keyboard.press("ArrowRight");
        await page.mouse.move(2, 2);
      },
    },
    {
      state: "filled",
      variants: ["light", "dark"],
      note: 'Hex field focused with Tab and "4c6ef5" typed',
      drive: async (page) => {
        const input = page.locator(`${CONTENT} .color-picker-input`);
        await input.focus();
        await input.fill("4c6ef5");
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    loading: "not applicable: the palette is static",
    error: "not applicable: nothing is fetched; an invalid hex is ignored, not flagged",
    empty: "not applicable: the palette is fixed",
    disabled: "not applicable: no swatch is ever disabled",
    open: "the popover is the part: default is its open state",
    focus: "not listed separately: opening already focuses the current swatch (shown in default)",
  },
  keyboard: [
    {
      id: "open-with-keyboard",
      check: "Enter on the focused Stroke swatch opens the picker",
      run: async (page) => {
        await selectAll(page);
        await page.locator(TRIGGER).focus();
        await page.keyboard.press("Enter");
        const open = await page
          .locator(CONTENT)
          .waitFor({ state: "visible", timeout: 3_000 })
          .then(() => true)
          .catch(() => false);
        return { pass: open, note: "the picker did not open", observed: { open } };
      },
    },
    {
      id: "open-moves-focus",
      check: "Opening moves focus into the picker, onto the current colour",
      run: async (page) => {
        await openWithKeyboard(page);
        const inside = await inPicker(page);
        const now = await activeInfo(page);
        const current = await activeSwatch(page);
        return {
          pass: inside && now.name.startsWith(current ?? "§"),
          note: inside
            ? `focus is on "${now.name}", not the current colour ${current}`
            : `focus stayed outside the picker, on ${now.tag} "${now.name}"`,
          observed: { focused: now, current },
        };
      },
    },
    {
      id: "dialog-named",
      check: "The picker is a named dialog",
      run: async (page) => {
        await openWithKeyboard(page);
        const info = await page.evaluate((sel) => {
          const d = document.querySelector(sel);
          return { role: d?.getAttribute("role") ?? null, label: d?.getAttribute("aria-label") };
        }, DIALOG);
        return {
          pass: info.role === "dialog" && !!info.label,
          note: "the picker's dialog has no aria-label",
          observed: info,
        };
      },
    },
    {
      id: "arrow-moves",
      check: "Arrow Right moves to the next colour",
      run: async (page) => {
        await openWithKeyboard(page);
        const from = await activeSwatch(page);
        const strokeBefore = await strokeColour(page);
        await page.keyboard.press("ArrowRight");
        await page.waitForTimeout(250);
        const to = await activeSwatch(page);
        const now = await activeInfo(page);
        const strokeAfter = await strokeColour(page);
        return {
          pass: !!to && to !== from && now.name.startsWith(to),
          note: `active colour ${from} → ${to}, focus on "${now.name}"`,
          observed: { from, to, focused: now, strokeBefore, strokeAfter },
        };
      },
    },
    {
      id: "hotkey-picks",
      check: "The letter shown on a swatch picks that colour",
      run: async (page) => {
        await openWithKeyboard(page);
        const target = await page.evaluate(
          (sel) =>
            [...document.querySelectorAll(sel)]
              .filter((b) => !b.classList.contains("active"))
              .map((b) => b.getAttribute("aria-label") ?? "")
              .find((l) => / — [a-z]$/.test(l)) ?? null,
          SWATCH,
        );
        if (!target) return { pass: false, note: "no swatch shows a letter key" };
        const [name, key] = target.split(" — ");
        await page.keyboard.press(key ?? "");
        await page.waitForTimeout(250);
        const now = await activeSwatch(page);
        return {
          pass: now === name,
          note: `pressed "${key}" for ${name}; the active colour is ${now}`,
          observed: { name, key, now },
        };
      },
    },
    {
      id: "current-exposed",
      check: "The current colour is exposed to assistive tech (aria-pressed, -checked or -current)",
      run: async (page) => {
        await openWithKeyboard(page);
        const info = await page.evaluate((sel) => {
          const b = document.querySelector(`${sel}.active`);
          return {
            label: b?.getAttribute("aria-label") ?? null,
            pressed: b?.getAttribute("aria-pressed") ?? null,
            checked: b?.getAttribute("aria-checked") ?? null,
            current: b?.getAttribute("aria-current") ?? null,
            selected: b?.getAttribute("aria-selected") ?? null,
          };
        }, SWATCH);
        const pass = !!(info.pressed || info.checked || info.current || info.selected);
        return {
          pass,
          note: `the active swatch ("${info.label}") is marked only by a class; nothing tells a screen reader which colour is current`,
          observed: info,
        };
      },
    },
    {
      id: "tab-cycles-sections",
      check: "Tab moves between colours, shades and the hex field, and wraps",
      run: async (page) => {
        await openWithKeyboard(page);
        // Shades exist only for colours that have them (not black or white): move to one first.
        for (let i = 0; i < 6; i++) {
          const has = await page
            .locator(`${CONTENT} .shades .color-picker__button[aria-label="Shade"]`)
            .count();
          if (has) break;
          await page.keyboard.press("ArrowRight");
          await page.waitForTimeout(200);
        }
        const from = await activeSwatch(page);
        const seen: string[] = [];
        for (let i = 0; i < 4; i++) {
          await page.keyboard.press("Tab");
          await page.waitForTimeout(200);
          const a = await activeInfo(page);
          seen.push(`${a.tag} ${a.name}`);
        }
        const hex = seen.some((s) => s.startsWith("input"));
        const shade = seen.some((s) => s.includes("Shade"));
        // Wraps: after the hex field, Tab comes back to a colour swatch.
        const hexAt = seen.findIndex((x) => x.startsWith("input"));
        const after = seen[hexAt + 1] ?? "";
        const back = hexAt >= 0 && after.startsWith("button") && !after.includes("Shade");
        return {
          pass: hex && shade && back,
          note: `from ${from}, Tab went ${seen.join(" → ")}`,
          observed: { from, seen },
        };
      },
    },
    {
      id: "focus-trapped",
      check: "Tab and Shift+Tab keep focus inside the picker",
      run: async (page) => {
        await openWithKeyboard(page);
        const out: string[] = [];
        for (const k of ["Tab", "Tab", "Tab", "Tab", "Shift+Tab", "Shift+Tab", "Shift+Tab"]) {
          await page.keyboard.press(k);
          await page.waitForTimeout(150);
          if (!(await inPicker(page))) out.push(`${k} → ${(await activeInfo(page)).name}`);
        }
        return {
          pass: out.length === 0,
          note: `focus left the picker: ${out.join("; ")}`,
          observed: out,
        };
      },
    },
    {
      id: "escape-closes",
      check: "Escape closes the picker",
      run: async (page) => {
        await openWithKeyboard(page);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(400);
        const closed = await page.locator(CONTENT).isHidden();
        return { pass: closed, note: "the picker stayed open", observed: { closed } };
      },
    },
    {
      id: "escape-restores-focus",
      check: "Escape returns focus to the Stroke swatch that opened it",
      run: async (page) => {
        await openWithKeyboard(page);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(400);
        const after = await activeInfo(page);
        const onTrigger = await page.evaluate(
          (sel) => document.activeElement === document.querySelector(sel),
          TRIGGER,
        );
        return {
          pass: onTrigger,
          note: `after Escape focus is on ${after.tag} "${after.name.slice(0, 40)}", not the Stroke swatch`,
          observed: { after, onTrigger },
        };
      },
    },
    {
      id: "focus-visible",
      check: "The focused swatch and the hex field show a visible focus indicator",
      run: async (page) => {
        await openWithKeyboard(page);
        const swatch = await ring(page);
        await page.keyboard.press("ArrowRight");
        await page.waitForTimeout(150);
        const next = await ring(page);
        await page.locator(`${CONTENT} .color-picker-input`).focus();
        const hex = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement;
          const box = el.closest(".color-picker__input-label") as HTMLElement | null;
          const s = box ? getComputedStyle(box) : null;
          const cs = getComputedStyle(el);
          return (
            (cs.outlineStyle !== "none" && cs.outlineWidth !== "0px") ||
            cs.boxShadow !== "none" ||
            (!!s &&
              (s.boxShadow !== "none" || (s.outlineStyle !== "none" && s.outlineWidth !== "0px")))
          );
        });
        return {
          pass: swatch && next && hex,
          note: `ring on current swatch ${swatch}, after Arrow Right ${next}, hex field ${hex}`,
          observed: { swatch, next, hex },
        };
      },
    },
  ],
  source: {
    path: "packages/excalidraw/components/ColorPicker/Picker.tsx",
    component: "Picker",
    line: /^export const Picker = /,
    tagged: `${CONTENT}[data-kesai-src^="packages/excalidraw/components/ColorPicker/Picker.tsx"]`,
  },
  anatomy: [
    { element: "popover", selector: CONTENT, trigger: "open" },
    { element: "heading", selector: `${CONTENT} .color-picker__heading` },
    { element: "swatch", selector: `${SWATCH}:not(.active)`, trigger: "hover" },
    { element: "swatch-active", selector: `${SWATCH}.active`, trigger: "select" },
    {
      element: "swatch-ring",
      selector: `${SWATCH}.active .color-picker__button-outline`,
      trigger: "select",
    },
    { element: "key-hint", selector: `${CONTENT} .color-picker__button__hotkey-label` },
    { element: "shade", selector: `${CONTENT} .shades .color-picker__button` },
    { element: "hex-field", selector: `${CONTENT} .color-picker__input-label` },
    { element: "hex-input", selector: `${CONTENT} .color-picker-input` },
  ],
  flow: {
    name: "open-arrow-tab-close",
    frameSelector: CONTENT,
    framePad: 24,
    steps: [
      {
        key: "Enter",
        note: "Open from the focused Stroke swatch",
        run: async (page) => {
          await selectAll(page);
          await page.locator(TRIGGER).focus();
          await page.keyboard.press("Enter");
        },
        settleMs: 900,
      },
      { key: "ArrowRight", note: "Next colour, applied at once" },
      { key: "ArrowRight", note: "And the next" },
      { key: "Tab", note: "To the shades" },
      { key: "Tab", note: "To the hex field" },
      { key: "Escape", note: "Close", settleMs: 900 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
