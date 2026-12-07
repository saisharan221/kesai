/**
 * Every Langfuse part, from one table: states, keyboard checks, axe, source and anatomy. The
 * keyboard checks are the verify suite's own, pointed at the original's selectors, so the original
 * and the kit are judged by the same code.
 *
 *   cd tools/sites && bun run selfhost/langfuse/parts/all.ts [part ...]
 *
 * Needs the local instance (../up.sh).
 */
import type { Page } from "playwright";
import "../../../../verify/src/combobox.ts";
import "../../../../verify/src/drawer.ts";
import "../../../../verify/src/nav.ts";
import "../../../../verify/src/table.ts";
import "../../../../verify/src/toolbar.ts";
import { type Adapter, CHECKS, KIT_ADAPTER } from "../../../../verify/src/suite.ts";
import { loadSite } from "../../../src/content.ts";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { ADAPTERS } from "./adapters.ts";

const pause = (page: Page, ms = 700) => page.waitForTimeout(ms);
const open = (trigger: string) => async (page: Page) => {
  await page.locator(trigger).first().click();
  await pause(page);
};

const OVERLAY = ["open-moves-focus", "escape-closes", "escape-restores-focus", "focus-visible"];
const STANDING = ["tab-reaches-all", "focus-visible"];

const LABELS: Record<string, string> = {
  "open-moves-focus": "Opening it from the keyboard moves focus into it",
  "open-focuses-input": "The shortcut opens it with focus in the search field",
  "escape-closes": "Escape closes it",
  "escape-restores-focus": "After Escape, focus is back on the trigger",
  "focus-visible": "Every control Tab reaches shows a focus indicator",
  "tab-reaches-all": "Tab reaches every control in the part",
  "arrow-down-moves": "Arrow Down moves the highlight",
  "highlight-announced": "The highlighted row is exposed to assistive technology",
};

interface Entry {
  screen: string;
  part: string;
  source: [string, string, RegExp];
  trigger?: string;
  checks: string[];
  interactive: { state: "hover" | "filled"; note: string; drive: (page: Page) => Promise<void> };
  phone: boolean;
}

const ROWS = "table tbody tr:nth-child(8)";
const COMPONENTS = "web/src/components";
const FEATURES = "web/src/features";

const ENTRIES: Entry[] = [
  {
    screen: "traces",
    part: "traces-table",
    source: [`${COMPONENTS}/table/data-table.tsx`, "DataTable", /^export function DataTable</],
    checks: STANDING,
    interactive: {
      state: "hover",
      note: "Pointer on the third row",
      drive: (page) => page.locator("table tbody tr").nth(2).hover(),
    },
    phone: true,
  },
  {
    screen: "traces",
    part: "filter-facets",
    source: [
      `${COMPONENTS}/table/data-table-controls.tsx`,
      "DataTableControls",
      /^export function DataTableControls\(/,
    ],
    checks: STANDING,
    interactive: {
      state: "hover",
      note: "Pointer on the route-intent value, which shows its Only action",
      drive: (page) => page.getByText("route-intent", { exact: true }).first().hover(),
    },
    phone: false,
  },
  {
    screen: "traces",
    part: "sidebar",
    source: [
      `${FEATURES}/app-shell/components/SidebarPanel.tsx`,
      "SidebarPanel",
      /^export const SidebarPanel = /,
    ],
    checks: [...STANDING, "current-page-marked"],
    interactive: {
      state: "hover",
      note: "Pointer on Sessions",
      drive: (page) => page.locator("aside[data-sidebar-mode] a:has-text('Sessions')").hover(),
    },
    phone: false,
  },
  {
    screen: "date-range",
    part: "date-range",
    source: [
      `${COMPONENTS}/date-picker.tsx`,
      "TimeRangePicker",
      /^export function TimeRangePicker\(/,
    ],
    trigger: "button[aria-haspopup=dialog]:has-text('Past 1 day')",
    checks: OVERLAY,
    interactive: {
      state: "hover",
      note: "Pointer on Past 7 days",
      drive: (page) => page.getByText("Past 7 days").hover(),
    },
    phone: false,
  },
  {
    screen: "columns",
    part: "column-menu",
    source: [
      `${COMPONENTS}/table/DataTableColumnVisibilityFilter.tsx`,
      "DataTableColumnVisibilityFilter",
      /^export function DataTableColumnVisibilityFilter</,
    ],
    trigger: "button[aria-haspopup=dialog]:has-text('Columns')",
    checks: OVERLAY,
    interactive: {
      state: "filled",
      note: 'Typed "cost" into its search field',
      drive: (page) => page.keyboard.type("cost"),
    },
    phone: false,
  },
  {
    screen: "projects",
    part: "project-switcher",
    source: [
      `${COMPONENTS}/design-system/ControlledDropdownMenu/ControlledDropdownMenu.tsx`,
      "ControlledDropdownMenu",
      /^(export )?(function|const) ControlledDropdownMenu\b/,
    ],
    trigger: "button[aria-haspopup=menu]:has-text('Guest Concierge') >> visible=true",
    checks: OVERLAY,
    interactive: {
      state: "filled",
      note: 'Typed "book" into its search field',
      drive: async (page) => {
        await page.locator("[role=menu] input").fill("book");
      },
    },
    phone: false,
  },
  {
    screen: "command",
    part: "command-menu",
    source: [`${COMPONENTS}/ui/command.tsx`, "CommandInput", /^const CommandInput = /],
    trigger: "button:has-text('Go to...')",
    checks: [
      "open-focuses-input",
      "arrow-down-moves",
      "highlight-announced",
      "escape-closes",
      "escape-restores-focus",
    ],
    interactive: {
      state: "filled",
      note: 'Typed "prom" into its search field',
      drive: (page) => page.keyboard.type("prom"),
    },
    phone: false,
  },
  {
    screen: "trace-detail",
    part: "trace-tree",
    source: [
      `${FEATURES}/traces/components/VirtualizedTree.tsx`,
      "VirtualizedTree",
      /^export function VirtualizedTree</,
    ],
    checks: STANDING,
    interactive: {
      state: "hover",
      note: "Pointer on the write-answer generation",
      drive: (page) => page.locator("[data-index='5']").hover(),
    },
    phone: false,
  },
  {
    screen: "prompt",
    part: "prompt-versions",
    source: [
      `${FEATURES}/prompts/components/PromptHistoryNode.tsx`,
      "PromptHistoryNode",
      /^export const PromptHistoryNode = /,
    ],
    checks: STANDING,
    interactive: {
      state: "hover",
      note: "Pointer on version 3",
      drive: (page) => page.getByText("Shorter replies").first().hover(),
    },
    phone: false,
  },
  {
    screen: "scores",
    part: "scores-table",
    source: [
      `${FEATURES}/scores/ScoresTable.tsx`,
      "ScoresTable",
      /^export default function ScoresTable\(/,
    ],
    checks: STANDING,
    interactive: {
      state: "hover",
      note: "Pointer on the third row",
      drive: (page) => page.locator("table tbody tr").nth(2).hover(),
    },
    phone: true,
  },
];

function spec(e: Entry): PartSpec {
  const screen = loadSite("langfuse").screens.find((s) => s.slug === e.screen);
  const part = screen?.parts.find((p) => p.slug === e.part);
  if (!screen?.route || !part?.selector) throw new Error(`${e.part}: not in site.json`);
  const root = part.selector;
  const [path, component, line] = e.source;
  const adapter: Adapter = { ...KIT_ADAPTER, ...ADAPTERS[e.part] };
  return {
    site: "langfuse",
    screen: e.screen,
    part: e.part,
    lock: LOCK,
    checkout: CHECKOUT,
    route: screen.route,
    ready: screen.capture.waitFor ?? ROWS,
    open: async (page) => {
      if (e.trigger) await open(e.trigger)(page);
    },
    pad: part.pad ?? 0,
    selector: () => root,
    states: [
      {
        state: "default",
        variants: e.phone ? ["light", "dark", "phone"] : ["light", "dark"],
        note: "As it first appears",
      },
      {
        state: e.interactive.state,
        variants: ["light", "dark"],
        note: e.interactive.note,
        drive: e.interactive.drive,
      },
    ],
    keyboard: e.checks.map((id) => ({
      id,
      check: LABELS[id] ?? id,
      run: async (page: Page) => {
        const check = CHECKS[id];
        if (!check) throw new Error(`no check ${id}`);
        // The suite queries the DOM with plain CSS, so the trigger is marked first.
        if (e.trigger) {
          await page.locator(adapter.trigger).first().waitFor();
          await page
            .locator(adapter.trigger)
            .first()
            .evaluate((el) => el.setAttribute("data-lf-trigger", ""));
        }
        const marked = e.trigger ? { ...adapter, trigger: "[data-lf-trigger]" } : adapter;
        const r = await check(page, marked).catch((error) => ({
          pass: false,
          note: String(error).split("\n")[0]?.slice(0, 160),
        }));
        return { pass: r.pass, note: r.pass ? undefined : (r.note ?? "failed") };
      },
    })),
    source: {
      path,
      component,
      line,
      tagged: `${root} [data-kesai-src^="${path}"], ${root}[data-kesai-src^="${path}"]`,
    },
    anatomy: [{ element: "root", selector: root }],
    flow: {
      name: "keys",
      frameSelector: root,
      framePad: 0,
      steps: [
        { key: e.trigger ? "ArrowDown" : "Tab", note: "First move" },
        { key: "Tab", note: "On from there" },
      ],
    },
  };
}

const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
for (const e of ENTRIES) {
  if (only.length && !only.includes(e.part)) continue;
  try {
    await runPart(spec(e));
    console.log(`[${e.part}] ok`);
  } catch (error) {
    console.error(`[${e.part}] FAILED: ${String(error).slice(0, 400)}`);
    process.exitCode = 1;
  }
}
