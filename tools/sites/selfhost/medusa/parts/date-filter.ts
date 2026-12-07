/**
 * The orders list's Created filter: a popover of date presets (Today … Last 12 months) and
 * Custom, which opens From and To date pickers. The chosen preset is marked with a dot.
 *
 *   cd tools/sites && bun run selfhost/medusa/parts/date-filter.ts
 *
 * Needs the local instance (../up.sh). The filter is added with the pointer: the Add filter menu
 * can't be used from the keyboard (see filter-menu).
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { pause, ring, where } from "./common.ts";

const POP = '[data-name="date_filter_content"]';
const SRC =
  "packages/admin/dashboard/src/components/table/data-table/data-table-filter/date-filter.tsx";
const PRESETS = `${POP} ul > li > button`;

/** Add filter → Created: the filter's popover opens with focus on Today. */
async function open(page: Page) {
  await page.locator("#filters_menu_trigger").click();
  await page.locator('[role="menuitem"]:has-text("Created")').click();
  await page.locator(POP).waitFor({ state: "visible" });
  await pause(page, 600);
}

const preset = (page: Page, name: string) => page.locator(PRESETS, { hasText: name }).first();

const spec: PartSpec = {
  site: "medusa",
  screen: "date-filter",
  part: "date-filter",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/orders",
  ready: "#filters_menu_trigger",
  open,
  pad: 12,
  selector: () => POP,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Add filter → Created: the presets and Custom, focus on Today",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the third preset, Last 30 days",
      drive: async (page) => {
        await preset(page, "Last 30 days").hover();
      },
    },
    {
      state: "selected",
      variants: ["light", "dark"],
      note: "Last 7 days chosen: its dot shows, and the list filters",
      drive: async (page) => {
        await preset(page, "Last 7 days").click();
        await pause(page, 600);
        await page.mouse.move(2, 2);
      },
    },
    {
      state: "open",
      variants: ["light", "dark"],
      note: "Custom: From and To date fields open beneath the presets",
      drive: async (page) => {
        await preset(page, "Custom").click();
        await pause(page, 500);
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    focus: "not captured: a focused preset's background darkens one step, like hover",
    filled: "not captured: typing a date into From or To",
    loading: "not applicable",
    empty: "not applicable",
    error: "not applicable",
    disabled: "not applicable",
  },
  keyboard: [
    {
      id: "open-moves-focus",
      check: "Opening the filter moves focus into it",
      run: async (page) => {
        await open(page);
        const inside = await page.evaluate(
          (s) => !!document.querySelector(s)?.contains(document.activeElement),
          POP,
        );
        return {
          pass: inside,
          note: `focus on ${await where(page)}`,
          observed: { focus: await where(page) },
        };
      },
    },
    {
      id: "presets-reachable",
      check: "Tab reaches every preset and Custom",
      run: async (page) => {
        await open(page);
        const total = await page.locator(PRESETS).count();
        const seen = new Set<string>([await where(page)]);
        for (let i = 0; i < total + 2; i++) {
          await page.keyboard.press("Tab");
          await pause(page, 80);
          seen.add(await where(page));
        }
        const reached = (await page.locator(PRESETS).allTextContents()).filter((t) =>
          [...seen].some((s) => s.includes(t.trim())),
        ).length;
        return {
          pass: reached === total,
          note: `${reached} of ${total} reached`,
          observed: { reached, total },
        };
      },
    },
    {
      id: "selected-exposed",
      check: "The chosen preset is exposed as chosen",
      run: async (page) => {
        await open(page);
        await preset(page, "Last 7 days").focus();
        await page.keyboard.press("Enter");
        await pause(page, 600);
        const o = await preset(page, "Last 7 days").evaluate((el) => ({
          pressed: el.getAttribute("aria-pressed"),
          checked: el.getAttribute("aria-checked"),
          current: el.getAttribute("aria-current"),
          selected: el.getAttribute("aria-selected"),
          role: el.getAttribute("role"),
        }));
        return {
          pass: !!(
            o.pressed === "true" ||
            o.checked === "true" ||
            o.current ||
            o.selected === "true"
          ),
          note: "the chosen preset shows a dot and nothing else: no aria-pressed, aria-checked or aria-current",
          observed: o,
        };
      },
    },
    {
      id: "custom-dates-labelled",
      check: "Custom's From and To fields are labelled",
      run: async (page) => {
        await open(page);
        await preset(page, "Custom").focus();
        await page.keyboard.press("Enter");
        await pause(page, 500);
        const groups = await page.locator(`${POP} [role="group"]`).evaluateAll((els) =>
          els.map((el) => {
            const by = el.getAttribute("aria-labelledby") ?? "";
            const name =
              el.getAttribute("aria-label") ||
              by
                .split(/\s+/)
                .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
                .join(" ")
                .trim();
            return name;
          }),
        );
        const named = groups.filter((n) => /from|to/i.test(n)).length;
        return {
          pass: groups.length >= 2 && named === groups.length,
          note: `${groups.length} date fields; ${named} named From or To (the words above them are plain text)`,
          observed: { groups },
        };
      },
    },
    {
      id: "escape-closes",
      check: "Escape closes the filter",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("Escape");
        await pause(page, 500);
        const open_ = await page.locator(POP).isVisible();
        return { pass: !open_, note: "still open", observed: { open: open_ } };
      },
    },
    {
      id: "focus-visible",
      check: "A focused preset shows a focus indicator",
      run: async (page) => {
        await open(page);
        await page.keyboard.press("Tab");
        await pause(page, 150);
        const shown = await ring(page);
        return {
          pass: shown,
          note: `${await where(page)} only darkens its background on focus: no outline or ring`,
          observed: { ring: shown },
        };
      },
    },
  ],
  source: {
    path: SRC,
    component: "DateFilter",
    line: /<RadixPopover\.Content$/,
    tagged: `${POP} [data-kesai-src^="${SRC}"]`,
  },
  anatomy: [
    { element: "popover", selector: POP },
    { element: "preset", selector: `${PRESETS} >> nth=0` },
    { element: "hovered-preset", selector: `${PRESETS} >> nth=2`, trigger: "hover" },
    { element: "custom", selector: `${PRESETS} >> nth=-1`, trigger: "open" },
  ],
  flow: {
    name: "preset",
    frameSelector: POP,
    framePad: 16,
    steps: [
      {
        key: "Tab",
        note: "Focus moves from Today to Last 7 days",
        run: async (page) => {
          await open(page);
          await page.keyboard.press("Tab");
        },
        settleMs: 300,
      },
      { key: "Enter", note: "Last 7 days applies; its dot shows", settleMs: 600 },
      { key: "Escape", note: "Escape closes the filter", settleMs: 500 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
