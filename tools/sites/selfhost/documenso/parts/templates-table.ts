/**
 * Documenso's templates table (Templates): each template with its date, title, type and a Use
 * action, and a ⋯ menu per row.
 *
 *   cd tools/sites && bun run selfhost/documenso/parts/templates-table.ts
 *
 * Needs the local instance (../up.sh). Nothing is saved.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { TEAM } from "../session.ts";
import { pause, standingChecks } from "./common.ts";

const FILE = "apps/remix/app/components/tables/templates-table.tsx";
const PART = `div[data-kesai-src="${FILE}:245"]`;

const ready = async (page: Page) => {
  await page.locator(`${PART} table`).first().waitFor({ state: "visible", timeout: 30_000 });
  await pause(page, 400);
};

const spec: PartSpec = {
  site: "documenso",
  screen: "templates",
  part: "templates-table",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `${TEAM}/templates`,
  ready: "table",
  open: async (page) => {
    await ready(page);
    await page.mouse.move(2, 2);
  },
  pad: 8,
  selector: () => PART,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Three seeded templates, newest first, each with its type and a Use button",
    },
    {
      state: "hover",
      variants: ["light"],
      note: "Pointer over the second row",
      drive: async (page) => {
        await page.locator(`${PART} tbody tr`).nth(1).hover();
        await pause(page, 300);
      },
    },
  ],
  notApplicable: {
    open: "not applicable: the table stands on the page",
    focus: "not captured separately: the documents table shows the same rings",
    selected: "not applicable: templates have no row checkboxes",
    empty: "not captured",
    loading: "not captured",
    error: "not applicable",
    filled: "not applicable",
    disabled: "not applicable",
  },
  keyboard: standingChecks({ ready, part: PART, prefix: "tpl" }),
  source: {
    path: FILE,
    component: "TemplatesTable",
    line: /^export const TemplatesTable = /,
    tagged: PART,
  },
  anatomy: [
    { element: "table", selector: `${PART} table` },
    { element: "header", selector: `${PART} thead tr` },
    { element: "row", selector: `${PART} tbody tr >> nth=0` },
    { element: "row-hover", selector: `${PART} tbody tr >> nth=1`, trigger: "hover" },
    { element: "action", selector: `${PART} tbody tr >> nth=0 >> button >> nth=0` },
  ],
  flow: {
    name: "tab-through",
    frameSelector: PART,
    framePad: 16,
    steps: [
      {
        key: "Tab",
        note: "Focus the first title",
        run: async (page) => {
          await page.locator(`${PART} tbody tr >> nth=0 >> a >> nth=0`).first().focus();
        },
        settleMs: 300,
      },
      { key: "Tab", note: "Next control in the row" },
      { key: "Tab", note: "Next control in the row" },
    ],
  },
};

if (import.meta.main) await runPart(spec);
