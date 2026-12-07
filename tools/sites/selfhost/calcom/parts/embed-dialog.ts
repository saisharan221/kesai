/**
 * Cal.com's embed dialog, first step (Event types → … → Embed): four ways to put the booker on
 * a website, each a card with a small diagram.
 *
 *   cd tools/sites && bun run selfhost/calcom/parts/embed-dialog.ts
 *
 * Needs the local instance (../up.sh). Picking a card only moves to the code step.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { dialogChecks, pause } from "./common.ts";

const OPTIONS = '[data-testid="event-type-options-9101"]:visible';
const DIALOG = '[role="dialog"]:has([data-testid="inline"])';
const CARD = `${DIALOG} [data-kesai-src="apps/web/modules/embed/components/Embed.tsx:220"]`;

const ready = async (page: Page) => {
  await page.locator(OPTIONS).first().waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 400);
};

/** Arrow Down through the open … menu until its Embed row is highlighted. */
const arrowToEmbed = async (page: Page) => {
  for (let i = 0; i < 12; i++) {
    const on = await page.evaluate(
      () =>
        !!document.activeElement
          ?.closest('[role="menuitem"]')
          ?.querySelector('[data-testid="embed"]') ||
        document.activeElement?.getAttribute("data-testid") === "embed",
    );
    if (on) return;
    await page.keyboard.press("ArrowDown");
    await pause(page, 80);
  }
  throw new Error("Arrow Down never reached the Embed row");
};

const spec: PartSpec = {
  site: "calcom",
  screen: "event-types",
  part: "embed-dialog",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/event-types",
  ready: OPTIONS,
  open: async (page) => {
    await page.locator(OPTIONS).first().click();
    await page.locator('[data-testid="embed"]:visible').first().click();
    await page.locator(DIALOG).waitFor({ state: "visible" });
    await pause(page, 800);
    await page.mouse.move(2, 2);
  },
  pad: 16,
  selector: () => DIALOG,
  states: [
    {
      state: "default",
      variants: ["light", "dark"],
      note: "Embed chosen from Intro call's menu: Inline embed, Floating pop-up button, Pop up via element click and Email embed",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the second card: a darker card",
      drive: async (page) => {
        await page.locator(CARD).nth(1).hover();
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Tab once from the first card: focus on the second",
      drive: async (page) => {
        await page.locator(CARD).first().focus();
        await page.keyboard.press("Tab");
      },
    },
  ],
  notApplicable: {
    open: "the dialog is the part: default is its open state",
    loading: "not applicable",
    empty: "not applicable",
    error: "not applicable",
    filled: "not applicable: the first step has no fields",
    selected: "picking a card replaces the dialog with the code step, a different screen",
    disabled: "not applicable",
  },
  // Phone: the … menu there has no Embed row, so the dialog cannot be reached at 390 wide.
  keyboard: [
    {
      id: "menu-enter-opens",
      check: "Enter on the … menu's Embed row opens the embed dialog",
      run: async (page) => {
        await ready(page);
        await page.locator(OPTIONS).first().focus();
        await page.keyboard.press("Enter");
        await page.locator('[role="menu"]').waitFor({ state: "visible" });
        await pause(page, 300);
        await arrowToEmbed(page);
        await page.keyboard.press("Enter");
        await pause(page, 1500);
        const open = await page
          .locator(DIALOG)
          .first()
          .isVisible()
          .catch(() => false);
        const menu = await page
          .locator('[role="menu"]')
          .first()
          .isVisible()
          .catch(() => false);
        return {
          pass: open,
          note: `the Embed row takes the highlight, but Enter ${menu ? "leaves the menu open" : "closes the menu"} and no dialog opens: only a pointer click reaches it`,
          observed: { open, menu },
        };
      },
    },
    ...dialogChecks({
      ready,
      focusTrigger: async (page) => {
        await page.locator(OPTIONS).first().focus();
      },
      openWith: async (page) => {
        await page.locator(OPTIONS).first().click();
        await page.locator('[data-testid="embed"]:visible').first().click();
      },
      opener: OPTIONS,
      dialog: DIALOG,
    }),
  ],
  source: {
    path: "apps/web/modules/embed/components/Embed.tsx",
    component: "ChooseEmbedTypesDialogContent",
    line: /^const ChooseEmbedTypesDialogContent = \(/,
    tagged: `${DIALOG} [data-kesai-src="apps/web/modules/embed/components/Embed.tsx:210"]`,
  },
  anatomy: [
    { element: "dialog", selector: DIALOG, trigger: "open" },
    { element: "title", selector: `${DIALOG} [data-kesai-src$="Embed.tsx:211"]` },
    { element: "subtitle", selector: `${DIALOG} [data-kesai-src$="Embed.tsx:215"]` },
    { element: "card", selector: CARD, trigger: "hover" },
    { element: "card-art", selector: `${CARD} [data-kesai-src$="Embed.tsx:233"]` },
  ],
  flow: {
    name: "open-tab-escape",
    frameSelector: DIALOG,
    framePad: 24,
    steps: [
      {
        key: "Enter",
        note: "Opened with the pointer: Enter on the Embed row does nothing",
        run: async (page) => {
          await page.locator(OPTIONS).first().click();
          await page.locator('[data-testid="embed"]:visible').first().click();
          await page.mouse.move(2, 2);
        },
        settleMs: 1000,
      },
      { key: "Tab", note: "Next card" },
      { key: "Tab", note: "And the next" },
      { key: "Escape", note: "Close", settleMs: 700 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
