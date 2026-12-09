/**
 * Every Trigger.dev part, from one table: states, keyboard checks, axe, source and anatomy. The
 * dashboard has one theme (dark), so the "light" variant is that theme.
 *
 *   cd tools/sites && bun run selfhost/triggerdev/parts/all.ts [part ...]
 *
 * Needs the local instance (../up.sh).
 */
import type { Page } from "playwright";
import { loadSite } from "../../../src/content.ts";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";

const APP = "apps/webapp/app";
const at = (src: string) => `[data-kesai-src="${APP}/${src}"]`;
const TABLE = at("components/primitives/Table.tsx:109");
const DIALOG = "[role=dialog]";
const SIDE = at("components/navigation/SideMenu.tsx:854");
const TRACE = at("components/runs/v3/trace/TasksTreeView.tsx:146");
const STATUS = "[role=combobox]:has-text('Status')";
const CREATED = "[role=combobox]:has-text('Created')";
const MORE = "button:has-text('More filters')";
const ENV = "button:has-text('Production')";
const PROJECT = "button:has-text('lumen-api')";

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
    id: "tab-reaches-all",
    check: "Tab reaches the controls in the part",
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
    id: "open-moves-focus",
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

const press = async (page: Page, selector: string) => {
  await page.locator(selector).first().focus();
  await page.keyboard.press("Enter");
  await pause(page, 900);
};

interface Entry {
  screen: string;
  part: string;
  selector: string;
  source: [string, string, RegExp];
  ready?: string;
  trigger?: string;
  interactive: {
    state: "hover" | "focus" | "filled";
    note: string;
    drive: (page: Page) => Promise<void>;
  };
  phone?: boolean;
  pad?: number;
}

const ROWS = `${TABLE} tbody tr`;
const hoverRow = (n: number, note: string) => ({
  state: "hover" as const,
  note,
  drive: (page: Page) => page.locator(ROWS).nth(n).locator("td").nth(1).hover(),
});
const popup = (trigger: string) => ({
  state: "hover" as const,
  note: "Pointer over the third row",
  drive: (page: Page) =>
    page.locator(`${DIALOG} [role=option], ${DIALOG} a, ${DIALOG} button`).nth(2).hover(),
  trigger,
});

const ENTRIES: Entry[] = [
  {
    screen: "runs",
    part: "runs-table",
    selector: TABLE,
    ready: ROWS,
    source: [
      `${APP}/components/runs/v3/TaskRunsTable.tsx`,
      "TaskRunsTable",
      /export function TaskRunsTable\b/,
    ],
    interactive: hoverRow(2, "Pointer over the third row"),
  },
  {
    screen: "runs",
    part: "status-filter",
    selector: DIALOG,
    ready: ROWS,
    source: [
      `${APP}/components/runs/v3/RunFilters.tsx`,
      "StatusDropdown",
      /function StatusDropdown\b/,
    ],
    trigger: STATUS,
    interactive: { ...popup(STATUS), note: "Pointer over the second row" },
    pad: 0,
  },
  {
    screen: "runs",
    part: "more-filters",
    selector: DIALOG,
    ready: ROWS,
    source: [`${APP}/components/runs/v3/RunFilters.tsx`, "FilterMenu", /function FilterMenu\b/],
    ...(({ trigger, ...interactive }) => ({ trigger, interactive }))(popup(MORE)),
    pad: 0,
  },
  {
    screen: "runs",
    part: "date-filter",
    selector: DIALOG,
    ready: ROWS,
    source: [
      `${APP}/components/runs/v3/SharedFilters.tsx`,
      "TimeFilter",
      /export function TimeFilter\b/,
    ],
    trigger: CREATED,
    interactive: {
      state: "hover",
      note: "Pointer over the third preset",
      drive: (page) => page.locator(`${DIALOG} button`).nth(2).hover(),
    },
    pad: 0,
  },
  {
    screen: "navigation",
    part: "side-menu",
    selector: SIDE,
    ready: ROWS,
    source: [`${APP}/components/navigation/SideMenu.tsx`, "SideMenu", /export function SideMenu\b/],
    interactive: {
      state: "hover",
      note: "Pointer on Batches",
      drive: (page) => page.locator(`${SIDE} a:has-text('Batches')`).hover(),
    },
    phone: false,
  },
  {
    screen: "navigation",
    part: "environment-switcher",
    selector: DIALOG,
    ready: ROWS,
    source: [
      `${APP}/components/navigation/EnvironmentSelector.tsx`,
      "EnvironmentSelector",
      /export function EnvironmentSelector\b/,
    ],
    ...(({ trigger, ...interactive }) => ({ trigger, interactive }))(popup(ENV)),
    pad: 0,
    phone: false,
  },
  {
    screen: "navigation",
    part: "project-switcher",
    selector: DIALOG,
    ready: ROWS,
    source: [
      `${APP}/components/navigation/SideMenu.tsx`,
      "ProjectSelector",
      /function ProjectSelector\b/,
    ],
    ...(({ trigger, ...interactive }) => ({ trigger, interactive }))(popup(PROJECT)),
    pad: 0,
    phone: false,
  },
  {
    screen: "trace",
    part: "trace-view",
    selector: TRACE,
    ready: "[role=treeitem]",
    source: [
      `${APP}/components/runs/v3/trace/TasksTreeView.tsx`,
      "TasksTreeView",
      /export function TasksTreeView\b/,
    ],
    interactive: {
      state: "hover",
      note: "Pointer over the fourth row",
      drive: (page) => page.locator("[role=treeitem]").nth(3).hover(),
    },
  },
  {
    screen: "environment-variables",
    part: "env-vars-table",
    selector: TABLE,
    ready: ROWS,
    source: [
      `${APP}/routes/_app.orgs.$organizationSlug.projects.$projectParam.env.$envParam.environment-variables/route.tsx`,
      "Page",
      /export default function Page\b/,
    ],
    interactive: hoverRow(2, "Pointer over the third row"),
  },
  {
    screen: "new-schedule",
    part: "schedule-form",
    selector: "form[method=post]:has(input[name=cron])",
    ready: "input[name=cron]",
    source: [
      `${APP}/routes/resources.orgs.$organizationSlug.projects.$projectParam.env.$envParam.schedules.new/route.tsx`,
      "UpsertScheduleForm",
      /export function UpsertScheduleForm\b/,
    ],
    interactive: {
      state: "filled",
      note: "A CRON pattern typed",
      drive: (page) => page.locator("input[name=cron]").fill("0 6 * * 1-5"),
    },
  },
  {
    screen: "tasks",
    part: "tasks-table",
    selector: TABLE,
    ready: ROWS,
    source: [
      `${APP}/routes/_app.orgs.$organizationSlug.projects.$projectParam.env.$envParam._index/route.tsx`,
      "Page",
      /export default function Page\b/,
    ],
    interactive: hoverRow(2, "Pointer over the third row"),
  },
  {
    screen: "deployments",
    part: "deployments-table",
    selector: TABLE,
    ready: ROWS,
    source: [
      `${APP}/routes/_app.orgs.$organizationSlug.projects.$projectParam.env.$envParam.deployments/route.tsx`,
      "Page",
      /export default function Page\b/,
    ],
    interactive: hoverRow(1, "Pointer over the second row"),
  },
];
function spec(e: Entry): PartSpec {
  const route = loadSite("triggerdev").screens.find((s) => s.slug === e.screen)?.route as string;
  const root = e.selector;
  const trigger = e.trigger;
  const open = trigger ? (page: Page) => press(page, trigger) : undefined;
  const [path, component, line] = e.source;
  return {
    site: "triggerdev",
    screen: e.screen,
    part: e.part,
    lock: LOCK,
    checkout: CHECKOUT,
    route,
    ready: e.ready as string,
    open: async (page) => {
      await page.waitForTimeout(1500);
      await open?.(page);
    },
    pad: e.pad ?? 0,
    selector: () => root,
    states: [
      {
        state: "default",
        variants: e.phone === false ? ["light"] : ["light", "phone"],
        note: "As it first appears",
      },
      {
        state: e.interactive.state,
        variants: ["light"],
        note: e.interactive.note,
        drive: e.interactive.drive,
      },
    ],
    keyboard: open ? overlay(root, open, trigger as string) : standing(root),
    source: { path, component, line, tagged: `${root.split(":has")[0]} [data-kesai-src]` },
    anatomy: [{ element: "root", selector: root }],
    flow: {
      name: "keys",
      frameSelector: root,
      framePad: 0,
      steps: open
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
