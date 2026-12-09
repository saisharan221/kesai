/**
 * Umami's website settings form (Settings → Websites → Tidepool Docs: the first panel, with the
 * read-only website ID, Name, Domain and Save), taken all the way.
 *
 *   cd tools/sites && bun run selfhost/umami/parts/website-settings.ts
 *
 * Needs the local instance (../up.sh). See src/partrun.ts for what is written. Nothing is saved:
 * every page refuses writes to the website before they leave (a guard on the API route), and the
 * checks only submit values that fail validation, which Umami stops in the browser. The tracking
 * code, replay, share and data panels below are separate panels, not this form.
 */
import type { Page } from "playwright";
import { activeInfo, type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { WEBSITE } from "../session.ts";

const FORM = 'form[data-kesai-component="WebsiteEditForm"]';
const PANEL = `[data-kesai-src="src/components/common/Panel.tsx:52"]:has(> ${FORM})`;
const ID = `${FORM} input[name="id"]`;
const NAME = `${FORM} input[name="name"]`;
const DOMAIN = `${FORM} input[name="domain"]`;
const COPY = `${FORM} [data-slot="copy-button"]`;
const SAVE = `${FORM} button[type="submit"]`;
const ERROR = `${FORM} [role="alert"]`;

/** Refuse every write to the API before it leaves the page: nothing here may change the seed. */
const guard = async (page: Page) => {
  const writes: string[] = [];
  await page.route("**/api/**", (route) => {
    const req = route.request();
    if (req.method() === "GET" || req.url().includes("/api/auth/")) return route.fallback();
    writes.push(`${req.method()} ${new URL(req.url()).pathname}`);
    return route.abort("blockedbyclient");
  });
  return writes;
};

const show = async (page: Page) => {
  await guard(page);
  await page.locator(NAME).waitFor({ state: "visible", timeout: 15_000 });
  await page.waitForTimeout(600);
};

/** Clear a field from the keyboard, as a person would. */
const clear = async (page: Page, sel: string) => {
  await page.locator(sel).focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Backspace");
};

/** Text colour against the panel's background, from computed styles (any colour syntax). */
const contrastOf = (page: Page, sel: string) =>
  page
    .locator(sel)
    .first()
    .evaluate((el) => {
      const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      const rgb = (c: string) => {
        if (!ctx) return [0, 0, 0, 0];
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = c;
        ctx.fillRect(0, 0, 1, 1);
        return [...ctx.getImageData(0, 0, 1, 1).data];
      };
      let bg = [255, 255, 255, 255];
      for (let n: Element | null = el; n; n = n.parentElement) {
        const c = rgb(getComputedStyle(n).backgroundColor);
        if ((c[3] ?? 0) > 200) {
          bg = c;
          break;
        }
      }
      const lum = (c: number[]) => {
        const [r, g, b] = c.slice(0, 3).map((v) => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
      };
      const fg = rgb(getComputedStyle(el).color);
      const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x);
      return {
        ratio: Math.round((((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05)) * 100) / 100,
        fg: fg.slice(0, 3).join(","),
        bg: bg.slice(0, 3).join(","),
      };
    });

const spec: PartSpec = {
  site: "umami",
  screen: "website-settings",
  part: "website-settings",
  lock: LOCK,
  checkout: CHECKOUT,
  viewport: { width: 1440, height: 1700 },
  route: `/settings/websites/${WEBSITE}`,
  ready: NAME,
  open: show,
  pad: 8,
  selector: () => PANEL,
  axeSelector: PANEL,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Tidepool Docs as saved: its website ID read-only with a copy icon, Name and Domain filled, Save",
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Keyboard focus in the Name field: a grey ring around it",
      drive: async (page) => {
        await page.mouse.move(2, 2);
        await page.locator(DOMAIN).focus();
        await page.keyboard.press("Shift+Tab");
        await page.waitForTimeout(400);
      },
    },
    {
      state: "error",
      variants: ["light", "dark"],
      note: "Name cleared and Enter pressed in it: Required in red under a red-edged Name field",
      drive: async (page) => {
        await page.mouse.move(2, 2);
        await clear(page, NAME);
        await page.keyboard.press("Enter");
        await page.locator(ERROR).first().waitFor({ timeout: 5_000 });
        await page.waitForTimeout(400);
      },
    },
  ],
  notApplicable: {
    hover: "not captured: pointer over Save only dims it to 90% opacity",
    open: "not applicable: the form has nothing that opens",
    selected: "not applicable: nothing in the form is selectable",
    filled:
      "not captured: an edited field looks like default (Umami shows no unsaved-changes mark)",
    empty: "not applicable: the fields always hold the website's saved values",
    loading: "not captured: Save would write to the database; the form only loads with the page",
    disabled: "not applicable: nothing in the form is ever disabled",
  },
  keyboard: [
    {
      id: "fields-labelled",
      check: "Each field has a visible label tied to it",
      run: async (page) => {
        await show(page);
        const fields = await page.locator(`${FORM} input`).evaluateAll((els) =>
          els.map((el) => ({
            name: el.getAttribute("name"),
            label: (el as HTMLInputElement).labels?.[0]?.textContent?.trim() ?? null,
          })),
        );
        const pass = fields.length === 3 && fields.every((f) => !!f.label);
        return {
          pass,
          note: `labels: ${fields.map((f) => `${f.name}=${f.label}`).join(", ")}`,
          observed: fields,
        };
      },
    },
    {
      id: "required-exposed",
      check: "Name and Domain are exposed as required",
      run: async (page) => {
        await show(page);
        const info = await page.locator(`${NAME}, ${DOMAIN}`).evaluateAll((els) =>
          els.map((el) => ({
            name: el.getAttribute("name"),
            required:
              (el as HTMLInputElement).required || el.getAttribute("aria-required") === "true",
          })),
        );
        const pass = info.length === 2 && info.every((i) => i.required);
        return {
          pass,
          note: "the rule lives in react-hook-form only: neither field has required or aria-required, so nothing says they must be filled until Save fails",
          observed: info,
        };
      },
    },
    {
      id: "enter-validates",
      check: "Enter in an emptied Name shows Required and saves nothing",
      run: async (page) => {
        const writes = await guard(page);
        await page.locator(NAME).waitFor({ state: "visible", timeout: 15_000 });
        await page.waitForTimeout(600);
        await clear(page, NAME);
        await page.keyboard.press("Enter");
        await page.waitForTimeout(800);
        const error = await page
          .locator(ERROR)
          .first()
          .textContent()
          .catch(() => null);
        return {
          pass: /required/i.test(error ?? "") && writes.length === 0,
          note: `error "${error}", writes ${writes.join(", ") || "none"}`,
          observed: { error, writes },
        };
      },
    },
    {
      id: "errors-described",
      check: "An invalid field is marked invalid and described by its error",
      run: async (page) => {
        await show(page);
        await clear(page, DOMAIN);
        await page.keyboard.type("not a domain");
        await page.keyboard.press("Enter");
        await page.waitForTimeout(800);
        const info = await page.locator(DOMAIN).evaluate((el) => {
          const ids = (el.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
          return {
            invalid: el.getAttribute("aria-invalid"),
            described: ids.map((id) => document.getElementById(id)?.textContent ?? "").join(" "),
          };
        });
        const pass = info.invalid === "true" && /domain/i.test(info.described);
        return {
          pass,
          note: `aria-invalid ${info.invalid}; described by "${info.described}"`,
          observed: info,
        };
      },
    },
    {
      id: "invalid-focus-first",
      check: "Save with an invalid field moves focus to the first invalid field",
      run: async (page) => {
        await show(page);
        await clear(page, NAME);
        await page.locator(SAVE).focus();
        await page.keyboard.press("Enter");
        await page.waitForTimeout(800);
        const active = await activeInfo(page);
        const onName = await page.evaluate(
          (sel) => document.activeElement === document.querySelector(sel),
          NAME,
        );
        return {
          pass: onName,
          note: `focus stays on ${active.tag} "${active.name}": a keyboard user is left on Save, away from the field to fix`,
          observed: active,
        };
      },
    },
    {
      id: "error-text-contrast",
      check: "Error text meets 4.5:1 contrast on the panel",
      run: async (page) => {
        await show(page);
        await clear(page, NAME);
        await page.keyboard.press("Enter");
        await page.locator(ERROR).first().waitFor({ timeout: 5_000 });
        const c = await contrastOf(page, ERROR);
        return {
          pass: c.ratio >= 4.5,
          note: `"Required" is rgb(${c.fg}) on rgb(${c.bg}): ${c.ratio}:1`,
          observed: c,
        };
      },
    },
    {
      id: "copy-named",
      check: "The copy button says what it copies",
      run: async (page) => {
        await show(page);
        const name = await page.locator(COPY).getAttribute("aria-label");
        return {
          pass: /website id/i.test(name ?? ""),
          note: `named "${name}": the page has two copy buttons with that name (the tracking code's too)`,
          observed: { name },
        };
      },
    },
    {
      id: "copy-announced",
      check: "Copying the website ID is announced",
      run: async (page) => {
        await show(page);
        await page.locator(COPY).focus();
        await page.keyboard.press("Enter");
        await page.waitForTimeout(600);
        const info = await page.evaluate((sel) => {
          const live = [
            ...document.querySelectorAll('[role="status"], [role="alert"], [aria-live]'),
          ].map((e) => e.textContent?.trim() ?? "");
          const btn = document.querySelector(sel);
          return {
            live,
            name: btn?.getAttribute("aria-label") ?? "",
            copied: btn?.getAttribute("data-copied"),
          };
        }, COPY);
        const pass = info.live.some((t) => /copied/i.test(t)) || /copied/i.test(info.name);
        return {
          pass,
          note: `nothing is said: the name stays "${info.name}" and no live region speaks (only the icon changes)`,
          observed: info,
        };
      },
    },
    {
      id: "id-read-only",
      check: "The website ID can be read and copied but not edited",
      run: async (page) => {
        await show(page);
        await page.locator(ID).focus();
        const before = await page.locator(ID).inputValue();
        await page.keyboard.type("x");
        const after = await page.locator(ID).inputValue();
        const readOnly = await page.locator(ID).evaluate((el) => (el as HTMLInputElement).readOnly);
        return {
          pass: readOnly && before === after,
          note: `readOnly ${readOnly}; value changed ${before !== after}`,
          observed: { readOnly, changed: before !== after },
        };
      },
    },
  ],
  source: {
    path: "src/app/(main)/websites/[websiteId]/settings/WebsiteEditForm.tsx",
    component: "WebsiteEditForm",
    line: /^export function WebsiteEditForm\(/,
    tagged: FORM,
  },
  anatomy: [
    { element: "panel", selector: PANEL },
    { element: "label", selector: `${FORM} label` },
    { element: "id-field", selector: `${FORM} [data-slot="input-group"]:has(input[name="id"])` },
    { element: "copy", selector: COPY },
    { element: "field", selector: `${FORM} [data-slot="input-group"]:has(input[name="name"])` },
    { element: "save", selector: SAVE },
  ],
  flow: {
    name: "tab-through-the-form",
    frameSelector: PANEL,
    framePad: 16,
    steps: [
      {
        key: "Tab",
        note: "Focus the website ID: said to be read only",
        run: async (page) => {
          await show(page);
          await page.locator(ID).focus();
        },
        settleMs: 400,
      },
      { key: "Tab", note: "Its copy button, read only as Copy: copy what?" },
      { key: "Tab", note: "Name: not said to be required" },
    ],
  },
};

if (import.meta.main) await runPart(spec);
