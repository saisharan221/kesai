/**
 * Every Appsmith part, from one table: states, keyboard checks, axe, source and anatomy.
 *
 *   cd tools/sites && bun run selfhost/appsmith/parts/all.ts [part ...]
 *
 * Needs the local instance (../up.sh).
 */
import type { Page } from "playwright";
import { type CropMargin, loadSite } from "../../../src/content.ts";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";

const SRC = "app/client/src";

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
  ready: string;
  margin?: CropMargin;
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
const filled = (sel: string, text: string, note: string) => ({
  state: "filled" as const,
  note,
  drive: async (page: Page) => {
    await page.locator(sel).first().fill(text);
    await pause(page, 900);
  },
});
const click = (sel: string) => async (page: Page) => {
  await page.locator(sel).first().click();
  await pause(page, 1500);
};

const WIDGETS = "input[placeholder='Search UI elements']";
const TREE = "[data-testid=t--ide-list]";
const TABS = "[role=tablist]:has-text('Linter')";
const OMNI = "[data-testid=t--global-search-modal]";
const MODAL = ".ads-v2-modal__content";
const PROPS = ".t--property-pane-sidebar";
const PICKER = "[data-testid=t--ide-add-pane] > div > div:last-child";
const TABLE = ".t--widget-tablewidgetv2";
const FORM = ".t--widget-jsonformwidget";
const openOmni = async (page: Page) => {
  await page.keyboard.press("Meta+k");
  await pause(page, 900);
};
const SHARE = "button:has-text('Share')";

const ENTRIES: Entry[] = [
  {
    screen: "workspace",
    part: "app-cards",
    selector: ".t--workspace-section",
    ready: "[data-testid=t--app-card-name]",
    source: [
      `${SRC}/components/common/Card.tsx`,
      "Card",
      /^(export default )?(const|function) Card\b/,
    ],
    interactive: hover(".t--application-card >> nth=0", "Pointer on the Order desk tile"),
    keyboard: standing(".t--workspace-section"),
    tagged: ".t--application-card[data-kesai-src]",
  },
  {
    screen: "editor",
    part: "widget-explorer",
    selector: ".t--widget-sidebar",
    ready: WIDGETS,
    source: [
      `${SRC}/pages/Editor/widgetSidebar/UIEntitySidebar.tsx`,
      "UIEntitySidebar",
      /^function UIEntitySidebar\b/,
    ],
    interactive: filled(WIDGETS, "table", 'Searching "table" narrows the grid'),
    keyboard: standing(".t--widget-sidebar"),
    phone: false,
  },
  {
    screen: "selection",
    part: "property-pane",
    selector: PROPS,
    ready: WIDGETS,
    source: [
      `${SRC}/pages/Editor/PropertyPane/PropertyPaneView.tsx`,
      "PropertyPaneView",
      /^function PropertyPaneView\b/,
    ],
    tagged:
      ".t--property-pane-view[data-kesai-src], .t--property-pane-sidebar .t--property-pane-view",
    open: click("text=Marrow & Vale"),
    interactive: filled(
      `${PROPS} input[placeholder^='Search for controls']`,
      "page",
      'Searching "page" keeps matching controls',
    ),
    keyboard: standing(PROPS),
    phone: false,
  },
  {
    screen: "selection",
    part: "widget-tree",
    selector: TREE,
    ready: WIDGETS,
    source: [`${SRC}/pages/AppIDE/components/UIList/UIList.tsx`, "ListWidgets", /ListWidgets\b/],
    open: click("text=Marrow & Vale"),
    interactive: hover("[data-testid=t--entity-item-update_form]", "Pointer on update_form"),
    keyboard: standing(TREE),
    phone: false,
    tagged: "[data-kesai-src*='UIList.tsx']",
  },
  {
    screen: "omnibar",
    part: "omnibar",
    selector: OMNI,
    ready: WIDGETS,
    source: [
      `${SRC}/components/editorComponents/GlobalSearch/SearchModal.tsx`,
      "DocsSearchModal",
      /^function DocsSearchModal\b/,
    ],
    open: openOmni,
    interactive: filled(`${OMNI} input`, "table", '"table" typed: matching entities are listed'),
    keyboard: overlay(OMNI, openOmni, "body"),
    tagged: `${OMNI} [data-kesai-src]`,
    phone: false,
  },
  {
    screen: "queries",
    part: "query-list",
    selector: TREE,
    ready: TABS,
    source: [
      `${SRC}/pages/AppIDE/components/QueryExplorer/QuerySegmentList.tsx`,
      "ListQuery",
      /ListQuery\b/,
    ],
    interactive: hover("[data-testid=t--entity-item-UpdateQuery]", "Pointer on UpdateQuery"),
    keyboard: standing(TREE),
    phone: false,
    tagged: "[data-kesai-src*='QuerySegmentList.tsx']",
  },
  {
    screen: "queries",
    part: "query-tabs",
    selector: ".t--action-bottom-pane-container",
    ready: TABS,
    source: [
      `${SRC}/components/editorComponents/EntityBottomTabs.tsx`,
      "EntityBottomTabs",
      /EntityBottomTabs\b/,
    ],
    interactive: hover(
      ".t--action-bottom-pane-container [role=tab]:has-text('Response')",
      "Pointer on Response: only the cursor changes",
    ),
    keyboard: standing(".t--action-bottom-pane-container"),
    phone: false,
    tagged: "[data-kesai-src*='EntityBottomTabs.tsx']",
  },
  {
    screen: "new-query",
    part: "new-query",
    selector: PICKER,
    ready: TABS,
    source: [`${SRC}/pages/AppIDE/components/QueryAdd/QueryAddView.tsx`, "AddQuery", /AddQuery\b/],
    open: click("[data-testid=t--add-item]"),
    interactive: hover(`${PICKER} >> text=bindery_db`, "Pointer on the Postgres datasource"),
    keyboard: standing(PICKER),
    margin: 12,
    phone: false,
    tagged: "[data-kesai-src*='QueryAddView.tsx']",
  },
  {
    screen: "invite",
    part: "invite-modal",
    selector: MODAL,
    ready: WIDGETS,
    source: [
      `${SRC}/ce/pages/workspace/InviteUsersForm.tsx`,
      "InviteUsersForm",
      /^function InviteUsersForm\b/,
    ],
    open: click(SHARE),
    interactive: hover(`${MODAL} >> text=Manage users`, "Pointer on Manage users"),
    keyboard: overlay(MODAL, (page) => pressOn(page, SHARE), SHARE),
    tagged: `${MODAL} form[data-kesai-src]`,
    phone: false,
  },
  {
    screen: "viewer",
    part: "table-widget",
    selector: TABLE,
    ready: "text=Hollowfen Press",
    source: [
      `${SRC}/widgets/TableWidgetV2/component/Table.tsx`,
      "Table",
      /^(export )?(function|const) Table\b/,
    ],
    interactive: {
      state: "selected",
      note: "The third customer selected",
      drive: click("text=Tinrow Studio"),
    },
    keyboard: standing(TABLE),
    tagged: `${TABLE} [data-kesai-src*="TableWidgetV2/component/Table.tsx"]`,
  },
  {
    screen: "viewer",
    part: "record-form",
    selector: FORM,
    ready: "text=Hollowfen Press",
    source: [
      `${SRC}/widgets/JSONFormWidget/component/index.tsx`,
      "JSONFormComponent",
      /JSONFormComponent\b/,
    ],
    interactive: filled(`${FORM} input >> nth=0`, "Hollowfen & Sons", "The name edited"),
    keyboard: standing(FORM),
  },
];

function spec(e: Entry): PartSpec {
  const route = loadSite("appsmith").screens.find((s) => s.slug === e.screen)?.route as string;
  const root = e.selector;
  const [path, component, line] = e.source;
  return {
    site: "appsmith",
    screen: e.screen,
    part: e.part,
    lock: LOCK,
    checkout: CHECKOUT,
    route,
    ready: e.ready as string,
    open: async (page) => {
      // The "side by side" coach mark is not part of any component.
      await page.addStyleTag({ content: ".ads-v2-tooltip{display:none!important}" });
      await e.open?.(page);
    },
    margin: e.margin,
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
