/**
 * The other ten Formbricks parts, one compact spec each over shared defaults.
 *
 *   cd tools/sites && bun run selfhost/formbricks/parts/rest.ts [part…]
 *
 * Needs the local instance (../up.sh). No check saves a change.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { activeInfo, dialogChecks, menuChecks, pause, ring, tabUntil } from "./common.ts";
import { FEEDBACK, NPS, W } from "./ids.ts";

type K = PartSpec["keyboard"][number];

interface Def {
  part: string;
  screen: string;
  route: string;
  ready: string;
  root: string;
  /** Click that opens the part; none for a part that is always there. */
  trigger?: string;
  hover: string;
  focus: string;
  keyboard: (ready: (p: Page) => Promise<void>) => K[];
  source: [path: string, component: string];
  pad?: number;
  /** Shoot the default state opened with Enter, as the verifier opens a menu. */
  keyOpen?: boolean;
}

const goReady = (d: Pick<Def, "ready">) => async (page: Page) => {
  await page.locator(d.ready).first().waitFor({ state: "visible", timeout: 45_000 });
  await pause(page, 600);
};

/** Every control in the part has an accessible name. */
const named = (root: string, ready: (p: Page) => Promise<void>, id = "buttons-named"): K => ({
  id,
  check: "Every control in the part has an accessible name",
  run: async (page) => {
    await ready(page);
    const bad = await page
      .locator(root)
      .first()
      .evaluate((r) =>
        [
          ...r.querySelectorAll<HTMLInputElement>(
            'button,a[href],input,[role="switch"],[role="checkbox"]',
          ),
        ]
          .filter((e) => e.offsetParent && e.type !== "hidden")
          .filter(
            (e) =>
              !(
                e.getAttribute("aria-label") ||
                e.getAttribute("aria-labelledby") ||
                e.textContent?.trim() ||
                e.title ||
                e.labels?.[0]?.textContent?.trim() ||
                e.placeholder
              ),
          )
          .map((e) => e.outerHTML.slice(0, 80)),
      );
    return {
      pass: bad.length === 0,
      note: `${bad.length} controls without a name`,
      observed: { bad: bad.slice(0, 4) },
    };
  },
});

const visible = (first: string, ready: (p: Page) => Promise<void>): K => ({
  id: "focus-visible",
  check: "Controls show a visible focus ring",
  run: async (page) => {
    await ready(page);
    await page.keyboard.press("Shift");
    await page.locator(first).first().focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await pause(page, 200);
    const shown = await ring(page);
    return {
      pass: shown,
      note: `no outline or ring on "${(await activeInfo(page)).name}"`,
      observed: { shown },
    };
  },
});

const reaches = (
  sel: string,
  ready: (p: Page) => Promise<void>,
  id = "tab-reaches-all",
  what = "Tab reaches the part's controls",
): K => ({
  id,
  check: what,
  run: async (page) => {
    await ready(page);
    const ok = await tabUntil(page, sel, 60);
    return { pass: ok, note: "Tab never landed on it", observed: { ok } };
  },
});

const menu =
  (trigger: string, root: string, item = '[role="menuitem"]', keep?: (id: string) => boolean) =>
  (ready: (p: Page) => Promise<void>): K[] =>
    menuChecks({
      ready,
      focusTrigger: async (page) => {
        await page.locator(trigger).first().focus();
      },
      menu: root,
      item,
    }).filter((c) => keep?.(c.id) ?? true);

const noRun = (id: string) => id !== "enter-runs";

const SIDE = "aside";
const SWITCHER = 'aside button:has-text("Workspace")';
const FILTER = 'button[aria-label="Filter"]';
const FMENU = '[data-radix-popper-content-wrapper] > [role="menu"]';
const STATUS = 'button[role="combobox"]:has-text("Active")';
const STATS = '[data-kesai-src$="SummaryMetadata.tsx:62"]';
const NPSCARD = '[data-kesai-src$="NPSSummary.tsx:80"]';
const SHARE = 'button:has-text("Distribute")';
const LIST = '[data-kesai-src$="list-table.tsx:222"]';
const RTABLE = '[data-kesai-src$="ResponseTable.tsx:179"]';
const ETABS = 'nav[aria-label="Tabs"]';
const APP = "apps/web/app/(app)/workspaces/[workspaceId]";
const SUMMARY = `${APP}/surveys/[surveyId]/(analysis)/summary/components`;

const DEFS: Def[] = [
  {
    part: "nav-sidebar",
    screen: "surveys",
    route: `${W}/surveys`,
    ready: `${SIDE} a:has-text("Contacts")`,
    root: SIDE,
    hover: `${SIDE} a:has-text("Contacts")`,
    focus: `${SIDE} a:has-text("Analysis")`,
    pad: 0,
    source: [`${APP}/components/MainNavigation.tsx`, "MainNavigation"],
    keyboard: (r) => [
      named(SIDE, r, "links-named"),
      reaches(
        `${SIDE} a[href$="/surveys"]`,
        r,
        "links-tab-order",
        "Tab reaches the navigation links",
      ),
      {
        id: "current-page-exposed",
        check: "The current page's link is marked aria-current",
        run: async (page) => {
          await r(page);
          const n = await page.locator(`${SIDE} a[aria-current]`).count();
          return { pass: n > 0, note: "the active row is shown by colour only", observed: { n } };
        },
      },
      {
        ...visible(`${SIDE} a:has-text("Analysis")`, r),
        id: "link-focus-visible",
        check: "Links show a visible focus ring",
      },
    ],
  },
  {
    part: "workspace-switcher",
    screen: "surveys",
    route: `${W}/surveys`,
    ready: SWITCHER,
    root: '[role="menu"]',
    trigger: SWITCHER,
    hover: '[role="menu"] [role^="menuitem"]',
    focus: SWITCHER,
    source: [
      "apps/web/modules/settings/components/switcher-dropdown-body.tsx",
      "SwitcherDropdownBody",
    ],
    keyboard: menu(SWITCHER, '[role="menu"]', '[role^="menuitem"]', noRun),
  },
  {
    part: "survey-list",
    pad: 0,
    screen: "surveys",
    route: `${W}/surveys`,
    ready: `${LIST} tbody tr`,
    root: LIST,
    hover: `${LIST} tbody tr:nth-child(2)`,
    focus: `${LIST} tbody tr:nth-child(2) button`,
    source: ["apps/web/modules/ui/components/table-toolbar/components/list-table.tsx", "ListTable"],
    keyboard: (r) => [
      {
        id: "rows-are-a-table",
        check: "Rows are exposed as a table with column headers",
        run: async (page) => {
          await r(page);
          const n = await page.locator(`${LIST} th`).count();
          return { pass: n > 2, note: "no column headers", observed: { n } };
        },
      },
      reaches(
        `${LIST} a[href*="/surveys/"]`,
        r,
        "row-links-reachable",
        "Tab reaches each row's link",
      ),
      named(LIST, r),
      visible(`${LIST} tbody tr:nth-child(2) button`, r),
    ],
  },
  {
    part: "survey-filter",
    screen: "surveys",
    route: `${W}/surveys`,
    ready: FILTER,
    root: FMENU,
    trigger: FILTER,
    hover: `${FMENU} [role="menuitem"]:has-text("Type")`,
    focus: FILTER,
    source: [
      "apps/web/modules/ui/components/table-toolbar/components/filter-menu.tsx",
      "FilterMenu",
    ],
    keyboard: menu(FILTER, FMENU, '[role="menuitem"]', noRun),
  },
  {
    part: "status-select",
    screen: "summary",
    route: `${NPS}/summary`,
    ready: STATUS,
    root: '[role="listbox"]',
    trigger: STATUS,
    hover: '[role="option"]:has-text("Paused")',
    focus: STATUS,
    source: [
      `${APP}/surveys/[surveyId]/components/SurveyStatusDropdown.tsx`,
      "SurveyStatusDropdown",
    ],
    keyboard: menu('button[role="combobox"]', '[role="listbox"]', '[role="option"]', noRun),
  },
  {
    part: "summary-stats",
    screen: "summary",
    route: `${NPS}/summary`,
    ready: `${STATS} button`,
    root: STATS,
    hover: `${STATS} button >> nth=1`,
    focus: `${STATS} button >> nth=3`,
    source: [`${SUMMARY}/SummaryMetadata.tsx`, "SummaryMetadata"],
    keyboard: (r) => [
      named(STATS, r),
      reaches(`${STATS} button`, r),
      visible(`${STATS} button >> nth=1`, r),
    ],
  },
  {
    part: "nps-summary",
    screen: "summary",
    route: `${NPS}/summary`,
    ready: `${NPSCARD} [role="tab"]`,
    root: NPSCARD,
    hover: `${NPSCARD} button:has-text("passives")`,
    focus: `${NPSCARD} [role="tab"] >> nth=0`,
    source: [`${SUMMARY}/NPSSummary.tsx`, "NPSSummary"],
    keyboard: (r) => [
      named(NPSCARD, r),
      reaches(`${NPSCARD} [role="tab"]`, r),
      visible(`${NPSCARD} button:has-text("passives")`, r),
    ],
  },
  {
    part: "share-modal",
    screen: "summary",
    route: `${NPS}/summary`,
    ready: SHARE,
    root: '[role="dialog"]',
    trigger: SHARE,
    hover: '[role="dialog"] button:has-text("Website embed")',
    focus: '[role="dialog"] button:has-text("Copy")',
    pad: 0,
    source: [`${SUMMARY}/shareEmbedModal/share-view.tsx`, "ShareView"],
    keyboard: (r) =>
      dialogChecks({
        ready: r,
        focusTrigger: async (page) => {
          await page.locator(SHARE).focus();
        },
        dialog: '[role="dialog"]',
      }),
  },
  {
    part: "responses-table",
    screen: "responses",
    route: `${NPS}/responses`,
    ready: `${RTABLE} tbody tr`,
    root: RTABLE,
    hover: `${RTABLE} tbody tr:nth-child(2)`,
    focus: `${RTABLE} thead [role="checkbox"]`,
    source: [
      `${APP}/surveys/[surveyId]/(analysis)/responses/components/ResponseTable.tsx`,
      "ResponseTable",
    ],
    keyboard: (r) => [
      {
        id: "rows-are-a-table",
        check: "Rows are exposed as a table with column headers",
        run: async (page) => {
          await r(page);
          const n = await page.locator(`${RTABLE} th`).count();
          return { pass: n > 2, note: "no column headers", observed: { n } };
        },
      },
      {
        id: "checkbox-space",
        check: "Space toggles a row's checkbox",
        run: async (page) => {
          await r(page);
          const box = page.locator(`${RTABLE} tbody [role="checkbox"]`).first();
          await box.focus();
          await page.keyboard.press("Space");
          await pause(page, 400);
          const on = await box.getAttribute("aria-checked");
          return { pass: on === "true", note: `aria-checked stayed ${on}`, observed: { on } };
        },
      },
      named(`${RTABLE} thead`, r, "row-checkbox-named"),
      visible(`${RTABLE} thead [role="checkbox"]`, r),
    ],
  },
  {
    part: "response-filter",
    pad: 0,
    keyOpen: true,
    screen: "responses",
    route: `${NPS}/responses`,
    ready: FILTER,
    root: FMENU,
    trigger: FILTER,
    hover: `${FMENU} [role="menuitem"]:has-text("Date")`,
    focus: FILTER,
    source: [
      "apps/web/modules/ui/components/table-toolbar/components/filter-menu.tsx",
      "FilterMenu",
    ],
    keyboard: menu(FILTER, FMENU, '[role="menuitem"]', noRun),
  },
  {
    part: "editor-tabs",
    screen: "editor",
    route: `${FEEDBACK}/edit`,
    ready: `${ETABS} button`,
    root: ETABS,
    hover: `${ETABS} button:has-text("Styling")`,
    focus: `${ETABS} button:has-text("Flow")`,
    source: [
      "apps/web/modules/survey/editor/components/survey-editor-tabs.tsx",
      "SurveyEditorTabs",
    ],
    keyboard: (r) => [
      named(ETABS, r),
      reaches(`${ETABS} button`, r),
      {
        id: "current-exposed",
        check: "The current section is exposed (aria-current or aria-selected)",
        run: async (page) => {
          await r(page);
          const n = await page
            .locator(`${ETABS} :is([aria-current], [aria-selected="true"])`)
            .count();
          return { pass: n > 0, note: "the current tab is shown by colour only", observed: { n } };
        },
      },
      visible(`${ETABS} button:has-text("Flow")`, r),
    ],
  },
];

const HEIGHT: Record<string, number> = { editor: 1100, summary: 1300, responses: 1800 };

const spec = (d: Def): PartSpec => {
  const ready = goReady(d);
  const open = async (page: Page) => {
    await ready(page);
    if (d.trigger) {
      if (d.keyOpen) {
        await page.locator(d.trigger).first().focus();
        await page.keyboard.press("Enter");
      } else await page.locator(d.trigger).first().click();
      await page.locator(d.root).first().waitFor({ state: "visible" });
      await pause(page, 700);
    }
    await page.mouse.move(1439, 2);
    await pause(page, 300);
  };
  const [path, component] = d.source;
  return {
    site: "formbricks",
    screen: d.screen,
    part: d.part,
    lock: LOCK,
    checkout: CHECKOUT,
    route: d.route,
    ready: d.ready,
    viewport: { width: 1440, height: HEIGHT[d.screen] ?? 900 },
    open,
    pad: d.pad ?? 8,
    selector: () => d.root,
    states: [
      {
        state: "default",
        variants: ["light"],
        note: d.keyOpen
          ? "Opened with Enter: the first row highlighted"
          : d.trigger
            ? "Opened by pointer"
            : "As the page loads",
      },
      {
        state: "hover",
        variants: ["light"],
        note: "Pointer over one of its rows or controls",
        drive: async (page) => {
          await page.locator(d.hover).first().hover();
          await pause(page, 400);
        },
      },
      {
        state: "focus",
        variants: ["light"],
        note: "Reached with the keyboard",
        drive: async (page) => {
          if (d.trigger) {
            await page.keyboard.press("Escape");
            await pause(page, 500);
            await page.locator(d.trigger).first().focus();
            await page.keyboard.press("Enter");
            await pause(page, 700);
            await page.keyboard.press(d.part === "share-modal" ? "Tab" : "ArrowDown");
          } else {
            await page.locator(d.focus).first().focus();
            await page.keyboard.press("Tab");
            await page.keyboard.press("Shift+Tab");
          }
          await pause(page, 400);
        },
      },
    ],
    keyboard: d.keyboard(ready),
    source: {
      path,
      component,
      line: new RegExp(`(const|function) ${component}\\b`),
      tagged: `${d.root}[data-kesai-src^="${path}"], ${d.root} [data-kesai-src^="${path}"]`,
    },
    anatomy: [
      { element: "root", selector: d.root },
      { element: "item", selector: d.hover, trigger: "hover" },
    ],
    flow: {
      name: "tab-through",
      frameSelector: d.root,
      framePad: 8,
      steps: [
        {
          key: d.trigger ? "Enter" : "Tab",
          note: d.trigger ? "Open from its button" : "Focus a control",
          settleMs: 800,
          run: async (page) => {
            if (d.trigger) {
              await page.keyboard.press("Escape");
              await pause(page, 500);
              await page.locator(d.trigger).first().focus();
              await page.keyboard.press("Enter");
            } else await page.locator(d.focus).first().focus();
          },
        },
        { key: "Tab", note: "Next control" },
        {
          key: d.trigger ? "Escape" : "Shift+Tab",
          note: d.trigger ? "Close" : "Back",
          settleMs: 600,
        },
      ],
    },
  };
};

if (import.meta.main) {
  const only = process.argv.slice(2);
  for (const d of DEFS) {
    if (only.length && !only.includes(d.part)) continue;
    try {
      await runPart(spec(d));
      console.log(`OK ${d.part}`);
    } catch (e) {
      console.log(`FAIL ${d.part}: ${String(e).split("\n").slice(0, 4).join(" ")}`);
    }
  }
}
