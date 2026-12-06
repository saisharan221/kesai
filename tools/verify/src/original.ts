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
 */
import { chromium } from "playwright";
import { selfHostedSession } from "../../sites/src/selfhost.ts";
import { loadPart, parseTarget } from "./data.ts";
import { formatRun } from "./format.ts";
import { recordedOriginal, writeResults } from "./results.ts";
import { run } from "./run.ts";
import type { Adapter } from "./suite.ts";

/** How to find each original part. Selectors only; the checks are the suite's. */
export const ORIGINALS: Record<string, { url: string; adapter: Adapter }> = {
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
};

async function main() {
  const target = process.argv[2] ?? "";
  const { site, part: slug } = parseTarget(target);
  const part = loadPart(site, slug);
  const original = ORIGINALS[target];
  if (!original) throw new Error(`No original adapter for ${target}`);

  let r: Awaited<ReturnType<typeof run>>;
  if (process.argv.includes("--recorded")) {
    r = recordedOriginal(part);
  } else {
    const up = await fetch(new URL(original.url).origin)
      .then((x) => x.ok)
      .catch(() => false);
    if (!up) throw new Error(`${original.url} is not up; start it or pass --recorded`);
    const browser = await chromium.launch();
    const storageState = await selfHostedSession(browser, site).finally(() => browser.close());
    r = await run(part, {
      url: original.url,
      adapter: original.adapter,
      against: "original",
      context: { storageState },
      visual: !process.argv.includes("--no-visual"),
    });
  }
  console.log(formatRun(part, r));
  console.log(`\nwrote ${writeResults(part, { original: r })}`);
}

if (import.meta.main) await main();
