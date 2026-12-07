/**
 * Formbricks' question card in the survey editor (Product feedback → Edit, first question): a
 * header with the question, "Required · q1" and four icon actions plus a menu, then Content and
 * Settings tabs over the rating form (question text with a formatting bar, Scale, Range, Lower and
 * Upper labels).
 *
 *   cd tools/sites && bun run selfhost/formbricks/parts/question-card.ts
 *
 * Needs the local instance (../up.sh). Nothing is saved: the checks only move between tabs.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { activeInfo, pause, ring } from "./common.ts";
import { FEEDBACK } from "./ids.ts";

const CARD = '#boards-rating[data-kesai-src$="block-card.tsx:409"]';
const HEADER = `${CARD} [data-kesai-src$="block-card.tsx:433"]`;
const TABS = `${CARD} [role="tab"]`;
const ACTIONS = `${CARD} [data-kesai-src$="editor-card-menu.tsx:156"]`;

const ready = async (page: Page) => {
  await page.locator(TABS).first().waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 500);
};

const selectedTab = (page: Page) =>
  page
    .locator(`${TABS}[aria-selected="true"]`)
    .first()
    .innerText()
    .then((t) => t.trim());

const spec: PartSpec = {
  site: "formbricks",
  screen: "editor",
  part: "question-card",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `${FEEDBACK}/edit`,
  ready: TABS,
  viewport: { width: 1440, height: 1100 },
  open: async (page) => {
    await ready(page);
    await page.mouse.move(2, 2);
  },
  pad: 8,
  selector: () => CARD,
  states: [
    {
      state: "default",
      variants: ["light"],
      note: "The first question, a five-star rating, open on its Content tab",
    },
    {
      state: "hover",
      variants: ["light"],
      note: "Pointer over the header: the toggle row keeps its grey band, the pointer becomes a hand",
      drive: async (page) => {
        await page.locator(`${HEADER} h3`).hover();
        await pause(page, 300);
      },
    },
    {
      state: "focus",
      variants: ["light"],
      note: "Settings tab reached with Arrow Right from Content: a ring around the tab",
      drive: async (page) => {
        await page.locator(TABS).first().focus();
        await page.keyboard.press("ArrowRight");
        await pause(page, 300);
      },
    },
    {
      state: "selected",
      variants: ["light"],
      note: "Settings tab chosen: the question's id, logic and extra options",
      drive: async (page) => {
        await page.locator(TABS).nth(1).click();
        await pause(page, 500);
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    open: "the card loads open; clicking the header folds it to the header alone",
    filled: "the question text and labels are filled by the seed: default shows them",
    empty: "not captured: a new question starts with an empty text field",
    disabled: "not applicable: nothing on the card is disabled for the owner",
    loading: "not applicable: the card renders with the editor",
    error: "not captured: an empty required question is flagged only on save",
  },
  keyboard: [
    {
      id: "tabs-exposed",
      check:
        "Content and Settings are a tablist with the current tab selected and its panel labelled",
      run: async (page) => {
        await ready(page);
        const info = await page.locator(CARD).evaluate((p) => {
          const tabs = [...p.querySelectorAll('[role="tab"]')];
          const sel = tabs.find((t) => t.getAttribute("aria-selected") === "true");
          const panel = sel
            ? document.getElementById(sel.getAttribute("aria-controls") ?? "")
            : null;
          return {
            tablist: !!p.querySelector('[role="tablist"]'),
            tabs: tabs.length,
            selected: sel?.textContent ?? null,
            linked: !!panel && panel.getAttribute("aria-labelledby") === sel?.id,
          };
        });
        return {
          pass: info.tablist && info.tabs === 2 && !!info.selected && info.linked,
          note: `tablist ${info.tablist}, ${info.tabs} tabs, selected ${info.selected}, panel linked ${info.linked}`,
          observed: info,
        };
      },
    },
    {
      id: "tab-arrows",
      check: "Arrow Right and Left move between the tabs, wrapping at the ends",
      run: async (page) => {
        await ready(page);
        await page.locator(TABS).first().focus();
        await pause(page, 200);
        await page.keyboard.press("ArrowRight");
        await pause(page, 300);
        const right = await activeInfo(page);
        await page.keyboard.press("ArrowLeft");
        await pause(page, 300);
        await page.keyboard.press("ArrowLeft");
        await pause(page, 300);
        const wrapped = await activeInfo(page);
        return {
          pass: right.name === "Settings" && wrapped.name === "Settings",
          note: `Arrow Right → "${right.name}"; Arrow Left twice → "${wrapped.name}"`,
          observed: { right, wrapped },
        };
      },
    },
    {
      id: "tab-enter-activates",
      check: "Enter on a focused tab shows its panel",
      run: async (page) => {
        await ready(page);
        await page.locator(TABS).first().focus();
        await page.keyboard.press("ArrowRight");
        await pause(page, 300);
        const onArrow = await selectedTab(page);
        await page.keyboard.press("Enter");
        await pause(page, 500);
        const after = await selectedTab(page);
        return {
          pass: after === "Settings",
          note: `selected after Arrow Right "${onArrow}", after Enter "${after}"`,
          observed: { onArrow, after },
        };
      },
    },
    {
      id: "focus-visible",
      check: "The tabs and the header's actions show a visible focus ring",
      run: async (page) => {
        await ready(page);
        await page.locator(TABS).first().focus();
        await page.keyboard.press("ArrowRight");
        const tab = await ring(page);
        await page.locator(`${ACTIONS} button`).nth(1).focus();
        const action = await ring(page);
        const header = await page
          .locator(HEADER)
          .evaluate((el) => (el as HTMLElement).tabIndex >= 0);
        return {
          pass: tab && action,
          note: `ring on a tab ${tab}, on a header action ${action}; the header toggle is ${header ? "" : "not "}a tab stop, so a keyboard cannot fold the card`,
          observed: { tab, action, headerFocusable: header },
        };
      },
    },
  ],
  source: {
    path: "apps/web/modules/survey/editor/components/block-card.tsx",
    component: "BlockCard",
    line: /^export const BlockCard = /,
    tagged: CARD,
  },
  anatomy: [
    { element: "card", selector: CARD },
    { element: "header", selector: HEADER, trigger: "hover" },
    { element: "title", selector: `${HEADER} h3` },
    { element: "meta", selector: `${CARD} [data-kesai-src$="block-card.tsx:456"]` },
    { element: "actions", selector: ACTIONS },
    { element: "tablist", selector: `${CARD} [role="tablist"]` },
    { element: "tab-active", selector: `${TABS}[aria-selected="true"]`, trigger: "select" },
    { element: "required-switch", selector: `${CARD} [role="switch"]` },
    { element: "editor-toolbar", selector: `${CARD} [data-kesai-src$="toolbar-plugin.tsx:420"]` },
    { element: "text-field", selector: `${CARD} input[aria-label="Lower Label"]` },
    { element: "dropdown", selector: `${CARD} [data-kesai-src$="rating-type-dropdown.tsx:36"]` },
  ],
  flow: {
    name: "tabs-arrows",
    frameSelector: CARD,
    framePad: 16,
    steps: [
      {
        key: "Tab",
        note: "Focus on the Content tab",
        run: async (page) => {
          await page.locator(TABS).first().focus();
        },
      },
      { key: "ArrowRight", note: "Settings" },
      { key: "Enter", note: "Show it", settleMs: 600 },
      { key: "ArrowLeft", note: "Back to Content" },
    ],
  },
};

if (import.meta.main) await runPart(spec);
