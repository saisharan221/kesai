// The Sites v2 quality gate: what must hold before a part may be `approved`. The human half is the
// review checklist (CHECKLIST.md, ticked in `review.checklist`); the machine half is below.
// `check` enforces it on source-traced sites (repo/licence/version declared, or self-hosted) and
// reports it on the rest; `audit` prints the per-site table.

import fs from "node:fs";
import path from "node:path";
import {
  baseSpdx,
  checklistGaps,
  copyVerdict,
  type GateOutcome,
  GENERIC_PRAISE,
  INTERACTIVE_STATES,
  KIT_SIZE_MIN,
  REAL_BRANDS,
  type ScreenTheme,
  specsSanity,
  unnamedScreenReaderSteps,
} from "@cc/core/sites";
import { isSourceTraced, type Part, type Screen, type Site } from "./content.ts";
import { fileProblem, type LicenceRecord, readLicenceRecord } from "./licences.ts";
import { REPO_ROOT } from "./paths.ts";

/** A registry URL or install command on this machine: fine for a draft, never for approval. */
const LOCAL_HOST = /\b(localhost|127\.0\.0\.1|0\.0\.0\.0)\b/;

/** Stable failure codes, so audits can count them. */
export const GATE_RULES = {
  review: "review checklist not complete (or no by/at)",
  source: "self-hosted part without source",
  states: "self-hosted part without default + an interactive state",
  a11y: "self-hosted part without a role and keyboard checks",
  seed: "self-hosted seed data not declared fictional, or a real brand in the part's text",
  "no-match-decision": "no matches and no noMatch reason",
  "no-match-review": "noMatch without a completed review: a part never says no match by default",
  kit: "kit does not fit the site's licence or lacks verification",
  verification: "verification missing, failing, or not covering the kit's fixes",
  licence: "a touched file is not under the site's licence (or is commercial)",
  "kit-host": "the kit's registry URL or install command points at localhost",
  deep: "a screen-reader step does not name the key that was pressed",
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
  site: Pick<Site, "captureMethod" | "repo" | "seed" | "licence" | "version">;
  screen: Pick<Screen, "specs">;
  /** The measured theme of the screen's light capture (what specs were measured on). */
  theme: ScreenTheme | null;
  /** The per-file licence scan at the pinned commit (`licences/<site>.json`), if any. */
  licences?: LicenceRecord | null;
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

  if (part.noMatch && (!part.review?.by || !part.review.at)) fail("no-match-review");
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

  const kit = part.kit;
  const siteLicence = ctx.site.licence;
  if (kit) {
    // The kind is declared by the kit author; what it contains decides. Any product file in a kit
    // must be copyable into closed source, whatever the kit says it is.
    for (const dep of kit.thirdParty ?? []) {
      if (!copyVerdict(dep.licence).canCopyIntoClosedSource) {
        fail(
          "kit",
          `kit copies ${dep.package}@${dep.version} (${dep.licence}): not copyable into closed source`,
        );
      }
    }
    for (const file of kit.sourceFiles ?? []) {
      const entry = ctx.licences?.files[file];
      if (
        entry &&
        (entry.excluded || !entry.licence || !copyVerdict(entry.licence).canCopyIntoClosedSource)
      ) {
        fail(
          "kit",
          `kit contains ${file} (${entry.licence ?? "no licence"}): not copyable into closed source`,
        );
      }
    }
    if (kit.cleanRoom && !fs.existsSync(path.join(REPO_ROOT, kit.cleanRoom.specPath))) {
      fail("kit", `clean-room spec ${kit.cleanRoom.specPath} does not exist`);
    }
    if (LOCAL_HOST.test(kit.registryUrl) || LOCAL_HOST.test(kit.installCmd)) {
      fail("kit-host", "the kit installs from localhost: publish the registry item first");
    }
    if (!kit.hash) fail("kit", "the kit's files were not found under tools/kits/items");
    if (!siteLicence) fail("kit", "a kit needs the site's licence");
    else if (kit.kind === "extracted") {
      if (!copyVerdict(siteLicence).canCopyIntoClosedSource) {
        fail("kit", `extracted from ${siteLicence} code: only a clean-room rebuild is allowed`);
      } else if (baseSpdx(kit.licence) !== baseSpdx(siteLicence)) {
        fail("kit", `extracted code keeps ${siteLicence}, not ${kit.licence}`);
      }
    }
    const v = part.verification;
    if (!v) fail("verification", "a kit needs a verification run");
    else {
      if (v.behaviour.passed !== v.behaviour.total || v.behaviour.total === 0) {
        fail(
          "verification",
          `kit passes ${v.behaviour.passed}/${v.behaviour.total} behaviour checks`,
        );
      }
      if (!v.kitHash) {
        fail("verification", "the verification does not say which kit it measured (no kitHash)");
      } else if (kit.hash && v.kitHash !== kit.hash) {
        fail("verification", "the verification measured a different version of the kit: rerun it");
      }
      const size = v.visual?.size;
      if (!size) {
        fail("verification", "the verification has no size score (visual.size): rerun it");
      } else if (size.score < KIT_SIZE_MIN) {
        fail(
          "verification",
          `the kit's size matches the original at ${size.score.toFixed(2)} (needs ${KIT_SIZE_MIN})`,
        );
      }
      const kitChecks = new Map(v.behaviour.checks.map((c) => [c.id, c.pass]));
      const original = new Map(v.original?.behaviour.checks.map((c) => [c.id, c.pass]) ?? []);
      for (const fix of kit.fixes) {
        if (kitChecks.get(fix.check) !== true) {
          fail("verification", `fix "${fix.check}" is not a passing kit check`);
        } else if (!v.original) {
          fail("verification", `fix "${fix.check}" claimed without a run on the original`);
        } else if (original.get(fix.check) !== false) {
          fail("verification", `fix "${fix.check}" does not fail on the original`);
        }
      }
    }
  } else if (part.verification) {
    fail("verification", "verification without a kit");
  }
  if (siteLicence && ctx.site.version && (part.source || kit?.sourceFiles?.length)) {
    const files = [part.source?.path, ...(kit?.sourceFiles ?? [])].filter((f): f is string =>
      Boolean(f),
    );
    for (const file of new Set(files)) {
      const problem = fileProblem(file, siteLicence, ctx.licences ?? null, ctx.site.version.commit);
      if (problem) fail("licence", problem);
    }
  }

  if (ctx.screen.specs) {
    for (const problem of specsSanity(ctx.screen.specs, ctx.theme)) fail("specs", problem);
  }
  const unnamed = unnamedScreenReaderSteps(part.a11y);
  if (unnamed.length) {
    fail("deep", `screen-reader step ${unnamed.join(", ")} does not name its key`);
  }
  if (part.summary && GENERIC_PRAISE.test(part.summary)) {
    fail("notes", `summary says "${GENERIC_PRAISE.exec(part.summary)?.[0]}": say what it is`);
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
  licences: LicenceRecord | null = readLicenceRecord(site.slug),
): GateResult[] {
  return site.screens.flatMap((screen) =>
    screen.parts.map((part) => ({
      id: `${screen.slug}/${part.slug}`,
      part,
      failures: gatePart(part, {
        site,
        screen,
        theme: themes.get(screen.slug) ?? null,
        licences,
      }),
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
