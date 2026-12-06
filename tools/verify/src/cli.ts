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
import { loadPart, parseTarget } from "./data.ts";
import { formatRun, formatTranscript, summaryLine } from "./format.ts";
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
      "write-results": { type: "boolean", default: false },
      json: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.help || !positionals[0] || !values.url) {
    console.error(USAGE);
    return values.help ? 0 : 2;
  }
  const { site, part: slug } = parseTarget(positionals[0]);
  const url = new URL(values.url).toString();
  const part = loadPart(site, slug);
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
    original = prev.runs?.find((r) => r.against === "original") ?? original;
  }
  // The capture's transcript of the original, beside the kit's.
  original = withRecordedTranscript(part, original);

  const file = kit.visual
    ? verificationFile(kit, original)
    : { behaviour: kit.behaviour, against: "kit", checkedAt: kit.checkedAt, runs: [kit, original] };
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
