/**
 * Every Novu part, from one table: states, keyboard checks, axe, source and anatomy.
 *
 *   cd tools/sites && bun run selfhost/novu/parts/all.ts [part ...]
 *
 * Needs the local instance (../up.sh).
 */
import type { Page } from "playwright";
import { loadSite } from "../../../src/content.ts";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";

const SRC = "apps/dashboard/src";
const TABLE = "div:has(> table)";
const POP = "[data-radix-popper-content-wrapper] > div";
const CARDS = "div.max-w-\\[800px\\]";
const ENV = "button[role=combobox]:has-text('Development')";
const PLUS = "[data-testid=add-step-menu-button] >> nth=-1";
const DATE = "button:has-text('Today')";
const RUNS = "div:has(> div > div > table):has(tbody tr)";
const DETAIL = "div.h-full.overflow-auto.rounded-lg.border";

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
    check: "Opening it moves focus into the part",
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
const openRun = async (page: Page) => {
  await page.locator("tbody tr:has-text('Shipment delayed')").first().click();
  await pause(page, 1500);
};

interface Entry {
  screen: string;
  part: string;
  selector: string;
  source: [string, string, RegExp];
  open?: (page: Page) => Promise<void>;
  interactive: {
    state: "hover" | "focus" | "filled" | "selected";
    note: string;
    drive: (page: Page) => Promise<void>;
  };
  keyboard: PartSpec["keyboard"];
  phone?: boolean;
  ready?: string;
  pad?: number;
  tagged?: string;
  note?: string;
}

const hover = (sel: string, note: string) => ({
  state: "hover" as const,
  note,
  drive: async (page: Page) => {
    await page.locator(sel).first().hover();
  },
});
const popup = (trigger: string) => ({
  open: (page: Page) => pressOn(page, trigger),
  keyboard: overlay(POP, (page) => pressOn(page, trigger), trigger),
});

const ENTRIES: Entry[] = [
  {
    screen: "workflows",
    part: "workflows-table",
    selector: TABLE,
    ready: "tbody tr:nth-child(8)",
    source: [
      `${SRC}/components/workflow-list.tsx`,
      "WorkflowList",
      /^export function WorkflowList\(/,
    ],
    interactive: hover("tbody tr:nth-child(2)", "Pointer on the second workflow"),
    keyboard: standing(TABLE),
  },
  {
    screen: "workflows",
    part: "sidebar",
    selector: "aside",
    ready: "tbody tr:nth-child(8)",
    source: [
      `${SRC}/components/side-navigation/side-navigation.tsx`,
      "SideNavigation",
      /^export const (Legacy)?SideNavigation\b/,
    ],
    interactive: hover("aside a:has-text('Subscribers')", "Pointer on Subscribers"),
    keyboard: standing("aside"),
    phone: false,
  },
  {
    screen: "environments",
    part: "environment-switcher",
    selector: POP,
    ready: ENV,
    source: [
      `${SRC}/components/side-navigation/environment-dropdown.tsx`,
      "EnvironmentDropdown",
      /^export const EnvironmentDropdown\b/,
    ],
    interactive: hover("[role=option]:has-text('Production')", "Pointer on Production"),
    phone: false,
    ...popup(ENV),
  },
  {
    screen: "add-step",
    part: "add-step-menu",
    // Novu's menu runs off the side of a 390px screen, so no phone state is recorded for it.
    phone: false,
    tagged: "[data-kesai-src*='add-step-menu.tsx']",
    selector: POP,
    ready: ".react-flow__node-sms",
    source: [
      `${SRC}/components/workflow-editor/add-step-menu.tsx`,
      "MenuItem",
      /^const MenuItem\b/,
    ],
    interactive: hover(
      `${POP} [data-kesai-src*='add-step-menu'] span:has-text("Email")`,
      "Pointer on Email",
    ),
    open: async (page) => {
      await page.locator(PLUS).click();
      await pause(page);
    },
    keyboard: overlay(
      POP,
      async (page) => {
        await page.locator(PLUS).click();
        await pause(page);
      },
      PLUS,
    ),
    note: "The add button pressed",
  },
  {
    screen: "delay-step",
    part: "step-config",
    phone: false,
    selector: "aside",
    ready: ".react-flow__node-sms",
    source: [
      `${SRC}/components/workflow-editor/steps/configure-step-form.tsx`,
      "ConfigureStepForm",
      /^export (const|function) ConfigureStepForm\b/,
    ],
    open: async (page) => {
      await page.locator(".react-flow__node-delay").click();
      await pause(page, 1500);
    },
    interactive: {
      state: "filled",
      note: "The delay changed to 6",
      drive: async (page) => {
        await page.locator("aside input:not([type=checkbox])").last().fill("6");
      },
    },
    keyboard: standing("aside"),
  },
  {
    screen: "delay-step",
    part: "workflow-canvas",
    tagged: "[data-kesai-src*='workflow-canvas.tsx']",
    selector: ".react-flow",
    ready: ".react-flow__node-sms",
    source: [
      `${SRC}/components/workflow-editor/workflow-canvas.tsx`,
      "WorkflowCanvas",
      /^export const WorkflowCanvas\b/,
    ],
    interactive: hover(".react-flow__node-email", "Pointer on the Email step"),
    keyboard: standing(".react-flow"),
  },
  {
    screen: "activity",
    part: "activity-runs",
    selector: RUNS,
    ready: "tbody tr:nth-child(8)",
    source: [
      `${SRC}/components/activity/activity-table.tsx`,
      "ActivityTable",
      /^export function ActivityTable\(/,
    ],
    interactive: {
      state: "selected",
      note: "A delayed shipment run selected",
      drive: openRun,
    },
    keyboard: standing(RUNS),
  },
  {
    screen: "activity",
    part: "run-detail",
    tagged: "[data-kesai-src*='activity-panel.tsx']",
    selector: DETAIL,
    ready: "tbody tr:nth-child(8)",
    source: [
      `${SRC}/components/activity/activity-panel.tsx`,
      "ActivityPanel",
      /^export function ActivityPanel\(/,
    ],
    open: openRun,
    interactive: hover(`${DETAIL} button:has-text('Show more')`, "Pointer on Show more"),
    keyboard: standing(DETAIL),
  },
  {
    screen: "date-filter",
    part: "date-filter",
    selector: POP,
    ready: DATE,
    source: [
      `${SRC}/components/activity/activity-date-range-filter.tsx`,
      "ActivityDateRangeFilter",
      /^export (const|function) ActivityDateRangeFilter\b/,
    ],
    interactive: hover(`${POP} button:has-text('Last 7 days')`, "Pointer on Last 7 days"),
    ...popup(DATE),
  },
  {
    screen: "subscribers",
    part: "subscribers-table",
    selector: TABLE,
    ready: "tbody tr:nth-child(8)",
    source: [
      `${SRC}/components/subscribers/subscriber-list.tsx`,
      "SubscriberList",
      /^export const SubscriberList\b/,
    ],
    interactive: hover("tbody tr:nth-child(2)", "Pointer on the second subscriber"),
    keyboard: standing(TABLE),
  },
  {
    screen: "api-keys",
    part: "api-keys",
    selector: CARDS,
    ready: "text=Application Identifier",
    source: [`${SRC}/pages/api-keys.tsx`, "ApiKeysPage", /^export function ApiKeysPage\(/],
    interactive: hover(
      `${CARDS} button`,
      "Pointer on the first copy button: only the cursor changes",
    ),
    keyboard: standing(CARDS),
  },
];

function spec(e: Entry): PartSpec {
  const route = loadSite("novu").screens.find((s) => s.slug === e.screen)?.route as string;
  const root = e.selector;
  const [path, component, line] = e.source;
  return {
    site: "novu",
    screen: e.screen,
    part: e.part,
    lock: LOCK,
    checkout: CHECKOUT,
    route,
    ready: e.ready as string,
    open: async (page) => {
      // Novu's phone-width "best on desktop" card, and the entry zoom a frozen shot can catch
      // half way, are not part of any component.
      await page.addStyleTag({
        content:
          "[data-kesai-component=MobileDesktopPrompt]{display:none!important}[data-radix-popper-content-wrapper]>*{animation:none!important}",
      });
      await e.open?.(page);
    },
    pad: e.pad ?? 0,
    selector: () => root,
    states: [
      {
        state: "default",
        variants: e.phone === false ? ["light"] : ["light", "phone"],
        note: e.note ?? "As it first appears",
      },
      {
        state: e.interactive.state,
        variants: ["light"],
        note: e.interactive.note,
        drive: e.interactive.drive,
      },
    ],
    keyboard: e.keyboard,
    source: { path, component, line, tagged: e.tagged ?? `${root} [data-kesai-src]` },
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
