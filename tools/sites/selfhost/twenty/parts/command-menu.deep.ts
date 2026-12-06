/**
 * Deep capture for Twenty's command menu: measured values with source lines, a keyboard-flow
 * recording and what a screen reader says at each step. Adds `measured`, `recordings` and
 * `screenReader` to content/twenty/evidence/command-menu.json and leaves the rest of that file
 * (states, keyboard checks, axe) as command-menu.ts wrote it.
 *
 *   cd tools/sites && bun run selfhost/twenty/parts/command-menu.deep.ts
 *
 * Needs the local instance (../up.sh). The flow's Enter runs "See deleted Companies", a
 * read-only view toggle, so the seed is never changed.
 *
 * `--elements` re-measures only the element boxes (`measured.elements`) against the default-state
 * screenshots already on disk; values, recording and transcript are left as they are.
 */
import fs from "node:fs";
import path from "node:path";
import { type Browser, chromium, type Page } from "playwright";
import { FREEZE_CSS, newCaptureContext } from "../../../src/capture.ts";
import { loadSite, stateImageFile } from "../../../src/content.ts";
import {
  type AnatomyEntry,
  ELEMENT_VARIANTS,
  type Measured,
  type MeasuredElement,
  measurePart,
  partElements,
  recordFlow,
} from "../../../src/deep.ts";
import { CONTENT_DIR } from "../../../src/paths.ts";
import { refusedHosts, selfHostedGoto } from "../../../src/selfhost.ts";
import { finishAnimations } from "../../../src/teardown.ts";
import { ORIGIN } from "../seed/seed.ts";

const LOCK = JSON.parse(
  fs.readFileSync(path.join(import.meta.dir, "..", "twenty.lock.json"), "utf8"),
) as { commit: string };
const CHECKOUT =
  process.env.TWENTY_SRC ?? path.join(process.env.HOME ?? "", ".cache/kesai-sites/twenty");
const SITE = { slug: "twenty", captureMethod: "self-hosted" as const };
const EVIDENCE = path.join(CONTENT_DIR, "twenty", "evidence", "command-menu.json");

const PANEL = 'aside[data-kesai-el="StyledSidePanel"]';
const INPUT = '[data-testid="side-panel-focus"]';
const LIST_ITEM = "packages/twenty-ui/src/primitives/navigation/ListItem/ListItem.module.scss";
const STYLE_ROOTS = ["packages/twenty-ui/src", "packages/twenty-front/src/modules"];

const anatomy: AnatomyEntry[] = [
  {
    element: "panel-wrapper",
    selector: '[data-kesai-el="StyledSidePanelWrapper"]',
    trigger: "open",
  },
  { element: "panel", selector: PANEL, trigger: "open" },
  { element: "top-bar", selector: `${PANEL} [data-kesai-el="StyledInputContainer"]` },
  { element: "search-input", selector: INPUT },
  { element: "list", selector: `${PANEL} [data-kesai-el="StyledInnerList"]` },
  { element: "section", selector: `${PANEL} [data-kesai-el="StyledSection"]` },
  { element: "section-heading", selector: `${PANEL} [data-kesai-el="StyledHeading"]` },
  { element: "section-heading-text", selector: `${PANEL} [data-kesai-el="StyledHeadingText"]` },
  {
    element: "row",
    selector: `${PANEL} [data-kesai-el="StyledListItemContainer"] button:not([data-highlighted])`,
    styleFile: LIST_ITEM,
    trigger: "highlight",
  },
  {
    element: "row-highlighted",
    selector: `${PANEL} button[data-highlighted]`,
    styleFile: LIST_ITEM,
    trigger: "highlight",
  },
  {
    element: "row-icon",
    selector: `${PANEL} button[data-highlighted] [data-kesai-el="StyledContainer"]`,
  },
  {
    element: "row-label",
    selector: `${PANEL} button[data-highlighted] [class*="_label_"]`,
    styleFile: LIST_ITEM,
  },
  {
    element: "row-hotkeys",
    selector: `${PANEL} button [class*="_hotkeys_"]`,
    styleFile: LIST_ITEM,
  },
];

async function openMenu(browser: Browser, variant: "light" | "dark"): Promise<Page> {
  const ctx = await newCaptureContext(browser, SITE, variant, { width: 1440, height: 900 });
  const page = await ctx.newPage();
  await selfHostedGoto(page, `${ORIGIN}/objects/companies`);
  await page.getByText("Lumen Harbor Bank").first().waitFor({ timeout: 30_000 });
  await page.keyboard.press("ControlOrMeta+k");
  await page.locator(INPUT).waitFor({ state: "visible" });
  // Not frozen: FREEZE_CSS sets `transition: none`, which would hide every transition.
  await page.waitForTimeout(1_200);
  return page;
}

/**
 * Element boxes on the default-state crops. The menu is opened the way command-menu.ts shoots
 * `default` (frozen, then ⌘K), so the boxes sit on the same pixels as those screenshots.
 */
async function measureElementBoxes(browser: Browser): Promise<MeasuredElement[]> {
  const part = loadSite(SITE.slug)
    .screens.find((s) => s.slug === "companies")
    ?.parts.find((p) => p.slug === "command-menu");
  const def = part?.states?.find((s) => s.state === "default");
  const box = def?.box ?? part?.box;
  if (!def || !box) throw new Error("command-menu has no default state: run command-menu.ts first");
  const out: MeasuredElement[] = [];
  for (const variant of ELEMENT_VARIANTS.filter((v) => def.variants.includes(v))) {
    const ctx = await newCaptureContext(browser, SITE, variant, { width: 1440, height: 900 });
    const page = await ctx.newPage();
    try {
      await selfHostedGoto(page, `${ORIGIN}/objects/companies`);
      await page.getByText("Lumen Harbor Bank").first().waitFor({ timeout: 30_000 });
      await page.addStyleTag({ content: FREEZE_CSS });
      await page.keyboard.press("ControlOrMeta+k");
      await page.locator(INPUT).waitFor({ state: "visible" });
      await page.waitForTimeout(700);
      await finishAnimations(page);
      out.push(
        ...(await partElements(page, {
          anatomy,
          selector: PANEL,
          screenshot: stateImageFile(SITE.slug, "companies", "command-menu", "default", variant),
          box,
          pad: part?.pad ?? 0,
          variant,
        })),
      );
    } finally {
      await ctx.close();
    }
  }
  return out;
}

const browser = await chromium.launch();
const refused = new Set<string>();
const track = (page: Page) => {
  for (const h of refusedHosts.get(page.context()) ?? []) refused.add(h);
};
try {
  if (process.argv.includes("--elements")) {
    const evidence = JSON.parse(fs.readFileSync(EVIDENCE, "utf8")) as { measured?: Measured };
    if (!evidence.measured) throw new Error("no measured values yet: run without --elements first");
    evidence.measured.elements = await measureElementBoxes(browser);
    fs.writeFileSync(EVIDENCE, `${JSON.stringify(evidence, null, 2)}\n`);
    console.log(`[command-menu] ${evidence.measured.elements.length} element boxes`);
    await browser.close();
    process.exit(0);
  }
  let measured: Measured;
  const light = await openMenu(browser, "light");
  try {
    measured = await measurePart(light, anatomy, { checkout: CHECKOUT, styleRoots: STYLE_ROOTS });
  } finally {
    track(light);
    await light.context().close();
  }
  const dark = await openMenu(browser, "dark");
  try {
    const d = await measurePart(dark, anatomy, {
      checkout: CHECKOUT,
      styleRoots: STYLE_ROOTS,
      variant: "dark",
    });
    const lightValues = new Map(
      measured.values.map((v) => [`${v.element}.${v.property}`, v.value]),
    );
    measured.values.push(
      ...d.values.filter((v) => lightValues.get(`${v.element}.${v.property}`) !== v.value),
    );
  } finally {
    track(dark);
    await dark.context().close();
  }
  measured.elements = await measureElementBoxes(browser);

  const openKey = async (page: Page) => {
    await page.keyboard.press("ControlOrMeta+k");
    await page.locator(INPUT).waitFor({ state: "visible" });
  };
  const { recording, screenReader } = await recordFlow(browser, {
    site: SITE,
    screen: "companies",
    part: "command-menu",
    flow: "open-arrow-enter-escape",
    setup: async (page) => {
      await selfHostedGoto(page, `${ORIGIN}/objects/companies`);
      await page.getByText("Lumen Harbor Bank").first().waitFor({ timeout: 30_000 });
      await page.waitForTimeout(600);
    },
    steps: [
      { key: "⌘K", note: "Open from the record table", run: openKey, settleMs: 900 },
      { key: "ArrowDown", note: "Highlight moves to the next row" },
      { key: "ArrowDown", note: "And the next" },
      { key: "ArrowUp", note: 'Back to "See deleted Companies"' },
      { key: "Enter", note: "Runs it; the panel closes", settleMs: 900 },
      { key: "⌘K", note: "Open again", run: openKey, settleMs: 900 },
      { key: "Escape", note: "Close", settleMs: 900 },
    ],
    frameSelector: PANEL,
    framePad: 0,
  });

  const evidence = JSON.parse(fs.readFileSync(EVIDENCE, "utf8")) as Record<string, unknown>;
  evidence.measured = measured;
  evidence.recordings = [recording];
  evidence.screenReader = screenReader;
  evidence.deepCapturedAt = new Date().toISOString();
  evidence.deepInstance = { commit: LOCK.commit };
  evidence.refusedHosts = [
    ...new Set([...((evidence.refusedHosts as string[] | undefined) ?? []), ...refused]),
  ].sort();
  fs.writeFileSync(EVIDENCE, `${JSON.stringify(evidence, null, 2)}\n`);

  const sourced = measured.values.filter((v) => v.source).length;
  console.log(
    `[command-menu] measured ${measured.values.length} values (${sourced} with source), ${measured.motion.length} motion`,
  );
  for (const m of measured.motion)
    console.log(
      `[command-menu]   motion ${m.element} ${m.property} ${m.durationMs}ms ${m.easing} ${m.source ? `${m.source.path}:${m.source.line}` : "(no source)"}`,
    );
  console.log(`[command-menu] recording ${recording.file}, ${recording.frames.length} frames`);
  for (const s of screenReader.steps)
    console.log(`[command-menu]   ${s.key} → ${JSON.stringify(s.spoken)}`);
  if (refused.size) console.log(`[command-menu] refused hosts: ${[...refused].join(", ")}`);
} finally {
  await browser.close();
}
