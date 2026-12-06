// The Sites v2 quality gate: what must hold before a part may be `approved`. The human half is the
// review checklist (CHECKLIST.md, ticked in `review.checklist`); the machine half is below.
// `check` enforces it on source-traced sites (repo/licence/version declared, or self-hosted) and
// reports it on the rest; `audit` prints the per-site table.
import {
  checklistGaps,
  type GateOutcome,
  GENERIC_PRAISE,
  INTERACTIVE_STATES,
  REAL_BRANDS,
  type ScreenTheme,
  specsSanity,
} from "@cc/core/sites";
import { isSourceTraced, type Part, type Screen, type Site } from "./content.ts";

/** Stable failure codes, so audits can count them. */
export const GATE_RULES = {
  review: "review checklist not complete (or no by/at)",
  source: "self-hosted part without source",
  states: "self-hosted part without default + an interactive state",
  a11y: "self-hosted part without a role and keyboard checks",
  seed: "self-hosted seed data not declared fictional, or a real brand in the part's text",
  "no-match-decision": "no matches and no noMatch reason",
  ungraded: "a match without grade and diff",
  specs: "screen specs fail the sanity check",
  notes: "style notes praise instead of naming a mechanism",
} as const;
export type GateRule = keyof typeof GATE_RULES;

export interface GateFailure {
  rule: GateRule;
  message: string;
}

export interface GateContext {
  site: Pick<Site, "captureMethod" | "repo" | "seed">;
  screen: Pick<Screen, "specs">;
  /** The measured theme of the screen's light capture (what specs were measured on). */
  theme: ScreenTheme | null;
}

/** Every reason this part may not be approved. Empty means it passes. */
export function gatePart(part: Part, ctx: GateContext): GateFailure[] {
  const failures: GateFailure[] = [];
  const fail = (rule: GateRule, message: string = GATE_RULES[rule]) =>
    failures.push({ rule, message });

  const gaps = checklistGaps(part.review);
  if (!part.review?.by || !part.review.at) fail("review", "no review (checklist, by, at)");
  else if (gaps.length) fail("review", `checklist not ticked: ${gaps.join(", ")}`);

  if (ctx.site.captureMethod === "self-hosted") {
    if (!part.source) fail("source");
    const states = new Set((part.states ?? []).map((s) => s.state));
    if (!states.has("default")) fail("states", "no default state captured");
    if (!INTERACTIVE_STATES.some((s) => states.has(s))) {
      fail("states", `no interactive state captured (${INTERACTIVE_STATES.join(", ")})`);
    }
    if (!part.a11y) fail("a11y");
    else if (!part.a11y.keyboard.length) fail("a11y", "no keyboard checks recorded");
    else if (part.a11y.axe?.violations && !part.a11y.axe.rules?.length) {
      fail("a11y", "axe found violations but the rules are not listed");
    }
    if (!ctx.site.seed) fail("seed", "self-hosted site does not declare fictional seed data");
    const text = [part.label, part.notes, ...(part.states ?? []).map((s) => s.note)]
      .filter(Boolean)
      .join(" ");
    const brand = REAL_BRANDS.exec(text)?.[0];
    if (brand) fail("seed", `"${brand}" is a real brand: seed records must be fictional`);
  }

  if (!part.noMatch) {
    if (!part.matches.length) fail("no-match-decision");
    const ungraded = part.matches.filter((m) => !m.grade || !m.diff);
    if (ungraded.length) {
      fail(
        "ungraded",
        `${ungraded.length} of ${part.matches.length} matches ungraded (grade them or remove them): ${ungraded
          .slice(0, 3)
          .map((m) => m.id)
          .join(", ")}${ungraded.length > 3 ? ", …" : ""}`,
      );
    }
  }

  if (ctx.screen.specs) {
    for (const problem of specsSanity(ctx.screen.specs, ctx.theme)) fail("specs", problem);
  }
  if (part.notes && GENERIC_PRAISE.test(part.notes)) {
    fail("notes", `notes say "${GENERIC_PRAISE.exec(part.notes)?.[0]}": name the mechanism`);
  }
  return failures;
}

export interface GateResult {
  id: string;
  part: Part;
  failures: GateFailure[];
}

/** Gate every part of a site. `themes` maps screen slug → measured theme of its light capture. */
export function gateSite(
  site: Site,
  themes: ReadonlyMap<string, ScreenTheme | null> = new Map(),
): GateResult[] {
  return site.screens.flatMap((screen) =>
    screen.parts.map((part) => ({
      id: `${screen.slug}/${part.slug}`,
      part,
      failures: gatePart(part, { site, screen, theme: themes.get(screen.slug) ?? null }),
    })),
  );
}

/** A part's gate result as stored in the database. */
export function partOutcome(failures: readonly GateFailure[], checkedAt: string): GateOutcome {
  return {
    pass: failures.length === 0,
    failures: failures.map((f) => `${f.rule}: ${f.message}`),
    checkedAt,
  };
}

/**
 * The site's roll-up: it passes when it has approved parts and every one passes. Failures name
 * the approved part (`<screen>/<part> rule: message`); drafts are expected to fail and are left out.
 */
export function siteOutcome(results: readonly GateResult[], checkedAt: string): GateOutcome {
  const approved = results.filter((r) => r.part.status === "approved");
  const failures = approved.flatMap((r) =>
    r.failures.map((f) => `${r.id} ${f.rule}: ${f.message}`),
  );
  return { pass: approved.length > 0 && failures.length === 0, failures, checkedAt };
}

/** Whether `check` fails on gate failures for this site (otherwise they are reported only). */
export const gateEnforced = isSourceTraced;
