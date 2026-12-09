// Where each original part lives on the local instance: the capture and the verify run share these.
const NONE = "[data-kesai-none]";
const standing = (part: string, ready: string) => ({
  part,
  ready,
  trigger: NONE,
  openKey: "Enter",
});
const ROWS = "table tbody tr";
const TABLE = '[data-kesai-src="web/src/components/table/data-table.tsx:557"]';
const overlay = (part: string, trigger: string) => ({
  part,
  trigger,
  openKey: "Enter",
  ready: ROWS,
});

export const ADAPTERS: Record<string, Record<string, string>> = {
  "traces-table": standing(TABLE, ROWS),
  "filter-facets": standing("[data-radix-scroll-area-viewport]:has([data-facet-column])", ROWS),
  sidebar: { ...standing("aside[data-sidebar-mode]", ROWS), item: "a" },
  "date-range": overlay(
    "[role=dialog][data-side]",
    "button[aria-haspopup=dialog]:has-text('Past 1 day')",
  ),
  "column-menu": {
    ...overlay("[role=dialog][data-side]", "button[aria-haspopup=dialog]:has-text('Columns')"),
    input: '[role=dialog] input[placeholder="Search columns"]',
  },
  "project-switcher": {
    ...overlay(
      "[role=menu][aria-label=Projects]",
      "button[aria-haspopup=menu]:has-text('Guest Concierge') >> visible=true",
    ),
    input: "[role=menu] input",
  },
  "command-menu": {
    part: "[role=dialog]:has([cmdk-root])",
    trigger: "button:has-text('Go to...')",
    openKey: "ControlOrMeta+k",
    ready: ROWS,
    input: "[cmdk-input]",
    item: "[cmdk-item]",
    highlighted: '[cmdk-item][data-selected="true"]',
  },
  "trace-tree": standing(
    '[data-kesai-src="web/src/features/traces/components/VirtualizedTree.tsx:184"]',
    "[data-index='5']",
  ),
  "prompt-versions": standing(
    '[data-kesai-src="web/src/components/design-system/Timeline/Timeline.tsx:10"]',
    "[cmdk-item], [role=option]",
  ),
  "scores-table": standing(TABLE, ROWS),
};
