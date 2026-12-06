// Sites v2 teardown shapes, as the page reads them. Mirrors the contract Session B is landing in
// the schema (site: captureMethod, licence, version, repo; part: source, states, a11y, graded
// matches, noMatch, review). Until those columns exist, the server fills these from the dev
// fixture only; real rows carry `teardown: null` and the page falls back to what v1 data has.
// When B's types land, these interfaces become re-exports of theirs and this file keeps only the
// presentation helpers below. Client-safe: no server imports.

export type TeardownCaptureMethod = "public" | "self-hosted";

/** Product-level facts for a teardown: what was captured, from which code, under which licence. */
export interface TeardownSite {
  captureMethod: TeardownCaptureMethod;
  /** SPDX id of the product's own licence, e.g. `AGPL-3.0-only`. */
  licence: string;
  version: { tag: string; commit: string };
  /** Repository URL, e.g. `https://github.com/twentyhq/twenty`. */
  repo: string;
  /** Derived by the schema from `licence`: false for AGPL/GPL/SSPL and other copyleft. */
  canCopyIntoClosedSource: boolean;
}

export type StateVariantName = "light" | "dark" | "phone";

/** One captured image of a state. */
export interface StateVariant {
  variant: StateVariantName;
  /** Absolute image URL (or data URI in the dev fixture). */
  image: string;
  /** Image pixels at the capture scale (1.5×), like `PartCrop`. */
  width: number;
  height: number;
}

export interface PartState {
  /** `default`, `hover`, `focus`, `open`, `empty`, `error`… in the order they should scrub. */
  state: string;
  variants: StateVariant[];
  note?: string;
}

export interface KeyboardCheck {
  check: string;
  pass: boolean;
  note?: string;
}

export interface AxeViolation {
  /** axe rule id, e.g. `aria-dialog-name`. */
  id: string;
  impact: "minor" | "moderate" | "serious" | "critical";
  help: string;
  nodes: number;
}

export interface PartA11y {
  /** The ARIA role the part exposes, e.g. `dialog`, `combobox`. */
  role: string;
  keyboard: KeyboardCheck[];
  axe: { violations: AxeViolation[]; checkedAt: string };
}

export const MATCH_GRADES = ["exact", "close", "adapt"] as const;
export type MatchGrade = (typeof MATCH_GRADES)[number];

export interface MatchDiff {
  same: string[];
  missing: string[];
  differs: string[];
}

/** A graded match, keyed to a live preview id in `PartView.matches`. */
export interface GradedMatch {
  id: string;
  grade: MatchGrade;
  diff: MatchDiff;
}

export interface PartSource {
  /** Repo-relative path. */
  path: string;
  line: number;
  /** The component's name in the source, e.g. `InternalDatePicker`. */
  component: string;
  /** Pinned blob URL (at the captured commit), with the line anchor. */
  url: string;
}

export interface PartReview {
  status: "draft" | "approved";
  reviewedAt: string;
  reviewer: string | null;
}

export interface TeardownPart {
  source: PartSource;
  states: PartState[];
  a11y: PartA11y | null;
  /** Grades for `PartView.matches`, by preview id. */
  grades: GradedMatch[];
  noMatch: { reason: string } | null;
  review: PartReview;
}

/** What /compare/$type needs about one real part to list it under "How real products build it". */
export interface TeardownSummary {
  grade: MatchGrade | null;
  source: PartSource | null;
  licence: string;
  canCopyIntoClosedSource: boolean;
  version: string;
}

// ---------------------------------------------------------------------------------------------
// Presentation

export const GRADE_LABEL: Record<MatchGrade, string> = {
  exact: "Exact",
  close: "Close",
  adapt: "Adapt",
};

export const GRADE_TIP: Record<MatchGrade, string> = {
  exact: "Installs as is: same parts, same behaviour",
  close: "Same structure; a few details to change after install",
  adapt: "A starting point: expect to rework part of it",
};

export function gradeOf(part: TeardownPart | null | undefined, id: string): GradedMatch | null {
  return part?.grades.find((g) => g.id === id) ?? null;
}

/** "Self-hosted from source at v1.4.0, commit 8c1f2e9" / "Public pages". */
export function captureLine(site: TeardownSite): string {
  return site.captureMethod === "self-hosted"
    ? `Self-hosted from source at ${site.version.tag}, commit ${shortCommit(site.version.commit)}`
    : `Public pages at ${site.version.tag}`;
}

export function shortCommit(commit: string): string {
  return commit.slice(0, 7);
}

/** SPDX licence page, the one link that explains the terms. */
export function licenceUrl(spdx: string): string {
  return `https://spdx.org/licenses/${encodeURIComponent(spdx)}.html`;
}

/** `AGPL-3.0-only` → `AGPL-3.0`: the short name people recognise. */
export function licenceShort(spdx: string): string {
  return spdx.replace(/-(only|or-later)$/, "");
}

/** `owner/repo` from a GitHub URL, else the host and path. */
export function repoLabel(url: string): string {
  try {
    const u = new URL(url);
    return u.host === "github.com" ? u.pathname.replace(/^\/|\/$/g, "") : `${u.host}${u.pathname}`;
  } catch {
    return url;
  }
}

const STATE_LABELS: Record<string, string> = {
  default: "Default",
  hover: "Hover",
  focus: "Focus",
  open: "Open",
  empty: "Empty",
  error: "Error",
  loading: "Loading",
  disabled: "Disabled",
  filled: "Filled",
  selected: "Selected",
};

export function stateLabel(state: string): string {
  return STATE_LABELS[state] ?? state.charAt(0).toUpperCase() + state.slice(1).replace(/-/g, " ");
}

/** The variant to show: the one asked for, else the closest the capture has. */
export function pickVariant(
  state: PartState,
  want: { dark: boolean; phone: boolean },
): StateVariant | null {
  const order: StateVariantName[] = want.phone
    ? ["phone", want.dark ? "dark" : "light"]
    : want.dark
      ? ["dark", "light"]
      : ["light", "dark"];
  for (const v of order) {
    const hit = state.variants.find((x) => x.variant === v);
    if (hit) return hit;
  }
  return state.variants[0] ?? null;
}
