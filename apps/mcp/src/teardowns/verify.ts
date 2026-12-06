// verify_build: the `@kesai/verify` command for a part, and a reading of its JSON output
// against the part's published verification. Pure functions so tests cover them without a server.

import type { PartKit, PartVerification } from "@cc/core/sites";

type VerificationCheck = PartVerification["behaviour"]["checks"][number];
type StateScore = { state: string; variant: string; score: number };

const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);

function asChecks(v: unknown): VerificationCheck[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((c) =>
    isObj(c) && str(c.id) && typeof c.pass === "boolean"
      ? [{ id: String(c.id), pass: c.pass, ...(str(c.note) ? { note: String(c.note) } : {}) }]
      : [],
  );
}

function asPerState(v: unknown): StateScore[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((s) =>
    isObj(s) && str(s.state) && typeof s.score === "number" && Number.isFinite(s.score)
      ? [{ state: String(s.state), variant: str(s.variant) ?? "light", score: s.score }]
      : [],
  );
}

/** Visual scores are 0–1; a build this far below the published score needs a look. */
export const VISUAL_TOLERANCE = 0.05;
/** Without a published verification, the visual score a build should reach. */
export const VISUAL_FLOOR = 0.9;

export const VERIFY_PACKAGE = "@kesai/verify";

/** `bunx @kesai/verify <site>/<part-slug> --url … --json` (tools/verify cli.ts). */
export function verifyCommand(site: string, partSlug: string, url?: string): string {
  return `bunx ${VERIFY_PACKAGE} ${site}/${partSlug} --url ${url ?? "http://localhost:5173"} --json`;
}

/** The zero-install path: the portable Playwright spec a kit ships (`<part>.kesai.spec.ts`). */
export function specCommand(files: readonly string[], url?: string): string | null {
  const spec = files.find((f) => f.endsWith(".kesai.spec.ts"));
  return spec ? `KESAI_URL=${url ?? "http://localhost:5173"} npx playwright test ${spec}` : null;
}

export const VERIFY_OUTPUT_GUIDE = [
  "With `--json` the command prints one JSON object: `behaviour` (passed, total, checks[] of { id, pass, note? }), `visual` (score 0–1, perState[] of { state, variant, score }) and `original` (the same checks on the original product). Exit code 0 = every behaviour check passed, 1 = one failed, 2 = usage or setup error.",
  "Behaviour checks are the keyboard and screen-reader behaviours the kit promises; every one must pass.",
  `Visual scores compare your render with the kit's published render per state; within ${VISUAL_TOLERANCE} of the published score is a match.`,
  "Pass the whole JSON back to verify_build as `result` and it tells you what to fix.",
];

const READ_HINT = VERIFY_OUTPUT_GUIDE[0] ?? "Pass the JSON @kesai/verify printed.";

export interface VerifyReading {
  /** The page the run checked, when the output says. */
  url?: string;
  verdict: "pass" | "fix" | "unreadable";
  behaviour: { passed: number; total: number };
  failing: (VerificationCheck & { fixedByKit?: string; publishedPass?: boolean })[];
  notRun: string[];
  /** Checks the verifier has no automation for yet: neither passed nor failed. */
  unchecked: string[];
  visual: {
    yours: number | null;
    published: number | null;
    worseStates: { state: string; variant: string; yours: number; published: number | null }[];
  };
  fixes: string[];
  error?: string;
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

function parse(raw: unknown): Record<string, unknown> | string {
  if (isObj(raw)) return raw;
  if (typeof raw !== "string") return "Expected the JSON object @kesai/verify printed.";
  // The CLI may print log lines before the JSON; take the outermost object.
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return "No JSON object found in `result`.";
  try {
    const v = JSON.parse(raw.slice(start, end + 1));
    return isObj(v) ? v : "`result` is JSON but not an object.";
  } catch (e) {
    return `\`result\` is not valid JSON (${e instanceof Error ? e.message : "parse error"}).`;
  }
}

const VISUAL_HINT =
  "Compare those states' screenshots with the dossier images; check theme tokens, spacing and radius first.";

/** One line per state when there are a few; one summary line (worst first) when there are many. */
function visualFixes(states: VerifyReading["visual"]["worseStates"]): string[] {
  const against = (p: number | null) =>
    p === null ? `the ${VISUAL_FLOOR} floor` : `published ${p.toFixed(2)}`;
  if (states.length <= 3)
    return states.map(
      (s) =>
        `${s.state} (${s.variant}) looks different: ${s.yours.toFixed(2)} vs ${against(s.published)}. ${VISUAL_HINT}`,
    );
  const worst = [...states].sort((a, b) => a.yours - b.yours);
  const list = worst
    .slice(0, 4)
    .map((s) => `${s.state} (${s.variant}) ${s.yours.toFixed(2)}`)
    .join(", ");
  return [
    `${states.length} states look different, worst ${list}${states.length > 4 ? `, and ${states.length - 4} more` : ""}. ${VISUAL_HINT}`,
  ];
}

/** Read @kesai/verify output against the published verification and the kit's own fixes. */
export function readVerifyResult(
  raw: unknown,
  published: PartVerification | null,
  kit: PartKit | null,
): VerifyReading {
  const empty: VerifyReading = {
    verdict: "unreadable",
    behaviour: { passed: 0, total: 0 },
    failing: [],
    notRun: [],
    unchecked: [],
    visual: { yours: null, published: published?.visual?.score ?? null, worseStates: [] },
    fixes: [],
  };
  const obj = parse(raw);
  if (typeof obj === "string") return { ...empty, error: obj, fixes: [READ_HINT] };
  const behaviour = isObj(obj.behaviour) ? obj.behaviour : obj;
  const checks = asChecks(behaviour.checks);
  const visual = isObj(obj.visual) ? obj.visual : {};
  const yoursScore =
    typeof visual.score === "number" && Number.isFinite(visual.score) ? visual.score : null;
  if (!checks.length && yoursScore === null)
    return {
      ...empty,
      error: "The JSON has neither behaviour checks nor a visual score.",
      fixes: [READ_HINT],
    };

  const publishedById = new Map(published?.behaviour.checks.map((c) => [c.id, c]) ?? []);
  const fixByCheck = new Map(kit?.fixes.map((f) => [f.check, f.note]) ?? []);
  // @kesai/verify reports a check it can't automate as pass:false with this note. That is a gap
  // in the verifier, not a failure the agent can fix.
  const isUnchecked = (c: VerificationCheck) =>
    !c.pass && /^no automated check/i.test(c.note ?? "");
  const unchecked = checks.filter(isUnchecked).map((c) => c.id);
  const failing = checks
    .filter((c) => !c.pass && !isUnchecked(c))
    .map((c) => ({
      ...c,
      ...(fixByCheck.has(c.id) ? { fixedByKit: fixByCheck.get(c.id) } : {}),
      ...(publishedById.has(c.id) ? { publishedPass: publishedById.get(c.id)?.pass } : {}),
    }));
  const ran = new Set(checks.map((c) => c.id));
  const notRun = [...publishedById.keys()].filter((id) => !ran.has(id));

  const publishedStates = new Map(
    published?.visual?.perState.map((s) => [`${s.state}/${s.variant}`, s.score]) ?? [],
  );
  const floor = (p: number | null) => (p === null ? VISUAL_FLOOR : p - VISUAL_TOLERANCE);
  const worseStates = asPerState(visual.perState).flatMap((s) => {
    const p = publishedStates.get(`${s.state}/${s.variant}`) ?? null;
    return s.score < floor(p)
      ? [{ state: s.state, variant: s.variant, yours: s.score, published: p }]
      : [];
  });
  const publishedScore = published?.visual?.score ?? null;
  const visualOk = yoursScore === null || yoursScore >= floor(publishedScore);

  const fixes = [
    ...failing.map((c) =>
      c.fixedByKit
        ? `${c.id}: ${c.note ?? "failed"}. The kit's code handles this (${c.fixedByKit}), so either its file was edited (diff it against the kit) or the wiring is off (check the props the kit's usage notes ask for).`
        : `${c.id}: ${c.note ?? "failed"}${c.publishedPass ? " (passes in the published kit, so compare your edits with the kit's files)" : ""}.`,
    ),
    ...visualFixes(worseStates),
    ...(unchecked.length
      ? [
          `Not checked (no automated check in @kesai/verify yet): ${unchecked.join(", ")}. Not failures; check them by hand against the dossier's keyboard list.`,
        ]
      : []),
    ...(notRun.length
      ? [
          `Not run: ${notRun.join(", ")}. Run the full command without filters so every check reports.`,
        ]
      : []),
    ...(!visualOk && !worseStates.length && yoursScore !== null
      ? [
          `Overall visual score ${yoursScore.toFixed(2)} is below ${floor(publishedScore).toFixed(2)}. Check the theme tokens the kit expects (DESIGN.md).`,
        ]
      : []),
  ];

  const run = Array.isArray(obj.runs) ? obj.runs.find(isObj) : undefined;
  const url =
    typeof obj.url === "string" ? obj.url : typeof run?.url === "string" ? run.url : undefined;
  return {
    ...(url ? { url } : {}),
    verdict: failing.length || !visualOk || worseStates.length || notRun.length ? "fix" : "pass",
    behaviour: {
      passed: checks.filter((c) => c.pass).length,
      total: checks.length - unchecked.length,
    },
    failing,
    notRun,
    unchecked,
    visual: { yours: yoursScore, published: publishedScore, worseStates },
    fixes,
  };
}
