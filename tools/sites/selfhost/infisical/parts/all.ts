/**
 * Every Infisical part, from one table: states, keyboard checks, axe, source and anatomy.
 *
 *   cd tools/sites && bun run selfhost/infisical/parts/all.ts [part ...]
 *
 * Needs the local instance (../up.sh).
 */
import type { Page } from "playwright";
import { loadSite } from "../../../src/content.ts";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";

const ADD = "button:has-text('Add New')";
const TABLE = "[data-slot=table-container]";
const POPOVER = "[data-slot=popover-content]";
const READY = `${TABLE} tbody tr:nth-child(6)`;
const SRC = "frontend/src";

const pause = (page: Page, ms = 600) => page.waitForTimeout(ms);
const focusIn = (page: Page, sel: string) =>
  page.locator(sel).evaluateAll((els) => els.some((el) => el.contains(document.activeElement)));
const ringShown = (page: Page) =>
  page.evaluate(() => {
    let el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return false;
    // The ring may be drawn by the field's wrapper.
    for (let i = 0; el && i < 3; i++, el = el.parentElement) {
      const cs = getComputedStyle(el);
      if (cs.outlineStyle !== "none" && cs.outlineWidth !== "0px") return true;
      if (cs.boxShadow.split(/,(?![^(]*\))/).some((s) => !/^\s*(none|rgba\(0, 0, 0, 0\))/.test(s)))
        return true;
    }
    return false;
  });

async function tabInto(page: Page, sel: string) {
  for (let i = 0; i < 120; i++) {
    await page.keyboard.press("Tab");
    if (await focusIn(page, sel)) return true;
  }
  return false;
}

/** A part that is on the page from load. */
const standing = (sel: string) => [
  {
    id: "tab-reaches",
    check: "Tab reaches a control in the part",
    run: async (page: Page) => {
      const pass = await tabInto(page, sel);
      return {
        pass,
        note: pass
          ? undefined
          : "120 Tabs from the page start never enter it: focus stops at the last control before it",
      };
    },
  },
  {
    id: "focus-visible",
    check: "The first control Tab reaches shows a focus indicator",
    run: async (page: Page) => {
      const pass = (await tabInto(page, sel)) && (await ringShown(page));
      return { pass, note: pass ? undefined : "No outline or ring on the focused control" };
    },
  },
];

/** A part opened from a trigger. */
const overlay = (sel: string, open: (page: Page) => Promise<void>, trigger: string) => [
  {
    id: "focus-moves-in",
    check: "Opening it from the keyboard moves focus into it",
    run: async (page: Page) => {
      await open(page);
      const pass = await focusIn(page, sel);
      return { pass, note: pass ? undefined : "Focus stays outside the open part" };
    },
  },
  {
    id: "escape-closes",
    check: "Escape closes it",
    run: async (page: Page) => {
      await open(page);
      await page.keyboard.press("Escape");
      await pause(page);
      const pass = !(await page.locator(sel).first().isVisible());
      return { pass, note: pass ? undefined : "Still open after Escape" };
    },
  },
  {
    id: "escape-restores-focus",
    check: "After Escape, focus is back on the trigger",
    run: async (page: Page) => {
      await open(page);
      await page.keyboard.press("Escape");
      await pause(page);
      const pass = await focusIn(page, trigger);
      const on = await page.evaluate(
        () =>
          document.activeElement?.textContent?.trim().slice(0, 40) ||
          document.activeElement?.tagName,
      );
      return { pass, note: pass ? undefined : `Focus is on ${on}` };
    },
  },
];

const pressOn = async (page: Page, selector: string) => {
  await page.locator(selector).first().focus();
  await page.keyboard.press("Enter");
  await pause(page);
};
const openMenu = (page: Page) => pressOn(page, ADD);
const openSheet = async (page: Page) => {
  await openMenu(page);
  await pressOn(page, "[role=menuitem]:has-text('New Secret')");
};
const ENV = "button[role=combobox]:has-text('Development')";
const SWITCH = "button[aria-label=switch-project]";

interface Entry {
  screen: string;
  part: string;
  selector: string;
  source: [string, string, RegExp];
  open?: (page: Page) => Promise<void>;
  interactive: {
    state: "hover" | "focus" | "filled";
    note: string;
    drive: (page: Page) => Promise<void>;
  };
  keyboard: PartSpec["keyboard"];
  phone?: boolean;
  ready?: string;
  pad?: number;
}

const ENTRIES: Entry[] = [
  {
    screen: "secrets",
    part: "secrets-table",
    selector: TABLE,
    source: [
      `${SRC}/pages/secret-manager/OverviewPage/OverviewPage.tsx`,
      "OverviewPage",
      /^(export )?const OverviewPage\b/,
    ],
    interactive: {
      state: "hover",
      note: "Pointer on the fourth secret row, which shows its row actions",
      drive: (page) => page.locator(`${TABLE} tbody tr`).nth(7).hover(),
    },
    keyboard: standing(TABLE),
  },
  {
    screen: "secrets",
    part: "sidebar",
    selector: "[data-slot=sidebar]",
    source: [`${SRC}/components/v3/generic/Sidebar/Sidebar.tsx`, "Sidebar", /^function Sidebar\(/],
    interactive: {
      state: "hover",
      note: "Pointer on Integrations",
      drive: (page) => page.locator("[data-slot=sidebar] a:has-text('Integrations')").hover(),
    },
    keyboard: standing("[data-slot=sidebar]"),
    phone: false,
  },
  {
    screen: "new-secret",
    part: "new-secret",
    selector: "[data-slot=sheet-content]",
    source: [
      `${SRC}/components/v3/generic/Sheet/Sheet.tsx`,
      "SheetContent",
      /(function|const) SheetContent\b/,
    ],
    open: openSheet,
    interactive: {
      state: "filled",
      note: "A name typed into the first field",
      drive: async (page) => {
        await page.locator("[data-slot=sheet-content] input").first().fill("SEARCH_INDEX_NAME");
      },
    },
    keyboard: overlay("[data-slot=sheet-content]", openSheet, ADD),
  },
  {
    screen: "environments",
    part: "environment-select",
    selector: POPOVER,
    source: [
      `${SRC}/pages/secret-manager/OverviewPage/components/EnvironmentSelect/EnvironmentSelect.tsx`,
      "EnvironmentSelect",
      /(function|const) EnvironmentSelect\b/,
    ],
    open: (page) => pressOn(page, ENV),
    interactive: {
      state: "filled",
      note: "Typed 'prod' into its search field",
      drive: async (page) => {
        await page.keyboard.type("prod");
      },
    },
    keyboard: overlay(POPOVER, (page) => pressOn(page, ENV), "button[role=combobox]"),
    pad: 12,
  },
  {
    screen: "projects-switch",
    part: "project-switcher",
    selector: POPOVER,
    source: [
      `${SRC}/layouts/ProjectLayout/components/ProjectSelect/ProjectSelect.tsx`,
      "ProjectSelect",
      /(function|const) ProjectSelect\b/,
    ],
    open: (page) => pressOn(page, SWITCH),
    interactive: {
      state: "filled",
      note: "Typed 'tide' into its search field",
      drive: async (page) => {
        await page.keyboard.type("tide");
      },
    },
    keyboard: overlay(POPOVER, (page) => pressOn(page, SWITCH), SWITCH),
    pad: 12,
  },
  {
    screen: "members",
    part: "members-table",
    selector: "[data-slot=card]:has(table)",
    ready: "[data-slot=card] tbody tr",
    source: [
      `${SRC}/pages/project/AccessControlPage/components/MembersTab/components/MembersSection.tsx`,
      "MembersSection",
      /(function|const) MembersSection\b/,
    ],
    interactive: {
      state: "filled",
      note: "Typed 'admin' into the member search",
      drive: async (page) => {
        await page.locator("[data-slot=card] input").first().fill("admin");
      },
    },
    keyboard: standing("[data-slot=card]:has(table)"),
  },
];

function spec(e: Entry): PartSpec {
  const route = loadSite("infisical").screens.find((s) => s.slug === e.screen)?.route as string;
  const root = e.selector;
  const [path, component, line] = e.source;
  return {
    site: "infisical",
    screen: e.screen,
    part: e.part,
    lock: LOCK,
    checkout: CHECKOUT,
    route,
    ready: e.ready ?? READY,
    open: async (page) => {
      await e.open?.(page);
    },
    pad: e.pad ?? 0,
    selector: () => root,
    states: [
      {
        state: "default",
        variants: e.phone === false ? ["light", "dark"] : ["light", "dark", "phone"],
        note: "As it first appears",
      },
      {
        state: e.interactive.state,
        variants: ["light", "dark"],
        note: e.interactive.note,
        drive: e.interactive.drive,
      },
    ],
    keyboard: e.keyboard,
    source: { path, component, line, tagged: `${root.split(":")[0]} [data-kesai-src]` },
    anatomy: [{ element: "root", selector: root }],
    flow: {
      name: "keys",
      frameSelector: root,
      framePad: 0,
      steps: e.open
        ? [
            { key: "ArrowDown", note: "Next control" },
            { key: "Tab", note: "On from there" },
          ]
        : [
            { key: "Tab", note: "First stop" },
            { key: "Tab", note: "Second stop" },
          ],
    },
  };
}

const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
for (const e of ENTRIES) {
  if (only.length && !only.includes(e.part)) continue;
  try {
    await runPart(spec(e));
  } catch (error) {
    console.error(`[${e.part}] FAILED: ${String(error).slice(0, 400)}`);
    process.exitCode = 1;
  }
}
