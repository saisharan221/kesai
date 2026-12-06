/**
 * The results file build-sites reads: `tools/verify/results/<site>/<part>.json`, validated against
 * `verificationFileSchema` in @cc/core/sites before it is written. It holds the kit run (top level,
 * the `verification` the part shows), the same checks on the original (`original`), and the raw
 * runs with every observation and per-state detail (`runs`, which build ignores).
 */
import fs from "node:fs";
import path from "node:path";
import { verificationFileSchema } from "@cc/core/sites";
import { type PartData, RESULTS_DIR } from "./data.ts";
import type { Run } from "./run.ts";

const note = (n: string | undefined) => (n ? { note: n.slice(0, 300) } : {});

function behaviourOf(r: Run) {
  const checks = r.behaviour.checks.map((c) => ({ id: c.id, pass: c.pass, ...note(c.note) }));
  return { passed: checks.filter((c) => c.pass).length, total: checks.length, checks };
}

function visualOf(v: NonNullable<Run["visual"]>) {
  return {
    score: v.score / 100,
    perState: v.perState.map((s) => ({ state: s.state, variant: s.variant, score: s.score / 100 })),
  };
}

/** The original's results as the capture recorded them, when the instance can't be run. */
export function recordedOriginal(part: PartData): Run {
  const checks: { id: string; pass: boolean; note?: string }[] = part.checks.map((c) => ({
    id: c.id,
    pass: c.original.pass,
    ...note(c.original.note),
  }));
  // The rules axe found on the original at capture, as failing checks with the same ids the
  // kit's axe checks use.
  for (const r of part.axe?.rules ?? []) {
    checks.push({
      id: r.id,
      pass: false,
      note: `axe ${r.id} (${r.impact}): ${r.help ?? "violated"}`,
    });
  }
  return {
    against: "original",
    url: `recorded in tools/sites/content/${part.site}/site.json`,
    checkedAt: new Date().toISOString(),
    behaviour: { passed: checks.filter((c) => c.pass).length, total: checks.length, checks },
  };
}

/**
 * The original's checks, with an entry for every check the kit has. The only ids the kit can add
 * are axe rules it violates that the original's capture didn't: on the original, a pass.
 */
function alongside(b: ReturnType<typeof behaviourOf>, kit: Run) {
  const checks = [...b.checks];
  for (const c of kit.behaviour.checks) {
    if (checks.some((o) => o.id === c.id)) continue;
    checks.push({ id: c.id, pass: true, note: "Not violated when axe ran on the original" });
  }
  return { passed: checks.filter((c) => c.pass).length, total: checks.length, checks };
}

/** The shape build-sites attaches to the part (`verification`), plus `runs`. */
export function verificationFile(kit: Run, original?: Run) {
  if (!kit.visual) throw new Error("A kit run needs its visual score");
  return {
    behaviour: behaviourOf(kit),
    visual: visualOf(kit.visual),
    against: "kit" as const,
    checkedAt: kit.checkedAt,
    ...(original
      ? {
          original: {
            behaviour: alongside(behaviourOf(original), kit),
            // The original scored against its own capture: the ceiling for the kit's score.
            ...(original.visual ? { visual: visualOf(original.visual) } : {}),
            against: "original" as const,
            checkedAt: original.checkedAt,
          },
        }
      : {}),
    runs: [kit, ...(original ? [original] : [])],
  };
}

export const resultsPath = (part: PartData, dir = RESULTS_DIR) =>
  path.join(dir, part.site, `${part.part}.json`);

interface Stored {
  runs?: Run[];
}

/** Merge a new kit or original run into the results file. Writes only once it validates. */
export function writeResults(
  part: PartData,
  next: { kit?: Run; original?: Run },
  dir = RESULTS_DIR,
): string {
  const file = resultsPath(part, dir);
  const prev: Stored = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
  const kit = next.kit ?? prev.runs?.find((r) => r.against === "kit");
  const original = next.original ?? prev.runs?.find((r) => r.against === "original");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (!kit) {
    // No kit run yet: keep the original run until there is one to attach it to.
    fs.writeFileSync(file, `${JSON.stringify({ runs: original ? [original] : [] }, null, 2)}\n`);
    return file;
  }
  const out = verificationFile(kit, original);
  verificationFileSchema.parse(out);
  fs.writeFileSync(file, `${JSON.stringify(out, null, 2)}\n`);
  return file;
}
