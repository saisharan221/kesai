/**
 * Documenso's signature pad (signing page → the Signature field on the document): the "Sign
 * Signature Field" dialog with Draw, Type and Upload tabs, a pen colour menu and Clear, the
 * signature disclosure, then Cancel and Sign. The fields are drawn on a canvas, so the dialog
 * opens from a pointer press on the field (the capture presses Next Field first, which scrolls the
 * field into view).
 *
 *   cd tools/sites && bun run selfhost/documenso/parts/signature-pad.ts
 *
 * Needs the local instance (../up.sh). Nothing is signed: no check presses Sign, and the seed is
 * re-run before each capture so the signing page starts unsigned.
 */
import type { Page } from "playwright";
import { activeInfo, type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { TOKENS } from "../session.ts";
import { dialogChecks, focusIn, pause } from "./common.ts";

// The only dialog on the signing page while the pad is open (CSS only: checks query it directly).
const DIALOG = '[role="dialog"][data-state="open"]';
const ONE = DIALOG;
const TAB = (name: string) => `${DIALOG} button:has-text("${name}")`;
const CANVAS = `${DIALOG} canvas`;
/** The page's PDF has rendered (desktop and phone). */
const PAGE_IMAGE = '[data-kesai-src*="pdf-viewer-page-image"]';
/** Next Field scrolls to the unsigned field (desktop header; the bottom sheet on a phone). */
const NEXT_FIELD = 'button:has-text("Next Field"):visible';
/** The page's field layer: one canvas over the PDF. */
const FIELDS =
  '[data-kesai-src*="envelope-signer-page-renderer"] canvas, canvas:not([role="dialog"] canvas)';

const ready = async (page: Page) => {
  await page.locator(PAGE_IMAGE).first().waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 600);
};

/** Jonah's signature field sits at 10–38% across and 76–82% down the page (the seed). */
async function pressField(page: Page) {
  await page.locator(NEXT_FIELD).first().click();
  await pause(page, 900);
  const box = await page.locator(FIELDS).first().boundingBox();
  if (!box) throw new Error("no field layer");
  await page.mouse.click(box.x + box.width * 0.24, box.y + box.height * 0.79);
}

const open = async (page: Page) => {
  await ready(page);
  await pressField(page);
  await page.locator(DIALOG).first().waitFor({ state: "visible" });
  await pause(page, 800);
  await page.mouse.move(2, 2);
};

/** A short signature stroke across the drawing area, drawn with the pointer. */
async function draw(page: Page) {
  const box = await page.locator(CANVAS).first().boundingBox();
  if (!box) throw new Error("no drawing area");
  const y = box.y + box.height * 0.6;
  await page.mouse.move(box.x + box.width * 0.2, y);
  await page.mouse.down();
  const pts: [number, number][] = [
    [0.25, -0.25],
    [0.3, 0.1],
    [0.36, -0.2],
    [0.42, 0.05],
    [0.5, -0.15],
    [0.58, 0.08],
    [0.66, -0.1],
    [0.78, 0],
  ];
  for (const [fx, dy] of pts)
    await page.mouse.move(box.x + box.width * fx, y + box.height * dy, { steps: 6 });
  await page.mouse.up();
  await pause(page, 300);
  await page.mouse.move(2, 2);
}

const tabText = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    return (el?.textContent ?? "").trim();
  });

const spec: PartSpec = {
  site: "documenso",
  screen: "signing",
  part: "signature-pad",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `/sign/${TOKENS.signer}`,
  ready: PAGE_IMAGE,
  open,
  pad: 16,
  selector: () => ONE,
  roleSelector: ONE,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Opened by pressing the Signature field on the page: Draw tab, an empty drawing area, Sign disabled",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the Type tab",
      drive: async (page) => {
        await page.locator(TAB("Type")).first().hover();
        await pause(page, 300);
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Keyboard focus on the Type tab (Tab from the dialog)",
      drive: async (page) => {
        await page.keyboard.press("Shift");
        await page.locator(TAB("Type")).first().focus();
        await pause(page, 200);
      },
    },
    {
      state: "filled",
      variants: ["light", "dark", "phone"],
      note: "A stroke drawn across the area with the pointer: Sign turns on",
      drive: draw,
    },
    {
      state: "selected",
      variants: ["light", "dark"],
      note: "Type tab chosen: the signer's name typed in a script face",
      drive: async (page) => {
        await page.locator(TAB("Type")).first().click();
        await pause(page, 600);
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    open: "the dialog is the part: default is its open state",
    empty: "the default state is the empty drawing area",
    loading: "not captured: Sign was never pressed",
    error: "not applicable: an empty pad only disables Sign",
    disabled: "not applicable: a signed field opens no pad",
  },
  keyboard: [
    {
      id: "field-keyboard-reachable",
      check: "Tab reaches the Signature field on the page, and Enter opens the pad",
      run: async (page) => {
        await ready(page);
        const stops: string[] = [];
        let opened = false;
        for (let i = 0; i < 30 && !opened; i++) {
          await page.keyboard.press("Tab");
          await pause(page, 60);
          const a = await activeInfo(page);
          stops.push(`${a.tag} "${a.name.slice(0, 24)}"`);
          if (a.tag === "canvas" || /signature/i.test(a.name)) {
            await page.keyboard.press("Enter");
            await pause(page, 700);
            opened = await page
              .locator(DIALOG)
              .first()
              .isVisible()
              .catch(() => false);
          }
        }
        return {
          pass: opened,
          note: "the fields are drawn on a canvas with no focusable element: Tab passes the sidebar and toolbar, never the field",
          observed: { stops },
        };
      },
    },
    ...dialogChecks({
      ready,
      // The field can't take focus; the checks start with focus on Next Field, which then
      // presses the field with the pointer.
      focusTrigger: async (page) => {
        await page.locator(NEXT_FIELD).first().focus();
      },
      opener: NEXT_FIELD,
      openWith: pressField,
      dialog: ONE,
    }),
    {
      id: "sig-tabs-exposed",
      check: "Draw, Type and Upload are a tablist with the current tab selected",
      run: async (page) => {
        await open(page);
        const info = await page.locator(ONE).evaluate((d) => ({
          tablists: d.querySelectorAll('[role="tablist"]').length,
          tabs: [...d.querySelectorAll('[role="tab"]')].map((t) => ({
            name: (t.textContent ?? "").trim(),
            selected: t.getAttribute("aria-selected"),
          })),
        }));
        const pass = info.tablists === 1 && info.tabs.some((t) => t.selected === "true");
        return {
          pass,
          note: `${info.tablists} tablist, ${info.tabs.length} tabs: the three tabs are plain buttons with no role or selected state`,
          observed: info,
        };
      },
    },
    {
      id: "sig-tab-arrows",
      check: "Arrow Right on the focused Draw tab moves to Type",
      run: async (page) => {
        await open(page);
        await page.locator(TAB("Draw")).first().focus();
        await page.keyboard.press("ArrowRight");
        await pause(page, 200);
        const now = await tabText(page);
        return {
          pass: /Type/.test(now),
          note: `focus went to "${now}": the tabs only answer Tab and Enter`,
          observed: { now },
        };
      },
    },
    {
      id: "sig-type-with-keyboard",
      check: "Enter on the Type tab shows a field holding the signer's name",
      run: async (page) => {
        await open(page);
        await page.locator(TAB("Type")).first().focus();
        await page.keyboard.press("Enter");
        await pause(page, 500);
        const field = await page
          .locator(`${ONE} input`)
          .first()
          .inputValue()
          .catch(() => null);
        return {
          pass: !!field,
          note: `typed field value: ${JSON.stringify(field)}`,
          observed: { field },
        };
      },
    },
    {
      id: "sig-sign-needs-signature",
      check: "Sign stays disabled until something is drawn or typed",
      run: async (page) => {
        await open(page);
        const next = page.locator(`${ONE} button:has-text("Sign")`).last();
        const before = await next.isDisabled();
        await draw(page);
        const after = await next.isDisabled();
        const inside = await focusIn(page, ONE);
        const f = await activeInfo(page);
        return {
          pass: before && !after,
          note: `disabled before ${before}, after a stroke ${after}`,
          observed: { before, after, focusInside: inside, focus: f },
        };
      },
    },
  ],
  source: {
    path: "apps/remix/app/components/dialogs/sign-field-signature-dialog.tsx",
    component: "SignFieldSignatureDialog",
    line: /^export const SignFieldSignatureDialog = /,
    tagged: `${ONE} [data-kesai-src="apps/remix/app/components/dialogs/sign-field-signature-dialog.tsx:35"]`,
  },
  anatomy: [
    { element: "dialog", selector: ONE, trigger: "open" },
    { element: "title", selector: `${ONE} h2` },
    { element: "close", selector: `${ONE} button:has(.sr-only)` },
    {
      element: "tabs",
      selector: `${ONE} [data-kesai-src="packages/ui/primitives/signature-pad/signature-tabs.tsx:62"]`,
    },
    { element: "tab-active", selector: TAB("Draw") },
    { element: "tab", selector: TAB("Type"), trigger: "hover" },
    { element: "canvas", selector: CANVAS },
    { element: "colour", selector: `${ONE} button:has-text("Black")` },
    { element: "clear", selector: `${ONE} button:has-text("Clear")` },
    { element: "cancel", selector: `${ONE} button:has-text("Cancel")` },
    {
      element: "disclosure",
      selector: `${ONE} [data-kesai-src$="document-signing-disclosure.tsx:11"]`,
    },
    { element: "sign", selector: `${ONE} button:has-text("Sign") >> nth=-1` },
  ],
  flow: {
    name: "open-tab-type-escape",
    frameSelector: ONE,
    framePad: 24,
    steps: [
      {
        key: "Click",
        note: "Open by pressing the Signature field (it takes no keyboard focus)",
        run: pressField,
        settleMs: 900,
      },
      { key: "Tab", note: "Next control" },
      { key: "ArrowRight", note: "Arrow Right does not move between tabs" },
      { key: "Tab", note: "Next control" },
      { key: "Enter", note: "Activate it" },
      { key: "Escape", note: "Close", settleMs: 700 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
