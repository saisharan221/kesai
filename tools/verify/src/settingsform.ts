/**
 * A settings form's behaviour checks (Umami's website settings: a read-only website ID with a
 * copy button, Name and Domain, Save), beside the suite like `tabs.ts`. Loading it adds them to
 * the suite's `CHECKS`. `generate.ts` inlines it after `suite.ts` in the portable spec of a part
 * that has one of them, so it imports only from the suite and Playwright's `Page` type, and its
 * top-level names differ from the suite's and the other modules'.
 *
 * Hooks: `data-kesai-part` on the panel, the fields by `name` (id, name, domain), the copy button
 * `data-kesai-copy` (Umami: `data-slot="copy-button"`), Save `button[type="submit"]`, errors
 * `[role="alert"]`. Every check refuses writes to an `/api/` route before they leave, so a run on
 * the original never saves; the checks only submit values that fail validation.
 */
import type { Page } from "playwright";
import { type Adapter, CHECKS, type Check } from "./suite.ts";

const SF_ID = 'input[name="id"]';
const SF_NAME = 'input[name="name"]';
const SF_DOMAIN = 'input[name="domain"]';
const SF_COPY = ':is([data-kesai-copy], [data-slot="copy-button"])';
const SF_SAVE = 'button[type="submit"]';
const SF_ERROR = '[role="alert"]';

/** Refuse writes to the product's API (sign-in checks aside); returns what was refused. */
async function sfGuard(page: Page): Promise<string[]> {
  const writes: string[] = [];
  await page.route("**/api/**", (route) => {
    const req = route.request();
    if (req.method() === "GET" || req.url().includes("/api/auth/")) return route.fallback();
    writes.push(`${req.method()} ${new URL(req.url()).pathname}`);
    return route.abort("blockedbyclient");
  });
  return writes;
}

/** The form is on the page from the start: wait for its Name field. */
async function sfArrive(page: Page, a: Adapter): Promise<string[]> {
  const writes = await sfGuard(page);
  if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
  await page.locator(`${a.part} ${SF_NAME}`).first().waitFor({ state: "visible", timeout: 30_000 });
  await page.waitForTimeout(600);
  return writes;
}

/** Empty a field from the keyboard. */
async function sfClear(page: Page, sel: string): Promise<void> {
  await page.locator(sel).first().focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Backspace");
}

/** Contrast of an element's text on its nearest opaque background, any CSS colour syntax. */
const sfContrast = (page: Page, sel: string) =>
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
      const [hi, lo] = [lum(rgb(getComputedStyle(el).color)), lum(bg)].sort((x, y) => y - x);
      return Math.round((((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05)) * 100) / 100;
    });

export const SETTINGSFORM_CHECKS: Record<string, Check> = {
  async "form-fields-labelled"(page, a) {
    await sfArrive(page, a);
    const fields = await page.locator(`${a.part} input:not([type="hidden"])`).evaluateAll((els) =>
      els.map((el) => ({
        name: el.getAttribute("name"),
        label: (el as HTMLInputElement).labels?.[0]?.textContent?.trim() ?? "",
      })),
    );
    const pass = fields.length > 0 && fields.every((f) => f.label.length > 0);
    return pass
      ? { pass, observed: fields }
      : { pass, note: "A field has no label tied to it", observed: fields };
  },

  async "required-exposed"(page, a) {
    await sfArrive(page, a);
    const info = await page.locator(`${a.part} :is(${SF_NAME}, ${SF_DOMAIN})`).evaluateAll((els) =>
      els.map((el) => ({
        name: el.getAttribute("name"),
        required: (el as HTMLInputElement).required || el.getAttribute("aria-required") === "true",
      })),
    );
    const pass = info.length === 2 && info.every((i) => i.required);
    return pass
      ? { pass, observed: info }
      : { pass, note: "Name and Domain are not exposed as required", observed: info };
  },

  async "enter-validates"(page, a) {
    const writes = await sfArrive(page, a);
    await sfClear(page, `${a.part} ${SF_NAME}`);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(800);
    const error = await page
      .locator(`${a.part} ${SF_ERROR}`)
      .first()
      .textContent()
      .catch(() => null);
    const pass = /required/i.test(error ?? "") && writes.length === 0;
    const observed = { error, writes };
    return pass
      ? { pass, observed }
      : { pass, note: `Enter in an empty Name showed "${error ?? "nothing"}"`, observed };
  },

  async "errors-described"(page, a) {
    await sfArrive(page, a);
    await sfClear(page, `${a.part} ${SF_DOMAIN}`);
    await page.keyboard.type("not a domain");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(800);
    const info = await page
      .locator(`${a.part} ${SF_DOMAIN}`)
      .first()
      .evaluate((el) => ({
        invalid: el.getAttribute("aria-invalid"),
        described: (el.getAttribute("aria-describedby") ?? "")
          .split(/\s+/)
          .filter(Boolean)
          .map((id) => document.getElementById(id)?.textContent ?? "")
          .join(" "),
      }));
    const pass = info.invalid === "true" && /domain/i.test(info.described);
    return pass
      ? { pass, observed: info }
      : { pass, note: "The invalid Domain is not marked invalid and described", observed: info };
  },

  async "invalid-focus-first"(page, a) {
    await sfArrive(page, a);
    await sfClear(page, `${a.part} ${SF_NAME}`);
    await page.locator(`${a.part} ${SF_SAVE}`).first().focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(800);
    const focused = await page.evaluate(
      ({ part, name }) => {
        const el = document.activeElement;
        return {
          onName: !!el && el === document.querySelector(`${part} ${name}`),
          tag: el?.tagName.toLowerCase() ?? "body",
          label: (el?.getAttribute("aria-label") ?? el?.textContent ?? "").trim().slice(0, 40),
        };
      },
      { part: a.part, name: SF_NAME },
    );
    const pass = focused.onName;
    return pass
      ? { pass, observed: focused }
      : {
          pass,
          note: `After a failed Save focus is on ${focused.tag} "${focused.label}", not the empty Name`,
          observed: focused,
        };
  },

  async "error-text-contrast"(page, a) {
    await sfArrive(page, a);
    await sfClear(page, `${a.part} ${SF_NAME}`);
    await page.keyboard.press("Enter");
    await page.locator(`${a.part} ${SF_ERROR}`).first().waitFor({ timeout: 5_000 });
    const ratio = await sfContrast(page, `${a.part} ${SF_ERROR}`);
    const pass = ratio >= 4.5;
    return pass
      ? { pass, observed: { ratio } }
      : { pass, note: `The error text is ${ratio}:1 on its background`, observed: { ratio } };
  },

  async "copy-named"(page, a) {
    await sfArrive(page, a);
    const name =
      (await page.locator(`${a.part} ${SF_COPY}`).first().getAttribute("aria-label")) ?? "";
    const pass = /website id/i.test(name);
    return pass
      ? { pass, observed: { name } }
      : { pass, note: `The copy button is named "${name}": copy what?`, observed: { name } };
  },

  async "copy-announced"(page, a) {
    await sfArrive(page, a);
    await page.locator(`${a.part} ${SF_COPY}`).first().focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(600);
    const info = await page.evaluate((copy) => {
      const live = [...document.querySelectorAll('[role="status"], [role="alert"], [aria-live]')]
        .map((e) => e.textContent?.trim() ?? "")
        .filter(Boolean);
      return { live, name: document.querySelector(copy)?.getAttribute("aria-label") ?? "" };
    }, `${a.part} ${SF_COPY}`);
    const pass = info.live.some((t) => /copied/i.test(t)) || /copied/i.test(info.name);
    return pass
      ? { pass, observed: info }
      : { pass, note: "Copying says nothing: no live region, the name unchanged", observed: info };
  },

  async "id-read-only"(page, a) {
    await sfArrive(page, a);
    const id = page.locator(`${a.part} ${SF_ID}`).first();
    await id.focus();
    const before = await id.inputValue();
    await page.keyboard.type("x");
    const after = await id.inputValue();
    const readOnly = await id.evaluate((el) => (el as HTMLInputElement).readOnly);
    const pass = readOnly && before === after;
    const observed = { readOnly, changed: before !== after };
    return pass ? { pass, observed } : { pass, note: "The website ID can be edited", observed };
  },
};

/**
 * Put a settings form in a state its note names, or undefined when the note isn't about one.
 * Default: "… Name and Domain filled …" (waits for the fields). Focus: "Keyboard focus in the Name
 * field". Error: "Name cleared and Enter pressed in it".
 */
export async function settingsFormState(
  page: Page,
  a: Adapter,
  state: { state: string; note?: string },
): Promise<string | null | undefined> {
  const note = state.note ?? "";
  if (state.state === "default" && /\bName and Domain\b/.test(note)) {
    await sfArrive(page, a);
    return null;
  }
  if (state.state === "focus" && /\bfocus in the Name field\b/.test(note)) {
    await sfArrive(page, a);
    await page.mouse.move(2, 2);
    await page.locator(`${a.part} ${SF_DOMAIN}`).first().focus();
    await page.keyboard.press("Shift+Tab");
    await page.waitForTimeout(400);
    return null;
  }
  if (state.state === "error" && /\bName cleared and Enter pressed\b/.test(note)) {
    await sfArrive(page, a);
    await page.mouse.move(2, 2);
    await sfClear(page, `${a.part} ${SF_NAME}`);
    await page.keyboard.press("Enter");
    await page.locator(`${a.part} ${SF_ERROR}`).first().waitFor({ timeout: 5_000 });
    await page.waitForTimeout(400);
    return null;
  }
  return undefined;
}

Object.assign(CHECKS, SETTINGSFORM_CHECKS);
