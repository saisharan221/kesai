/**
 * Writes the portable behaviour test that ships inside a kit: one Playwright test file with no
 * dependency on this repo. The checks are `suite.ts` verbatim, and the part's check list is baked
 * in from its data.
 *
 *   bun run src/generate.ts twenty/command-menu [--out <file>]
 *
 * In the app that installed the kit:
 *
 *   KESAI_URL=http://localhost:5173/command-menu npx playwright test command-menu.kesai.spec.ts
 *
 * `generated/<site>/<part>.kesai.spec.ts` is the committed copy kits pick up; a test keeps it in
 * step with the suite.
 */
import fs from "node:fs";
import path from "node:path";
import { BOARD_CHECKS } from "./board.ts";
import { BOOKER_CHECKS } from "./booker.ts";
import { CHARTPANEL_CHECKS } from "./chartpanel.ts";
import { COLOURPICKER_CHECKS } from "./colourpicker.ts";
import { COMBOBOX_CHECKS } from "./combobox.ts";
import { COMMANDBAR_CHECKS } from "./commandbar.ts";
import { loadPart, type PartData, parseTarget, VERIFY_DIR } from "./data.ts";
import { DATEFILTER_CHECKS } from "./datefilter.ts";
import { DATEPICKER_CHECKS } from "./datepicker.ts";
import { DISCLOSURE_CHECKS } from "./disclosure.ts";
import { DOCMOST_CHECKS } from "./docmost.ts";
import { DOCUMENSO_CHECKS } from "./documenso.ts";
import { DRAWER_CHECKS } from "./drawer.ts";
import { FIELDS_CHECKS } from "./fields.ts";
import { FILTERBAR_CHECKS } from "./filterbar.ts";
import { METRICSBAR_CHECKS } from "./metricsbar.ts";
import { NAV_CHECKS } from "./nav.ts";
import { PRESETS_CHECKS } from "./presets.ts";
import { SCHEDULE_CHECKS } from "./schedule.ts";
import { SETTINGSFORM_CHECKS } from "./settingsform.ts";
import { SIDEBAR_CHECKS } from "./sidebar.ts";
import { TABLE_CHECKS } from "./table.ts";
import { TABS_CHECKS } from "./tabs.ts";
import { TOOLBAR_CHECKS } from "./toolbar.ts";
import { WORLDMAP_CHECKS } from "./worldmap.ts";

const SUITE = path.join(VERIFY_DIR, "src", "suite.ts");
/** Checks kept beside the suite, each inlined only into the spec of a part that has one. */
const EXTRA_CHECKS = [
  { file: path.join(VERIFY_DIR, "src", "toolbar.ts"), checks: TOOLBAR_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "datepicker.ts"), checks: DATEPICKER_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "colourpicker.ts"), checks: COLOURPICKER_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "commandbar.ts"), checks: COMMANDBAR_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "nav.ts"), checks: NAV_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "disclosure.ts"), checks: DISCLOSURE_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "presets.ts"), checks: PRESETS_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "documenso.ts"), checks: DOCUMENSO_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "docmost.ts"), checks: DOCMOST_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "booker.ts"), checks: BOOKER_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "schedule.ts"), checks: SCHEDULE_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "combobox.ts"), checks: COMBOBOX_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "tabs.ts"), checks: TABS_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "metricsbar.ts"), checks: METRICSBAR_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "filterbar.ts"), checks: FILTERBAR_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "worldmap.ts"), checks: WORLDMAP_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "settingsform.ts"), checks: SETTINGSFORM_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "chartpanel.ts"), checks: CHARTPANEL_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "datefilter.ts"), checks: DATEFILTER_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "table.ts"), checks: TABLE_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "drawer.ts"), checks: DRAWER_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "board.ts"), checks: BOARD_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "fields.ts"), checks: FIELDS_CHECKS },
  { file: path.join(VERIFY_DIR, "src", "sidebar.ts"), checks: SIDEBAR_CHECKS },
];
export const GENERATED_DIR = path.join(VERIFY_DIR, "generated");

export const generatedPath = (site: string, part: string) =>
  path.join(GENERATED_DIR, site, `${part}.kesai.spec.ts`);

/**
 * The extra checks a part has (a toolbar's, a date picker's): each module without its header and
 * its imports, so it follows the suite in the same module. Other parts' specs don't carry them.
 */
function extraSource(part: PartData): string {
  const has = (checks: Record<string, unknown>) => part.checks.some((c) => c.id in checks);
  // A standing panel (tabs, a drawer, a board, a field list) checks focus-visible from the page start: toolbar.ts
  // carries that.
  const standingFocus =
    (has(TABS_CHECKS) ||
      has(DRAWER_CHECKS) ||
      has(BOARD_CHECKS) ||
      has(FIELDS_CHECKS) ||
      has(DOCMOST_CHECKS)) &&
    part.checks.some((c) => c.id === "focus-visible");
  return EXTRA_CHECKS.filter(
    ({ checks }) =>
      has(checks) ||
      // A standing part (a board) is walked from the page start: toolbar.ts carries that too.
      ((standingFocus || standingPart(part)) && checks === TOOLBAR_CHECKS),
  )
    .map(({ file }) =>
      fs
        .readFileSync(file, "utf8")
        .replace(/^\/\*\*[\s\S]*?\*\/\n/, "")
        .replace(/^import [\s\S]*?;\n/gm, ""),
    )
    .join("");
}

/** Checks that make sense on a part nothing opens. */
const STANDING_CHECKS = new Set(["tab-reaches-all", "focus-visible"]);

/** A part whose checks never open it: it stands on the page (a board, a sidebar). */
export const standingPart = (part: PartData) =>
  part.checks.length > 0 && part.checks.every((c) => STANDING_CHECKS.has(c.id));

export function generateSpec(part: PartData): string {
  const suite = fs.readFileSync(SUITE, "utf8") + extraSource(part);
  const importLine = 'import type { Page } from "playwright";';
  if (!suite.includes(importLine))
    throw new Error("suite.ts must import only Playwright's Page type");
  const body = suite.replace(/^\/\*\*[\s\S]*?\*\/\n/, "").replace(`${importLine}\n`, "");
  const checks = part.checks.filter((c) => c.automated).map((c) => ({ id: c.id, check: c.check }));
  const axeRules = part.axe?.rules ?? [];
  return `/**
 * ${part.label} (${part.site}/${part.part}): behaviour tests. Generated by @kesai/verify from the
 * part's recorded keyboard checks. Don't edit; regenerate with
 * \`bun run --cwd tools/verify generate ${part.site}/${part.part}\`.
 *
 * The tests find the part through the hooks the kit emits: data-kesai-part, data-kesai-trigger,
 * data-kesai-input, data-kesai-item (highlighted row: data-highlighted, aria-selected or
 * data-selected), data-kesai-expand. Override any selector with KESAI_ADAPTER='{"input":"…"}'.
 *
 * axe runs on the open part through @axe-core/playwright (a devDependency of the kit). Every rule
 * the original violated must pass, and the kit must add no violation the original didn't have.
 *
 *   KESAI_URL=http://localhost:5173/command-menu npx playwright test ${part.part}.kesai.spec.ts
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
${body}
/** The original's checks, by stable id. The sentence is what was tried on the original. */
const PART_CHECKS: { id: string; check: string }[] = ${JSON.stringify(checks, null, 2)};

const URL_UNDER_TEST = process.env.KESAI_URL ?? "http://localhost:5173/";
const ADAPTER: Adapter = {
  ...KIT_ADAPTER,
  ...(process.env.KESAI_ADAPTER ? (JSON.parse(process.env.KESAI_ADAPTER) as Partial<Adapter>) : {}),
};

/** The axe rules the original violated when it was captured. */
const ORIGINAL_AXE: RecordedAxeRule[] = ${JSON.stringify(axeRules, null, 2)};

const runAxe: AxeRunner = async (page, include) => {
  const r = await new AxeBuilder({ page }).include(include).analyze();
  return r.violations.map((v) => ({ id: v.id, impact: v.impact ?? null, help: v.help, nodes: v.nodes.length }));
};

test.describe(${JSON.stringify(`${part.label} behaviour (kesai ${part.site}/${part.part})`)}, () => {
  for (const c of PART_CHECKS) {
    test(\`\${c.id}: \${c.check}\`, async ({ page }) => {
      const r = await runCheck(page, URL_UNDER_TEST, c.id, ADAPTER);
      expect(r.pass, r.note).toBe(true);
    });
  }

  // One test per axe rule the original violated, then one for anything new.
  for (const rule of ORIGINAL_AXE) {
    test(\`\${rule.id}: axe, violated on the original (\${rule.impact})\`, async ({ page }) => {
      const violations = await axeOnOpen(page, URL_UNDER_TEST, ADAPTER, runAxe);
      const c = axeChecks([{ state: "default", violations }], [rule])[0];
      expect(c?.pass, c?.note).toBe(true);
    });
  }

  test("axe: no violation the original didn't have", async ({ page }) => {
    const violations = await axeOnOpen(page, URL_UNDER_TEST, ADAPTER, runAxe);
    const known = new Set(ORIGINAL_AXE.map((r) => r.id));
    const added = axeChecks([{ state: "default", violations }], ORIGINAL_AXE).filter(
      (c) => !c.pass && !known.has(c.id),
    );
    expect(added.map((c) => \`\${c.id}: \${c.note}\`)).toEqual([]);
  });
});
`;
}

async function main() {
  const target = process.argv[2] ?? "";
  const { site, part: slug } = parseTarget(target);
  const outIdx = process.argv.indexOf("--out");
  const out = outIdx > 0 ? path.resolve(process.argv[outIdx + 1] ?? "") : generatedPath(site, slug);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, generateSpec(loadPart(site, slug)));
  console.log(`wrote ${out}`);
}

if (import.meta.main) await main();
