#!/usr/bin/env node
/**
 * kesai-verify: check a Kesai teardown kit in your own app.
 *
 *   bunx @kesai/verify twenty/command-menu --url http://localhost:5173/command-menu
 *   node tools/verify/src/cli.ts twenty/command-menu --url http://localhost:5173/command-menu
 *
 * Runs the part's behaviour suite on the page (through the data-kesai-* hooks the kit emits),
 * scores each captured state against the original's crop, prints a short result and writes JSON
 * in the `verification` shape (@cc/core/sites `verificationFileSchema`).
 *
 * Exit code: 0 when every behaviour check passes, 1 when one fails, 2 on a usage or setup error.
 */
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { loadPart, parseTarget, resolveContent } from "./data.ts";
import { formatRun, formatTranscript, summaryLine } from "./format.ts";
import { registryFor, repoKitHash, servedKitHash } from "./kit.ts";
import { recordedOriginal, resultsPath, verificationFile, writeResults } from "./results.ts";
import { type Run, run } from "./run.ts";
import { addTranscript, recordTranscript, withRecordedTranscript } from "./screenreader.ts";
import { KIT_ADAPTER } from "./suite.ts";

const USAGE = `Usage: kesai-verify <site>/<part> --url <page with the kit>

Options
  --url <url>           The page in your app that renders the part (required)
  --out <file>          Where to write the JSON (default ./kesai-verify/<site>/<part>.json)
  --no-visual           Behaviour only
  --no-screen-reader    Skip the screen-reader transcript of the part's keyboard flow
  --screen-reader-only  Record only the transcript and add it to the stored results, leaving
                        their checks, scores and renders as they are (repo only)
  --renders <dir>       Save each state's render (kit-<state>-<variant>.webp)
  --storage-state <f>   Playwright storage state, for a page behind a login
  --content <url|dir>   Where the part data and original captures come from: a URL serving
                        <site>/site.json and the screenshots, or a folder (default: this repo's
                        tools/sites/content, or KESAI_CONTENT_DIR)
  --registry <url>      The kit's registry item, to tie the run to the kit the page serves
                        (default <page origin>/r/<site>/<part>.json)
  --write-results       Also write tools/verify/results/<site>/<part>.json and the renders
                        beside it in <part>/ (repo only)
  --json                Print the JSON instead of the readable result`;

async function main(): Promise<number> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      url: { type: "string" },
      out: { type: "string" },
      "no-visual": { type: "boolean", default: false },
      "no-screen-reader": { type: "boolean", default: false },
      "screen-reader-only": { type: "boolean", default: false },
      renders: { type: "string" },
      "storage-state": { type: "string" },
      content: { type: "string" },
      registry: { type: "string" },
      "write-results": { type: "boolean", default: false },
      json: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.help || !positionals[0] || !values.url) {
    console.error(USAGE);
    return values.help ? 0 : 2;
  }
  if (values["write-results"] && values["no-visual"]) {
    console.error("--write-results needs the visual score; drop --no-visual");
    return 2;
  }
  const { site, part: slug } = parseTarget(positionals[0]);
  const url = new URL(values.url).toString();
  const outDir = path.resolve(values.out ? path.dirname(values.out) : "kesai-verify");
  const contentDir = await resolveContent(
    values.content,
    site,
    slug,
    path.join(outDir, ".content"),
  );
  const part = loadPart(site, slug, contentDir);

  // Which kit this run measures. The repo's hash is what the gate recomputes; the page's registry
  // says what it actually serves. A mismatch is a run of another kit: say so, and don't write it.
  const repoHash = repoKitHash(site, slug);
  const served = await servedKitHash(site, slug, values.registry ?? registryFor(site, slug, url));
  if (served && repoHash && served !== repoHash) {
    const msg = `the page serves kit ${served}, the repo has ${repoHash}`;
    if (values["write-results"]) throw new Error(`${msg}; rebuild the demo before writing results`);
    console.warn(`warning: ${msg}`);
  }
  const kitHash = served ?? repoHash ?? undefined;
  if (values["write-results"] && !served) {
    console.warn("warning: the page's registry item could not be read; using the repo kit's hash");
  }
  const renders = values.renders
    ? path.resolve(values.renders)
    : values["write-results"]
      ? path.join(path.dirname(resultsPath(part)), slug)
      : undefined;

  const context = values["storage-state"] ? { storageState: values["storage-state"] } : undefined;

  if (values["screen-reader-only"]) {
    const transcript = await recordTranscript(part, {
      url,
      adapter: KIT_ADAPTER,
      ...(context ? { context } : {}),
    });
    if (!transcript) throw new Error(`${site}/${slug} has no keyboard flow to record`);
    const added = addTranscript(part, transcript);
    if (!added) throw new Error(`No stored kit run for ${site}/${slug}; run --write-results first`);
    console.log(formatTranscript(part, { ...added.kit, url }));
    console.log(`\nadded to ${added.file}`);
    return 0;
  }

  const kit = await run(part, {
    url,
    adapter: KIT_ADAPTER,
    against: "kit",
    visual: !values["no-visual"],
    ...(renders ? { rendersDir: renders } : {}),
    ...(context ? { context } : {}),
    ...(kitHash ? { kitHash } : {}),
  });
  if (!values["no-screen-reader"]) {
    const transcript = await recordTranscript(part, {
      url,
      adapter: KIT_ADAPTER,
      ...(context ? { context } : {}),
    });
    if (transcript) kit.screenReader = transcript;
  }

  // The original's run on the same checks: live from a repo results file when there is one,
  // otherwise what the capture recorded.
  let original: Run = recordedOriginal(part);
  const stored = resultsPath(part);
  if (fs.existsSync(stored)) {
    const prev = JSON.parse(fs.readFileSync(stored, "utf8")) as { runs?: Run[] };
    // Only a live run is reused; a recorded one is re-read from the current capture above.
    const live = prev.runs?.find(
      (r) =>
        r.against === "original" &&
        (r.origin ?? (/^recorded/.test(r.url) ? "recorded" : "live")) === "live",
    );
    if (live) original = { ...live, origin: "live" };
  }
  // The capture's transcript of the original, beside the kit's.
  original = withRecordedTranscript(part, original);

  // Without the visual score this is not a verification build-sites can attach: `visual: null`.
  const file = kit.visual
    ? verificationFile(kit, original, renders)
    : {
        behaviour: kit.behaviour,
        visual: null,
        against: "kit",
        origin: kit.origin,
        checkedAt: kit.checkedAt,
        ...(kit.kitHash ? { kitHash: kit.kitHash } : {}),
        runs: [kit, original],
      };
  const out = path.resolve(values.out ?? path.join("kesai-verify", site, `${slug}.json`));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, `${JSON.stringify(file, null, 2)}\n`);
  if (values["write-results"]) writeResults(part, { kit, original });

  if (values.json) {
    console.log(JSON.stringify(file, null, 2));
  } else {
    console.log(formatRun(part, kit));
    console.log("");
    console.log(summaryLine(kit, original));
    console.log(`JSON: ${out}`);
  }
  return kit.behaviour.passed === kit.behaviour.total ? 0 : 1;
}

main().then(
  (code) => process.exit(code),
  (err: unknown) => {
    console.error(`kesai-verify: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(2);
  },
);
