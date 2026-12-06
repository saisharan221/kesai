// verify_build: the command that checks an installed part, and a reading of its JSON output
// against the part's published verification. Pure functions so tests cover them without a server.
//
// @kesai/verify is private and unpublished, so the command an agent can run is the portable
// Playwright spec the kit installs (`tests/<part>.kesai.spec.ts`). The full CLI, which adds the
// visual score, runs only from a Kesai repo checkout.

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

export const DEFAULT_URL = "http://localhost:5173";

/**
 * An http(s) URL made only of characters that are inert inside single quotes and readable in a
 * command: no quotes, spaces, backticks, `$`, `;`, `|`, `<`, `>`, `\` or parentheses.
 */
const SAFE_URL = /^https?:\/\/[A-Za-z0-9.-]+(:\d{1,5})?(\/[A-Za-z0-9._~/%=&?#+,@:-]*)?$/;
export const isSafeUrl = (u: unknown): u is string =>
  typeof u === "string" && u.length <= 300 && SAFE_URL.test(u);
export const SAFE_URL_HINT =
  "an http(s) URL with only letters, digits and . - _ ~ / % = & ? # + , @ : (no spaces, quotes or shell characters)";

/** POSIX single-quote a value for a command line; bare when it has nothing the shell reads. */
export function shellQuote(v: string): string {
  return /^[A-Za-z0-9_./:@%+=,-]+$/.test(v) ? v : `'${v.replace(/'/g, "'\\''")}'`;
}

const specOf = (files: readonly string[]) =>
  files.find((f) => f.endsWith(".kesai.spec.ts")) ?? null;

/**
 * The command that works today: the kit's portable behaviour spec, with Playwright's JSON reporter
 * so verify_build can read the output. Null when the kit ships no spec.
 */
export function specCommand(files: readonly string[], url?: string): string | null {
  const spec = specOf(files);
  if (!spec) return null;
  return `KESAI_URL=${shellQuote(isSafeUrl(url) ? url : DEFAULT_URL)} npx playwright test ${shellQuote(spec)} --reporter=json`;
}

/** The full CLI (behaviour + visual score against the original), from a Kesai repo checkout only. */
export function repoVerifyCommand(site: string, partSlug: string, url?: string): string {
  return `bun run --cwd tools/verify verify ${shellQuote(`${site}/${partSlug}`)} --url ${shellQuote(isSafeUrl(url) ? url : DEFAULT_URL)} --json`;
}

export const VERIFY_OUTPUT_GUIDE = [
  "The spec prints Playwright's JSON report: one test per behaviour check, titled `<check id>: <what it checks>`. Exit code 0 = every check passed.",
  "Behaviour checks are the keyboard and screen-reader behaviours the kit promises; every one must pass.",
  "The spec checks behaviour only. The visual score (your render against the original product's captured screenshots, per state) comes from the full verifier, which runs from a Kesai repo checkout; it prints `behaviour`, `visual` and `original` as one JSON object.",
  `A visual score within ${VISUAL_TOLERANCE} of the published kit's score (also measured against the original) is a match.`,
  "Pass the whole output back to verify_build as `result` and it tells you what to fix.",
];

const READ_HINT =
  "Pass the output unchanged: the spec's Playwright JSON report (`--reporter=json`), or the JSON object the repo verifier printed.";

export interface VerifyReading {
  /** The page the run checked, when the output says. */
  url?: string;
  verdict: "pass" | "fix" | "unreadable";
  /** What produced the result: the kit's Playwright spec (behaviour only) or the repo verifier. */
  source: "spec" | "verifier" | null;
  /** False when the result has no visual score: a behaviour-only pass is never a full match. */
  visualRun: boolean;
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
  if (typeof raw !== "string") return "Expected the JSON the spec or the verifier printed.";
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

/** Terminal colour codes Playwright puts in error messages. */
const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, "g");

/** A Playwright JSON report (`--reporter=json`): it has `suites` and `config` or `stats`. */
const isPlaywrightReport = (o: Record<string, unknown>) =>
  Array.isArray(o.suites) && (isObj(o.config) || isObj(o.stats));

/** Each spec titled `<check id>: <check>` becomes a behaviour check; skipped tests are dropped. */
function playwrightChecks(o: Record<string, unknown>): VerificationCheck[] {
  const out: VerificationCheck[] = [];
  const walk = (suite: unknown) => {
    if (!isObj(suite)) return;
    for (const spec of Array.isArray(suite.specs) ? suite.specs : []) {
      if (!isObj(spec) || !str(spec.title)) continue;
      const tests = Array.isArray(spec.tests) ? spec.tests.filter(isObj) : [];
      if (tests.length && tests.every((t) => t.status === "skipped")) continue;
      const title = String(spec.title);
      const id = /^([a-z0-9][\w.-]*):\s/i.exec(title)?.[1] ?? title.slice(0, 60);
      const error = tests
        .flatMap((t) => (Array.isArray(t.results) ? t.results.filter(isObj) : []))
        .map((r) => (isObj(r.error) ? str(r.error.message) : null))
        .find(Boolean);
      const pass = spec.ok === true;
      out.push({
        id,
        pass,
        // `expect(r.pass, r.note)` puts the check's note on the first line, after "Error: ".
        ...(!pass && error
          ? {
              note: (error.replace(ANSI, "").split("\n")[0] ?? "")
                .replace(/^Error:\s*/, "")
                .slice(0, 200),
            }
          : {}),
      });
    }
    for (const child of Array.isArray(suite.suites) ? suite.suites : []) walk(child);
  };
  for (const s of o.suites as unknown[]) walk(s);
  return out;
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
    source: null,
    visualRun: false,
    behaviour: { passed: 0, total: 0 },
    failing: [],
    notRun: [],
    unchecked: [],
    visual: { yours: null, published: published?.visual?.score ?? null, worseStates: [] },
    fixes: [],
  };
  const obj = parse(raw);
  if (typeof obj === "string") return { ...empty, error: obj, fixes: [READ_HINT] };
  const fromSpec = isPlaywrightReport(obj);
  const behaviour = isObj(obj.behaviour) ? obj.behaviour : obj;
  const checks = fromSpec ? playwrightChecks(obj) : asChecks(behaviour.checks);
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
  // No score means the visual comparison didn't run: not a failure, and never a match either.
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
          `Not checked (no automated check in the verifier yet): ${unchecked.join(", ")}. Not failures; check them by hand against the dossier's keyboard list.`,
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
  const claimed =
    typeof obj.url === "string" ? obj.url : typeof run?.url === "string" ? run.url : undefined;
  // The URL comes from pasted JSON and goes back into a command: keep it only if it's inert.
  const url = isSafeUrl(claimed) ? claimed : undefined;
  return {
    ...(url ? { url } : {}),
    verdict: failing.length || !visualOk || worseStates.length || notRun.length ? "fix" : "pass",
    source: fromSpec ? "spec" : "verifier",
    visualRun: yoursScore !== null,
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
