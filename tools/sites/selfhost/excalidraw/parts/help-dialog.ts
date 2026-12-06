/**
 * Excalidraw's help / keyboard-shortcuts dialog, taken all the way.
 *
 *   cd tools/sites && bun run selfhost/excalidraw/parts/help-dialog.ts
 *
 * Needs the local instance (../up.sh). See src/partrun.ts for what is written.
 */
import type { Page } from "playwright";
import { activeInfo, type KeyboardResult, type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";

const DIALOG = ".HelpDialog .Modal__content";
const ISLAND = ".HelpDialog .Island";
const HELP_BUTTON = "button.help-icon";

/** The controls the dialog cycles focus through (its own `queryFocusableElements` set). */
const controls = (page: Page) =>
  page.evaluate((island) => {
    const root = document.querySelector(island);
    if (!root) return [] as string[];
    return [...root.querySelectorAll<HTMLElement>("a[href], button, input, [tabindex]")]
      .filter((el) => el.tabIndex >= 0 && !(el as HTMLButtonElement).disabled)
      .map((el) => (el.textContent ?? "").trim().replace(/\s+/g, " "));
  }, ISLAND);

const openWithKey = async (page: Page) => {
  await page.keyboard.press("?");
  await page.locator(DIALOG).waitFor({ state: "visible" });
  await page.waitForTimeout(600);
};

const inDialog = (page: Page) =>
  page.evaluate((sel) => !!document.querySelector(sel)?.contains(document.activeElement), ISLAND);

const ring = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return false;
    const cs = getComputedStyle(el);
    return (cs.outlineStyle !== "none" && cs.outlineWidth !== "0px") || cs.boxShadow !== "none";
  });

const spec: PartSpec = {
  site: "excalidraw",
  screen: "help",
  part: "help-dialog",
  lock: LOCK,
  checkout: CHECKOUT,
  styleRoots: ["packages/excalidraw", "excalidraw-app"],
  route: "/",
  ready: ".App-toolbar, .App-bottom-bar",
  open: async (page, variant) => {
    if (variant === "phone") {
      // No "?" key on a phone: the main menu's Help item opens it, full screen.
      await page.locator('[data-testid="main-menu-trigger"]').first().click();
      await page.getByText("Help", { exact: true }).first().click();
      await page.locator(DIALOG).waitFor({ state: "visible" });
      await page.waitForTimeout(600);
      return;
    }
    await openWithKey(page);
  },
  // A floating panel with a shadow: keep its edge in the crop.
  pad: 16,
  selector: () => DIALOG,
  roleSelector: '.HelpDialog[role="dialog"]',
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: 'Opened with "?" (phone: main menu, Help); focus lands on the second link',
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: 'Tab once after opening: focus ring on "Found an issue? Submit"',
      drive: async (page) => {
        await page.keyboard.press("Tab");
        await page.mouse.move(2, 2);
      },
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: 'Pointer over the "Documentation" link',
      drive: async (page) => {
        await page.locator(".HelpDialog__btn", { hasText: "Documentation" }).hover();
      },
    },
  ],
  notApplicable: {
    loading: "not applicable: the content is static, rendered with the dialog",
    error: "not applicable: nothing is fetched",
    empty: "not applicable: the shortcut list is fixed",
    filled: "not applicable: there is no input",
    selected: "not applicable: nothing is selectable",
    disabled: "not applicable: no control is ever disabled",
  },
  keyboard: [
    {
      id: "open-with-shortcut",
      check: '"?" on the canvas opens the dialog',
      run: async (page): Promise<KeyboardResult> => {
        await page.keyboard.press("?");
        const open = await page
          .locator(DIALOG)
          .waitFor({ state: "visible", timeout: 3_000 })
          .then(() => true)
          .catch(() => false);
        return { pass: open, note: "the dialog did not open", observed: { open } };
      },
    },
    {
      id: "open-moves-focus",
      check: "Opening moves focus into the dialog",
      run: async (page) => {
        await openWithKey(page);
        const inside = await inDialog(page);
        const now = await activeInfo(page);
        return {
          pass: inside,
          note: `focus stayed outside the dialog, on ${now.tag} "${now.name}"`,
          observed: { focused: now },
        };
      },
    },
    {
      id: "open-focuses-first",
      check: "Opening moves focus to the dialog's first control",
      run: async (page) => {
        await openWithKey(page);
        const list = await controls(page);
        const now = await activeInfo(page);
        const pass = now.name === list[0];
        return {
          pass,
          note: `focus lands on the second control, "${now.name}", not "${list[0]}": Dialog.tsx focuses focusableElements[1] to skip a close button that only exists full screen`,
          observed: { controls: list, focused: now },
        };
      },
    },
    {
      id: "dialog-named",
      check: 'The dialog has an accessible name ("Help")',
      run: async (page) => {
        await openWithKey(page);
        const info = await page.evaluate(() => {
          const d = document.querySelector('.HelpDialog[role="dialog"]');
          const by = d?.getAttribute("aria-labelledby") ?? null;
          const target = by ? document.getElementById(by) : null;
          const title = document.querySelector(".HelpDialog .Dialog__title");
          return {
            labelledBy: by,
            targetExists: !!target,
            titleId: title?.id ?? null,
            ariaLabel: d?.getAttribute("aria-label") ?? null,
          };
        });
        const pass = info.targetExists || !!info.ariaLabel;
        return {
          pass,
          note: `aria-labelledby="${info.labelledBy}" points at no element; the heading's id is "${info.titleId}", so the dialog has no name`,
          observed: info,
        };
      },
    },
    {
      id: "focus-trapped",
      check: "Tab and Shift+Tab keep focus inside the dialog, wrapping at each end",
      run: async (page) => {
        await openWithKey(page);
        const list = await controls(page);
        const forward: string[] = [];
        for (let i = 0; i < list.length + 1; i++) {
          await page.keyboard.press("Tab");
          await page.waitForTimeout(120);
          forward.push((await activeInfo(page)).name);
        }
        const insideForward = await inDialog(page);
        const backward: string[] = [];
        for (let i = 0; i < list.length + 1; i++) {
          await page.keyboard.press("Shift+Tab");
          await page.waitForTimeout(120);
          backward.push((await activeInfo(page)).name);
        }
        const insideBackward = await inDialog(page);
        const pass =
          insideForward &&
          insideBackward &&
          forward.includes(list[0] ?? "§") &&
          backward.includes(list[list.length - 1] ?? "§");
        return {
          pass,
          note: `Tab: ${forward.join(" → ")} (${insideForward ? "inside" : "left the dialog"}); Shift+Tab: ${backward.join(" → ")} (${insideBackward ? "inside" : "left the dialog"})`,
          observed: { controls: list, forward, backward },
        };
      },
    },
    {
      id: "shift-tab-wraps",
      check: "Shift+Tab from the first control wraps to the last",
      run: async (page) => {
        await openWithKey(page);
        const list = await controls(page);
        await page.locator(".HelpDialog__btn").first().focus();
        await page.keyboard.press("Shift+Tab");
        await page.waitForTimeout(150);
        const now = await activeInfo(page);
        return {
          pass: now.name === list[list.length - 1],
          note: `Shift+Tab from "${list[0]}" went to ${now.tag} "${now.name}"`,
          observed: { controls: list, focused: now },
        };
      },
    },
    {
      id: "page-down-scrolls",
      check: "Page Down scrolls the shortcut list while a link has focus",
      run: async (page) => {
        await openWithKey(page);
        const top = () => page.locator(DIALOG).evaluate((el) => el.scrollTop);
        const before = await top();
        await page.keyboard.press("PageDown");
        await page.waitForTimeout(400);
        const after = await top();
        return {
          pass: after > before,
          note: `the list did not scroll (scrollTop ${before} → ${after})`,
          observed: { before, after },
        };
      },
    },
    {
      id: "escape-closes",
      check: "Escape closes the dialog",
      run: async (page) => {
        await openWithKey(page);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(500);
        const closed = await page.locator(DIALOG).isHidden();
        return { pass: closed, note: "the dialog stayed open", observed: { closed } };
      },
    },
    {
      id: "escape-restores-focus",
      check: "Escape returns focus to the Help button that opened it",
      run: async (page) => {
        await page.locator(HELP_BUTTON).focus();
        const before = await activeInfo(page);
        await page.keyboard.press("Enter");
        await page.locator(DIALOG).waitFor({ state: "visible" });
        await page.waitForTimeout(500);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(500);
        const after = await activeInfo(page);
        return {
          pass: after.tag === before.tag && after.name === before.name,
          note: `focus was on the ${before.name} button before Enter; after Escape it went to ${after.tag === "body" ? "the document body" : `${after.tag} "${after.name}"`}`,
          observed: { before, after },
        };
      },
    },
    {
      id: "focus-visible",
      check: "Every control shows a visible focus indicator",
      run: async (page) => {
        await openWithKey(page);
        const list = await controls(page);
        const rings: { name: string; ring: boolean }[] = [];
        for (let i = 0; i < list.length; i++) {
          rings.push({ name: (await activeInfo(page)).name, ring: await ring(page) });
          await page.keyboard.press("Tab");
          await page.waitForTimeout(120);
        }
        const missing = rings.filter((r) => !r.ring);
        return {
          pass: missing.length === 0,
          note: `${missing.length} of ${rings.length} controls show no outline or box-shadow: ${missing.map((m) => m.name).join(", ")}`,
          observed: rings,
        };
      },
    },
  ],
  source: {
    path: "packages/excalidraw/components/HelpDialog.tsx",
    component: "HelpDialog",
    line: /^export const HelpDialog = /,
    tagged: ".HelpDialog__header",
  },
  anatomy: [
    { element: "backdrop", selector: ".HelpDialog .Modal__background", trigger: "open" },
    { element: "dialog", selector: DIALOG, trigger: "open" },
    { element: "title", selector: ".HelpDialog .Dialog__title" },
    { element: "link", selector: ".HelpDialog__btn", trigger: "hover" },
    { element: "section-title", selector: ".HelpDialog__island-title" },
    { element: "group", selector: ".HelpDialog__island" },
    { element: "row", selector: ".HelpDialog__shortcut" },
    { element: "key", selector: ".HelpDialog__key" },
  ],
  flow: {
    name: "open-tab-scroll-close",
    frameSelector: DIALOG,
    steps: [
      { key: "?", note: "Open the dialog from the canvas", settleMs: 900 },
      { key: "Tab", note: "Next link" },
      { key: "Tab", note: "Next link" },
      { key: "Shift+Tab", note: "Back one link" },
      { key: "PageDown", note: "Scroll the shortcut list" },
      { key: "Escape", note: "Close", settleMs: 900 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
