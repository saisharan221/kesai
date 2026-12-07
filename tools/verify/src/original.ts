/**
 * Runs the same behaviour suite on the original product, self-hosted on this machine, and writes
 * it as the `original` run in the results file. Repo-only: it logs in with the capture session in
 * tools/sites/selfhost/<site>.
 *
 *   bun run src/original.ts twenty/command-menu
 *
 * If the instance is not up, `--recorded` uses the results the capture recorded in site.json
 * instead, and says so in the run. A live run also scores the original against its own capture
 * (`original.visual`): the ceiling a perfect kit could reach, so a reader can tell a kit's gap
 * from the scorer's limit, and a check that the state recipes reproduce what the capture saw.
 * `--no-visual` skips it.
 *
 * Nothing leaves this machine: every request to a host other than this one is sent to a proxy
 * that isn't there. Excalidraw, for one, asks its vendor's CDN for fonts and loads an analytics
 * script.
 */
import { chromium } from "playwright";
import { selfHostedSession } from "../../sites/src/selfhost.ts";
import { loadPart, parseTarget } from "./data.ts";
import { formatRun } from "./format.ts";
import { recordedOriginal, writeResults } from "./results.ts";
import { run } from "./run.ts";
import { recordTranscript, withRecordedTranscript } from "./screenreader.ts";
import { type Adapter, KIT_ADAPTER } from "./suite.ts";

interface Original {
  url: string;
  adapter: Adapter;
  /** False: skip the visual self-score for this original. */
  visual?: false;
}

/** Loopback goes direct; every other host goes to a proxy on port 9, where nothing listens. */
const LOOPBACK_ONLY = {
  proxy: { server: "http://127.0.0.1:9", bypass: "localhost,127.0.0.1,[::1]" },
};

/** How to find each original part. Selectors only; the checks are the suite's. */
export const ORIGINALS: Record<string, Original> = {
  "triggerdev/more-filters": {
    url: "http://localhost:3150/orgs/tidepool-labs-b8d4/projects/lumen-api-FUmq/env/prod/runs",
    adapter: { ...KIT_ADAPTER, part: "[role=dialog]" },
  },
  "triggerdev/environment-switcher": {
    url: "http://localhost:3150/orgs/tidepool-labs-b8d4/projects/lumen-api-FUmq/env/prod/runs",
    adapter: { ...KIT_ADAPTER, part: "[role=dialog]" },
  },
  "triggerdev/project-switcher": {
    url: "http://localhost:3150/orgs/tidepool-labs-b8d4/projects/lumen-api-FUmq/env/prod/runs",
    adapter: { ...KIT_ADAPTER, part: "[role=dialog]" },
  },
  "triggerdev/side-menu": {
    url: "http://localhost:3150/orgs/tidepool-labs-b8d4/projects/lumen-api-FUmq/env/prod/runs",
    adapter: { ...KIT_ADAPTER, part: "nav" },
  },
  "triggerdev/env-vars-table": {
    url: "http://localhost:3150/orgs/tidepool-labs-b8d4/projects/lumen-api-FUmq/env/prod/environment-variables",
    adapter: { ...KIT_ADAPTER, part: "table" },
  },
  "triggerdev/runs-table": {
    url: "http://localhost:3150/orgs/tidepool-labs-b8d4/projects/lumen-api-FUmq/env/prod/runs",
    adapter: { ...KIT_ADAPTER, part: "table" },
  },
  "triggerdev/trace-view": {
    url: "http://localhost:3150/orgs/tidepool-labs-b8d4/projects/lumen-api-FUmq/env/prod/runs/run_kesaiorder0000000001",
    adapter: { ...KIT_ADAPTER, part: "[role=tree]" },
  },
  "infisical/secrets-table": {
    url: "http://localhost:3100/organizations/57ef15dc-c6e3-43f4-828f-9d5c786d9e66/projects/secret-management/51cce0b1-86ac-44b9-b409-95bd419e27d8/overview",
    adapter: {
      ...KIT_ADAPTER,
      part: "[data-slot=table-container]",
      trigger: "[data-kesai-none]",
      openKey: "Enter",
      ready: "[data-slot=table-container], table",
    },
  },
  "infisical/sidebar": {
    url: "http://localhost:3100/organizations/57ef15dc-c6e3-43f4-828f-9d5c786d9e66/projects/secret-management/51cce0b1-86ac-44b9-b409-95bd419e27d8/overview",
    adapter: {
      ...KIT_ADAPTER,
      part: "[data-slot=sidebar]",
      trigger: "[data-kesai-none]",
      openKey: "Enter",
      ready: "[data-slot=table-container], table",
    },
  },
  "infisical/new-secret": {
    url: "http://localhost:3100/organizations/57ef15dc-c6e3-43f4-828f-9d5c786d9e66/projects/secret-management/51cce0b1-86ac-44b9-b409-95bd419e27d8/overview",
    adapter: {
      ...KIT_ADAPTER,
      part: "[data-slot=sheet-content]",
      trigger: 'button:has-text("Add New")',
      openKey: "Enter",
      ready: "[data-slot=table-container], table",
    },
  },
  "infisical/environment-select": {
    url: "http://localhost:3100/organizations/57ef15dc-c6e3-43f4-828f-9d5c786d9e66/projects/secret-management/51cce0b1-86ac-44b9-b409-95bd419e27d8/overview",
    adapter: {
      ...KIT_ADAPTER,
      part: "[data-slot=popover-content]",
      trigger: 'button[role="combobox"]',
      openKey: "Enter",
      ready: "[data-slot=table-container], table",
    },
  },
  "infisical/project-switcher": {
    url: "http://localhost:3100/organizations/57ef15dc-c6e3-43f4-828f-9d5c786d9e66/projects/secret-management/51cce0b1-86ac-44b9-b409-95bd419e27d8/overview",
    adapter: {
      ...KIT_ADAPTER,
      part: "[data-slot=popover-content]",
      trigger: 'button[aria-label="switch-project"]',
      openKey: "Enter",
      ready: "[data-slot=table-container], table",
    },
  },
  "infisical/members-table": {
    url: "http://localhost:3100/organizations/57ef15dc-c6e3-43f4-828f-9d5c786d9e66/projects/secret-management/51cce0b1-86ac-44b9-b409-95bd419e27d8/access-management",
    adapter: {
      ...KIT_ADAPTER,
      part: "[data-slot=card]:has(table)",
      trigger: "[data-kesai-none]",
      openKey: "Enter",
      ready: "[data-slot=table-container], table",
    },
  },
  "twenty/command-menu": {
    url: "http://localhost:3020/objects/companies",
    adapter: {
      part: 'aside[data-kesai-el="StyledSidePanel"]',
      // The capture opened ⌘K with focus on the table's Filter button.
      trigger: '[aria-controls^="view-bar-main-filter-dropdown"] button',
      openKey: "ControlOrMeta+k",
      input: '[data-testid="side-panel-focus"]',
      item: '[data-kesai-el="StyledListItemContainer"], button[data-highlighted]',
      highlighted: "button[data-highlighted]",
      expand: '[data-kesai-el="StyledSection"] button[aria-expanded="false"]',
      ready: "text=Lumen Harbor Bank",
      // The side panel stays mounted when closed.
      mountedWhenClosed: true,
      // Phones have no ⌘K: the top bar's Command Menu button opens it full screen.
      phoneTrigger: 'button:has-text("Command Menu"), [aria-label="Command Menu"]',
      phonePart:
        '[data-kesai-el="StyledCommandMenu"][data-kesai-component="CommandMenuOpenContainer"]',
    },
  },
  "twenty/filter-menu": {
    url: "http://localhost:3020/objects/companies",
    adapter: {
      part: '[id^="view-bar-main-filter-dropdown-id-"]:not([id$="-options"])',
      trigger: '[aria-controls^="view-bar-main-filter-dropdown-id-"] button',
      openKey: "Enter",
      input: 'input[placeholder="Search fields"]',
      item: '[data-kesai-component="SelectableListItem"] > button',
      highlighted: '[data-kesai-component="SelectableListItem"] > button[data-highlighted]',
      expand: "[data-kesai-none]",
      ready: "text=Lumen Harbor Bank",
    },
  },
  "twenty/record-table": {
    url: "http://localhost:3020/objects/companies",
    adapter: {
      ...KIT_ADAPTER,
      part: '[data-kesai-src$="RecordTableContent.tsx:146"]',
      item: '[data-kesai-src*="RecordTableCellBaseContainer"]',
      highlighted: '[data-kesai-src*="RecordTableCellFocusedPortalContent"]',
      ready: "text=Lumen Harbor Bank",
      // A click opens the cell's editor; Escape leaves it, Arrow Left puts soft focus beside it.
      focusCell: { click: "text=Aarhus", keys: ["Escape", "ArrowLeft"] },
    },
  },
  "twenty/navigation-drawer": {
    url: "http://localhost:3020/objects/companies",
    adapter: {
      // The drawer stands on the page: nothing opens it.
      ...KIT_ADAPTER,
      part: '[data-kesai-src$="DefaultLayoutNavigationDrawer.tsx:21"]',
      // Page links and collapsible group toggles share one row component.
      item: '[data-kesai-src$="NavigationDrawerItem.tsx:320"]',
      highlighted: '[data-kesai-src$="NavigationDrawerItem.tsx:320"][aria-current="page"]',
      expand: '[data-kesai-src$="NavigationDrawerItem.tsx:320"][aria-expanded="false"]',
      switcher: '[data-kesai-src$="MultiWorkspaceDropdownButton.tsx:56"]',
      ready: '[data-kesai-src$="NavigationDrawerItem.tsx:320"]',
    },
  },
  "twenty/kanban-board": {
    url: "http://localhost:3020/objects/opportunities",
    adapter: {
      // The board stands on the page: nothing opens it.
      ...KIT_ADAPTER,
      part: '[data-kesai-src$="RecordBoard.tsx:56"]',
      // The cards: draggable buttons straight inside each column's card list.
      item: '[data-kesai-src$="RecordBoardColumnCardsContainer.tsx:41"] > [role="button"]',
      highlighted:
        '[data-kesai-src$="RecordBoardColumnCardsContainer.tsx:41"] > [aria-pressed="true"]',
      // Each column's stage tag opens the column menu.
      expand: '[data-kesai-src$="RecordBoardColumnHeader.tsx:239"][aria-expanded="false"]',
      column: '[data-kesai-src$="RecordBoardColumn.tsx:82"]',
      ready: '[data-kesai-src$="RecordBoardColumnCardsContainer.tsx:41"] > [role="button"]',
    },
  },
  "twenty/record-fields": {
    url: "http://localhost:3020/object/company/2f487e24-ed82-4ae0-904f-45faa1e62b6b",
    adapter: {
      // The field list stands on the record page: nothing opens it.
      ...KIT_ADAPTER,
      part: '[data-kesai-src$="FieldsWidget.tsx:124"]',
      // Each field's value, beside its label in the same row.
      item: '[data-kesai-src$="RecordInlineCellContainer.tsx:128"]',
      expand: '[data-kesai-src$="FieldsWidgetGroupContainer.tsx:78"][aria-expanded="false"]',
      // The empty value the edit checks type into (Linkedin); Escape leaves it empty.
      focusCell: {
        click:
          '[data-kesai-src$="RecordInlineCellContainer.tsx:92"]:has-text("Linkedin") [data-kesai-src$="RecordInlineCellContainer.tsx:128"]',
      },
      ready: '[data-kesai-src$="RecordInlineCellContainer.tsx:128"]',
    },
  },
  "twenty/view-picker": {
    url: "http://localhost:3020/objects/companies",
    adapter: {
      part: 'div[id^="view-picker-"]:not([id$="-options"])',
      trigger: '[aria-controls^="view-picker-"][aria-controls$="-options"]',
      openKey: "Enter",
      // The button takes no keyboard focus: the original opens only by pointer.
      clickOpen: true,
      input: "[data-kesai-none]",
      item: 'div[id^="view-picker-"] button:not([aria-label="More options"])',
      highlighted: 'div[id^="view-picker-"] button[data-highlighted]',
      expand: "[data-kesai-none]",
      ready: "text=Lumen Harbor Bank",
    },
  },
  "twenty/sort-menu": {
    url: "http://localhost:3020/objects/companies",
    adapter: {
      part: '[role="dialog"][data-dropdown-content]:has(input[aria-label="Search fields"])',
      trigger: '[data-kesai-el="StyledRightSection"] > button[aria-haspopup="dialog"]',
      openKey: "Enter",
      input: 'input[aria-label="Search fields"]',
      item: "[data-dropdown-option-item]",
      // The highlight is real focus on the row (roving focus), not an attribute.
      highlighted: "[data-dropdown-option-item]:focus",
      // The Ascending / Descending select at the top of the menu.
      expand: '[role="button"][aria-haspopup="dialog"][aria-expanded="false"]',
      ready: "text=Lumen Harbor Bank",
    },
  },
  "twenty/relation-picker": {
    url: "http://localhost:3020/objects/people",
    adapter: {
      part: '[data-kesai-component="RecordTableCellEditMode"][data-kesai-el="StyledOverlayPortalLayer"] [data-kesai-component="LegacyDropdownContent"]',
      // The soft-focus frame on the first row's Company cell; Enter opens the picker from it.
      trigger: '[data-kesai-src*="RecordTableCellFocusedPortalContent"]',
      openKey: "Enter",
      input: '[data-kesai-component="LegacyDropdownContent"] input[placeholder="Search"]',
      // The label, not the whole row: a row's first text line is the avatar's letter.
      item: '[data-kesai-component="LegacyDropdownContent"] button[role="option"] > span:nth-child(2)',
      highlighted:
        '[data-kesai-component="LegacyDropdownContent"] button[role="option"][data-highlighted] > span:nth-child(2)',
      expand: "[data-kesai-none]",
      ready: "text=Nadia Brannstrom",
      // A click on the Company chip opens the company; click the empty Phones cell beside it,
      // leave its editor, and step left onto Company.
      before: { click: { x: 995, y: 137 }, keys: ["Escape", "ArrowLeft"] },
      // Choosing a company saves it: abort GraphQL mutations so the instance never changes.
      blockWrites: true,
    },
  },
  "umami/website-switcher": {
    url: "http://localhost:3040/websites/00000000-0000-4000-8000-00000000a002",
    adapter: {
      // The website list is the only select with a search field (the date filter has none).
      part: '[data-slot="select-content"]:has(input[type="search"])',
      // The top bar's switcher; the date filter is the only other select on the page.
      trigger: 'button[data-slot="select-trigger"][style*="max-width: 200px"]',
      openKey: "Enter",
      input: 'input[type="search"]',
      item: '[data-kesai-src="src/components/input/WebsiteSelect.tsx:110"]',
      highlighted:
        '[data-kesai-src="src/components/input/WebsiteSelect.tsx:110"]:is([data-highlighted], [aria-selected="true"])',
      expand: "[data-kesai-none]",
      ready: 'button[role="combobox"]:has-text("Tidepool Docs")',
    },
  },
  "umami/date-filter": {
    url: "http://localhost:3040/websites/00000000-0000-4000-8000-00000000a002",
    adapter: {
      // The date list has no search field (the website switcher's has one).
      part: '[data-slot="select-content"]:not(:has(input[type="search"]))',
      // DateFilter's wrapper (min-w-[200px] from WebsiteDateFilter); the page's other selects are
      // the website switcher and, after a longer range, the unit filter.
      trigger: '[class~="min-w-[200px]"] > button[data-slot="select-trigger"]',
      openKey: "Enter",
      input: "[data-kesai-none]",
      item: '[data-kesai-src="src/components/input/DateFilter.tsx:138"]',
      highlighted:
        '[data-kesai-src="src/components/input/DateFilter.tsx:138"]:is([data-highlighted], [aria-selected="true"])',
      expand: "[data-kesai-none]",
      ready: '[class~="min-w-[200px]"] > button[data-slot="select-trigger"]',
    },
  },
  "umami/pages-table": {
    url: "http://localhost:3040/websites/00000000-0000-4000-8000-00000000a002",
    adapter: {
      // The Pages panel stands on the overview: nothing opens it.
      ...KIT_ADAPTER,
      part: '[data-kesai-src^="src/components/common/Panel.tsx"]:has(> [data-kesai-src="src/app/(main)/websites/[websiteId]/WebsitePanels.tsx:25"])',
      item: '[data-kesai-src="src/components/metrics/ListTable.tsx:130"]',
      ready: '[data-kesai-src="src/components/metrics/ListTable.tsx:130"]',
    },
  },
  "umami/metrics-bar": {
    url: "http://localhost:3040/websites/00000000-0000-4000-8000-00000000a002",
    adapter: {
      // The metrics bar stands on the overview: nothing opens it. Its slot is the bar, or the
      // LoadingPanel column in its place while the stats load.
      ...KIT_ADAPTER,
      part: '[data-kesai-src="src/app/(main)/websites/[websiteId]/WebsitePage.tsx:20"] > :nth-child(2)',
      item: '[data-kesai-src="src/components/metrics/MetricCard.tsx:75"]',
      ready: '[data-kesai-src="src/components/metrics/MetricCard.tsx:75"]',
    },
  },
  "umami/filter-bar": {
    url: "http://localhost:3040/websites/00000000-0000-4000-8000-00000000a002?path=eq.%2Fguides%2Fsync&country=eq.FR",
    adapter: {
      // The filter bar stands on the overview once filters are in the URL: nothing opens it.
      ...KIT_ADAPTER,
      part: '[data-kesai-src="src/components/input/FilterBar.tsx:92"]',
      item: '[data-kesai-src="src/components/input/FilterBar.tsx:225"]',
      ready: '[data-kesai-src="src/components/input/FilterBar.tsx:225"]',
    },
  },
  "umami/world-map": {
    url: "http://localhost:3040/websites/00000000-0000-4000-8000-00000000a002",
    adapter: {
      // The map card stands on the overview: nothing opens it.
      ...KIT_ADAPTER,
      part: '[data-kesai-src="src/components/common/Panel.tsx:52"]:has(> [data-kesai-component="WorldMap"])',
      item: "path.rsm-geography",
      ready: "path.rsm-geography",
    },
  },
  "umami/website-settings": {
    url: "http://localhost:3040/settings/websites/00000000-0000-4000-8000-00000000a002",
    adapter: {
      // The form stands on the settings page: nothing opens it. Its checks refuse API writes.
      ...KIT_ADAPTER,
      part: '[data-kesai-src="src/components/common/Panel.tsx:52"]:has(> form[data-kesai-component="WebsiteEditForm"])',
      ready: 'form[data-kesai-component="WebsiteEditForm"] input[name="name"]',
    },
  },
  "umami/pageviews-chart": {
    // The window the capture pinned: 25 hours from 08:00 UTC on 6 December 2026.
    url: "http://localhost:3040/websites/00000000-0000-4000-8000-00000000a002?date=range:1796544000000:1796633999999",
    adapter: {
      // The chart panel stands on the overview: nothing opens it.
      ...KIT_ADAPTER,
      part: '[data-kesai-src="src/components/common/Panel.tsx:52"]:has(canvas[data-kesai-src="src/components/charts/Chart.tsx:229"])',
      ready: 'canvas[data-kesai-src="src/components/charts/Chart.tsx:229"]',
    },
  },
  "excalidraw/toolbar": {
    url: "http://localhost:3030/",
    adapter: {
      // Nothing opens the toolbar, so the kit's trigger hook matches nothing here, as it should.
      ...KIT_ADAPTER,
      part: ".App-toolbar",
      // The tools are native radios, visually hidden beside their icons.
      item: 'input[name="editor-current-shape"]',
      ready: ".App-toolbar",
    },
  },
  "excalidraw/colour-picker": {
    url: "http://localhost:3030/",
    adapter: {
      ...KIT_ADAPTER,
      part: ".color-picker-content",
      trigger: '.color-picker__button.active-color[aria-label="Stroke"]',
      openKey: "Enter",
      // The palette's colours, not the shades.
      item: ".color-picker-content--default:not(.shades) .color-picker__button",
      highlighted: ".color-picker-content--default:not(.shades) .color-picker__button.active",
      ready: ".App-toolbar",
      // The Stroke swatch shows only while shapes are selected: the capture's ⌘A on the canvas.
      before: { click: { x: 700, y: 450 }, keys: ["ControlOrMeta+a"] },
    },
  },
};

async function main() {
  const target = process.argv[2] ?? "";
  const { site, part: slug } = parseTarget(target);
  const part = loadPart(site, slug);
  const original = ORIGINALS[target];
  const recorded = process.argv.includes("--recorded");
  // Only a live run needs an adapter: --recorded reads the checks from site.json.
  if (!original && !recorded) throw new Error(`No original adapter for ${target}`);

  let r: Awaited<ReturnType<typeof run>>;
  if (recorded || !original) {
    r = withRecordedTranscript(part, recordedOriginal(part));
  } else {
    const up = await fetch(new URL(original.url).origin)
      .then((x) => x.ok)
      .catch(() => false);
    if (!up) throw new Error(`${original.url} is not up; start it or pass --recorded`);
    const browser = await chromium.launch();
    const storageState = await selfHostedSession(browser, site).finally(() => browser.close());
    const context = { storageState, ...LOOPBACK_ONLY };
    r = await run(part, {
      url: original.url,
      adapter: original.adapter,
      against: "original",
      context,
      visual: !process.argv.includes("--no-visual") && original.visual !== false,
    });
    // The same recorder the kit gets, on the original: it should repeat the capture's transcript.
    const transcript = await recordTranscript(part, { ...original, context });
    if (transcript) r.screenReader = transcript;
  }
  console.log(formatRun(part, r));
  console.log(`\nwrote ${writeResults(part, { original: r })}`);
}

if (import.meta.main) await main();
