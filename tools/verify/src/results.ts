/**
 * The results file build-sites reads: `tools/verify/results/<site>/<part>.json`, validated against
 * `verificationFileSchema` in @cc/core/sites before it is written. It holds the kit run (top level,
 * the `verification` the part shows), the same checks on the original (`original`), and the raw
 * runs with every observation and per-state detail (`runs`, which build ignores).
 */
import fs from "node:fs";
import path from "node:path";
import { verificationFileSchema } from "@cc/core/sites";
import { type PartData, RESULTS_DIR, VERIFY_DIR } from "./data.ts";
import { repoKitHash } from "./kit.ts";
import type { Run } from "./run.ts";

const REPO_ROOT = path.resolve(VERIFY_DIR, "..", "..");

const note = (n: string | undefined) => (n ? { note: n.slice(0, 300) } : {});

function behaviourOf(r: Run) {
  const checks = r.behaviour.checks.map((c) => ({
    id: c.id,
    pass: c.pass,
    ...note(c.note),
    ...(c.kind ? { kind: c.kind } : {}),
  }));
  return { passed: checks.filter((c) => c.pass).length, total: checks.length, checks };
}

function visualOf(v: NonNullable<Run["visual"]>) {
  const sized = v.perState.flatMap((s) =>
    s.reached && s.sizes ? [{ state: s.state, variant: s.variant, ...s.sizes }] : [],
  );
  return {
    score: v.score / 100,
    perState: v.perState.map((s) =>
      s.reached
        ? { state: s.state, variant: s.variant, score: s.score / 100 }
        : {
            state: s.state,
            variant: s.variant,
            score: 0,
            reached: false as const,
            note: (s.note ?? "Not reached").slice(0, 300),
          },
    ),
    ...(v.missing?.length
      ? { missing: v.missing.map((m) => ({ state: m.state, variant: m.variant, why: m.reason })) }
      : {}),
    ...(v.size !== null && v.size !== undefined && sized.length
      ? { size: { score: v.size, perState: sized } }
      : {}),
  };
}

/** The original's results as the capture recorded them, when the instance can't be run. */
export function recordedOriginal(part: PartData): Run {
  const checks: { id: string; pass: boolean; note?: string; kind?: "keyboard" | "axe" }[] =
    part.checks.map((c) => ({
      id: c.id,
      pass: c.original.pass,
      ...note(c.original.note),
      kind: "keyboard" as const,
    }));
  // The rules axe found on the original at capture, as failing checks with the same ids the
  // kit's axe checks use.
  for (const r of part.axe?.rules ?? []) {
    checks.push({
      id: r.id,
      pass: false,
      note: `axe ${r.id} (${r.impact}): ${r.help ?? "violated"}`,
      kind: "axe",
    });
  }
  return {
    against: "original",
    origin: "recorded",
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
    checks.push({
      id: c.id,
      pass: true,
      note: "Not violated when axe ran on the original",
      kind: "axe",
    });
  }
  return { passed: checks.filter((c) => c.pass).length, total: checks.length, checks };
}

/**
 * The kit's renders as build-sites reads them: one per reached state, keyed by its path from the
 * repo root. A state the run could not reach has no render; its `runs` entry says why.
 */
function rendersOf(kit: Run, rendersDir?: string) {
  if (!rendersDir || !kit.visual) return {};
  const renders = kit.visual.perState.flatMap((s) =>
    s.reached && s.render
      ? [
          {
            state: s.state,
            variant: s.variant,
            key: path.relative(REPO_ROOT, path.join(rendersDir, s.render)),
          },
        ]
      : [],
  );
  return renders.length ? { renders } : {};
}

/** The shape build-sites attaches to the part (`verification`), plus `runs`. */
export function verificationFile(kit: Run, original?: Run, rendersDir?: string) {
  if (!kit.visual)
    throw new Error("A kit run needs its visual score (it was run with --no-visual)");
  return {
    behaviour: behaviourOf(kit),
    visual: visualOf(kit.visual),
    against: "kit" as const,
    origin: kit.origin,
    checkedAt: kit.checkedAt,
    ...(kit.kitHash ? { kitHash: kit.kitHash } : {}),
    ...rendersOf(kit, rendersDir),
    ...(original
      ? {
          original: {
            behaviour: alongside(behaviourOf(original), kit),
            // The original scored against its own capture: the ceiling for the kit's score.
            ...(original.visual ? { visual: visualOf(original.visual) } : {}),
            against: "original" as const,
            origin: original.origin,
            checkedAt: original.checkedAt,
          },
        }
      : {}),
    runs: [kit, ...(original ? [original] : [])],
  };
}

export const resultsPath = (part: PartData, dir = RESULTS_DIR) =>
  path.join(dir, part.site, `${part.part}.json`);

/** The file's text, or null when it does not exist (read directly: no exists-then-read race). */
function readIfExists(file: string): string | null {
  try {
    return fs.readFileSync(file, "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}

interface Stored {
  runs?: Run[];
}

/**
 * Merge a new kit or original run into the results file. Writes only once it validates.
 *
 * A stored kit run is reused (when only the original is re-run) only if it measured the kit that
 * is in the repo now: same `kitHash`. Otherwise this throws, so a re-run of the original can never
 * re-date an old kit's scores; re-run the kit.
 */
export function writeResults(
  part: PartData,
  next: { kit?: Run; original?: Run },
  dir = RESULTS_DIR,
  currentKitHash: string | null = repoKitHash(part.site, part.part),
): string {
  const file = resultsPath(part, dir);
  const text = readIfExists(file);
  const prev: Stored = text === null ? {} : JSON.parse(text);
  if (next.kit && !next.kit.visual) {
    throw new Error("A kit run without its visual score (--no-visual) can't be written as results");
  }
  let kit = next.kit;
  if (!kit) {
    const stored = prev.runs?.find((r) => r.against === "kit");
    if (stored && (!stored.kitHash || stored.kitHash !== currentKitHash)) {
      throw new Error(
        `The stored kit run measured ${stored.kitHash ?? "an unhashed kit"}, the kit is now ${currentKitHash ?? "unknown"}: re-run the kit with --write-results`,
      );
    }
    kit = stored;
  }
  const original = next.original ?? prev.runs?.find((r) => r.against === "original");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (!kit) {
    // No kit run yet: keep the original run until there is one to attach it to.
    fs.writeFileSync(file, `${JSON.stringify({ runs: original ? [original] : [] }, null, 2)}\n`);
    return file;
  }
  const out = verificationFile(kit, original, path.join(path.dirname(file), part.part));
  verificationFileSchema.parse(out);
  fs.writeFileSync(file, `${JSON.stringify(out, null, 2)}\n`);
  return file;
}
