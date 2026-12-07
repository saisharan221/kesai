/**
 * Plane's work item peek: clicking (or Enter on) a row in the list opens the work item in a side
 * panel over the right half of the list: a header with actions, the title, the description, the
 * property list and the activity with a comment box. The list stays live behind it.
 *
 *   cd tools/sites && bun run selfhost/plane/parts/issue-peek.ts
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { dialogChecks, pause, prepare, READY, ROUTE } from "./common.ts";

const PEEK = '[data-kesai-src="apps/web/components/issues/peek-overview/view.tsx:150"]';
const LINK = 'a[href="/fernhill/browse/ORB-17/"]';
const CLOSE = 'button[aria-label="Close the peek view"]';

const open = async (page: Page, variant?: Parameters<typeof prepare>[1]) => {
  await prepare(page, variant);
  await page.locator('text="ORB-17"').first().click();
  await page.locator(CLOSE).waitFor({ state: "visible" });
  await pause(page, 2500);
  await page.mouse.move(2, 2);
};

const spec: PartSpec = {
  site: "plane",
  screen: "peek",
  part: "issue-peek",
  lock: LOCK,
  checkout: CHECKOUT,
  route: ROUTE,
  ready: READY,
  open,
  pad: 0,
  selector: () => PEEK,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "ORB-17 opened from the list: title, description, properties and activity in the side peek",
    },
    {
      state: "hover",
      variants: ["light"],
      note: "Pointer on the State row of the property list: the row's value takes a hover tint",
      drive: async (page) => {
        await page.locator(`${PEEK} button[aria-label^="State"]`).first().hover();
        await pause(page, 400);
      },
    },
  ],
  notApplicable: {
    open: "the peek is the open state; closed there is no part",
    focus: "not captured: opening leaves focus on the row in the list, not in the peek",
    loading: "not captured: the work item is already in the store when the peek opens",
    empty: "not applicable",
    error: "not applicable",
    filled: "not captured",
    selected: "not applicable",
    disabled: "not applicable",
  },
  keyboard: dialogChecks({
    focusTrigger: async (page) => {
      await prepare(page);
      await page.locator(LINK).first().focus();
    },
    dialog: PEEK,
    first: "open-moves-focus",
  }),
  source: {
    path: "apps/web/components/issues/peek-overview/view.tsx",
    component: "IssueView",
    line: /^export (const|function) IssueView\b/,
    tagged: PEEK,
  },
  anatomy: [
    { element: "panel", selector: PEEK, trigger: "open" },
    { element: "header", selector: `${PEEK} ${CLOSE} >> xpath=..`, trigger: "open" },
    { element: "close", selector: `${PEEK} ${CLOSE}`, trigger: "hover" },
    {
      element: "title",
      selector: `${PEEK} [id="issue-title-input"], ${PEEK} textarea, ${PEEK} h1 >> nth=0`,
    },
    {
      element: "property-row",
      selector: `${PEEK} button[aria-label^="State"] >> nth=0`,
      trigger: "hover",
    },
  ],
  flow: {
    name: "open-tab-escape",
    frameSelector: PEEK,
    framePad: 0,
    steps: [
      {
        key: "Enter",
        note: "Enter on ORB-17 in the list opens the peek; focus stays on the row",
        run: async (page) => {
          await page.locator(LINK).first().focus();
          await page.keyboard.press("Enter");
        },
        settleMs: 2200,
      },
      { key: "Tab", note: "Tab moves on through the list's pills, not into the peek" },
      { key: "Escape", note: "Escape closes the peek", settleMs: 800 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
