/**
 * Cal.com's location picker (Event types → Intro call → Basics → Location): a select whose list
 * groups where a meeting happens (conferencing, in person, other, phone), each with an icon.
 *
 *   cd tools/sites && bun run selfhost/calcom/parts/location-select.ts
 *
 * Needs the local instance (../up.sh). Nothing is saved: no check presses Save, and every page
 * is reloaded fresh.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { comboChecks, pause } from "./common.ts";

const CONTROL = '[data-testid="location-select"]';
const INPUT = `${CONTROL} input[role="combobox"]`;
const LIST = '[role="listbox"][id^="react-select"]';
// The list's box: border, radius and shadow sit on the listbox's parent.
const MENU = `div:has(> ${LIST})`;
const OPTION = `${LIST} [role="option"]`;
// react-select marks the highlighted option with a class, not an attribute: bg-subtle, or
// bg-emphasis alone when the highlight is on the current place.
const FOCUSED = ['[role="option"][class*="bg-subtle"]', '[role="option"][class*="bg-emphasis"]'];

const ready = async (page: Page) => {
  await page.locator(CONTROL).waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 500);
};

const spec: PartSpec = {
  site: "calcom",
  screen: "event-setup",
  part: "location-select",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/event-types/9101?tabName=setup",
  ready: CONTROL,
  open: async (page) => {
    await ready(page);
    await page.locator(CONTROL).click();
    await page.locator(LIST).waitFor({ state: "visible" });
    await pause(page, 500);
    await page.mouse.move(2, 2);
  },
  pad: 12,
  selector: () => MENU,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "The select clicked: seven places in four groups, In Person (Organizer Address) the current one",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over Link meeting: a grey row",
      drive: async (page) => {
        await page.locator(OPTION).nth(4).hover();
        await pause(page, 300);
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Arrow Down twice: the highlight moves two rows down from the current place",
      drive: async (page) => {
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("ArrowDown");
        await pause(page, 300);
      },
    },
  ],
  notApplicable: {
    open: "the list is the part: default is its open state",
    loading: "not applicable: the places are known up front",
    empty: "not applicable: there is no search field to filter with",
    error: "not applicable",
    filled: "not applicable: the field is read-only (no typing)",
    selected:
      "picking a place closes the list and adds its fields under the select, a different element",
    disabled: "not applicable",
  },
  keyboard: comboChecks({ ready, input: INPUT, list: LIST, highlighted: FOCUSED }),
  source: {
    path: "packages/features/form/components/LocationSelect.tsx",
    component: "LocationSelect",
    line: /^export default function LocationSelect\(/,
    tagged: `${LIST} [data-kesai-src="packages/features/form/components/LocationSelect.tsx:145"]`,
  },
  anatomy: [
    { element: "menu", selector: MENU, trigger: "open" },
    { element: "group-label", selector: `${LIST} [data-kesai-src$="LocationSelect.tsx:145"]` },
    { element: "option", selector: OPTION, trigger: "hover" },
    { element: "option-icon", selector: `${LIST} [data-kesai-src$="LocationSelect.tsx:77"]` },
    { element: "option-label", selector: `${LIST} [data-kesai-src$="LocationSelect.tsx:78"]` },
  ],
  flow: {
    name: "open-arrow-escape",
    frameSelector: `div:has(> ${CONTROL})`,
    framePad: 260,
    steps: [
      {
        key: "ArrowDown",
        note: "Arrow Down on the field opens the list",
        run: async (page) => {
          await page.locator(INPUT).focus();
          await page.keyboard.press("ArrowDown");
        },
        settleMs: 600,
      },
      { key: "ArrowDown", note: "Next place" },
      { key: "ArrowDown", note: "And the next" },
      { key: "Escape", note: "Close", settleMs: 500 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
